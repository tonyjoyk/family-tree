# Story 5 backend (starter): code review of dae2635

Scope: the API, mock server, dev server and vercel.json changes in dae2635. I ran `npx vitest run` (1328 pass), `tsc --noEmit` and `tsc -p api --noEmit` (both clean), and a local smoke test on the dev server (file store, scratch folder). I did not call production.

**Verdict:** nothing blocks deploying this backend as it is. No client sends `starter` yet and REQUIRE_STARTER is off, so live trees and old pages behave as before. Fix findings 1 and 2 before the starter form (story 11) goes live. Fix finding 3 before the OTP step reads keeper files.

## Findings, most severe first

### 1. Malayalam names typed with ZWJ or ZWNJ are refused (Medium; fix before the starter form goes live)
- **Where:** `app/api/_lib/starter.ts:18`. The character set is `[\p{L}\p{M} .'’-]`. U+200D (ZWJ) and U+200C (ZWNJ) are Cf, so they fail.
- **Failure:** I checked `അവന്\u200D` (old-style chillu) and `ശ്രീ\u200Cകുമാർ`. Both returned `null`, so the API answers 400 bad-starter-name. Many Malayalam keyboards still type chillus as virama+ZWJ and use ZWNJ to break conjuncts. A Kerala family cannot type the starter's name, and the message "Type your name in letters only" doesn't tell them why.
- **Fix:** allow `\u200C\u200D` only straight after a letter or mark and before a letter (for example `(?<=[\p{L}\p{M}])[\u200C\u200D](?=\p{L})`), and drop any other ZWJ or ZWNJ. Add test cases. Check whether tree and family names, which `validate.ts` doesn't restrict, should follow the same rule.

### 2. "No digits, so no link" does not hold: domains get through (Medium; fix before the form goes live)
- **Where:** `starter.ts:18`, and the claim in `sharing-v3-architecture.md` 1.2.
- **Failure:** letters plus `.` are allowed, so `Visit scamsite.com` or `bit.ly` passes. The search entry shows the starter's name to anyone who types 4 letters. React shows it as plain text, but people can still read and type the domain.
- **Fix:** refuse a dot between two letters unless it ends an initial. For example, reject `/\p{L}{2,}\.\p{L}/u` and allow `A.` and `A. B.`. Also limit runs of marks: `ab` followed by 58 combining marks passes today ("Zalgo" text in search results). Allow 3 or 4 marks in a row, which covers Malayalam.

### 3. Keeper file overwritten on a public, cached path; the admin compare can read a stale copy (Medium/Low; fix before the OTP reads keepers)
- **Where:** `service.ts:746-750` (setStarter reads, compares, then overwrites with `{}` options); `blobStore.ts:284` (a non-tree path goes straight to `api.get`); `sdkBlobApi.get` (no `useCache:false` for public); the create write at `service.ts:~262`, which sets no `cacheMaxAge`.
- **Failure:**
  - **Vercel Blob:** a `fresh` read of a public non-tree path goes through the CDN. Blob's own notes say an overwrite stays stale for about 5 minutes. If the admin corrects A to B and then back to A inside that window, setStarter reads the stale A, skips the write and leaves keeper = B, tree = A. It can also carry `phoneConfirmed` over from the wrong record.
  - **Old ciphertext lingers:** the keeper is written with the store's default cache lifetime (Blob up to about a month, Supabase public about 1 h). Anyone who reads the public URL can still get an old copy after a correction or after the tree is deleted. It is encrypted and the path is secret, so the privacy impact is low.
  - **Supabase:** `fresh` reads use the authenticated endpoint, so the compare is correct there.
- **Fix:** do any one of these.
  - Write keepers with `cacheMaxAge: 0`.
  - In setStarter, always rewrite instead of comparing against a CDN read.
  - Give each keeper version its own name, written create-only as the spec says.
- **Spec drift:** the spec says "written create-only" (1.1) and "cannot be changed in the beta" (1.2). The admin route (D3) changes both, so update the spec.

### 4. Search-entry filename too long on the local file store; the undo then leaves the keeper behind (Low; dev and e2e only)
- **Where:** `directory.ts:38-41` (`entryPath`, where startedBy is not capped in bytes); `service.ts:257` (takeBack puts the keeper last); `fileStore.ts:53` (deletes stop at the first error).
- **Failure:** reproduced locally. A 60-letter Malayalam name plus the same starter gives a filename component of about 665 bytes, over ext4's 255. Create answers 503. takeBack then fails on the same path with ENAMETOOLONG ("create undo failed"), and the sealed keeper file is left with no tree.
  - Production limits are fine: Supabase keys peak at about 693 chars (limit 1024), and Vercel Blob's limit is 950.
  - A 60-letter non-Latin tree name already exceeded 255 bytes before this commit. The starter makes it reachable at about 57 Malayalam code points across the two names.
- **Fix:** in takeBack, delete the keeper first or on its own (`Promise.allSettled` per path). Optionally, have FileTreeStore hash long names. No production change is needed.
- **Also:** on Blob, a failed batch `del` in takeBack would orphan the keeper the same way. It stays encrypted under a secret path, with no sweep to remove it.

### 5. A rename after a failed search update leaves a duplicate search result (Low; can wait)
- **Where:** `service.ts:424-433` (`reindex` deletes only the exact old path).
- **Failure:**
  1. setStarter saves `startedBy`, then its search step fails with 503. The tree now has a starter, but its entry still has 3 parts.
  2. The tree is renamed before the admin retries.
  3. reindex builds `old` with startedBy (that path doesn't exist), writes the new 4-part entry and deletes nothing.
  4. Search now shows the tree twice: under the old name with no starter, and under the new name.

  A setStarter running at the same time as a rename's deferred reindex can do the same. Retrying setStarter cleans it up, because it deletes every entry with that findId.
- **Fix:** in reindex, list the folder and delete every entry with this findId except `neu`, as setTreeCode and setStarter already do.

### 6. Concurrent or half-failed admin calls can leave the keeper and tree out of step (Low; can wait)
- **Where:** `service.ts:744-776`. The keeper is written before the tree's compare-and-swap and outside it.
- **Failure:** two calls at once (A and B) can end with keeper = B and tree = A. If the keeper write succeeds and the tree save then fails (503 or 423), the keeper holds the new starter and the tree the old one. Nothing reads keepers in the beta, and a retry fixes it.
- **Fix:** after a successful save, if `saved.startedBy !== name`, rewrite the keeper. Or document "retry until 200" in the admin runbook.

### 7. Admin route and create disagree on trees with no code (Info)
- **Where:** create refuses a starter without a code (`service.ts:200`). setStarter accepts one on any tree, and a test (`starter.test.ts` "works on a tree with no code") covers that.
- **Fix:** probably intended, for trees made before codes. Write it into the spec.

### 8. The client drops `startedBy` and `findId` (Info; frontend story)
- **Where:** `src/remote/api.ts:37-49` (`snapshotFromWire`) and `api.ts:150` (find results) keep only known fields. `src/beta/model/types.ts` declares both, but they never reach the app.
- **Impact:** this is not a regression, because old behaviour is unchanged. The frontend story needs both mappers updated, plus mockServer parity tests.

### 9. Phone numbers are not fully normalised (Info; before the OTP)
- **Where:** `starter.ts:27-28`. `0091 98470 12345` is stored as `00919847012345`, and `+91…` as `+919847012345`. Per D4, no country is guessed, but turning a leading `00` into `+` is safe and helps the OTP match numbers later.

### 10. Rollback (Info)
As the spec notes, old code can't parse 4-part entries. If anyone uses the admin route or story 11 and the server is then rolled back, those trees drop out of search. Avoid using `/starter` until this build is accepted.

## Checked and fine
- **Live trees and old clients:**
  - The 3-part regex is still end-anchored. Base64url has no dots, so 3-part and 4-part entries can't be confused.
  - Old entries parse with no `startedBy`.
  - Find results, rename (`reindex`) and set-code all carry `startedBy`.
  - Create without a starter behaves as before. The only differences are an extra counts-only log line and `findId` in the snapshot, which old pages ignore.
  - Join and find are unchanged. `parseDoc` keeps unknown fields, so `startedBy` survives edits.
- **Order of checks:** the starter is checked before the per-address limiter is counted and before any storage call. REQUIRE_STARTER is checked first too.
- **The number never leaks:**
  - It is absent from all answers, errors, search entries and the tree file. Error messages never echo input. The logs record only `{starter, findable, copyIn}`.
  - The local smoke test found no number in any stored file or log line.
- **Crypto:**
  - AES-256-GCM with a random 96-bit IV per seal, and the tree key as AAD.
  - The full 16-byte tag is set before `final()`, so tampering is rejected (tested).
  - Key = HMAC(secret, "keeper-key-v1"). No other HMAC input can equal that label: key MACs are over 12 raw bytes, and every other label has a prefix (`admin:`, `photos:`, `keeper:`, `find-id:`, …).
  - The envelope carries `v:1`.
- **Keeper path:** a 192-bit HMAC tag of `keeper:<key>`. It can't be guessed without the secret.
- **Admin route:**
  - Order: verifyKey (404), then a timing-safe token compare (403), then a 1 KB body cap, then checkStarter.
  - A 256-bit token makes a rate limit unnecessary.
  - It changes only `startedBy`, never people or families (tested).
  - GET and DELETE on `/starter` answer 405.
- **Name in search:** stored NFC. Base64url round-trips exactly (verified via the dev server: `TWlubmllIENvY2FyZA` decodes to "Minnie Cocard"). Bidi and other Cf controls are refused.
- **Compatibility:**
  - No enums or parameter properties.
  - `starter.ts` has no Node imports and is used by the mock. `keeper.ts` (node:crypto) is imported only by service.ts.
  - The mock follows the create and find rules.
  - The dev-server route and the vercel.json rewrite are added, and the rewrite comes before `/api/trees/:key`.
  - Delete removes the keeper, and missing paths are fine on every store.
