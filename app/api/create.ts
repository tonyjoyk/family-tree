import { depsFromEnv } from './_lib/env';
import { createTree } from './_lib/service';

/** POST /api/trees (rewritten to /api/create). */
export function POST(req: Request): Promise<Response> {
  return createTree(req, depsFromEnv());
}
