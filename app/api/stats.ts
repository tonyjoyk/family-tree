import { privateStorageFromEnv } from './_lib/metrics';
import { statsRequest } from './_lib/stats';

/**
 * GET /api/stats?weeks=12: the owner's numbers, for /admin. Needs `Authorization: Bearer
 * <STATS_SECRET>` (32 characters or more); 401 otherwise. Never cached.
 */
export function GET(req: Request): Promise<Response> {
  return statsRequest(req, process.env, privateStorageFromEnv(process.env));
}
