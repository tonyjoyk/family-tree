# Code review: daily backup cron (commit f4f2492)

Reviewed 29 Dec 2026. Files: `app/api/_lib/backup.ts`, `app/api/backup.ts`, `app/api/__tests__/backup.test.ts`, `app/vercel.json`, `WAYS-OF-WORKING.md`.
Checks run: `npx vitest run` passed (58 files, 1407 tests); `tsc --noEmit` passed for both the root and `api` projects. Production and Supabase were not called.

**Verdict:** safe to ship. Nothing can write to or delete from the live bucket, and nothing is made public. Two small fixes are worth doing before the backups are relied on: findings 1 and 2. Everything else can follow later.

## Findings, most severe first

### 1. Medium: failed runs report success, and retention can delete the last good backups. Fix before relying on backups.
- `backup.ts:185-202` deletes folders older than 30 days on every run, whether or not recent runs were good. `backup.ts:285` answers 200 even when `complete` is false or every tree failed.
- **How it fails:** the live reads start failing (for example 403 after a key rotation, or a 5xx) but the root list still works. Every tree is then counted as failed, each day's folder holds only a manifest, and the cron still shows 200. Nobody notices. After 31 days, retention has deleted the last folder that had real data, so no usable backup is left.
- **Fix:**
  - Only delete old folders when today's run is `complete`, or when at least N (say 7) newer folders have a complete manifest.
  - Never delete the newest complete folder.
  - Answer 500 (keeping the counts-only body) when `!complete`, so the failure shows in Vercel's cron log.

### 2. Medium: Supabase calls have no timeout, so the 40 s budget doesn't hold. Should fix (small).
- `backup.ts:308, 321, 328, 338, 355, 364`: the `fetch` calls have no `AbortSignal`. `late()` is only checked between trees. A single stalled request (undici waits up to about 300 s for headers) runs past `maxDuration` 60.
- **How it fails:** Vercel kills the function, so no manifest is written. `nextIndex` is lost, and nothing is logged except a timeout.
- **Fix:** pass `signal: AbortSignal.timeout(10_000)` on every call in `supabaseBackupStorage`. Also move `ensurePrivateBucket` and the first listings inside the budget.

### 3. Low: the list paging assumes the server honours `limit: 1000`.
- At `backup.ts:316`, paging stops when a page holds fewer than 1000 items. If Supabase ever capped the page size lower (for example to its default of 100), paging would stop after the first page.
- **How it fails:** the run would silently skip trees and keepers past the cap, yet still report `complete: true`, because `live` is counted from the same short list.
- **Fix:** stop only on an empty page, or advance `offset` by `items.length` and stop at 0. Optionally cross-check the tree count against `tree-marks/`.
- Not urgent: I know of no such cap, the beta has few trees, and the store's own `list()` makes the same assumption.

### 4. Low: when the run hits its budget during keepers, the later keepers never get copied.
- `backup.ts:163-165` sets `nextIndex = 0`, and keepers always start from the first one in sorted order.
- **How it fails:** if trees use up most of the budget, the keepers at the end of the list are never copied.
- **Fix:** record a separate `keeperNext` index, or start keepers at a rotating offset.
- Unlikely: Supabase is in us-east-1, the same region as Vercel's iad1, so each call takes a few ms and a 50-tree run should take seconds.

### 5. Low: some live data is not backed up. Document it now; decide later.
- `find/`, `find-ids/`, `tree-marks/` and `guard/` are not copied.
- **Impact:** a single-tree restore, as the doc describes, is fine. After losing the whole bucket, trees still open by their key link, but they are not findable by name and the tree-count marks are reset.
- **Fix:** add a line to the WAYS-OF-WORKING section listing what is not backed up, or copy `find/` and `find-ids/` too (both are small).

### 6. Low: "private" bucket still depends on Supabase's access rules. Pre-live check (5 minutes, in the dashboard).
- `ensurePrivateBucket` (`backup.ts:335-349`) does the right thing: it creates the bucket with `public: false`, refuses a bucket that is public or of unknown status, and is checked on every run.
- A private bucket only blocks `/object/public/...`. If any `storage.objects` access rule grants `anon` or `authenticated` read without filtering on `bucket_id`, the backups can be read with the public anon key.
- **Fix:** in Supabase Storage → Policies, confirm no rule covers all buckets.

### 7. Low: tests miss the parts that matter most.
The current tests pass, but nothing checks the real Supabase adapter end to end. Tests to add:
- **End-to-end on the real adapter:** run `runBackup` on the real `supabaseBackupStorage` with a fetch that records every call. Assert that every POST, PUT or DELETE to `/object/...` goes to `/object/veedu-backups/`, and that the only calls touching `veedu` are `GET /object/authenticated/veedu/...` and `POST /object/list/veedu`. This is the strongest guard for "live is read-only", and today only the fake is tested.
- **`deleteBackup` URL:** it is never tested.
- **List paging past 1000 items:** never tested.
- **Bucket-name guard:** only `BACKUP_BUCKET: 'veedu'` is tested. Add `' veedu '`, `''`, `'Veedu'`, `'a'`, and a custom `SUPABASE_BUCKET` that equals `BACKUP_BUCKET`.
- **Retention:** cap of 5 folders per run, and no deletion when today's run is incomplete (after finding 1 is fixed).
- **Keepers:** the starvation case in finding 4.

## Checked and sound

### 1. Live bucket is never written or deleted
- The only calls to the live bucket are `listLive` (`POST /object/list/veedu`, which only reads) and `readLive` (`GET /object/authenticated/veedu/...`).
- `writeBackup` and `deleteBackup` are hard-wired to `backupBucket`.
- Retention deletes only files listed under root folders that match `YYYY-MM-DD`, in the backup bucket. An impossible date such as `2026-13-45` gives NaN and is kept.
- The bucket guard has two layers:
  - `backup.ts:281-282`: the backup bucket name is trimmed, an empty value falls back to `veedu-backups`, a strict lowercase pattern is required, and the name must not equal `cfg.bucket`.
  - `backup.ts:299`: the adapter throws if given the live bucket.
- A mistyped `BACKUP_BUCKET` only creates a new private bucket.
- Paths are built from single listed segments and encoded per segment, so they cannot escape into another bucket.

### 2. Nothing becomes public
- The manifest holds counts only.
- `clean()` masks any run of 12 or more key-like characters and cuts messages to 80 characters.
- Logs hold counts only.
- Every non-401 body is sent only after the request passes the secret check.

### 3. Auth
- `cronAuthorized` hashes both sides with SHA-256 and compares them with `timingSafeEqual`, so the check is constant time and works for any length.
- It refuses when `CRON_SECRET` is unset, empty or shorter than 16 characters after trimming.
- An unauthenticated request touches no storage and gets a plain `401 Not allowed`.
- Only `GET` is exported.

### 4. Latest version file
- The store writes `trees/<key>/s/<seq>.json` with seq equal to the tree's version (`blobStore.ts:14-15, 130`).
- Each version file is written once and never changed, and Supabase always uses this layout (`env.ts:32`).
- Pruning only removes versions 21 to 40 behind the latest, so the highest listed seq always exists.
- If a new version lands while the run is going, the backup gets the previous one, which is still a correct snapshot.
- A tree deleted mid-run is counted as failed.
- Taking `Math.max` over all the listed numbers is correct even though Supabase sorts names as text.

### 5. Vercel config
- **Function time limit:** `@vercel/fs-detectors` 7.17.1 `getFunction` uses `Object.keys(functions).find(...)`, so the first matching pattern wins. Because `"api/backup.ts"` is listed before `"api/*.ts"`, it gets `maxDuration: 60`, which Hobby allows.
- **Cron:** `30 21 * * *` is valid on Hobby (once a day). Hobby only guarantees the hour, so it fires between 21:00 and 21:59 UTC, which is 02:30 to 03:29 in India.
- **Existing config:** the diff only adds `functions["api/backup.ts"]` and `crons`. Every rewrite and header is unchanged, and `/((?!api/).*)` does not catch `/api/backup`.

### 6. Time budget
Supabase (us-east-1) and Vercel (iad1) are in the same region, so a run makes about 3 calls per tree plus 2 per keeper and should finish well inside 40 s at beta scale. This holds once finding 2 is fixed.

## Not a code issue
- **Storage quota:** at about 200 KB per tree × 50 trees × 31 days, backups need about 300 MB of the 1 GB free Supabase plan. Watch `bytesCopied`.
- **Restore doc:** steps 3 and 4 are correct for the versioned layout.
