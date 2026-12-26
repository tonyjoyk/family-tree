---
title: "Veedu beta: shared tree storage and API"
template: solution-design
status: accepted
created: "2026-12-26"
author: Winston (architect)
companions: [beta-shared-tree.md, decision-record-beta-storage.md]
---

# Veedu beta: shared tree storage and API

## Decision
One JSON snapshot per tree in the existing **Vercel Blob** store `veedu-beta` (public store, region iad1), at `trees/<key>/tree.json`. It is overwritten with **conditional writes** (`put(..., { allowOverwrite: true, ifMatch: etag })`, `@vercel/blob@^3`). That gives compare-and-swap without a database. Three Node functions sit in front of it. The browser never sees a Blob URL. The client keeps the in-memory snapshot model it already has (`FamilyRepository`) and sends batched, record-level edits.

## Rejected options
- **(a) Versioned paths plus a "latest" pointer.** No longer needed: `ifMatch` (verified in the SDK 3.0.1 typings and the docs, updated 16 Dec 2026) gives CAS on one path. Discovering versions would cost a `list()` (advanced op) or `head()` probes.
- **(b) One Blob file per record.** Loading means `list()` plus N reads, and each costs ops. A batch could not be applied atomically.
- **(c) Upstash Redis (free plan offered).** `vercel integration add upstash/upstash-kv --billing-plan free` was blocked on this machine by auto mode, and a first Marketplace install normally needs terms accepted in a browser. Dropped for tonight. It is the first upgrade if the Blob budget gets tight.
- **(d) Edge Config.** About 100 writes a month on Hobby. Too few.
- **Private Blob store.** Better on paper (`useCache:false`, raw URLs need a token). But the store we have is public, and a second store would clash with `BLOB_READ_WRITE_TOKEN`. Our path holds a 160-bit secret and never leaves the server. Revisit after the beta.

## Ops budget (Hobby: 2,000 advanced and 10,000 simple per month; going over locks Blob for 30 days)
**Advanced (put):** 1 per edit batch, plus 1 backup every 50 versions, plus failed CAS puts.
- Month 1 guess: about 150 people at about 2 batches each, plus about 300 edits, is roughly 600. Add about 12 backups and about 30 retries for **about 650 (33%)**.
- **Hard cap:** the server refuses writes once `stats.writes` for the month reaches 1,500, and the app goes read-only with a banner. Never call `list()`. Don't refresh the Blob file browser in the dashboard: each refresh counts as an advanced op.

**Simple (cache-miss reads and head):** each write does 1 fresh read, a cache-busted `?fresh=<rand>`, so about 650. Polls use the cached `get()`. Hobby functions run only in iad1, so all readers share one CDN cache key and cost **at most 1 miss per 60 s while anyone is active**, whatever the number of viewers.
- Guess: week 1 at about 4 h a day of someone active (1,680 min), the rest of the month at about 1.5 h a day (2,070 min). That is about 3,750, or **about 4,400 total (44%)**.
- Break-even is about 155 active hours a month, which is why clients poll only while the page is visible *and* has been touched in the last 5 minutes.
- **Forged keys cost zero ops:** they fail the HMAC check before any Blob call.

**Transfer:** a snapshot of 300 people is about 90 KB. Unchanged polls return 304, because the blob ETag is passed through as `If-None-Match`.

## Keys and privacy
- `key = base64url(12 random bytes ‖ first 8 bytes of HMAC-SHA256(TREE_KEY_SECRET, id))`, which is 27 characters. Check it with the regex `^[A-Za-z0-9_-]{27}$`, then the HMAC, before touching Blob.
- Link: `https://veedu-family.vercel.app/t/<key>` (UX spine wants 22 or more characters).
- Every response sends `X-Robots-Tag: noindex, nofollow` and `Referrer-Policy: no-referrer`. `robots.txt` has `Disallow: /`. API responses are never cached publicly.
- `POST /api/trees` works only while `ALLOW_TREE_CREATE=1`. Set it to 0 once the family tree exists; S0 then says "Ask your family for the link".

## Wire contract (refined)
`Person = {id, familyId|null, calledName|null, legalName?, gender:'m'|'f'|null, birthDate?:'YYYY'|'YYYY-MM'|'YYYY-MM-DD', ageRecorded?, ageRecordedOn?, deathDate?, inMemory, isPlaceholder?, birthOrder?, fatherId?, motherId?, spouseIds:string[], updatedAt}`. The added fields cover the UX "rough age" and "Name not added" placeholders. `Family = {id, name, updatedAt}`. Clients mint ids (`crypto.randomUUID()`).

- `POST /api/trees` `{name, familyName}` → `201 {key, snapshot}`. It creates the tree and its first family in one step (S0b).
- `GET /api/trees/:key` with `If-None-Match` → `304`, or `200 {tree:{key,name,createdAt}, version, families, people}` plus an `ETag`. A bad or missing key → `404`.
- `POST /api/trees/:key/edits` `{baseVersion, edits:[…]}` → `200 {snapshot, overwritten:[ids], rejected:[{index,reason}]}`, or `423` when read-only. The edits are:
  - `putPerson {person, baseUpdatedAt?}`: **merge**. Fields present replace, `null` clears, absent fields are kept. A new id creates the person.
  - `deletePerson {id}`
  - `putFamily {family}`
  - `deleteFamily {id}`
  - `renameTree {name}`

**Server merge rules,** applied in arrival order, which is last-writer-wins per field:
1. A `baseUpdatedAt` that differs from the stored `updatedAt` still applies, and the id goes in `overwritten`. The client shows "Someone else changed Joy…".
2. The server stamps `updatedAt` from its own clock.
3. Spouse links are made symmetric. The written side wins: adding or removing P in S's list also updates S.
4. `deletePerson` is a hard delete plus clean-up. It clears `fatherId`, `motherId` and `spouseIds` that point at the id, and records a tombstone `deleted[id]`. A later `putPerson` for a tombstoned id is rejected, so a deleted person cannot come back.
5. `deleteFamily` is rejected if any person still has that `familyId` (UX: only when empty).
6. A parent link is dropped (rejected) if it points to a missing person or makes a cycle.
7. Limits: at most 200 edits and 256 KB per request; names up to 200 characters; at most 10 deletes per batch; no photo fields.

## Storage layout
```
trees/<key>/tree.json            {schemaVersion:1, tree, version, families, people,
                                  deleted:{id:ts}, stats:{month:'2026-12', writes}}
                                  cacheControlMaxAge: 60, contentType application/json
trees/<key>/backup/<version>.json  every 50th version (allowOverwrite:false)
```
**Write path** (in `edits.ts`, at most 5 attempts):
1. Fresh read with its ETag.
2. Apply the edits (pure `applyEdits`).
3. Do `version+1` and `stats.writes+1`.
4. `put` with `ifMatch`.
5. On `BlobPreconditionFailedError`, wait 50 to 200 ms with jitter and repeat. After 5 failures → `503`, and the client retries.

**Read path:** `get(path, {access:'public', ifNoneMatch})`, served from CDN cache. Other viewers see a change within about 60 to 90 s. The writer gets the fresh snapshot in the POST response.

> **UX deviation:** acceptance check 14 says "within 30 seconds". Meeting it would mean bypassing the cache on every poll, which is over the budget. Copy now: "within a couple of minutes" (60 s client poll plus up to 60 s server window; see "As built" below).

**Client** (`RemoteFamilyRepository implements FamilyRepository`):
- Keeps the wire snapshot. A pure adapter (`wire ↔ FamilyData`) maps `fatherId`/`motherId` to `ParentOf`, spouse pairs to `Union` with id `u:<a>:<b>` (sorted), `familyId` to `houseId` and `birthOrder` to `birthRank`. The engine and the 286 tests are unchanged.
- `apply(change)` → new FamilyData → back to wire → diffed field by field against the previous wire state → edits. These go into a pending queue saved in `localStorage`.
- Flushes 1 s after the last change. Retries every 10 s on failure (S7).
- Accepts a server snapshot only if its `version` is greater than the local one, then replays the pending edits on top.
- Polls every 60 s (was 30 s; changed after the code review, C1), only while visible and touched in the last 5 minutes. Refetches on focus.

## As built (supersedes "Decision" and "Storage layout" above; updated after the code review, 26 Dec 2026)
`ifMatch` turned out unusable on the public store, so storage uses **immutable versioned files** with a create-only put as compare-and-swap:
```
trees/<key>/s/<seq>.json   seq == snapshot version; put(..., {allowOverwrite:false}), cacheControlMaxAge 86400
```
- **CAS:** a writer reads version `n` and puts `s/<n+1>.json`. If it already exists, the put fails and the writer re-reads and retries (at most 5 attempts). **Verified atomic on production** (M5): 3 runs of 10 parallel create-only puts each gave exactly 1 success and 9 "already exists" errors, and the winner matched `head()`.
- **Finding the latest version without `list()`:** `head()` probes (simple ops). The client sends its last version as `If-None-Match: "s<n>"` and `?v=<n>`; the server probes `n+1` upward. A warm instance remembers the latest per tree for a 60 s window (reads only; re-verified every 10 min; writes always verify). A steady-state poll costs at most about 1 `head()`; a cold instance with a hint costs 2; a hintless cold load gallops over the anchors (about 10 to 16 heads).
- **Retention (M7):** every 50th version is kept forever (the backups). The latest 20 are kept. Older versions are deleted in one batched `del()` every 10 writes, after the response (`waitUntil`), best-effort. So the existing set is always {50k} plus a contiguous run ending at the latest, at least 20 long, which is what the probing relies on.
- **Ops per month (estimate):** advanced: 1 put per batch, plus 1 batched del per 10 writes (pricing of `del` not verified; worst case about 10% extra). Simple: about 1 head per active-viewer poll per minute, shared by warm instances; version files are immutable and CDN-cached for a day.
- **Spouse edits** are `linkSpouse` / `unlinkSpouse` ops merged additively on the server (M3); the old full-list `spouseIds` form is still accepted. `updatedAt` is stamped by the server (M8).

## Vercel layout
The project root for the deploy is `app/`. Either run `vercel deploy --prod` from `app/`, or set the project `rootDirectory` to `app`.
```
app/api/create.ts   POST                  app/api/_lib/keys.ts      (mint/verify, HMAC)
app/api/tree.ts     GET  ?key=            app/api/_lib/applyEdits.ts (pure, vitest)
app/api/edits.ts    POST ?key=            app/api/_lib/store.ts      TreeStore: Blob + Memory
```
Files starting with `_` are not deployed as functions. Handlers use the Web style (`export async function GET(req: Request)`) on the Node.js runtime, the default (project Node is 26.x). Add `@vercel/blob@^3` to `app/package.json`.

`app/vercel.json`:
```json
{ "framework": null, "installCommand": "npm ci",
  "buildCommand": "npx expo export --platform web", "outputDirectory": "dist",
  "functions": { "api/**/*.ts": { "maxDuration": 10 } },
  "rewrites": [
    { "source": "/api/trees/:key/edits", "destination": "/api/edits?key=:key" },
    { "source": "/api/trees/:key", "destination": "/api/tree?key=:key" },
    { "source": "/api/trees", "destination": "/api/create" },
    { "source": "/((?!api/).*)", "destination": "/index.html" } ],
  "headers": [
    { "source": "/(.*)", "headers": [ { "key": "X-Robots-Tag", "value": "noindex, nofollow" },
                                      { "key": "Referrer-Policy", "value": "no-referrer" } ] },
    { "source": "/api/(.*)", "headers": [ { "key": "Cache-Control", "value": "private, no-cache" } ] } ] }
```
Static files win over rewrites, so assets are served as they are. Expo Router serves `/t/[key]`, `/t/[key]/family/[fid]` and `/t/[key]/person/[pid]`.

**Environment variables to add** (all environments):
- `TREE_KEY_SECRET`: 32 random bytes, type sensitive.
- `ALLOW_TREE_CREATE=1`.

**Testing:** `blob.vercel-storage.com` is blocked from this sandbox. Test `applyEdits`, keys and the repository with `MemoryTreeStore` in vitest. Smoke-test the Blob path on a preview deploy with curl: create, then edit twice in parallel (both must land), then GET.

## Failure modes
| Failure | Effect | Mitigation |
|---|---|---|
| Blob quota exceeded | Blob locked for 30 days | Write cap at 1,500, poll gating, HMAC keys, no `list()`. Check Blob Observability on day 3 |
| Same field edited at once | Last writer wins | `overwritten` message (UX) |
| Stale read up to 60 s | Others see changes late | Version gate on the client. The writer's response is fresh |
| Offline or 5xx | Not saved | Pending queue saved locally, 10 s retry, S7 copy |
| Bad client wipes data | Data lost | At most 10 deletes per batch, backups every 50 versions, tombstones |
| Link leaks | Anyone can edit | Beta banner. Admin script copies the tree to a new key (rotation) |
| Corrupt or unparsable blob | Tree unreadable | Never write after a failed parse. Restore from a backup |

## After the beta
- **Accounts and roles:** magic-link or passkey sign-in; viewer, editor and admin per tree; invite links that can be revoked.
- **Storage:** move to Postgres (Neon or Supabase through the Marketplace) or the planned PowerSync/SQLite. Keep the edit ops as the sync protocol and add per-record history and an audit log.
- **Export:** `GET /api/trees/:key/export` (JSON now, GEDCOM later), and a way to bring a tree back from a backup.
- **Data and limits:** private Blob store for photos; Pro plan or Redis for faster updates.
