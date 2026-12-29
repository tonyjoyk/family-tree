import { randomUUID } from 'node:crypto';
import { applyEdits, photoIds, setPhoto } from './applyEdits';
import { afterResponse, empty, error, json, keyFrom, methodNotAllowed, readJson } from './http';
import { adminToken, mintKey, photoDir, verifyAdminToken, verifyKey } from './keys';
import { LIMITS } from './limits';
import { AlreadyExistsError, backupPath, type FileStore, photoFiles, photoFolder, PhotosOffError, PreconditionFailedError, type ReadResult, treePath, type TreeStore } from './store';
import type { ApplyResult, ChangeCounts, PersonPhoto, Snapshot, TreeDoc } from './types';
import type { CountsReport } from './validate';
import { checkCreateRequest, checkEditsRequest, checkPhotoFields } from './validate';
import { readWebp } from './webp';
import { clientAddress, entryPath, type FindCache, findFolder, findIdPath, guardFolder, instanceFindCache, instanceLimiters, keeperPath, type Limiters, listFiles, mintFindId, parseEntry, treeMarkFolder, treeMarkPath } from './directory';
import { cleanCode, normaliseName, weakCode } from './familyCode';
import { sealKeeper } from './keeper';
import { checkStarter, STARTER_NEEDED_MESSAGE } from './starter';

/**
 * The three endpoints, written against injected dependencies so tests can run them on
 * MemoryTreeStore and the dev server on FileTreeStore.
 */

export interface Deps {
  store: TreeStore;
  secret: string;
  allowCreate: boolean;
  now?: () => Date;
  sleep?: (ms: number) => Promise<void>;
  log?: (msg: string, extra?: Record<string, unknown>) => void;
  /** Photo files (photos-architecture.md). Missing: photos are off and the snapshot has no photoBase. */
  files?: FileStore;
  /** Where work after the response goes (deleting unused photo files). Tests await it. */
  defer?: (p: Promise<unknown>) => void;
  /** Uploads in flight on this instance, by tree. Defaults to one map per instance; tests pass their own to act as another instance. */
  uploads?: Map<string, Promise<unknown>>;
  /** Findable trees allowed (MAX_TREES); default LIMITS.maxTrees. */
  maxTrees?: number;
  /** REQUIRE_STARTER=1: a create with no starter answers 400 starter-needed (sharing v3, story 11). Off by default. */
  requireStarter?: boolean;
  /** Per-address counters. Default: one set per instance; tests pass their own. */
  limiters?: Limiters;
  /** The search folder's listing, kept for LIMITS.findCacheMs. Default: one per instance. */
  findCache?: FindCache;
}

const CACHE_MAX_AGE = 60;
/** Keeper files are never cached: a correction or a delete must not leave an older sealed copy readable. */
const KEEPER_CACHE_MAX_AGE = 0;
const monthOf = (d: Date) => d.toISOString().slice(0, 7);
const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function toSnapshot(doc: TreeDoc, now: Date, deps?: Pick<Deps, 'files' | 'secret'>): Snapshot {
  const photoBase = deps ? photoBaseOf(deps, doc.tree.key) : null;
  return {
    tree: doc.tree,
    version: doc.version,
    families: doc.families,
    people: doc.people,
    readOnly: isReadOnly(doc, now),
    ...(photoBase ? { photoBase } : {}),
    findable: !!doc.findId,
    ...(doc.code ? { code: doc.code } : {}),
    ...(doc.startedBy ? { startedBy: doc.startedBy } : {}),
    ...(doc.findId ? { findId: doc.findId } : {}),
  };
}

/** The public address of a tree's photo folder, ending in '/'; null when photos are not set up. */
export function photoBaseOf(deps: Pick<Deps, 'files' | 'secret'>, key: string): string | null {
  const base = deps.files?.publicBase();
  if (!base || !deps.secret || deps.secret.length < 16) return null;
  return `${base}${photoFolder(photoDir(deps.secret, key))}`;
}

function isReadOnly(doc: TreeDoc, now: Date): boolean {
  return doc.stats.month === monthOf(now) && doc.stats.writes >= LIMITS.monthlyWriteCap;
}

export function parseDoc(body: string): TreeDoc | null {
  try {
    const doc = JSON.parse(body) as TreeDoc;
    if (doc?.schemaVersion !== 1 || !Array.isArray(doc.people) || !Array.isArray(doc.families) || typeof doc.version !== 'number') return null;
    doc.deleted ??= {};
    doc.stats ??= { month: '', writes: 0 };
    return doc;
  } catch {
    return null;
  }
}

/**
 * Kinds of change, per month (search-first plan, answer 7): a new person, a link to someone
 * already in the tree, an Undo. The app says which kinds a save holds; no names are kept. The
 * last LIMITS.countMonths months stay.
 */
export function addCounts(doc: TreeDoc, month: string, report: CountsReport | null): void {
  if (!report) return;
  const all: Record<string, ChangeCounts> = { ...(doc.counts ?? {}) };
  const cur = all[month] ?? { newPerson: 0, link: 0, undo: 0 };
  all[month] = { newPerson: cur.newPerson + report.newPerson, link: cur.link + report.link, undo: cur.undo + report.undo };
  const keep = Object.keys(all).sort().slice(-LIMITS.countMonths);
  doc.counts = Object.fromEntries(keep.map((m) => [m, all[m]]));
}

export const notFound = () => error(404, 'not-found', "We couldn't find this family tree.");
export const unreadable = () => error(500, 'unreadable', 'This family tree could not be read. Nothing was changed.');
export const unavailable = () => error(503, 'busy', 'Storage is busy. Try again in a moment.', { 'Retry-After': '2' });

export function configured(deps: Deps): Response | null {
  return deps.secret && deps.secret.length >= 16 ? null : error(500, 'not-configured', 'TREE_KEY_SECRET is not set on the server.');
}

/** Lists a folder, from this instance's cache when younger than LIMITS.findCacheMs unless `fresh`. `out.listed`: storage was asked. */
async function cachedList(deps: Deps, folder: string, fresh: boolean, out?: { listed: boolean }): Promise<string[]> {
  const cache = deps.findCache ?? instanceFindCache;
  const t = (deps.now ?? (() => new Date()))().getTime();
  const hit = cache.get(folder);
  if (!fresh && hit && t - hit.at < LIMITS.findCacheMs) return hit.paths;
  const paths = await listFiles(deps, folder);
  cache.set(folder, { at: t, paths });
  if (out) out.listed = true;
  return paths;
}

/** The search folder's entries (cached for a minute unless `fresh`). Throws when the store cannot be listed. */
export const findEntries = (deps: Deps, fresh = false, out?: { listed: boolean }) => cachedList(deps, findFolder(deps.secret), fresh, out);

/** One mark per tree (multi-tree trees, with a code or not): what MAX_TREES counts. */
const treeMarks = (deps: Deps, fresh = false) => cachedList(deps, treeMarkFolder(deps.secret), fresh);

const dropFindCache = (deps: Deps) => {
  const cache = deps.findCache ?? instanceFindCache;
  cache.delete(findFolder(deps.secret));
  cache.delete(treeMarkFolder(deps.secret));
};

const tooMany = (code: string, message: string, seconds: number) => error(429, code, message, { 'Retry-After': String(seconds) });
const treeCap = () => error(403, 'tree-cap', "Veedu can't take new family trees right now. Try again later.");
const createLimit = (seconds: number) => tooMany('create-limit', 'Too many new family trees from here today. Try again tomorrow.', seconds);

/**
 * POST /api/trees?check=1 (no body) -> 200 {ok: true} when a tree could be started now: the step 1
 * "Choose a code" check, so nobody chooses a code for a tree that would be refused. Writes nothing;
 * uses the cached count; counted with the searches per address.
 * 403 create-disabled (checked by the caller) | tree-cap; 429 create-limit | find-limit; 503 busy.
 */
async function canCreate(req: Request, deps: Deps): Promise<Response> {
  const now = (deps.now ?? (() => new Date()))().getTime();
  const limiters = deps.limiters ?? instanceLimiters;
  const addr = clientAddress(req);
  if (addr) {
    const busy = limiters.find.wait(addr, now);
    if (busy) return tooMany('find-limit', 'Too many searches. Wait a few minutes and try again.', busy);
    const wait = limiters.create.wait(addr, now);
    if (wait) return createLimit(wait);
    limiters.find.hit(addr, now);
  }
  let marks: string[];
  try {
    marks = await treeMarks(deps);
  } catch (err) {
    deps.log?.('tree count failed', { err: String(err) });
    return unavailable();
  }
  if (marks.length >= (deps.maxTrees ?? LIMITS.maxTrees)) return treeCap();
  return json(200, { ok: true }, { 'Cache-Control': 'no-store' });
}

/**
 * POST /api/trees {name, familyName, code?, starter?: {name, phone}, copyIn?} -> 201 {key, snapshot, adminToken}
 * With a starter (sharing v3, story 5; needs a code): the name goes in the tree file, the snapshot and
 * the search entry as `startedBy`; the number goes only in the keeper file (keeper.ts), sealed and
 * bound to the tree, and is never in an answer or a log. `copyIn` is only counted in the log.
 * Without a starter: as before, unless REQUIRE_STARTER=1 (400 starter-needed).
 * Every new tree gets a mark, counted for MAX_TREES. With `code` (5 numbers, multi-tree-mvp-plan.md
 * section 3) the tree is also findable by name: the code and a search id go in the tree file, plus a
 * search entry and the search id -> key file; a name with fewer than 2 letters or numbers cannot be
 * searched, so that tree is made without them (findable false). Without a code: no code, not findable.
 * Parallel requests: the address is counted before any storage call, and the cap is checked again
 * once the tree is counted; a create that went over takes its tree back.
 * 400 bad-request | bad-code | weak-code | bad-starter-name | bad-phone | starter-needed;
 * 403 create-disabled | tree-cap; 429 create-limit; 503 busy.
 */
export async function createTree(req: Request, deps: Deps): Promise<Response> {
  if (req.method !== 'POST') return methodNotAllowed('POST');
  const bad = configured(deps);
  if (bad) return bad;
  if (!deps.allowCreate) return error(403, 'create-disabled', 'New family trees cannot be started right now. Ask your family for the link.');
  if (new URL(req.url).searchParams.get('check') === '1') return canCreate(req, deps);
  const body = await readJson(req, LIMITS.maxBodyBytes);
  if (!body.ok) return body.response;
  const checked = checkCreateRequest(body.value);
  if (!checked.ok) return error(400, 'bad-request', checked.reason);
  const rawCode = (body.value as { code?: unknown }).code;
  let code: string | null = null;
  if (rawCode !== undefined && rawCode !== null) {
    code = cleanCode(rawCode);
    if (!code) return error(400, 'bad-code', 'The family code must be 5 numbers.');
    if (weakCode(code)) return error(400, 'weak-code', 'Pick numbers that are harder to guess.');
  }
  const rawStarter = (body.value as { starter?: unknown }).starter;
  let starter: { name: string; phone: string } | null = null;
  if (rawStarter !== undefined && rawStarter !== null) {
    if (!code) return error(400, 'bad-request', 'A starter needs a family code.');
    const s = checkStarter(rawStarter);
    if (!s.ok) return error(400, s.error, s.message);
    starter = s.value;
  } else if (deps.requireStarter) return error(400, 'starter-needed', STARTER_NEEDED_MESSAGE);
  const copyIn = (body.value as { copyIn?: unknown }).copyIn === true;
  const findable = !!code && normaliseName(checked.value.name).length >= LIMITS.findMinLetters;

  const now = (deps.now ?? (() => new Date()))();
  const limiters = deps.limiters ?? instanceLimiters;
  const addr = clientAddress(req);
  if (addr) {
    const wait = limiters.create.wait(addr, now.getTime());
    if (wait) return createLimit(wait);
    limiters.create.hit(addr, now.getTime()); // before any await: parallel requests count at once
  }
  const refund = () => {
    if (addr) limiters.create.undo(addr);
  };
  const cap = deps.maxTrees ?? LIMITS.maxTrees;
  try {
    if ((await treeMarks(deps, true)).length >= cap) {
      refund();
      deps.log?.('tree cap reached', { cap });
      return treeCap();
    }
  } catch (err) {
    refund();
    deps.log?.('tree count failed', { err: String(err) });
    return unavailable();
  }

  const ts = now.toISOString();
  const key = mintKey(deps.secret);
  const findId = findable ? mintFindId() : null;
  const doc: TreeDoc = {
    schemaVersion: 1,
    tree: { key, name: checked.value.name, createdAt: ts },
    version: 1,
    families: [{ id: randomUUID(), name: checked.value.familyName, updatedAt: ts }],
    people: [],
    deleted: {},
    stats: { month: monthOf(now), writes: 1 },
    ...(code && findId ? { code, findId } : {}),
    ...(starter ? { startedBy: starter.name } : {}),
  };
  let etag: string;
  try {
    ({ etag } = await deps.store.write(treePath(key), JSON.stringify(doc), { createOnly: true, cacheMaxAge: CACHE_MAX_AGE }));
  } catch (err) {
    refund();
    if (!(err instanceof AlreadyExistsError)) deps.log?.('create failed', { err: String(err) });
    return unavailable();
  }
  const mark = treeMarkPath(deps.secret, key);
  const extra = findId ? [findIdPath(deps.secret, findId), entryPath(deps.secret, { findId, name: doc.tree.name, month: ts.slice(0, 7), startedBy: doc.startedBy })] : [];
  const keeper = starter ? keeperPath(deps.secret, key) : null;
  // The keeper on its own first: a batch that fails (a search entry path the store refuses) must never
  // leave a starter's sealed number with no tree.
  const takeBack = async () => {
    if (keeper) await deps.store.delete([keeper]).catch((e) => deps.log?.('create undo failed', { keeper: true, err: String(e) }));
    await deps.store.delete([treePath(key), mark, ...extra]).catch((e) => deps.log?.('create undo failed', { err: String(e) }));
  };
  try {
    await deps.store.write(mark, JSON.stringify(findId ? { findId } : {}), { createOnly: true });
    if (keeper && starter) {
      const record = { fullName: starter.name, phone: starter.phone, phoneConfirmed: false, createdAt: ts };
      await deps.store.write(keeper, sealKeeper(deps.secret, key, record), { createOnly: true, cacheMaxAge: KEEPER_CACHE_MAX_AGE });
    }
    if (findId) {
      await deps.store.write(extra[0], JSON.stringify({ key }), { createOnly: true });
      await deps.store.write(extra[1], '{}', { createOnly: true });
    }
  } catch (err) {
    // Never leave a tree that is not counted, that says it is findable but is not, or whose starter's
    // number was not kept: take it back. (Only the sealed body is written, so no error can hold the number.)
    deps.log?.('tree mark, keeper or find entry failed', { err: String(err) });
    await takeBack();
    refund();
    dropFindCache(deps);
    return unavailable();
  }
  dropFindCache(deps);
  // The cap again, now that this tree is counted: of creates that ran at once, those that see more
  // than the cap take their tree back (all of them may; never more than the cap stay).
  try {
    if ((await treeMarks(deps, true)).length > cap) {
      await takeBack();
      refund();
      dropFindCache(deps);
      deps.log?.('tree cap reached', { cap, parallel: true });
      return treeCap();
    }
  } catch (err) {
    deps.log?.('tree count failed', { err: String(err) });
  }
  // Counts only: whether a starter came (old pages send none until story 11), never the name or number.
  deps.log?.('tree created', { starter: !!starter, findable: !!findId, ...(copyIn ? { copyIn: true } : {}) });
  return json(201, { key, snapshot: toSnapshot(doc, now, deps), adminToken: adminToken(deps.secret, key) }, { ETag: etag, 'Cache-Control': 'no-store' });
}

/** GET /api/trees/:key (If-None-Match) -> 304 | 200 snapshot + ETag | 404 */
export async function getTree(req: Request, deps: Deps): Promise<Response> {
  if (req.method !== 'GET' && req.method !== 'HEAD') return methodNotAllowed('GET');
  const bad = configured(deps);
  if (bad) return bad;
  const key = keyFrom(req);
  if (!verifyKey(deps.secret, key)) return notFound();
  const ifNoneMatch = req.headers.get('if-none-match') ?? undefined;
  // `?v=<version>`: the version the phone already has, a hint so a cold instance probes from there.
  const v = Number(new URL(req.url).searchParams.get('v'));
  const versionHint = Number.isInteger(v) && v > 0 && v < 1e9 ? v : undefined;
  let res;
  try {
    res = await deps.store.read(treePath(key), { fresh: false, ifNoneMatch, versionHint });
  } catch (err) {
    deps.log?.('read failed', { err: String(err) });
    return unavailable();
  }
  if (!res) return notFound();
  if (res.status === 304) return empty(304, { ETag: res.etag });
  const doc = parseDoc(res.body);
  if (!doc) return unreadable();
  return json(200, toSnapshot(doc, (deps.now ?? (() => new Date()))(), deps), { ETag: res.etag });
}

/**
 * GET /api/trees/:key?stats=1 with `Authorization: Bearer <adminToken>`: the tree's counts of kinds
 * of change per month and this month's writes. Numbers only, never names. For the owner, not the app.
 */
export async function getStats(req: Request, deps: Deps): Promise<Response> {
  const bad = configured(deps);
  if (bad) return bad;
  const key = keyFrom(req);
  if (!verifyKey(deps.secret, key)) return notFound();
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!verifyAdminToken(deps.secret, key, token)) return error(403, 'forbidden', 'Not allowed.');
  let res;
  try {
    res = await deps.store.read(treePath(key), { fresh: true });
  } catch (err) {
    deps.log?.('read failed', { err: String(err) });
    return unavailable();
  }
  if (!res) return notFound();
  if (res.status !== 200) return unavailable();
  const doc = parseDoc(res.body);
  if (!doc) return unreadable();
  return json(200, { month: doc.stats.month, writes: doc.stats.writes, counts: doc.counts ?? {} }, { 'Cache-Control': 'no-store' });
}

/** What one attempt of the compare-and-swap loop does with the tree it read. */
type Step =
  | { kind: 'answer'; response: Response }
  | {
      kind: 'save';
      next: TreeDoc;
      result: Pick<ApplyResult, 'overwritten' | 'rejected'>;
      counts?: CountsReport | null;
      extraWrites?: number;
      photos?: number;
      /** Answer with this instead of the usual 200 once the save is written (a refused photo whose files were put). */
      respond?: (saved: TreeDoc, now: Date, etag: string) => Response;
    };

/**
 * Read fresh, change, write only if nobody wrote meanwhile; up to LIMITS.casAttempts times. Shared by
 * edits and photos. After a save, photo ids no person uses any more are deleted, both files, after
 * the response (photos-architecture.md section 3): worked out from the save that won, so a file
 * still in use is never deleted.
 */
async function casSave(deps: Deps, key: string, versionHint: number | undefined, step: (doc: TreeDoc, now: Date, etag: string) => Step, initial?: ReadResult): Promise<Response> {
  const sleep = deps.sleep ?? defaultSleep;
  const path = treePath(key);
  for (let attempt = 1; attempt <= LIMITS.casAttempts; attempt++) {
    const now = (deps.now ?? (() => new Date()))();
    let res: ReadResult | null;
    if (attempt === 1 && initial) res = initial;
    else {
      try {
        res = await deps.store.read(path, { fresh: true, versionHint });
      } catch (err) {
        deps.log?.('fresh read failed', { err: String(err) });
        return unavailable();
      }
    }
    if (!res) return notFound();
    if (res.status !== 200) return unavailable();
    const doc = parseDoc(res.body);
    if (!doc) return unreadable(); // Never write over a tree we could not parse.

    const month = monthOf(now);
    if (doc.stats.month !== month) doc.stats = { month, writes: 0 };
    const todo = step(doc, now, res.etag);
    if (todo.kind === 'answer') return todo.response;
    const next = todo.next;
    next.version = doc.version + 1;
    addCounts(next, month, todo.counts ?? null);
    const backup = next.version % LIMITS.backupEvery === 0;
    const photos = (doc.stats.photos ?? 0) + (todo.photos ?? 0);
    next.stats = { month, writes: doc.stats.writes + 1 + (backup ? 1 : 0) + (todo.extraWrites ?? 0), ...(photos ? { photos } : {}) };
    const text = JSON.stringify(next);

    try {
      const { etag } = await deps.store.write(path, text, { ifMatch: res.etag, cacheMaxAge: CACHE_MAX_AGE });
      if (backup) {
        await deps.store
          .write(backupPath(key, next.version), text, { createOnly: true, cacheMaxAge: CACHE_MAX_AGE })
          .catch((err) => deps.log?.('backup failed', { version: next.version, err: String(err) }));
      }
      dropUnusedPhotos(deps, key, doc, next);
      if (next.findId && next.tree.name !== doc.tree.name) reindex(deps, next.findId, doc, next);
      if (todo.respond) return todo.respond(next, now, etag);
      return json(200, { snapshot: toSnapshot(next, now, deps), overwritten: todo.result.overwritten, rejected: todo.result.rejected }, { ETag: etag, 'Cache-Control': 'no-store' });
    } catch (err) {
      if (!(err instanceof PreconditionFailedError)) {
        deps.log?.('write failed', { err: String(err) });
        return unavailable();
      }
      deps.log?.('cas conflict', { attempt, readEtag: res.etag });
      if (attempt < LIMITS.casAttempts) {
        await sleep(LIMITS.casJitterMinMs + Math.random() * (LIMITS.casJitterMaxMs - LIMITS.casJitterMinMs));
      }
    }
  }
  return unavailable();
}

/**
 * After a rename: the search entry follows the tree's new name. Every other entry with the tree's
 * search id goes, as setTreeCode and setStarter do, so an entry left by a half-failed update is not
 * shown twice (code review 5). If the folder cannot be listed, the entry it expects is still removed.
 * Best effort, after the response, logged.
 */
function reindex(deps: Deps, findId: string, before: TreeDoc, after: TreeDoc) {
  const month = after.tree.createdAt.slice(0, 7);
  const old = entryPath(deps.secret, { findId, name: before.tree.name, month, startedBy: before.startedBy });
  const neu = entryPath(deps.secret, { findId, name: after.tree.name, month, startedBy: after.startedBy });
  if (old === neu) return;
  const work = (async () => {
    await deps.store.write(neu, '{}', { createOnly: true }).catch((err) => {
      if (!(err instanceof AlreadyExistsError)) throw err;
    });
    let stale = [old];
    try {
      stale = [...new Set([old, ...(await findEntries(deps, true)).filter((p) => p !== neu && parseEntry(p)?.findId === findId)])];
    } catch (err) {
      deps.log?.('find entry list failed', { err: String(err) });
    }
    await deps.store.delete(stale);
  })()
    .catch((err) => deps.log?.('find entry rename failed', { err: String(err) }))
    .finally(() => dropFindCache(deps));
  (deps.defer ?? afterResponse)(work);
}

/** Delete the files of photo ids that were in `before` and are in no one's record in `after`. Best effort, logged. */
function dropUnusedPhotos(deps: Deps, key: string, before: TreeDoc, after: TreeDoc) {
  if (!deps.files) return;
  const still = photoIds(after);
  const gone = [...photoIds(before)].filter((id) => !still.has(id));
  if (!gone.length) return;
  const dir = photoDir(deps.secret, key);
  const paths = gone.flatMap((id) => photoFiles(dir, id));
  const work = deps.files.delete(paths).catch((err) => deps.log?.('photo delete failed', { count: paths.length, err: String(err) }));
  (deps.defer ?? afterResponse)(work);
}

/** POST /api/trees/:key/edits {baseVersion, edits} -> 200 {snapshot, overwritten, rejected} | 423 | 404 | 400 | 503 */
export async function postEdits(req: Request, deps: Deps): Promise<Response> {
  if (req.method !== 'POST') return methodNotAllowed('POST');
  const bad = configured(deps);
  if (bad) return bad;
  const key = keyFrom(req);
  if (!verifyKey(deps.secret, key)) return notFound();
  const body = await readJson(req, LIMITS.maxBodyBytes);
  if (!body.ok) return body.response;
  const checked = checkEditsRequest(body.value);
  if (!checked.ok) return error(400, 'bad-request', checked.reason);

  return casSave(deps, key, checked.value.baseVersion ?? undefined, (doc, now, etag) => {
    if (doc.stats.writes >= LIMITS.monthlyWriteCap) {
      return { kind: 'answer', response: json(423, { error: 'read-only', message: 'This family tree is read-only until next month.', snapshot: toSnapshot(doc, now, deps) }) };
    }
    const result = applyEdits(doc, checked.value.edits, now.toISOString());
    if (!result.changed) {
      return { kind: 'answer', response: json(200, { snapshot: toSnapshot(doc, now, deps), overwritten: result.overwritten, rejected: result.rejected }, { ETag: etag, 'Cache-Control': 'no-store' }) };
    }
    return { kind: 'save', next: result.doc, result, counts: checked.value.counts };
  });
}

/** Reads a multipart body, refusing anything over `maxBytes` (photos-architecture.md section 2). */
async function readForm(req: Request, maxBytes: number): Promise<{ ok: true; form: FormData } | { ok: false; response: Response }> {
  const tooLarge = () => error(413, 'too-large', `The request is larger than ${maxBytes} bytes.`);
  const declared = Number(req.headers.get('content-length') ?? '0');
  if (declared > maxBytes) return { ok: false, response: tooLarge() };
  const type = req.headers.get('content-type') ?? '';
  if (!/^multipart\/form-data;/i.test(type)) return { ok: false, response: error(400, 'bad-request', 'Send the photo as multipart/form-data.') };
  const buf = await req.arrayBuffer();
  if (buf.byteLength > maxBytes) return { ok: false, response: tooLarge() };
  try {
    return { ok: true, form: (await new Response(buf, { headers: { 'content-type': type } }).formData()) as unknown as FormData };
  } catch {
    return { ok: false, response: error(400, 'bad-request', 'The photo upload could not be read.') };
  }
}

async function fileBytes(v: FormDataEntryValue | null): Promise<Uint8Array | null> {
  if (!v || typeof v === 'string') return null;
  return new Uint8Array(await v.arrayBuffer());
}

const notWebp = (what: string, reason: string) => error(415, 'bad-photo', `The ${what} file was refused: ${reason}.`);

/**
 * POST /api/trees/:key/photos (multipart: files `photo`, `thumb`; fields `person`, `id`, `hash`, `w`)
 * -> 200 {snapshot, overwritten, rejected} | 404 | 413 | 415 | 409 | 423 | 429 | 503.
 * One request puts both files and sets the person's photo, so every photo is counted exactly
 * (3 saves) and a photo reference can only enter the tree together with its files.
 */
export async function postPhoto(req: Request, deps: Deps): Promise<Response> {
  if (req.method !== 'POST') return methodNotAllowed('POST');
  const bad = configured(deps);
  if (bad) return bad;
  const key = keyFrom(req);
  if (!verifyKey(deps.secret, key)) return notFound();
  const files = deps.files;
  if (!files || !photoBaseOf(deps, key)) return error(503, 'photos-off', "Photos can't be added right now.");
  const body = await readForm(req, LIMITS.maxBodyBytes);
  if (!body.ok) return body.response;
  const form = body.form;
  const field = (name: string) => {
    const v = form.get(name);
    return typeof v === 'string' ? v : undefined;
  };
  const checked = checkPhotoFields({ person: field('person'), id: field('id'), hash: field('hash'), w: field('w') });
  if (!checked.ok) return error(400, 'bad-request', checked.reason);
  const { person, photo } = checked.value;

  const profile = await fileBytes(form.get('photo'));
  const thumb = await fileBytes(form.get('thumb'));
  if (!profile || !thumb) return error(400, 'bad-request', 'Both files, photo and thumb, are needed.');
  const p = readWebp(profile);
  if (!p.ok) return notWebp('photo', p.reason);
  if (profile.length > LIMITS.photoMaxBytes) return notWebp('photo', `it is larger than ${LIMITS.photoMaxBytes} bytes`);
  if (p.width !== p.height || p.width !== photo.w) return notWebp('photo', `it must be ${photo.w} × ${photo.w}`);
  const t = readWebp(thumb);
  if (!t.ok) return notWebp('thumb', t.reason);
  if (thumb.length > LIMITS.thumbMaxBytes) return notWebp('thumb', `it is larger than ${LIMITS.thumbMaxBytes} bytes`);
  if (t.width !== LIMITS.thumbSide || t.height !== LIMITS.thumbSide) return notWebp('thumb', `it must be ${LIMITS.thumbSide} × ${LIMITS.thumbSide}`);

  /** The checks before any file is put, run again on every attempt against the tree as read. */
  const refuse = (doc: TreeDoc, now: Date): Response | null => {
    if (doc.deleted[person] || !doc.people.some((x) => x.id === person)) return error(409, 'person-removed', 'This person was removed, so the photo was not saved.');
    if (doc.stats.writes + LIMITS.photoWrites > LIMITS.monthlyWriteCap) {
      return json(423, { error: 'read-only', message: 'This family tree is read-only until next month.', snapshot: toSnapshot(doc, now, deps) });
    }
    if ((doc.stats.photos ?? 0) >= LIMITS.monthlyPhotoCap) return error(429, 'photo-limit', "This month's photo limit is reached. Add more next month.");
    // A new photo for someone with none adds a file pair; replacing a photo does not.
    const has = !!(doc.people.find((x) => x.id === person)?.photo as PersonPhoto | undefined);
    if (!has && photoIds(doc).size >= LIMITS.maxPhotosPerTree) return error(429, 'photo-total-limit', "This family tree can't hold more photos.");
    return null;
  };
  const already = (doc: TreeDoc) => (doc.people.find((x) => x.id === person)?.photo as PersonPhoto | undefined)?.id === photo.id;

  const ok = (doc: TreeDoc, now: Date, etag: string) => json(200, { snapshot: toSnapshot(doc, now, deps), overwritten: [], rejected: [] }, { ETag: etag, 'Cache-Control': 'no-store' });

  // One upload at a time per tree on this instance: parallel uploads from one phone or many would
  // otherwise all put files and then fight over the save. Instances can still race; the counting
  // and clean-up below cover that.
  return oneAtATime(deps.uploads ?? uploadsInFlight, key, async () => {
    // A fresh read first: no file is put for a person who is gone or a tree that is read only.
    let first: ReadResult | null;
    try {
      first = await deps.store.read(treePath(key), { fresh: true });
    } catch (err) {
      deps.log?.('fresh read failed', { err: String(err) });
      return unavailable();
    }
    if (!first) return notFound();
    if (first.status !== 200) return unavailable();
    const doc0 = parseDoc(first.body);
    if (!doc0) return unreadable();
    const now0 = (deps.now ?? (() => new Date()))();
    if (doc0.stats.month !== monthOf(now0)) doc0.stats = { month: monthOf(now0), writes: 0 };
    // A retry after a lost reply: the person already has this photo; nothing is put or saved.
    // If another phone set a different photo in between, the retry is a new save and wins (last save
    // wins, as for edits): the phone that retries is the one that most recently chose a photo.
    if (already(doc0)) return ok(doc0, now0, first.etag);
    const no = refuse(doc0, now0);
    if (no) return no;

    const dir = photoDir(deps.secret, key);
    const paths = photoFiles(dir, photo.id);
    const [profilePath, thumbPath] = paths;
    try {
      // Never overwritten: "already exists" is success, so a retry is safe.
      await Promise.all([
        files.putFile(profilePath, profile, { contentType: 'image/webp', cacheMaxAge: LIMITS.photoCacheSeconds }),
        files.putFile(thumbPath, thumb, { contentType: 'image/webp', cacheMaxAge: LIMITS.photoCacheSeconds }),
      ]);
    } catch (err) {
      dropIfUnused(deps, key, photo.id, paths);
      if (err instanceof PhotosOffError) {
        deps.log?.('photos off', { reason: err.message });
        return error(503, 'photos-off', "Photos can't be added right now.");
      }
      deps.log?.('photo put failed', { err: String(err) });
      return unavailable();
    }

    // From here the two puts have happened, so every save counts them: the photo's own save (3
    // writes), or, when the photo is refused now, a save of the counts alone (the puts and that save).
    const res = await casSave(
      deps,
      key,
      undefined,
      (doc, now) => {
        const set = already(doc) || refuse(doc, now) ? null : setPhoto(doc, person, photo, now.toISOString());
        if (set) return { kind: 'save', next: set.doc, result: { overwritten: [], rejected: [] }, extraWrites: LIMITS.photoWrites - 1, photos: 1 };
        return {
          kind: 'save',
          next: structuredClone(doc),
          result: { overwritten: [], rejected: [] },
          extraWrites: LIMITS.photoWrites - 1,
          respond: (saved, at, etag) => (already(saved) ? ok(saved, at, etag) : (refuse(saved, at) ?? error(409, 'person-removed', 'This person was removed, so the photo was not saved.'))),
        };
      },
      first,
    );
    if (res.status === 503) {
      // The photo's save lost every try (many saves at once). The puts still happened: record them
      // with a save of the counts alone, which has its own tries; the answer stays 503.
      const counted = await casSave(deps, key, undefined, (doc) => ({ kind: 'save', next: structuredClone(doc), result: { overwritten: [], rejected: [] }, extraWrites: paths.length }));
      if (counted.status !== 200) deps.log?.('photo puts not counted', { puts: paths.length });
    }
    // Refused or not saved: this request's files are deleted, unless a person uses the id by now.
    if (res.status !== 200) dropIfUnused(deps, key, photo.id, paths);
    return res;
  });
}

const uploadsInFlight = new Map<string, Promise<unknown>>();
/** Runs `work` after any earlier work for the same tree on this instance has finished. */
async function oneAtATime<T>(inFlight: Map<string, Promise<unknown>>, key: string, work: () => Promise<T>): Promise<T> {
  const before = inFlight.get(key) ?? Promise.resolve();
  const mine = before.then(work, work);
  const settled = mine.then(
    () => undefined,
    () => undefined,
  );
  inFlight.set(key, settled);
  try {
    return await mine;
  } finally {
    if (inFlight.get(key) === settled) inFlight.delete(key);
  }
}

/** After the response: delete a photo's files if, on a fresh read, no person uses the id. Best effort, logged. */
function dropIfUnused(deps: Deps, key: string, id: string, paths: string[]) {
  if (!deps.files) return;
  const files = deps.files;
  const work = (async () => {
    const res = await deps.store.read(treePath(key), { fresh: true });
    const doc = res?.status === 200 ? parseDoc(res.body) : null;
    if (res && !doc) return; // Could not tell: keep the files (the orphan sweep is on production-readiness.md).
    if (doc && photoIds(doc).has(id)) return;
    await files.delete(paths);
  })().catch((err) => deps.log?.('photo delete failed', { count: paths.length, err: String(err) }));
  (deps.defer ?? afterResponse)(work);
}

/**
 * POST /api/trees/:key/code {code} with `Authorization: Bearer <adminToken>` (owner only; no screen):
 * gives a tree a family code, as create does: the code and a search id in the tree file, the search
 * entry and the search id -> key file, so rename, join and delete work on it. A tree that already has
 * a code keeps its search id and gets the new code; its search entry is written for its current name
 * and any other entry for it is removed. Not counted toward MAX_TREES.
 * -> 200 {snapshot} | 400 bad-code | weak-code | name-not-searchable | 403 forbidden | 404 | 503
 */
export async function setTreeCode(req: Request, deps: Deps): Promise<Response> {
  if (req.method !== 'POST') return methodNotAllowed('POST');
  const bad = configured(deps);
  if (bad) return bad;
  const key = keyFrom(req);
  if (!verifyKey(deps.secret, key)) return notFound();
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!verifyAdminToken(deps.secret, key, token)) return error(403, 'forbidden', 'Not allowed.');
  const body = await readJson(req, LIMITS.joinBodyBytes);
  if (!body.ok) return body.response;
  const code = cleanCode((body.value as { code?: unknown } | null)?.code);
  if (!code) return error(400, 'bad-code', 'The family code must be 5 numbers.');
  if (weakCode(code)) return error(400, 'weak-code', 'Pick numbers that are harder to guess.');

  let saved: TreeDoc | null = null;
  const res = await casSave(deps, key, undefined, (doc) => {
    if (normaliseName(doc.tree.name).length < LIMITS.findMinLetters) return { kind: 'answer', response: error(400, 'name-not-searchable', 'This family name is too short to be found by search.') };
    const next = structuredClone(doc);
    next.code = code;
    next.findId = doc.findId ?? mintFindId();
    return { kind: 'save', next, result: { overwritten: [], rejected: [] }, respond: (s, now, etag) => ((saved = s), json(200, { snapshot: toSnapshot(s, now, deps) }, { ETag: etag, 'Cache-Control': 'no-store' })) };
  });
  const doc = saved as TreeDoc | null;
  if (res.status !== 200 || !doc?.findId) return res;
  const findId = doc.findId;
  const entry = entryPath(deps.secret, { findId, name: doc.tree.name, month: doc.tree.createdAt.slice(0, 7), startedBy: doc.startedBy });
  const createOnly = (path: string, text: string) =>
    deps.store.write(path, text, { createOnly: true }).catch((err) => {
      if (!(err instanceof AlreadyExistsError)) throw err;
    });
  try {
    await createOnly(findIdPath(deps.secret, findId), JSON.stringify({ key }));
    await createOnly(entry, '{}');
    // No count mark is written here (it would count toward MAX_TREES); a tree made before marks keeps none.
    const stale = (await findEntries(deps, true)).filter((p) => p !== entry && parseEntry(p)?.findId === findId);
    if (stale.length) await deps.store.delete(stale);
  } catch (err) {
    deps.log?.('set code search files failed', { err: String(err) });
    return error(503, 'busy', 'The code was saved but search could not be updated. Try again.', { 'Retry-After': '2' });
  } finally {
    dropFindCache(deps);
  }
  deps.log?.('family code set', { tree: findId });
  return res;
}

/**
 * POST /api/trees/:key/starter {starter: {name, phone}} with `Authorization: Bearer <adminToken>`
 * (owner only; no screen; owner decision D3): gives a tree made before starters its starter, or
 * corrects one. The keeper file first (sealed, as at create), then `startedBy` in the tree file, then
 * the search entry when the tree is findable. Only `startedBy` changes in the tree: never people or
 * families. Idempotent: the same starter again rewrites only the keeper file (always rewritten, never
 * compared against a possibly cached read); the tree and search are left as they are. The number is
 * in no answer and no log. Works on any tree, with a code or not (trees made before codes, D3).
 * -> 200 {snapshot} | 400 bad-request | bad-starter-name | bad-phone | 403 forbidden | 404 | 503
 */
export async function setStarter(req: Request, deps: Deps): Promise<Response> {
  if (req.method !== 'POST') return methodNotAllowed('POST');
  const bad = configured(deps);
  if (bad) return bad;
  const key = keyFrom(req);
  if (!verifyKey(deps.secret, key)) return notFound();
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!verifyAdminToken(deps.secret, key, token)) return error(403, 'forbidden', 'Not allowed.');
  const body = await readJson(req, LIMITS.joinBodyBytes);
  if (!body.ok) return body.response;
  const checked = checkStarter((body.value as { starter?: unknown } | null)?.starter);
  if (!checked.ok) return error(400, checked.error, checked.message);
  const { name, phone } = checked.value;

  let initial: ReadResult | null;
  try {
    initial = await deps.store.read(treePath(key), { fresh: true });
  } catch (err) {
    deps.log?.('read failed', { err: String(err) });
    return unavailable();
  }
  if (!initial) return notFound();
  if (initial.status !== 200) return unavailable();

  // Always rewritten, never compared: a read of a public path can be a stale cached copy (code review 3).
  // Nothing confirms numbers in the beta, so the mark is always false.
  try {
    const record = { fullName: name, phone, phoneConfirmed: false, createdAt: (deps.now ?? (() => new Date()))().toISOString() };
    await deps.store.write(keeperPath(deps.secret, key), sealKeeper(deps.secret, key, record), { cacheMaxAge: KEEPER_CACHE_MAX_AGE });
  } catch (err) {
    deps.log?.('keeper write failed', { err: String(err) });
    return unavailable();
  }

  let saved: TreeDoc | null = null;
  const answer = (doc: TreeDoc, now: Date, etag: string) => ((saved = doc), json(200, { snapshot: toSnapshot(doc, now, deps) }, { ETag: etag, 'Cache-Control': 'no-store' }));
  const res = await casSave(
    deps,
    key,
    undefined,
    (doc, now, etag) => {
      if (doc.startedBy === name) return { kind: 'answer', response: answer(doc, now, etag) };
      const next = structuredClone(doc);
      next.startedBy = name;
      return { kind: 'save', next, result: { overwritten: [], rejected: [] }, respond: answer };
    },
    initial,
  );
  const doc = saved as TreeDoc | null;
  if (res.status !== 200 || !doc) return res;
  if (doc.findId) {
    const findId = doc.findId;
    const entry = entryPath(deps.secret, { findId, name: doc.tree.name, month: doc.tree.createdAt.slice(0, 7), startedBy: doc.startedBy });
    try {
      const mine = (await findEntries(deps, true)).filter((p) => parseEntry(p)?.findId === findId);
      if (!mine.includes(entry)) {
        await deps.store.write(entry, '{}', { createOnly: true }).catch((err) => {
          if (!(err instanceof AlreadyExistsError)) throw err;
        });
      }
      const stale = mine.filter((p) => p !== entry);
      if (stale.length) await deps.store.delete(stale);
    } catch (err) {
      deps.log?.('starter search entry failed', { err: String(err) });
      return error(503, 'busy', 'The starter was saved but search could not be updated. Try again.', { 'Retry-After': '2' });
    } finally {
      dropFindCache(deps);
    }
  }
  deps.log?.('starter set', { findable: !!doc.findId });
  return res;
}

/**
 * DELETE /api/trees/:key with `Authorization: Bearer <adminToken>` (from the create response).
 * Removes the tree, its backups and its photo files. Internal clean-up only; the app never calls it.
 */
export async function deleteTree(req: Request, deps: Deps): Promise<Response> {
  if (req.method !== 'DELETE') return methodNotAllowed('DELETE');
  const bad = configured(deps);
  if (bad) return bad;
  const key = keyFrom(req);
  if (!verifyKey(deps.secret, key)) return notFound();
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!verifyAdminToken(deps.secret, key, token)) return error(403, 'forbidden', 'Not allowed.');
  // The version only tells us which backups exist; delete the tree even if it cannot be read.
  const res = await deps.store.read(treePath(key), { fresh: true }).catch(() => undefined);
  if (res === null) return notFound();
  const doc = res?.status === 200 ? parseDoc(res.body) : null;
  // The photo folder first: one list() per tree delete finds files that were put but never linked
  // too (photos-architecture.md section 3). If it fails, the tree stays, so the delete can be run
  // again; the folder's name comes from the key, which would be gone with the tree.
  let photos = 0;
  if (deps.files) {
    try {
      const found = await deps.files.list(photoFolder(photoDir(deps.secret, key)));
      if (found.length) await deps.files.delete(found);
      photos = found.length;
    } catch (err) {
      deps.log?.('photo folder delete failed', { err: String(err) });
      return error(503, 'photos-not-deleted', "The photos couldn't be deleted, so the tree was kept. Try again.", { 'Retry-After': '2' });
    }
  }
  // Then search: the entry (whatever name it was filed under), the search id file and the wrong-try
  // counts. Also before the tree, for the same reason: their names come from the tree.
  // The tree's mark also says its search id, for a tree that cannot be read any more.
  const mark = treeMarkPath(deps.secret, key);
  let findId = doc?.findId;
  if (!doc) {
    const m = await deps.store.read(mark, { fresh: true }).catch(() => null);
    try {
      if (m?.status === 200) findId = (JSON.parse(m.body) as { findId?: string }).findId;
    } catch {
      // no search id: nothing more to clean
    }
  }
  {
    try {
      const entries = findId ? (await findEntries(deps, true)).filter((p) => parseEntry(p)?.findId === findId) : [];
      const guard = findId ? await listFiles(deps, guardFolder(deps.secret, key)) : [];
      // The keeper file too (its name comes from the key); a tree with no starter has none, which is fine.
      await deps.store.delete([...entries, ...(findId ? [findIdPath(deps.secret, findId)] : []), ...guard, mark, keeperPath(deps.secret, key)]);
    } catch (err) {
      deps.log?.('find entry delete failed', { err: String(err) });
      return error(503, 'search-not-deleted', "The search entry couldn't be deleted, so the tree was kept. Try again.", { 'Retry-After': '2' });
    } finally {
      dropFindCache(deps);
    }
  }
  const paths = [treePath(key)];
  for (let v = LIMITS.backupEvery; doc && v <= doc.version; v += LIMITS.backupEvery) paths.push(backupPath(key, v));
  await deps.store.delete(paths);
  return json(200, { deleted: paths.length, photos }, { 'Cache-Control': 'no-store' });
}
