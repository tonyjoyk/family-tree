# Code review: usage counting (commit 104031c)

29 Dec 2026. Read-only review against `success-metrics.md`, `metrics-dashboard-audit.md` and `design/veedu/PRIVACY-NOTE.md`. Checks run: `npx vitest run` passed (61 files, 1,476 tests), `tsc --noEmit` passed, and `tsc -p api --noEmit` passed. E2E suites 38 and 39 were not run. Nothing was edited or committed.

**Verdict:** The privacy line is true: no names, typed text, person ids, keys, codes, phone numbers, IP addresses or browser details reach the event files or stats. Two changes are needed before live (1 and 2); a third is cheap and worth doing now (3a). The rest can wait until the visual dashboard is built.

## Findings, most severe first

### 1. High, fix before live: raw event files keep the time of day and link a visit to a tree
- **Where:** `app/src/beta/metrics.ts:172-178` puts the first `opened` tree in the same body as `c` and `phone`. `app/api/_lib/metrics.ts:230` writes one file per call. `app/api/_lib/rollup.ts:241` keeps the files for 14 days.
- **Failure:** Supabase Storage stamps every object with `created_at` and `updated_at`, to the millisecond. A raw file such as `{ c: { join_wrongcode: 3, who_notnow: 1 }, phone: { back: false }, tree: "Ab3…" }` is therefore a record of one visit: this tree, these steps, this time. Further trees from the same flush land in separate files within milliseconds of each other, so they link back to that visit.
- **Why it matters:** The spec says "daily totals only" (`success-metrics.md:80`) and lists "time of day" as never kept (`:88`). The commit message also says "no … time of day". The privacy line itself still holds. The risk is joining these files with Vercel's request logs (IP and time) to tie an address to a tree.
- **Fix (small):**
  - On the phone, always send `opened` in its own body, never with `c` or `phone`.
  - On the server, answer 400 to a body that has `opened` together with `c` or `phone`.
  - Delete a day's event files as soon as its `stats/<run day>.json` has been written, as spec 7.5 says ("Then delete those event files"). If the 14 days are kept for filling in missed days, write in the spec that storage stamps each file with its write time.
  - The split also fixes finding 8.

### 2. High, fix 2a before live: anyone can write counts, the caps leak, and a full day is silent
- **Where:** `app/api/_lib/metrics.ts:56-59` and `:204-229`.
- **Failure:**
  - `/api/m` has no login, by design, so anyone can send any of the 21 names with counts up to 50.
  - The 2,000-files-a-day cap and the 60-calls-per-address limit live in each warm instance's memory. Several instances at once can each allow up to 2,000 files.
  - A script on 6 addresses fills the day in about an hour. Every real count after that gets 429 `full`, and nothing records that the cap was hit.
  - If every fake file carries `save_failed: 50`, the page leads with "Veedu is growing. One thing needs fixing" over "100000 saves failed this week". The owner then chases a bug that doesn't exist.
  - Real traffic hits the cap too: a visit sends 3 to 8 calls, so roughly 300 or more visits fill a day. Indian mobile carriers put many phones behind one IP address (carrier-grade NAT), so the per-address limit also drops real counts.
- **Fix:**
  - **(a) Before live:** when the cap is first hit, write `events/<day>/_full`. The roll-up turns it into `capped: true`, and the page says "Counts stopped early on N days" and holds back the flow rules for that week.
  - **(b)** In `sumEvents`, clamp each name per file and per day to plausible values, for example `save_failed` at most `add_saved + 10`, or a fixed ceiling.
  - **(c)** Re-read the day's file count every 100 writes, so instances can't add up past the cap.

### 3. Medium: the roll-up will run out of time, and the page then reports backups as failed
- **Where:** `app/api/_lib/rollup.ts:176-189` and `:228-238`; `app/api/_lib/backup.ts:280-299`; `app/vercel.json` (`api/backup.ts` maxDuration 60); `app/api/_lib/stats.ts:85-86`.
- **Failure:**
  - The roll-up reads one file per call, 8 at a time. At about 2,000 files a day that is roughly 25 s, on top of the backup itself.
  - It then stops with `out of time reading events`, the run answers 500 every night and no `stats/<day>.json` is written. Fill-in runs read the same files again on later nights.
  - The dashboard counts "backups complete" from the stats files, not from the manifests. So it says "The backup ran on 0 of 6 days. Check the backup today" while every backup is fine. Spec #14 says to count from the manifests.
- **Fix:**
  - **(a) Cheap, do now:** count backup days from `<day>/manifest.json` `complete`.
  - **(b) Before traffic grows:** make the roll-up incremental, for example sum and delete files in pages and save a partial total per day, or give it its own cron with its own time budget.

### 4. Medium, before the visual dashboard: the lead sentence and "Fix this" judge an unfinished UTC week
- **Where:** `app/api/_lib/stats.ts:168-209`, with the cron at 21:30 UTC (03:00 IST).
- **Failure:**
  - From Monday 05:30 IST until the Tuesday 03:00 IST run, this week's growth gain is 0. The page says "Veedu did not grow this week" every week.
  - The flow rules see a day or two of counts at most.
  - On Mondays `judged = 0`, so a failed Sunday backup is never flagged; last week is not checked.
- **Fix:** Work out the lead and every rule from the last 7 complete days, or from the last full week. Judge backups over the last 7 run days.

### 5. Medium: a refusal at the name step is reported as "stopped at the family code"
- **Where:** `app/src/beta/screens/StartScreen.tsx:163-165` (a `checkCreate` refusal counts `start_refused`); `app/api/_lib/stats.ts:141` and `:184-185`.
- **Failure:** If starting trees is closed, 5 opens with 5 refusals at the name step give "Starting a family tree: 5 of 5 stopped at the family code", which points at the wrong screen. `atCode = code − done − refused` also takes the name-step refusals away from the people who really left at the code step.
- **Fix:** Don't count `start_refused` at the name step; it is already "left at name". Alternatively, cap refused-at-code at `code − done`. Update definition 9 to match.

### 6. Low to medium: repeats within a visit inflate the starts, and `pos()` hides the result
- **Where:** `app/src/beta/screens/StartScreen.tsx` (`start_open`, `start_code_step`), `app/src/beta/screens/JoinTreeScreen.tsx` (`join_pick`), `app/src/beta/screens/ShareScreen.tsx:69-72`.
- **Failure:**
  - Going Back and forward counts `start_open` and `start_code_step` again; each tree picked counts `join_pick` again. A stop count that would go negative is clipped to 0 and the extra lands somewhere else.
  - The share page opens by itself after every new tree (`shareHref(key, true)`), so every new starter who doesn't share at once adds to "left".
- **Fix:** Count once per visit with a ref, the way `join_noresult` already does. Either don't count `share_open` when `new=1`, or record that choice in definition 12.

### 7. Low: the first week's gain is the whole total
- **Where:** `app/api/_lib/stats.ts:60-65` (`p ? p[k] : 0`).
- **Failure:** In the launch week the trend shows "+96 people" for people who were already there.
- **Fix:** Return `null` when there is no earlier snapshot.

### 8. Low: counts are lost with a refused key, and weekly reports are never retried
- **Where:** `app/api/_lib/metrics.ts:109-110` with `app/src/beta/metrics.ts:176`; `phoneActive` and `treeOpened` (`:221-222`, `:246`).
- **Failure:**
  - A key the server refuses (an old snapshot, a secret that changed) turns the whole body into a 400, and the counts and `phone_active` in it are lost.
  - The weekly note is saved before the report is sent, so a report lost offline is not sent again that week.
- **Fix:** The split in finding 1 fixes the first part. Accept the second as a small undercount and say so in the spec.

### 9. Low: some live E2E runs are counted as real use
- **Where:** The live switch-off is only in `app/e2e/helpers.js:39` (`h.phone()`). These contexts skip it: `app/e2e/09-a11y-phones.test.js:58`, `app/e2e/13-photos.test.js:367`, `:444` and `:484`.
- **Failure:** Live runs of those suites write event files to production, which inflates the counts and uses free-plan writes.
- **Fix:** Add the `veedu/track=off` init script in one shared context wrapper, or in `launch()`.

### 10. Low: secret hygiene on `/api/stats`
- **Where:** `app/api/_lib/metrics.ts:240-246`.
- **Failure:** The stats secret may be the same as `CRON_SECRET`; spec 7.6 says it must not be, and nothing checks.
- **Fix:** Refuse when the two are equal.
- **Also check on a preview deploy:** `curl -I` should show that `Cache-Control: no-store` survives the `vercel.json` rule `/api/(.*)` → `private, no-cache`.

### 11. Low, not needed before live: tree numbers are pseudonymous, not anonymous
- **Where:** `<day>/tree-stats.json` sits beside `<day>/trees/<key>.json`, and `stats/` keeps the `changed` and `opened` lists for 13 months.
- **Point:** Anyone holding `TREE_KEY_SECRET` can match every tree number to its tree, and so to its names. Without the secret it can't be turned back, as the spec says.
- **Fix:** Say "pseudonymous" in the spec. Optionally, once a week has been summed, replace the per-tree lists in `stats/` with counts.

### 12. Info: platform logs
Vercel's own request logs keep the IP address, browser and time of every `POST /api/m`, as they do for every route. The app logs nothing itself. Cover this in the fuller DPDP policy.

## Tests: do they prove points 1 to 3?
- **Privacy:** Mostly. The allow-list, the 400 that stores nothing, the stored file holding no address, browser, key or time, and the tree number's own label are all tested. Not tested: object metadata (finding 1), and a body that mixes `opened` with counts.
- **Security:** Partly.
  - Tested: header-only auth, query-string secrets refused, short or unset secrets refused, constant-time comparison.
  - Not tested: the per-instance cap seeded from the listing, `_full` behaviour, and a stats secret equal to the cron secret.
- **Reliability:** Mostly.
  - Tested: `track` never throws, even when the sender, clock or timers throw, and it sends nothing on the tap itself.
  - Not tested: the real `beacon()` fallbacks (`sendBeacon` returning false or throwing, no `Blob`, no `fetch`).
  - Not tested at the HTTP level: `backupRequest` answering 500 when the backup is complete but the roll-up fails; the test checks only `manifest.metrics.ok`.
  - "Flows unchanged" rests on the existing suites still passing.

## Checked and fine
- **The allow-list is strict:** only `c`, `phone` and `opened`; `__proto__` is refused; counts must be whole numbers from 1 to 50; 1 KB at most; error messages are generic and never repeat the input; nothing is logged.
- **No key, referrer or address leaks:** the key travels only in the body. `Referrer-Policy: no-referrer` is set on every page, so the tree key in the page address is not sent as a referrer.
- **The tree number:** HMAC with its own label `metrics-tree:`, 72 bits.
- **`/api/stats`:** header only, constant time, refuses an unset or short secret, `no-store` on every answer, `weeks` limited to 2 to 56, and the answer holds no tree numbers.
- **`/admin`:** the key is kept in `sessionStorage` only, sent only in the header, never in an address, and removed on a 401.
- **`track()` never gets in the way:** it runs synchronously inside try/catch, is off on native, in unit tests and in live runs, and falls back to memory when storage is full.
- **Counting calls don't change any flow:** the new calls in the screens and in `RemoteTreeStore` are side-effect free.
- **The backup is still safe:**
  - It never writes to the live bucket; metrics code only reaches the private side of storage (`Pick<>`), and the bucket is checked for being private first.
  - An incomplete run, or an incomplete roll-up, answers 500.
  - The 30-day clean-up deletes only dated folders, so `events/` and `stats/` survive it.
- **Retention:** raw events 14 days, stats 396 days.
- **Growth from the tree files:** placeholders are not counted as people, family sizes come from `familyId`, the near-limit warning uses this month's writes only.
- **Definitions:** a percentage only from 20 starts; "came back" is measured against last week's phones.
