# Many family trees, backend: code review of 3c66e56

Read-only review, 28 Dec 2026. Scope: `app/api/_lib/{directory,familyCode,findJoin,limits,service,env}.ts`, `api/find.ts`, `api/join.ts`, client `src/remote/{api,myTrees,useTree,mockServer}.ts`, `scripts/blob-budget.js`, tests. Spec: `multi-tree-mvp-plan.md` sections 3 to 5 and "As built". Line numbers are at 3c66e56. (`service.ts` in the working tree has another agent's uncommitted `?check=1`, so its lines there run about 21 later.)

Tests: `npx vitest run api src/remote` passes 406 tests. `tsc -p api --noEmit` and `tsc --noEmit` are clean. I confirmed findings 1 to 3 and 4 with throwaway tests in the scratchpad against `MemoryTreeStore`. Nothing in the repo was changed.

## Findings, most severe first

### 1. Join limits do not hold when requests run in parallel. MUST FIX BEFORE LIVE
`findJoin.ts:68` (address check), `:84-86` (tree check), `:97` (compare), `:100` and `:103` (counting).
- Both limits are checked **before** any attempt is counted, and attempts are counted only **after** the code is compared. Parallel requests all pass the checks before any of them is counted.
- **Confirmed:** 200 parallel `POST /api/join` from **one** address with codes 48200 to 48399 came back as one 200 (the key) and 199 403s. There was no 429 and no pause. An attacker who knows the name (4 letters) gets the findId from search and can try the whole code space in a few bursts. The limit is then Vercel's concurrency, not 5 per address or 20 per tree.
- The pause is triggered only by the `p.` file, and only a request that itself computes `wrong >= 20` writes it (`:101-104`). **Confirmed:** after 30 parallel wrong codes there are 30 `w.` files and no `p.` file. The next try from a new address is still compared, so the right code returns 200.
- If writing the wrong-try file fails (`:103`), the reply is 503, not 403. The attacker still learns that the code was wrong, but the try is never counted.
- **Fix:** reserve first, then check.
  1. Count the address first: call `limiters.joinWrong.hit` before any await. Give the hit back on a right code (add `Limiter.undo`).
  2. Write the attempt marker `w.<ms>.<rand>` (create-only) **before** comparing.
  3. Then list the guard folder. Refuse with 503 `join-paused` when there is a live `p.` file **or** `recentWrong` (now including this attempt) is over 20. Supabase list is read-after-write, so of K parallel requests at most about 20 get to compare.
  4. On a right code, delete your own marker.
  5. If the marker write fails, answer 503 **without** comparing.
- Also add the Vercel WAF rate rule on `/api/join` that is already planned in `hosting-decisions.md`.
- **Tests to add:**
  - `Promise.all` of 30 wrong codes from one address leaves at most 5 compared and the rest answered 429.
  - 30 wrong codes from 30 addresses leave at most 20 compared, and the next right code gets 503.

### 2. Trees made without a code have no cap. MUST FIX BEFORE `ALLOW_TREE_CREATE=1`
`service.ts:144` and the code-less branch through `:205`.
- Once create is on, anyone can `curl POST /api/trees` with no `code`. The tree cap (`MAX_TREES`) does not count or limit these trees. The only check is 3 a day per address, kept separately on each warm instance.
- Each tree can hold 200 photos of up to about 220 KB. A few hundred code-less trees would fill the 1 GB free storage. The doc says this path is only for the old Start screen, but the server does not know which screen called it.
- **Fix:** ship the release that turns create on with codes required: no `code` means 400 `bad-code`. If code-less creates must stay, count them toward the cap too (for example a marker file in a second secret folder).

### 3. The tree cap and the create limit can be passed by parallel requests. MUST FIX BEFORE LIVE (cheap)
`service.ts:153` (`create.wait`), `:166` (cap check), `:205` (`create.hit` only after success).
- **Confirmed:** 20 parallel creates with a code from one address, with `maxTrees: 5`, gave 20 trees (201). The cap is 5 and the address limit is 3. The overshoot is only limited by how many requests run at once.
- **Fix:**
  1. Count the address before the awaits (`hit`), and give the hit back on a 4xx or 5xx.
  2. After the search entry is written, list the folder again with `fresh: true`.
  3. If the count is over the cap, take back your own tree with the same undo path used at `:197-200`, and answer 403 `tree-cap`. Parallel creators may both back out; that is acceptable.
- **Test:** 20 parallel creates at cap 5 end with at most 5 findable trees.

### 4. `MAX_TREES=""` makes the cap 0. Later (one-line fix)
`env.ts:37-40`.
- `Number('')` is 0, so an empty or blank `MAX_TREES` in Vercel refuses every create with a code (403 `tree-cap`). **Confirmed:** `maxTreesFromEnv('') === 0`. `blob-budget.js:21` treats blank as unset, so the two disagree.
- **Fix:** `if (!v?.trim()) return LIMITS.maxTrees;`. Add `''` and `' '` to the existing test.

### 5. A new tree is not found for up to a minute on other instances. Later (polish)
`service.ts` `findEntries` (`:107`) and `LIMITS.findCacheMs = 60_000`.
- Create clears the cache only on its own instance. A relative who searches right after the creator shares the name may land on another warm instance and get "No family tree found" for up to 60 s. Deleted or renamed trees also show for up to 60 s (join then answers 404, which is harmless).
- **Fix:** when a cached search finds no match, list once more with `fresh: true` (the per-address find limit already bounds this). Or cut the cache to about 15 s.

### 6. Two quick renames can leave a stale search entry. Later
`service.ts:337-351` (`reindex`).
- The jobs run after the response and can finish out of order. Example: A to B, then B to C. If the second job writes C and deletes B before the first job writes B, then entries for both B and C stay.
- A failed job (it is best effort) also keeps the old name for good.
- `matchEntries` dedupes by findId, so search shows one of the names, chosen arbitrarily. `countTrees` dedupes too, and delete removes every entry for the findId, so this is only staleness.
- **Fix:** in the job, read the tree fresh, write the entry for its *current* name, then delete every other entry with this findId (one list).

### 7. Delete skips search clean-up when the tree cannot be read. Later
`service.ts:584-586` and `:603` (`if (doc?.findId)`).
- If the read fails (throws or is unparseable), the tree files are deleted but the search entry and the `find-ids` file (which holds the key) stay. The tree is still listed in search, still counts toward the cap, and join answers 404.
- **Fix:** when `doc` is null, list the search folder, read each entry's `find-ids` file (at most `MAX_TREES` reads) and delete the ones whose key matches. Or refuse the delete (503) so it can be run again.

### 8. The per-address limits are weak by design. Later
`directory.ts:121-125`.
- The counts are kept on each instance separately (this is documented).
- IPv6 clients can rotate addresses inside their /64 at no cost.
- A request with no address header skips all address limits. That is fine off Vercel, but it fails open if a proxy is ever put in front.
- Spoofing `x-forwarded-for` is **not** a problem on Vercel: Vercel overwrites the header with the client address, so the first entry can be trusted.
- **Fix:** key IPv6 addresses by their /64. Put requests with no address in one shared `unknown` bucket instead of skipping them. Rely on the WAF rule for limits across instances.

### 9. Anyone can pause joining for any tree. Later (accepted in the plan)
- 4 addresses × 5 wrong codes = 20 wrong codes, which pauses code-joining of any findable tree for an hour, and this can be repeated. The findId comes from search.
- Links keep working, so this is accepted for the beta. Look at slowing tries down (growing delays) instead of a hard pause after the beta.

### 10. Some names can never be found. Later
`familyCode.ts:228-232`, `findJoin.ts:29` (the 400 for under 2 letters).
- A name that normalises to fewer than 2 characters can never be found, even typed in full. Examples: one CJK character such as 王, a single letter, or a name of only punctuation or emoji. The create still succeeds and the snapshot says `findable: true`.
- **Fix:** at create with a code, refuse (or warn in the UI) when `normaliseName(name).length < 2`. Or allow an exact 1-character match.

### 11. Long names lose matches past 60 characters. Later
`directory.ts:28-31`.
- A search entry keeps 60 code points of the name. A query whose normalised form runs past the stored part does not match.
- **Fix:** cut the normalised query to the normalised length of the stored name before calling `startsWith`, or cut the query to 60 code points first.

### 12. Some storage calls have no rate limit. Later
- Join with a random but well-formed id reads storage (`findJoin.ts:72`) and returns 404 without counting toward any limit. Ids are 96-bit random, so there is no enumeration risk, but it costs Supabase requests. Count 404s in an address limiter.
- The **uncommitted** `POST /api/trees?check=1` (`canCreate`) does a fresh `list` on every call. Its address check only reads the counter and never adds to it, and it skips the cache. Use the cached listing (`fresh: false`) and count calls with the find limiter.

### 13. The weak-code rule is minimal. Later
- `familyCode.ts:174-178` refuses only repeats and straight runs (26 codes). That is fine for the beta.
- Later, consider refusing `12121`-style patterns and common ones such as `00001` or `10000`.

## Missing tests
- Parallel join, from one address and from many (finding 1).
- Parallel create at the cap and at the address limit (finding 3).
- `MAX_TREES` blank (finding 4).
- Rename jobs running out of order, and a failed rename job (finding 6).
- Delete when the tree cannot be read (finding 7).
- A name that normalises under 2 characters (finding 10).

## Checked and fine
- **No key or code in search.** `find` returns only `{id: findId, name, started?}` with `Cache-Control: no-store`. The test covers it. The key comes back only from join with the right code, also `no-store`.
- **The code is only given to key holders,** in the snapshot. Tree files in the public bucket already sit under the key, so nothing new is exposed. The spec says the same.
- **Logs.** The wrong-code log has the findId (already public via search), the count, the pause flag and an 8-character HMAC tag of the address. It never has the code, key or IP. Errors are logged as `String(err)`, which for Supabase holds only the status.
- **Paths.**
  - Folder and file names are HMAC-SHA256 of `TREE_KEY_SECRET`, cut to 22 or 32 base64url characters (132 or 192 bits), so they cannot be guessed. The search folder, the `find-ids` names and each guard folder all work this way.
  - The findId is 96 random bits.
  - Base64 tree names can only be seen by listing the bucket.
  - Listing is the one control for the whole bucket, and `trees/<key>/` already puts keys in paths, so this commit adds no new kind of exposure. Re-check once, with the **anon** key as well as with no key, that `storage.objects` has no SELECT or list policy.
- `find-ids` reads use the authenticated (fresh) endpoint. The key read from it is checked with `verifyKey`, and `doc.findId === id` is checked again.
- **Input checks.** Codes are compared in constant time and cleaned the same way at create and join. A malformed id or code gets 400 before any storage call. The join body is capped at 1 KB, and `FIND_ID_PATTERN` is strict.
- **Counting rules.** Right codes never count. The address wait is 15 minutes. The pause clears after an hour, and stale guard files are deleted in the background.
- **Create.**
  - Weak codes are refused before any storage call.
  - The code-less path writes no search files and makes no list call (tested).
  - If a search file write fails, the tree and both search files are deleted and the reply is 503.
  - All new files are written create-only.
- **Delete.** It removes entries under any name, the `find-ids` file and the guard files before the tree, and answers 503 (keeping the tree) if that fails.
- **Rename.** `renameTree` and undo both save through `casSave`, so both move the search entry.
- **Photo total cap.** It is checked inside `refuse()` against each fresh read, and replacing a person's photo is still allowed.
- **Client.** `myTrees` keeps only key, name and last-opened time on the phone, at most 20 rows, and drops a row on 404. `snapshotFromWire` passes `code` and `findable`. The mock server follows the same rules as the real one.
