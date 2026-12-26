import { depsFromEnv } from './_lib/env';
import { deleteTree, getTree } from './_lib/service';

/** GET /api/trees/:key (rewritten to /api/tree?key=:key). */
export function GET(req: Request): Promise<Response> {
  return getTree(req, depsFromEnv());
}

/** DELETE /api/trees/:key, internal clean-up with the per-tree admin token. */
export function DELETE(req: Request): Promise<Response> {
  return deleteTree(req, depsFromEnv());
}
