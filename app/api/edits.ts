import { depsFromEnv } from './_lib/env';
import { postEdits } from './_lib/service';

/** POST /api/trees/:key/edits (rewritten to /api/edits?key=:key). */
export function POST(req: Request): Promise<Response> {
  return postEdits(req, depsFromEnv());
}
