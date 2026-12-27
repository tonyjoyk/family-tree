import { randomUUID } from 'node:crypto';
import { applyEdits } from './applyEdits';
import { empty, error, json, keyFrom, methodNotAllowed, readJson } from './http';
import { adminToken, mintKey, verifyAdminToken, verifyKey } from './keys';
import { LIMITS } from './limits';
import { AlreadyExistsError, backupPath, PreconditionFailedError, treePath, type TreeStore } from './store';
import type { ChangeCounts, Snapshot, TreeDoc } from './types';
import type { CountsReport } from './validate';
import { checkCreateRequest, checkEditsRequest } from './validate';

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
}

const CACHE_MAX_AGE = 60;
const monthOf = (d: Date) => d.toISOString().slice(0, 7);
const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function toSnapshot(doc: TreeDoc, now: Date): Snapshot {
  return {
    tree: doc.tree,
    version: doc.version,
    families: doc.families,
    people: doc.people,
    readOnly: isReadOnly(doc, now),
  };
}

function isReadOnly(doc: TreeDoc, now: Date): boolean {
  return doc.stats.month === monthOf(now) && doc.stats.writes >= LIMITS.monthlyWriteCap;
}

function parseDoc(body: string): TreeDoc | null {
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

const notFound = () => error(404, 'not-found', "We couldn't find this family tree.");
const unreadable = () => error(500, 'unreadable', 'This family tree could not be read. Nothing was changed.');
const unavailable = () => error(503, 'busy', 'Storage is busy. Try again in a moment.', { 'Retry-After': '2' });

function configured(deps: Deps): Response | null {
  return deps.secret && deps.secret.length >= 16 ? null : error(500, 'not-configured', 'TREE_KEY_SECRET is not set on the server.');
}

/** POST /api/trees {name, familyName} -> 201 {key, snapshot, adminToken} */
export async function createTree(req: Request, deps: Deps): Promise<Response> {
  if (req.method !== 'POST') return methodNotAllowed('POST');
  const bad = configured(deps);
  if (bad) return bad;
  if (!deps.allowCreate) return error(403, 'create-disabled', 'New family trees cannot be started right now. Ask your family for the link.');
  const body = await readJson(req, LIMITS.maxBodyBytes);
  if (!body.ok) return body.response;
  const checked = checkCreateRequest(body.value);
  if (!checked.ok) return error(400, 'bad-request', checked.reason);

  const now = (deps.now ?? (() => new Date()))();
  const ts = now.toISOString();
  const key = mintKey(deps.secret);
  const doc: TreeDoc = {
    schemaVersion: 1,
    tree: { key, name: checked.value.name, createdAt: ts },
    version: 1,
    families: [{ id: randomUUID(), name: checked.value.familyName, updatedAt: ts }],
    people: [],
    deleted: {},
    stats: { month: monthOf(now), writes: 1 },
  };
  try {
    const { etag } = await deps.store.write(treePath(key), JSON.stringify(doc), { createOnly: true, cacheMaxAge: CACHE_MAX_AGE });
    return json(201, { key, snapshot: toSnapshot(doc, now), adminToken: adminToken(deps.secret, key) }, { ETag: etag, 'Cache-Control': 'no-store' });
  } catch (err) {
    if (err instanceof AlreadyExistsError) return unavailable();
    deps.log?.('create failed', { err: String(err) });
    return unavailable();
  }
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
  return json(200, toSnapshot(doc, (deps.now ?? (() => new Date()))()), { ETag: res.etag });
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

  const sleep = deps.sleep ?? defaultSleep;
  const path = treePath(key);
  for (let attempt = 1; attempt <= LIMITS.casAttempts; attempt++) {
    const now = (deps.now ?? (() => new Date()))();
    let res;
    try {
      res = await deps.store.read(path, { fresh: true, versionHint: checked.value.baseVersion ?? undefined });
    } catch (err) {
      deps.log?.('fresh read failed', { err: String(err) });
      return unavailable();
    }
    if (!res) return notFound();
    if (res.status !== 200) return unavailable();
    const doc = parseDoc(res.body);
    if (!doc) return unreadable(); // Never write over a tree we could not parse.

    const month = monthOf(now);
    if (doc.stats.month !== month) doc.stats = { month, writes: 0 };
    if (doc.stats.writes >= LIMITS.monthlyWriteCap) {
      return json(423, { error: 'read-only', message: 'This family tree is read-only until next month.', snapshot: toSnapshot(doc, now) });
    }

    const result = applyEdits(doc, checked.value.edits, now.toISOString());
    if (!result.changed) {
      return json(200, { snapshot: toSnapshot(doc, now), overwritten: result.overwritten, rejected: result.rejected }, { ETag: res.etag, 'Cache-Control': 'no-store' });
    }
    const next = result.doc;
    next.version = doc.version + 1;
    addCounts(next, month, checked.value.counts);
    const backup = next.version % LIMITS.backupEvery === 0;
    next.stats = { month, writes: doc.stats.writes + 1 + (backup ? 1 : 0) };
    const text = JSON.stringify(next);

    try {
      const { etag } = await deps.store.write(path, text, { ifMatch: res.etag, cacheMaxAge: CACHE_MAX_AGE });
      if (backup) {
        await deps.store
          .write(backupPath(key, next.version), text, { createOnly: true, cacheMaxAge: CACHE_MAX_AGE })
          .catch((err) => deps.log?.('backup failed', { version: next.version, err: String(err) }));
      }
      return json(200, { snapshot: toSnapshot(next, now), overwritten: result.overwritten, rejected: result.rejected }, { ETag: etag, 'Cache-Control': 'no-store' });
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
 * DELETE /api/trees/:key with `Authorization: Bearer <adminToken>` (from the create response).
 * Removes the tree and its backups. Internal clean-up only; the app never calls it.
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
  const paths = [treePath(key)];
  for (let v = LIMITS.backupEvery; doc && v <= doc.version; v += LIMITS.backupEvery) paths.push(backupPath(key, v));
  await deps.store.delete(paths);
  return json(200, { deleted: paths.length }, { 'Cache-Control': 'no-store' });
}
