import { depsFromEnv } from './_lib/env';
import { postPhoto } from './_lib/service';

/** POST /api/trees/:key/photos (rewritten to /api/photos?key=:key). */
export function POST(req: Request): Promise<Response> {
  return postPhoto(req, depsFromEnv());
}
