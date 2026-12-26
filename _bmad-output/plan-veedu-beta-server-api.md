---
title: 'Veedu beta server: tree API on Vercel Blob with conditional writes'
type: feature
ticket: ''
created: '2026-12-26'
status: built
baseline_revision: 'ea35e6e'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [self-quick]
review_loop_iteration: 0
context:
  - _bmad-output/planning-artifacts/architecture-beta-shared-tree.md
  - _bmad-output/planning-artifacts/decision-record-beta-storage.md
  - app/src/beta/model/types.ts
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The Veedu beta client needs a shared, concurrent-safe tree behind a private link; no server exists yet.

**Approach:** Build the three Node functions, the pure `applyEdits` merge, HMAC keys, a `TreeStore` interface (Blob, memory, local files), `vercel.json`, a local dev server, vitest coverage, then deploy to production and curl-smoke-test, exactly to `architecture-beta-shared-tree.md`. Success signal: two parallel edit batches against production both land, a forged key returns 404, and all vitest suites pass.

## Boundaries & Constraints

**Always:** forged keys never touch storage; no `list()` calls; writes refused at 1,500 a month (423); at most 5 CAS attempts; every response noindex and no-referrer; never write after a failed parse.

**Never:** edit `app/src/**`; commit; add a database or another vendor.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E1 | Merge | putPerson with some fields, one null | present fields replace, null clears, absent kept | none |
| E2 | Spouse | putPerson adds or removes S | S updated to match | dangling S dropped and reported |
| E3 | Delete | deletePerson | links cleaned, tombstone, later put rejected | none |
| E4 | Cycle | fatherId makes a loop | link dropped, rejected entry | none |
| E5 | Conflict | two batches race | both land via ifMatch retry | 503 after 5 failures |
| E6 | Budget | writes >= 1,500 this month | 423, no write | none |
| E7 | Forged key | bad HMAC | 404, zero store calls | none |

</frozen-after-approval>

## Code Map

- `app/src/beta/model/types.ts` -- client wire types (read only): `placeholder`, `birthApprox`, Person.updatedAt stamped by client and ignored by server.
- `app/api/_lib/*` -- keys, applyEdits, validate, store adapters, http helpers, handler logic.
- `app/api/{create,tree,edits}.ts` -- thin Web-style handlers.
- `app/vercel.json`, `app/scripts/dev-server.js`, `app/vitest.config.mts` (add api include), `app/package.json` (scripts, deps).

## Tasks & Acceptance

**Execution:**
- [x] `app/api/_lib/keys.ts` -- mint and verify keys
- [x] `app/api/_lib/applyEdits.ts` + `validate.ts` -- pure merge and validation
- [x] `app/api/_lib/store.ts` (+ blob, memory, files) -- TreeStore adapters
- [x] `app/api/_lib/handlers.ts` -- create, read, edits with CAS, budget, backups
- [x] `app/api/*.ts`, `vercel.json`, `api/tsconfig.json`, `scripts/dev-server.js`, `package.json`
- [x] `app/api/__tests__/*` -- tests for the matrix
- [x] deploy prod, smoke test, delete smoke tree

**Acceptance Criteria:**
- WHEN two edit batches race, the system shall keep both.
- WHEN the key fails the HMAC check, the system shall answer 404 without a storage call.

## Implementation Notes

- Built to the architecture except the Blob layout (see Plan Change Log). Files: `app/api/{create,tree,edits}.ts`, `app/api/_lib/{types,limits,keys,validate,applyEdits,store,memoryStore,fileStore,blobStore,http,service,env}.ts`, `app/api/tsconfig.json`, `app/api/__tests__/*` (97 tests), `app/vercel.json`, `app/scripts/dev-server.js`, `app/public/robots.txt`, root `.vercelignore`; edits to `app/package.json`, `app/vitest.config.mts`, `app/.gitignore`.
- Validation accepts the client's field names (`placeholder` and `isPlaceholder`, `birthApprox`, `ageRecorded`, `ageRecordedOn`, `--MM-DD` dates) and keeps unknown small primitive fields; photo-like fields are refused. An empty date string clears the date.
- Bad single edits go to `rejected`; only envelope problems are 400 (413 over 256 KB). Deletes past 10 in a batch are rejected one by one.
- `DELETE /api/trees/:key` with `Authorization: Bearer <adminToken>` (returned only by create, HMAC of TREE_KEY_SECRET) removes a tree; used to clean up smoke trees.
- Vercel CLI needs a dash-free placeholder token (`--token proxyinjected`). `vercel link` created root `.vercel/` and `.gitignore`; the pulled `.env.local` was deleted.

- Code-review fix pass (26 Dec 2026, plan-veedu-beta-review-fixes.md): **M5 verified on production.** A temporary guarded endpoint (`app/api/race-test.ts`, admin-token protected) fired 10 parallel create-only puts at one fresh path, 3 runs, on deployment `veedu-family-5nhie36jy-tonyjoyks-projects.vercel.app`. Every run: 1 succeeded, 9 "already exists" errors, 0 other errors, and the winner's ETag matched `head()` (384 ms, 219 ms, 205 ms). Create-only put is atomic, so the versioned CAS is sound. The endpoint deleted its test blobs each run; the throwaway tree used for the token was deleted (GET then 404); the endpoint was removed and production redeployed.
- Same pass: steady-state polls cost at most about 1 `head()` (client seq hint via `If-None-Match` and `?v=`, 60 s warm window, gallop over anchors); retention keeps every 50th version and the latest 20, older ones deleted in a batched `del()` every 10 writes after the response; version files cached 1 day; `linkSpouse`/`unlinkSpouse` ops; server-stamped `updatedAt`; impossible dates and prototype-named fields rejected.

## Plan Change Log

- Production finding: the public Blob CDN served an overwritten blob's old copy for about 5 minutes (age 252 s with max-age 60), query strings did not bypass it, and `cache=0` is refused on public stores. Read-then-`ifMatch` on one path failed every retry (503). Creating a private store was blocked by auto mode. Amended: on the public store each version is an immutable file `trees/<key>/s/<seq>.json`; compare-and-swap is a create-only put of seq+1; the latest seq is found with head() probes from a hint (instance memory, the client's ETag `"s<seq>"`, baseVersion). ETags are now `"s<seq>"`. KEEP: service, applyEdits and the TreeStore interface are unchanged; `TREE_BLOB_ACCESS=private` restores the original one-file design if a private store is connected.

## Review Triage Log

- Pass 1 (self-review; no subagent tool in this session): high 0, medium 2 fixed, low 1 fixed.
  - medium, patched: polls answered from instance memory could show a reload an older tree for 20 s. Window now applies only to GETs carrying an ETag.
  - medium, patched: an empty date string from a form would reject the whole putPerson. Now clears the date.
  - low, patched: dev server sent duplicate security headers.

## Verification

**Commands:**
- `cd app && npx vitest run` -- expected: all pass
- `cd app && npx tsc --noEmit` -- expected: no errors in api/
- curl smoke test on https://veedu-family.vercel.app -- expected: as in the matrix
