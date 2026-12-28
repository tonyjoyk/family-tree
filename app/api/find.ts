import { depsFromEnv } from './_lib/env';
import { findTrees } from './_lib/findJoin';

/** GET /api/find?q=<family name>: findable trees by name, never a key or a code. */
export function GET(req: Request): Promise<Response> {
  return findTrees(req, depsFromEnv());
}
