import { addressTag, clientAddress, codesMatch, FIND_ID_PATTERN, findIdPath, guardFolder, guardState, instanceLimiters, listFiles, parseEntry, pausePath, wrongTryPath } from './directory';
import { cleanCode, type FindEntry, matchEntries, normaliseName } from './familyCode';
import { afterResponse, error, json, methodNotAllowed, readJson } from './http';
import { verifyKey } from './keys';
import { LIMITS } from './limits';
import { configured, type Deps, findEntries, notFound, parseDoc, unavailable, unreadable } from './service';
import { treePath } from './store';

/**
 * Find a family tree by name, then join it with its family code (multi-tree-mvp-plan.md sections 3
 * to 5). Search never returns a tree key or a code; join returns the key only for the right code.
 */

const nowOf = (deps: Deps) => (deps.now ?? (() => new Date()))();
const tooMany = (code: string, message: string, seconds: number) => error(429, code, message, { 'Retry-After': String(seconds) });

/**
 * GET /api/find?q=<name>[&fuzzy=1] -> 200 {results: [{id, name, started?, match?}], more}
 * Names that start with the query (4 letters or more, ignoring capitals, spaces and punctuation), or a
 * shorter query that is a whole name. At most 5; `started` ('YYYY-MM') only when two share a name.
 * With fuzzy=1 (_bmad-output/planning-artifacts/fuzzy-family-search.md): also close spellings
 * ("Parampil" finds "Parambil"; matchEntries), at most 3 of them after the others; each result has
 * `match` ('exact' | 'start' | 'close') and `more` counts exact and start results only. No score is
 * returned, and the query is never logged. Without fuzzy=1 the answer is exactly as before.
 * 400 too-short (before any storage call) | 429 find-limit | 503 busy.
 */
export async function findTrees(req: Request, deps: Deps): Promise<Response> {
  if (req.method !== 'GET') return methodNotAllowed('GET');
  const bad = configured(deps);
  if (bad) return bad;
  const params = new URL(req.url).searchParams;
  const raw = params.get('q') ?? '';
  const fuzzy = params.get('fuzzy') === '1';
  const q = raw.length <= LIMITS.maxNameLength ? normaliseName(raw) : '';
  if (q.length < LIMITS.findMinLetters) return error(400, 'too-short', 'Type the first 4 letters of the family name.');
  const now = nowOf(deps).getTime();
  const limiters = deps.limiters ?? instanceLimiters;
  const addr = clientAddress(req);
  const wait = addr ? limiters.find.wait(addr, now) : 0;
  if (wait) return tooMany('find-limit', 'Too many searches. Wait a few minutes and try again.', wait);
  if (addr) limiters.find.hit(addr, now);
  const answer = (paths: string[]) => matchEntries(paths.map(parseEntry).filter((e): e is FindEntry => !!e), q, { fuzzy, typed: raw });
  try {
    const out = { listed: false };
    let found = answer(await findEntries(deps, false, out));
    // Nothing found in a cached listing: list once more, so a tree just started on another instance shows at once.
    if (!found.results.length && !out.listed) found = answer(await findEntries(deps, true));
    if (fuzzy) {
      // Counts only, never the query (plan 4.4): how often fuzzy finds what plain search would not.
      const count = (m: string) => found.results.filter((r) => r.match === m).length;
      deps.log?.('find fuzzy', { exact: count('exact'), start: count('start'), close: count('close') });
    }
    return json(200, found, { 'Cache-Control': 'no-store' });
  } catch (err) {
    deps.log?.('find list failed', { err: String(err) });
    return unavailable();
  }
}

/**
 * POST /api/join {id, code} -> 200 {key}
 * 400 bad-request | bad-code (before any storage call); 404 not-found; 403 wrong-code;
 * 429 too-many-tries (this address: 5 wrong codes, then 15 minutes); 503 join-paused (20 wrong codes
 * for this tree in an hour pause joining it by code for an hour) | busy.
 */
export async function joinTree(req: Request, deps: Deps): Promise<Response> {
  if (req.method !== 'POST') return methodNotAllowed('POST');
  const bad = configured(deps);
  if (bad) return bad;
  const body = await readJson(req, LIMITS.joinBodyBytes);
  if (!body.ok) return body.response;
  const v = body.value as { id?: unknown; code?: unknown } | null;
  const id = typeof v?.id === 'string' && FIND_ID_PATTERN.test(v.id) ? v.id : null;
  if (!id) return error(400, 'bad-request', 'Choose a family tree first.');
  const code = cleanCode(v?.code);
  if (!code) return error(400, 'bad-code', 'Type all 5 numbers.');

  const now = nowOf(deps).getTime();
  const limiters = deps.limiters ?? instanceLimiters;
  const addr = clientAddress(req);
  if (addr) {
    const wait = limiters.joinWrong.wait(addr, now);
    if (wait) return tooMany('too-many-tries', 'Too many tries. Wait 15 minutes and try again.', wait);
    // Counted before any storage call, so parallel tries from one address cannot all get through;
    // given back only for a right code (an unknown id still counts).
    limiters.joinWrong.hit(addr, now);
  }

  try {
    const link = await deps.store.read(findIdPath(deps.secret, id), { fresh: true });
    if (!link) return notFound();
    if (link.status !== 200) return unavailable();
    let key: unknown;
    try {
      key = (JSON.parse(link.body) as { key?: unknown }).key;
    } catch {
      return unreadable();
    }
    if (!verifyKey(deps.secret, key)) return notFound();

    // This try is written down before the code is compared, then the folder is read: of tries that
    // run at once, only those that see 20 or fewer in the hour are compared (the last of them sees
    // every other). If it cannot be written, nothing is compared.
    const folder = guardFolder(deps.secret, key);
    const mine = wrongTryPath(folder, now);
    try {
      await deps.store.write(mine, '{}', { createOnly: true });
    } catch (err) {
      deps.log?.('join guard write failed', { err: String(err) });
      return unavailable();
    }
    const guard = guardState(await listFiles(deps, folder), now);
    if (guard.stale.length) (deps.defer ?? afterResponse)(deps.store.delete(guard.stale).catch(() => undefined));
    // A try refused here was not compared: its mark goes (the pause file now holds the tree).
    const paused = () => {
      (deps.defer ?? afterResponse)(deps.store.delete([mine]).catch(() => undefined));
      return pausedReply();
    };
    const pausedReply = () => error(503, 'join-paused', 'Joining by code is paused for an hour. Ask your family for the link.', { 'Retry-After': String(Math.ceil((guard.pausedMs || LIMITS.joinWrongPerTree.pauseMs) / 1000)) });
    if (guard.pausedMs) return paused();
    if (guard.recentWrong > LIMITS.joinWrongPerTree.max) {
      await deps.store.write(pausePath(folder, now), '{}', { createOnly: true }).catch(() => undefined);
      deps.log?.('join paused', { tree: id, triesThisHour: guard.recentWrong, from: addressTag(deps.secret, addr) });
      return paused();
    }

    // Fresh, never a cached copy: a code just set or changed must be the one compared (frontend review 4).
    const res = await deps.store.read(treePath(key), { fresh: true });
    if (!res) return notFound();
    if (res.status !== 200) return unavailable();
    const doc = parseDoc(res.body);
    if (!doc) return unreadable();
    if (doc.findId !== id || !doc.code) return notFound();

    if (codesMatch(code, doc.code)) {
      if (addr) limiters.joinWrong.undo(addr);
      (deps.defer ?? afterResponse)(deps.store.delete([mine]).catch(() => undefined));
      return json(200, { key }, { 'Cache-Control': 'no-store' });
    }

    const pause = guard.recentWrong >= LIMITS.joinWrongPerTree.max;
    if (pause) await deps.store.write(pausePath(folder, now), '{}', { createOnly: true }).catch(() => undefined);
    deps.log?.('join wrong code', { tree: id, wrongThisHour: guard.recentWrong, paused: pause, from: addressTag(deps.secret, addr) });
    return error(403, 'wrong-code', "That code doesn't match. Check the numbers and try again.");
  } catch (err) {
    deps.log?.('join failed', { err: String(err) });
    return unavailable();
  }
}
