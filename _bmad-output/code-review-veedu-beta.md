---
title: 'Code review: Veedu beta (client + Vercel Blob API)'
type: code-review
created: '2026-12-26'
base: 7f324a1bcb77c5d1bef798c60635064fe23497d0
head: 111f79dac665cf2fc23b83ddec8bd2538152e3d0
workflow: bmad-code-review (headless, no-code, interactive=false)
lenses: [blind-hunter, edge-case-hunter, verification-gap, intent-alignment]
plans: [_bmad-output/plan-veedu-beta-server-api.md, _bmad-output/plan-veedu-beta-client.md]
---

# Code review: Veedu beta

**Scope.** Commit `111f79d` (diff `7f324a1..111f79d`), limited to `app/src/beta`, `app/src/remote`, `app/src/app`, `app/src/theme`, `app/api/**`, `app/vercel.json` and `app/scripts/dev-server.js`. The scoped diff is 9,574 lines across about 80 files. It was reviewed in one pass, not chunked.

**Context.** I read the UX spec (`beta-shared-tree.md`, including the acceptance checklist), `architecture-beta-shared-tree.md`, `decision-record-beta-storage.md` and both plans. I took into account the known deviation: the server writes create-only versioned files `trees/<key>/s/<seq>.json` and finds the latest with `head()` probes, because the public Blob CDN served stale copies.

**Method.** I had no subagent tool, so I ran the four BMAD lenses (Blind Hunter, Edge Case Hunter, Verification Gap, Intent Alignment) myself, one after another, then triaged and deduplicated by root cause. I reviewed by inspection only: no code was changed and no builds or tests were run. Line numbers are at `111f79d`.

**Budget facts used** (decision record): Vercel Hobby includes 2,000 advanced and 10,000 simple Blob operations a month. Going over either one locks Blob for 30 days. Simple operations are `head()` calls and CDN cache-miss reads.

## Summary

| Severity | Count |
|---|---|
| Critical | 1 |
| Major | 8 defects + 4 verification gaps |
| Minor | 19 |
| Rejected | 1 |

The merge logic (`applyEdits`), key HMAC, input validation and the generation rule are in good shape. The serious risks are operational and about sync:

- Normal family use can exhaust the Blob simple-operation quota and lock the app for 30 days.
- The client throws away changes silently in several realistic two-phone and failure cases.

---

## Critical

### C1. Normal use can exhaust the Blob simple-operation quota and lock Blob for 30 days

**Where**
- `app/src/remote/RemoteTreeStore.ts:312`: `this.etag = null` after every successful save. The `ETag` header the server sends on the POST response is never read (`app/src/remote/api.ts:489-503`).
- `app/src/remote/RemoteTreeStore.ts:260-263`: `acceptServer` returns early when the version is not newer, *before* storing the ETag. After the seed from create, or after your own save, the next 200 carries the same version, so the ETag stays `null` until someone else writes.
- `app/src/remote/RemoteTreeStore.ts:241`: `getTree(this.key, this.server ? this.etag : null)` then sends no `If-None-Match`.
- `app/api/_lib/service.ts:105`: `getTree` passes no `versionHint`. `app/api/_lib/blobStore.ts:158-160`: without `If-None-Match` the poll window is never used (`maxAgeMs = 0`), and on a cold instance `findLatest` gallops from seq 1 (`blobStore.ts:126-142`). That is about 2·log2(seq) `head()` calls, roughly 20 at seq 1,000.
- `app/api/_lib/blobStore.ts:105`: `pollWindowMs = 20_000`, but clients poll every 30 s (`RemoteTreeStore.ts:104`). Even a correct conditional poll from a single viewer always falls outside the window, so every poll costs one `head()`.
- `app/api/_lib/blobStore.ts:124-125`: a client ETag above the instance's memory (for example a forged `"s999999999"`) skips the window and costs 2 `head()` calls on every request.
- `app/src/remote/RemoteTreeStore.ts:192-215, 239`: `focus` and `visibilitychange` both call `refresh()` when a tab comes back, and nothing deduplicates refreshes already in flight.
- `app/api/_lib/limits.ts:8`: only puts are capped. Simple operations have no counter, no circuit breaker and no rate limit.

**Failure scenario.** The tree creator sees the seed and saves often, so their ETag is almost always `null`. Every 30 s poll is then an unconditional GET: at least one `head()` plus a full CDN body, and about 20 `head()` calls whenever the request lands on a cold instance. Other viewers' conditional polls cost one `head()` per 20 s window per warm instance. That comes to about 120 to 180 `head()` calls per active hour per instance. The architecture budgeted at most 60 per hour, shared by everyone.

At that rate, 10,000 simple operations last about 60 to 80 active person-hours a month. For example, ten relatives using the app for an hour a day reach that in about a week. Blob then locks for 30 days: nobody can read or save the tree. The write cap of 1,500 does nothing here.

**Suggested fix**
1. Keep the ETag on every 200, even when the version is not newer.
2. Read the `ETag` header on the POST response and store it.
3. Send the client's version as a hint on GET (for example `?v=<version>`), so cold instances probe at most 2 times.
4. Make the poll window at least the poll interval. Better: 60 s for both, matching the 60 to 90 s staleness the architecture already accepted. Back off (60, 120, 240 s) while nothing changes.
5. Trust a client hint only up to `lo + small K`, or at most once per window.
6. Deduplicate `refresh()` calls in flight.
7. Add a coarse monthly simple-operation estimate (counted per instance and logged), plus a server hint that slows polling when the estimate is high.
8. Set up a Blob Observability alert at 50% of each quota.

---

## Major

### M1. Edits the server rejects disappear silently (two phones: remove versus edit or add)

**Where.** `app/src/remote/RemoteTreeStore.ts:305-316`. `res.rejected` is parsed (`api.ts:501`) but never read. The batch is removed from `pending` and the status shows "Saved".

**Failure scenario**
- Phone A removes Joy. Phone B, not yet updated, adds "Appu as Joy's son". The server creates Appu, drops `fatherId` as "no such person" (`applyEdits.ts:216-219`) and reports it in `rejected`. B sees "Added Appu as Joy's son", then Appu turns up unlinked under "Not linked yet".
- B's edit to Joy's birthday is rejected because Joy is tombstoned (`applyEdits.ts:87`) and simply vanishes.
- Loop and missing-family rejections behave the same way.

**Suggested fix.** Read `rejected` and map each `index` back to its edit. Show a flash such as "Joy was removed by someone else, so your change to Joy wasn't saved." Keep rejected edits in a recoverable "not saved" list in storage, and refresh.

### M2. Any 4xx response throws away queued changes, and the status line then shows nothing

**Where**
- `app/src/remote/RemoteTreeStore.ts:320-335`: every status from 400 to 499 except 408, 423 and 429 is treated as "the server will never take this", and the batches are dropped (after isolating them one at a time).
- `app/src/beta/ui/chrome.tsx:160`: "Couldn't save" shows only while something is pending, so once the queue is empty the user sees nothing.
- `RemoteTreeStore.ts:377-390`: `takeBatches` always sends the first batch, even one over 200 edits, which then gets a 400 and is dropped.

**Failure scenario.** The server returns envelope 400s only for real client bugs. Other 4xx responses come from the platform:
- 401 from Vercel Deployment Protection on a preview URL;
- 403 from a firewall or bot challenge;
- 404 or 405 during a bad deploy or rewrite.

A phone that comes back online in any of these states permanently drops every offline change, with no message. The change also disappears from the view after the refresh at line 333.

**Suggested fix.** Drop only on the server's own envelope errors (`400` with `error: 'bad-request'`, and `413`), and on 404 only when the body says `not-found`. Keep everything else queued with backoff. Save dropped batches to a "not saved" store and say so on screen. Split a batch over 200 edits on the client.

### M3. Whole spouse lists and redundant link clears overwrite another phone's concurrent links

**Where**
- `app/src/beta/model/edits.ts:112-118`: `Batch.link` sends both people's whole `spouseIds`.
- `edits.ts:335-340`: `removePersonEdits` sends whole filtered `spouseIds` and `fatherId/motherId: null` for children and spouses, which the server already does itself on `deletePerson` (`applyEdits.ts:148-156`).
- On the server, a written `spouseIds` replaces the list and unlinks the missing ids (`applyEdits.ts:124-135`).

**Failure scenario.** Phone A links Joy and Mini as husband and wife. Phone B's view does not have that change yet. B removes Joy's mistaken spouse Z (or links Joy to another person). B's batch carries Joy's stale `spouseIds`, so the server unlinks Mini, and the marriage is gone silently on both phones.

The same happens with children: if A re-parents a child to Y, B's removal of X sends `fatherId: null`, computed from B's stale view, and clears Y.

**Suggested fix.** Do not send link fields that `deletePerson` already clears. For spouse changes, send a delta (`addSpouse` and `removeSpouse` ops, or a `spouseIdsAdd` and `spouseIdsRemove` patch) and merge it on the server. A smaller step: only ever *add* through `putPerson spouseIds`, and let the server keep the union unless the edit is an explicit unlink.

### M4. Two tabs in the same browser overwrite each other's offline changes

**Where**
- `app/src/remote/RemoteTreeStore.ts:347-350`: `persist()` writes only this tab's `pending` to the shared key `veedu/tree/<key>`.
- `:157-166`: the queue is loaded once at start, with no `storage` event listener.

**Failure scenario.** The tree is open in two tabs and the phone is offline. Tab A adds three people and saves `[a]`. Tab B, opened earlier, adds one and saves `[b]` over it. The user closes tab A before going back online. Its three people are gone for good.

**Suggested fix.** Store each batch under its own key, or merge on write (read, union by batch id, write) and listen for `storage` events. Alternatively, use the Web Locks API or BroadcastChannel so that only one tab owns the queue.

### M5. Create-only compare-and-swap rests on an untested assumption (decision needed: verify)

**Where.** `app/api/_lib/blobStore.ts:15-16, 190-199`. Correctness depends on `put(..., { allowOverwrite: false })` being *atomic* when two writers race on `s/<seq+1>.json`. The SDK documents that it throws on an existing path. It does not promise that exactly one of two concurrent creates wins. Version files are also cached for a year (`cacheMaxAge: 31536000`, line 192).

The tests use an in-memory fake that is atomic by construction (`api/__tests__/blobStore.test.ts:34`). The production check was a single run of "two parallel batches both land".

**Failure scenario.** If the existence check races, both writers get 200 and one batch silently overwrites the other. Both clients drop their pending edits, so the loss is permanent. The CDN may also keep serving the losing copy for up to a year, so phones show different trees, and the next write may build on either copy.

**Options**
1. Verify first: 50 rounds of 10 concurrent creates on one path against the real store; expect exactly one success each round. Ship only if this holds.
2. After each put, `head()` the path and compare the ETag with the one the put returned. On a mismatch, re-read and re-apply the batch. This costs 1 simple operation per write and catches a writer whose copy was overwritten.
3. Connect a private store and use `TREE_BLOB_ACCESS=private`, which already uses the documented `ifMatch`.

**Recommended:** 1 now, plus 2 as cheap insurance. Move to 3 when a private store is allowed.

### M6. Open tree creation and a per-tree write cap do not protect the team-wide budget (decision needed)

**Where**
- `app/api/_lib/service.ts:63-86`: create has no rate limit or token, only `ALLOW_TREE_CREATE`.
- `limits.ts:8`: the 1,500-write cap is per tree, while the 2,000 advanced-operation limit is per Blob store.
- Writes that fail with "already exists" and create puts are not counted (`service.ts:86, 158`).

**Failure scenario.** `veedu-family.vercel.app` is public and the Start screen is the root. If `ALLOW_TREE_CREATE=1` stays on, a looped `POST /api/trees` uses one advanced operation per call. So do two busy trees: 1,500 writes plus 600 more goes over 2,000. Either way Blob locks for 30 days, and the family tree goes down with it.

**Options**
1. Set `ALLOW_TREE_CREATE=0` as soon as the family tree exists.
2. Require a `CREATE_TOKEN` (env) for create.
3. Keep a global monthly put counter (one small blob, or the per-instance estimate from C1) and refuse writes at about 1,600 across all trees.

**Recommended:** 1 for the beta (one family, one tree). Add 3 before opening creation to anyone else.

### M7. Version files are never deleted: storage grows without limit and removed people stay public forever (decision needed)

**Where**
- `app/api/_lib/blobStore.ts:21`: "Old versions are kept".
- `:192`: public, immutable, cached for one year.
- `service.ts:157-167`: backups every 50 versions still cost puts, although every version is now kept anyway.
- `deleteTree` (`blobStore.ts:206-220`) has to list and delete every version.

**Failure scenario**
- **Privacy.** A relative adds a child with a full name and birthday, then removes it. The UI says "This removes … for everyone. It cannot be undone." In fact every earlier `s/<n>.json` still holds the record, at a public CDN URL (store host plus key) that needs no API call and no HMAC check, and that may be cached for a year.
- **Growth.** About 90 KB per version × up to 1,500 versions a month is about 135 MB a month per busy tree, kept forever.

**Options**
1. Retention: after writing seq n, delete seq n−20 (batched). Keep the every-50 backups as the only long-lived history. Check whether `del` counts against the quota first.
2. An admin "purge person" tool that rewrites history (expensive).
3. Move to a private store.

**Recommended:** 1 plus a much shorter `cacheMaxAge` for version files (for example 1 day). Also change the removal copy until purging is real.

### M8. False "Someone else changed Joy" after your own unsent change

**Where**
- `app/src/beta/model/edits.ts:98, 166`: the client stamps its own `updatedAt` into every changed record, and the optimistic view keeps it.
- `app/src/beta/screens/PersonFormScreen.tsx:51`: `baseUpdatedAt` is taken from the view.
- `:151`: `changedElsewhere` compares view `updatedAt` values.
- On the server, `baseUpdatedAt` is compared with the stored, server-stamped value (`applyEdits.ts:93`).

**Failure scenario.** Add "Mini as Joy's wife". This updates Joy's `spouseIds`, which stamps Joy with client time. Then open Joy's edit form while that save is pending, which is always the case offline and lasts about 1 to 2 s online. If the queued save lands while the form is open, the view's `updatedAt` changes, and Save shows "Someone else changed Joy while you were editing. Your changes were saved over theirs." The server also lists Joy in `overwritten`, which puts up the banner on the person page (`PersonScreen.tsx:121`).

Offline, every second edit to the same person can be flagged. The conflict warning stops being trustworthy, which matters for the acceptance-11/199 behaviour.

**Suggested fix.** Do not put client time into `updatedAt` in the view; keep the server value. Take `baseUpdatedAt` from the last *server* snapshot for that person (`store.server`). Skip the check when the only change since then is this phone's own pending edit.

### Verification gaps (medium per BMAD rubric, counted under Major)

- **V1. No test keeps `If-None-Match` after the client's own save.**
  - Changed surface: `RemoteTreeStore.ts:260-263, 312`.
  - Evidence: I searched `store.test.ts` for `etag` and `If-None`; there are no matches. The "phone A reaches phone B" test (`store.test.ts:133`) never checks the request headers.
  - Regression it would catch: C1(a). The client stops sending conditional polls and the tests stay green.
  - Add: a test that after `flush()` and after `start(seed)`, the next `getTree` call receives a non-null ETag.
- **V2. The Blob fake is atomic, and the SDK error mapping is untested.**
  - `blobStore.test.ts:34` refuses existing paths synchronously, so races cannot happen.
  - `sdkBlobApi.put` maps "already exists" by regex on the error message (`blobStore.ts:75`), and nothing tests it.
  - Regression: an SDK message change turns every conflict into a 503. A non-atomic create (M5) goes unnoticed.
  - Add: a unit test of `sdkBlobApi` with mocked `@vercel/blob` errors, and a manual or CI script running the M5 concurrency burst against a preview store.
- **V3. No client test for `rejected`, or for drops caused by platform 4xx responses.**
  - `store.test.ts:214` pins "refused save is dropped" as intended behaviour, using a server-style 400.
  - Nothing exercises `rejected` entries, or a 401/403/404 from the platform.
  - Add: tests that a `rejected` edit produces a visible message and is kept recoverable (M1), and that a 401/403 keeps the queue (M2).
- **V4. Client tests run against `mockServer`, not `service.ts`.**
  - `mockServer.ts` uses ETags `"v<n>"` (the server uses `"s<n>"`). It has no 10-delete limit and no `rejected` for tombstones or loops.
  - Server and client drift is invisible. For example, the ETag mismatch in C1 cannot show up.
  - Add: one contract test that runs `RemoteTreeStore` against `createTree/getTree/postEdits` from `api/_lib/service.ts` on `MemoryTreeStore` (or on `BlobTreeStore` with the fake API).

---

## Minor

1. **Write cap undercounts puts.** `service.ts:86, 158`. Failed create-only puts and create puts are not counted in `stats.writes`. Under contention the real number of puts can exceed 1,500. Fix: count every attempted put, including create.
2. **A cached snapshot with a higher version freezes the client.** `RemoteTreeStore.ts:161, 260, 310`. If a future "restore from backup" (architecture risk table) writes an older `version`, every phone with a cache ignores all server snapshots and its own saves disappear from view. Fix: a restore must always write `version = latest + 1`. Also accept a lower version when the ETag seq is higher, or on a `treeEpoch` change.
3. **The claim does not match the code: the form reverts concurrent field edits.** `edits.ts:133-136, 317`; `PersonFormScreen.tsx:152`; `store.test.ts:163`. The form diffs all its fields against the *current* view, so a field another phone changed after the form opened is reverted even if this user never touched it. The spec allows whole-person last-writer-wins with the warning, so this is not a bug. But the comment and test claim field-level merging. Fix: diff against the form's initial values (true field merge, which still fits the spec), or correct the claim.
4. **A remotely removed person comes back as a nameless ghost.** `edits.ts:29`. If a pending edit targets someone removed on another phone, the client's optimistic `applyEdits` recreates them as a nameless, non-placeholder person until the save returns. Fix: skip a `putPerson` for an unknown id unless it carries `calledName`, or track ids this phone created.
5. **Malformed percent-encoding returns 500.** `api/_lib/http.ts:32`. `decodeURIComponent` throws a URIError on input like `%E0`, giving an unhandled 500. Fix: wrap it in try/catch and return null, which becomes a 404.
6. **Bodies without Content-Length are fully buffered before the size check.** `http.ts:41`. Vercel's 4.5 MB cap bounds this. Fix: stream and stop at `maxBytes`.
7. **Unknown-field keys can shadow object methods.** `validate.ts:15, 102-110`. Keys such as `constructor`, `toString` and `hasOwnProperty` pass `EXTRA_KEY_RE`. Unknown fields also pile up across requests, because the limit of 20 applies per patch only. Fix: refuse `Object.prototype` names, and cap extra fields per stored person.
8. **No Content-Security-Policy or `frame-ancestors` header.** `app/vercel.json:15-23`. There is no XSS sink today: names render as React Native `Text`, SVGs are static data URIs, and the WhatsApp text is encoded. Fix: add `Content-Security-Policy: default-src 'self'; img-src 'self' data:; frame-ancestors 'none'` (check what the Expo web export needs).
9. **The admin token is discarded.** `StartScreen.tsx:90`. Nobody but the operator can ever delete a tree. Fix: show or store it for the creator, or document the operator path.
10. **Dev server exposure.** `scripts/dev-server.js:30-31, 154`: it listens on all interfaces with a known default secret and creation on. `:124`: the `startsWith(distDir)` check has no trailing separator, so sibling folders such as `dist-old` are reachable. Fix: bind to `127.0.0.1`, and check against `distDir + path.sep`.
11. **Deleting a tree is incomplete.** `service.ts:196-202`. CDN copies of immutable versions outlive the delete (one-year max-age), and an error from `del` is unhandled (500). Fix: catch and report it; shorter max-age (see M7).
12. **29 February rows.** `upcoming.ts:27-37, 49-58`. In a non-leap year the row says "29 February" and is grouped under February, but the days-away count points to 1 March. Fix: show "1 March (29 February)", or group by the computed date.
13. **`birthYearOf` ignores the pinned date.** `dates.ts:81` uses the real `new Date()` instead of `today`, so it ignores `EXPO_PUBLIC_TODAY` and the sort can disagree with the ages shown. Fix: pass `today` in.
14. **Generation 1 counts married-in people.** `generations.ts:213-215`. The lowest level includes married-in people, so with contradictory links the born-in sections can start at "Generation 2" with no "the eldest" heading (`familyPage.ts:326-332`). Fix: compute the minimum over born-in people only.
15. **The read-only flag is dropped.** `api.ts:425-433`. `snapshotFromWire` discards `readOnly`, so the app finds out only through a 423 on the first save, and changes made meanwhile sit in the queue. Fix: keep `readOnly` and show the banner on load.
16. **The server accepts impossible dates.** `validate.ts:13`. `DATE_RE` accepts dates like `2023-02-31`. The client validates, but other clients may not. Fix: check day against month length on the server.
17. **Accessibility basics.**
    - `kit.tsx:369`: `SearchButton` uses `accessibilityRole="search"`, a landmark, so it is not announced as a button.
    - `kit.tsx:262`: `PersonRow` drops a non-string `line` from its label, and the label hides the child text.
    - `overlay.tsx:32`: the sheet backdrop can take focus, is labelled "Close" and has no role. Focus is not moved into the sheet or back afterwards.
    - Fix: role `button` plus hint; pass `accessibilityLabel` where `line` is a node; mark the backdrop `accessible={false}` (Escape and the Close button cover it); manage focus.
18. **The design docs still describe the old storage design.** `architecture-beta-shared-tree.md:13, 27` and `decision-record-beta-storage.md:42, 48` still describe one file with `ifMatch`, "at most 1 miss per 60 s" and "about 44% of simple ops". Only the plan's Implementation Notes record the versioned layout. Anyone checking the budget against the docs will under-estimate it by roughly 2 to 3 times (C1). Fix: update both docs with the versioned layout, the `head()` cost model and the retention decision (M7).
19. **Acceptance 14 is not met as written.** It says "within 30 seconds". The effective delay is up to about 50 s (30 s poll plus a 20 s server window), and longer with the C1 fixes. The architecture already proposes the copy "within a minute"; get the owner's sign-off and update the checklist.

---

## Intent alignment (descriptive)

- **Readings of the server intent.** (a) Build exactly to the architecture: one file, `ifMatch`, cached reads. (b) Build to its guarantees (concurrent batches never lose each other, forged keys cost nothing, stay within the Hobby budget) by whatever storage scheme works. The diff implements (b) with a recorded deviation. The tests exercise the guarantees against an in-memory fake (`BlobApi`). The intent's own success signal was at the production surface: a curl smoke test with two parallel batches. The budget guarantee is not exercised at any surface (see C1).
- **Readings of the client intent.** (a) Field-level last-writer-wins, as `diffPerson` and `store.test.ts:163` claim. (b) Whole-person last-writer-wins with a warning (UX spec line 199). The edit form implements (b). Other flows (link, remove) send partial patches, but with whole spouse lists (M3).
- **Acceptance checklist.** I checked items 6, 7, 8, 12, 13 and 14 against the model and the store. Items 6, 7, 8, 12 and 13 hold in the model code; 14 is discussed above. I did not test items 1 to 5, 9 to 11 or 15 at runtime (no runs in this review).

## Rejected

- **R34. The mock server is in the production bundle.** `setup.ts:1` imports it statically. Low and inert behind `EXPO_PUBLIC_MOCK_API`; not worth the change now.

## Not done in this run

- At the request of the coordinating agent, findings were written only to this file. Neither plan's `## Code Review` section was changed, and `_bmad-output/deferred-work.md` was not touched. No finding was routed to defer, because all of them come from this change.
- No code was modified and nothing was committed. The raw triage (R1 to R40 with verdicts) is in the session scratchpad.

---

## Fix hand-off for a coding agent

Base `7f324a1bcb77c5d1bef798c60635064fe23497d0`, reviewed commit `111f79dac665cf2fc23b83ddec8bd2538152e3d0`. Nothing was run in this review: confirm each defect with a test before fixing it.

**Patch (no human decision needed)**
1. **C1, simple-operation budget.**
   - `RemoteTreeStore.acceptServer` stores the ETag even when the version is not newer.
   - `api.postEdits` returns the response `ETag`, and `flush` stores it.
   - `getTree` sends the client version as a hint. The server passes it into `read` as `versionHint`.
   - `BlobTreeStore.pollWindowMs` is at least the client poll interval (60 s recommended for both), with client backoff while nothing changes.
   - Client hints above `lo + K` are not probed on every request.
   - `refresh()` calls in flight are deduplicated, so a focus with visibility change sends one GET.
   - Check: a unit test counting `head()` per hour for one and for three simulated viewers on one warm instance, and for a creator after `start(seed)` and after a save. The expected count is at most about 60 per hour per tree.
2. **M1, rejected edits.** `flush` reads `res.rejected`, shows a message naming the person, and keeps rejected edits in a recoverable list. Check: a store test with a server that rejects index 0.
3. **M2, 4xx drops.** Drop only on the server's envelope errors (400 `bad-request`, 413) and on a 404 whose body says `not-found`. Keep the queue on any other 4xx. Never drop without a visible message. Split batches over 200 edits. Check: tests for 401, 403 and 405 keeping the queue.
4. **M3, whole-list link writes.** `removePersonEdits` stops sending link clears that `deletePerson` already does. Spouse changes are sent as adds and removes, not whole lists, and the server merges them. Check: an `applyEdits` test where a stale removal batch does not unlink a spouse added in between.
5. **M4, multi-tab queue.** The queue persists per batch or merges on write, and tabs coordinate. Check: two store instances sharing one `KeyValue` both keep their pending batches.
6. **M8, false conflicts.** `baseUpdatedAt` comes from the last server snapshot. Client time is not put into `updatedAt` in the view. Check: add a wife, then edit the husband while offline; no "someone else changed" message.
7. **V1 to V4 tests**, as described under Verification gaps.
8. **Minor items 1 to 17** are direct corrections and can go in the same pass. Items 18 and 19 are document changes.

**Decision needed (not for the agent):** M5 (verify create-only atomicity; recommended: run the burst test and add a check after each put), M6 (switch creation off and/or a global put counter; recommended: `ALLOW_TREE_CREATE=0` once the tree exists), M7 (version retention and cache lifetime; recommended: keep the last 20 versions plus the every-50 backups, and a 1-day max-age).

**Deferred:** none.
