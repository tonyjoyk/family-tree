import { ingest, privateStorageFromEnv } from './_lib/metrics';

/**
 * POST /api/m: usage counts from the phone (success-metrics.md section 7, note 1). Fixed event names
 * and counts only; refused otherwise. Stored in the private backup bucket. Answers 204.
 */
export function POST(req: Request): Promise<Response> {
  return ingest(req, { storage: privateStorageFromEnv(process.env), secret: process.env.TREE_KEY_SECRET ?? '' });
}
