import { depsFromEnv } from './_lib/env';
import { deleteTree, getStats, getTree } from './_lib/service';

/** GET /api/trees/:key (rewritten to /api/tree?key=:key). */
export function GET(req: Request): Promise<Response> {
  // `?stats=1` with the admin token: counts of kinds of change, no names (search-first plan).
  if (new URL(req.url).searchParams.get('stats') === '1') return getStats(req, depsFromEnv());
  return getTree(req, depsFromEnv());
}

/** DELETE /api/trees/:key, internal clean-up with the per-tree admin token. */
export function DELETE(req: Request): Promise<Response> {
  return deleteTree(req, depsFromEnv());
}
