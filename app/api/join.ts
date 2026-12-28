import { depsFromEnv } from './_lib/env';
import { joinTree } from './_lib/findJoin';

/** POST /api/join {id, code}: the tree key for the right family code. */
export function POST(req: Request): Promise<Response> {
  return joinTree(req, depsFromEnv());
}
