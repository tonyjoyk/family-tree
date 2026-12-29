import { depsFromEnv } from './_lib/env';
import { methodNotAllowed } from './_lib/http';
import { deleteTree, getStats, getTree, setStarter, setTreeCode } from './_lib/service';

/** The owner's code call, however the URL arrives: the rewrite's `op=code`, or the path itself ending in /code. */
function isCodeCall(req: Request): boolean {
  const u = new URL(req.url);
  return u.searchParams.get('op') === 'code' || /\/code\/?$/.test(u.pathname);
}

/** The owner's starter call (sharing v3, story 5): the rewrite's `op=starter`, or the path ending in /starter. */
function isStarterCall(req: Request): boolean {
  const u = new URL(req.url);
  return u.searchParams.get('op') === 'starter' || /\/starter\/?$/.test(u.pathname);
}

/** GET /api/trees/:key (rewritten to /api/tree?key=:key). */
export function GET(req: Request): Promise<Response> {
  if (isCodeCall(req) || isStarterCall(req)) return Promise.resolve(methodNotAllowed('POST'));
  // `?stats=1` with the admin token: counts of kinds of change, no names (search-first plan).
  if (new URL(req.url).searchParams.get('stats') === '1') return getStats(req, depsFromEnv());
  return getTree(req, depsFromEnv());
}

/** POST /api/trees/:key/code (rewritten to /api/tree?key=:key&op=code): the owner gives the tree a family code. */
export function POST(req: Request): Promise<Response> {
  if (isCodeCall(req)) return setTreeCode(req, depsFromEnv());
  // POST /api/trees/:key/starter (rewritten to /api/tree?key=:key&op=starter): the owner sets a tree's starter.
  if (isStarterCall(req)) return setStarter(req, depsFromEnv());
  return Promise.resolve(methodNotAllowed('GET'));
}

/** DELETE /api/trees/:key, internal clean-up with the per-tree admin token. */
export function DELETE(req: Request): Promise<Response> {
  // Never the whole tree from the code address (frontend review 2).
  if (isCodeCall(req) || isStarterCall(req)) return Promise.resolve(methodNotAllowed('POST'));
  return deleteTree(req, depsFromEnv());
}
