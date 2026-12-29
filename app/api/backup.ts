import { backupRequest } from './_lib/backup';

const log = (msg: string, extra?: Record<string, unknown>) => console.log(JSON.stringify({ msg, ...extra }));

/**
 * GET /api/backup: the daily backup of every tree (_lib/backup.ts). Called by the Vercel cron in
 * vercel.json with `Authorization: Bearer <CRON_SECRET>`; anything else answers 401.
 */
export function GET(req: Request): Promise<Response> {
  return backupRequest(req, process.env, undefined, { log });
}
