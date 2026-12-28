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
 * GET /api/find?q=<name> -> 200 {results: [{id, name, started?}], more}
 * Names that start with the query (4 letters or more, ignoring capitals, spaces and punctuation), or a
 * shorter query that is a whole name. At most 5; `started` ('YYYY-MM') only when two share a name.
 * 400 too-short (before any storage call) | 429 find-limit | 503 busy.
 */
export async function findTrees(req: Request, deps: Deps): Promise<Response> {
  if (req.method !== 'GET') return methodNotAllowed('GET');
  const bad = configured(deps);
  if (bad) return bad;
  const raw = new URL(req.url).searchParams.get('q') ?? '';
  const q = raw.length <= LIMITS.maxNameLength ? normaliseName(raw) : '';
  if (q.length < LIMITS.findMinLetters) return error(400, 'too-short', 'Type the first 4 letters of the family name.');
  const now = nowOf(deps).getTime();
  const limiters = deps.limiters ?? instanceLimiters;
  const addr = clientAddress(req);
  const wait = addr ? limiters.find.wait(addr, now) : 0;
  if (wait) return tooMany('find-limit', 'Too many searches. Wait a few minutes and try again.', wait);
  if (addr) limiters.find.hit(addr, now);
  let paths: string[];
  try {
    paths = await findEntries(deps);
  } catch (err) {
    deps.log?.('find list failed', { err: String(err) });
    return unavailable();
  }
  const entries = paths.map(parseEntry).filter((e): e is FindEntry => !!e);
  return json(200, matchEntries(entries, q), { 'Cache-Control': 'no-store' });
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
  const wait = addr ? limiters.joinWrong.wait(addr, now) : 0;
  if (wait) return tooMany('too-many-tries', 'Too many tries. Wait 15 minutes and try again.', wait);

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

    const folder = guardFolder(deps.secret, key);
    const guard = guardState(await listFiles(deps, folder), now);
    if (guard.stale.length) (deps.defer ?? afterResponse)(deps.store.delete(guard.stale).catch(() => undefined));
    if (guard.pausedMs) {
      return error(503, 'join-paused', 'Joining by code is paused for an hour. Ask your family for the link.', { 'Retry-After': String(Math.ceil(guard.pausedMs / 1000)) });
    }

    const res = await deps.store.read(treePath(key), { fresh: false });
    if (!res) return notFound();
    if (res.status !== 200) return unavailable();
    const doc = parseDoc(res.body);
    if (!doc) return unreadable();
    if (doc.findId !== id || !doc.code) return notFound();

    if (codesMatch(code, doc.code)) return json(200, { key }, { 'Cache-Control': 'no-store' });

    // A wrong code: counted for this address (in memory) and for this tree (in storage).
    if (addr) limiters.joinWrong.hit(addr, now);
    const wrong = guard.recentWrong + 1;
    const pause = wrong >= LIMITS.joinWrongPerTree.max;
    await deps.store.write(wrongTryPath(folder, now), '{}', { createOnly: true });
    if (pause) await deps.store.write(pausePath(folder, now), '{}', { createOnly: true }).catch(() => undefined);
    deps.log?.('join wrong code', { tree: id, wrongThisHour: wrong, paused: pause, from: addressTag(deps.secret, addr) });
    return error(403, 'wrong-code', "That code doesn't match. Check the numbers and try again.");
  } catch (err) {
    deps.log?.('join failed', { err: String(err) });
    return unavailable();
  }
}
