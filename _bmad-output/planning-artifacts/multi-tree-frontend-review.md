# Many family trees: code review of the screens and recent fixes

Read-only review, 28 Dec 2026. Commits: 238dd26, 342ca5d, d872221, c3fed09, 22e8c03, 230f1ff, 7e0017a, 146ba3f. I skipped PNGs. Line numbers are at 146ba3f.

Spec:
- `multi-tree-directions-audit.md`
- `multi-tree-built-ux-audit.md`
- `multi-tree-mvp-plan.md`, "As built"
- `multi-tree-backend-review.md`

Checks:
- `npx vitest run`: 44 files and 1051 tests pass.
- `npx tsc --noEmit` and `npx tsc -p api --noEmit` are clean.
- No production calls. Nothing in the repo was changed.

**Verdict:** Nothing leaks a tree key or a code. The backend must-fixes are really fixed, including the parallel races. The four items to do before live are 1, 2, 3 and 4. Each takes a few lines.

## Findings, most severe first

### 1. On a short family name, Back and "Pick another family" lose the results. MUST FIX BEFORE LIVE
`JoinTreeScreen.tsx:47` (`submitted` is state inside `FindFamily`), `:29` (`FindFamily` unmounts while the code page shows), `manyTrees.ts:76` (the short-name check runs before the `last.q === q` check at `:80`).
- **What happens:**
  1. Someone types "Lee" (or "Das", "Kim", "Ng") and presses Search. The results show.
  2. They tap a row, then tap Back or "Pick another family".
  3. `FindFamily` mounts again with `submitted = false`.
  4. `searchStep("Lee", false, last)` returns `hint`.
  5. The page shows "Lee" in the field with no list until they press Search again.
- "Pick another family" only shows when the search had more than one tree, and that happens most with short common surnames. So the link fails in exactly the case it was made for.
- **Fix (one line):** in `searchStep`, check `if (last && last.q === q && q.length >= 2) return { kind: 'local', results: last.results }` before the `short && !submitted` return. Or move `submitted` up into `JoinTreeScreen` next to `typed` and `last`.
- **Add a test:** `searchStep('Lee', false, {q: 'lee', ...})` should return the local results.

### 2. `DELETE /api/trees/:key/code` deletes the whole tree. MUST FIX BEFORE ANYONE USES THE CODE ENDPOINT BY HAND
`vercel.json:12` sends every method on `/api/trees/:key/code` to `/api/tree?key=:key&op=code`. `tree.ts:19-21` (`DELETE`) and `tree.ts:6-10` (`GET`) ignore `op`.
- **What happens:**
  - An owner who tries to "remove the code" with `curl -X DELETE .../api/trees/<key>/code` and the admin token deletes the tree, its backups and its photos. Nothing warns them.
  - `GET .../code` returns the full snapshot. That is harmless, but it is also surprising.
  - The dev server does the same (`dev-server.js:110`).
- **Fix:** in `tree.ts`, `GET` and `DELETE` answer 405 when `op` is set, or when the path ends in `/code`. While there:
  - make the non-code `POST` reply say `Allow: GET, DELETE`, not `Use GET`;
  - add an e2e test that `DELETE /api/trees/:key/code` returns 405 and the tree is still there.

### 3. The code endpoint reads `op` only from the query that the rewrite adds. VERIFY ON A PREVIEW DEPLOY BEFORE USING IT ON THE LIVE TREE
`tree.ts:14`.
- `keyFrom()` (`http.ts:27`) reads `?key=` and falls back to the `/api/trees/:key` path in case the function sees the original URL. The `op` check has no such fallback.
- **What happens:** if Vercel gives the function the original URL `/api/trees/<key>/code`, every call answers 405 `Use GET`. The failure is harmless, but the endpoint never works.
- Only the local dev server has run it (`dev-server.js:125` sets `op` itself). No test covers it on Vercel.
- **Fix:** `if (u.searchParams.get('op') === 'code' || /\/code\/?$/.test(u.pathname))`. Then call it once against a **preview** deploy with a throwaway tree before giving the owner's tree a code.

### 4. After a code is set or changed, join reads a cached tree for up to a minute, and a 404 says "Couldn't reach Veedu". SHOULD FIX BEFORE LIVE (cheap)
`findJoin.ts:117` reads the tree with `{ fresh: false }`, which is the public URL with `max-age=60`. `manyTrees.ts:105-113` turns `not-found` (and `bad-request`) into `OFFLINE`.
- **What happens when a code is set on the owner's existing tree:** the next join within about 60 s can read the tree file from before the code was set. That file has no `findId`, so the reply is 404, and the phone says "Couldn't reach Veedu. Check your connection and try again."
- **What happens when a code is replaced:**
  - The **old** code keeps opening the tree for up to 60 s.
  - The new code answers `wrong-code` for up to 60 s.
  - The test "replacing a code ... the old code stops working" passes only because `MemoryTreeStore` has no cache.
- A tree that was deleted after a search also shows the "no connection" message.
- **Fix:**
  - In `joinTree`, read fresh again before answering 404 or `wrong-code`. This costs one extra read only on a failed try, and failed tries are already limited.
  - In `joinErrorText`, map `not-found` to its own line, for example "This family tree is no longer there. Ask your family for the link."

### 5. Browser or system Back on "Choose a family code" or the join code page leaves the flow. LATER, FIRST IN LINE
`StartScreen.tsx:31` (`step` state) and `JoinTreeScreen.tsx:28` (`chosen` state). These sub-steps are component state, not routes.
- The Back arrow at the top works and keeps the name.
- The Android back gesture and the browser Back button go to the route before. That is the tree (from `/?from=`), or out of the site if the person came by a direct link. Step 2 and the code page lose the typed name.
- Most people in this audience go back with the Android gesture.
- **Fix:** put the step in the URL so it gets a history entry, for example `router.push('/?step=code')` and `/join?pick=<findId>`, and keep `name`, `typed` and `last` in a module-level or context store. Or catch `popstate` on web.

### 6. A family name with under 2 letters or numbers drops the chosen code without saying so. LATER (cheap)
`service.ts:182` and `:221`, `StartScreen.tsx:172-176`.
- For "王" or "!!", the server makes the tree with no code and `findable: false`.
- Step 2 has just said "Anyone who finds 王 and types this code can open and change the tree."
- The Share page then shows the link-only text and no code. The person is never told why.
- **Fix:** in step 1 (`NameFamily.next`), if `normaliseName(name).length < 2`, say so by the field before "Choose a code". Or, on Share after create, when `isNew && !code`, show one line that this name can't be found by search, so they should share the link.

### 7. Some create refusals show the "no connection" message. LATER
`manyTrees.ts:92-102`.
- `checkCreate` counts as a search (`service.ts:150`). After about 30 searches in 10 minutes it answers 429 `find-limit`, which shows as `OFFLINE`.
- A 400 `bad-request` also shows as `OFFLINE`. One cause is a name over 200 characters, because the name field has no `maxLength`. The person is then stuck on step 2 with a misleading message.
- **Fix:**
  - map `find-limit` to `TOO_MANY_SEARCHES`, or to a neutral "Try again in a few minutes";
  - map `bad-request` to a name message;
  - add `maxLength={LIMITS.maxNameLength}` to the name field.

### 8. Code endpoint gaps on the server. LATER
`service.ts:637-681`.
- **No count mark.** This is on purpose, but for these trees backend-review item 7 comes back: if such a tree can't be read when it is deleted, its search entry and `find-ids` file stay, because the mark is what holds the `findId`.
  - Fix: write a separate non-counted mark, for example in a `find-marks/` folder, or have delete fall back to scanning `find-ids` files.
- **A rename that runs at the same time can lose an entry.** If a rename's `reindex` writes the new-name entry between this endpoint's save and its stale-entry sweep, the sweep deletes the new entry. The tree then stays findable under the old name only.
  - This only happens if the owner and the family act within the same second. Accept it, or have the sweep re-read the tree fresh first.
- **A new code does not lift an active join pause.** The guard folder is kept. This is probably right; it should be written down.
- **"Owner-only" means anyone with the admin token.** Every creator's browser receives the token in the create response. The client throws it away, but devtools show it. So any creator can set or change their own tree's code. That is acceptable, but the plan should say "the tree's creator (admin token)".
- **The plan is out of date.** `multi-tree-mvp-plan.md` still says "existing trees get no code" and lists "changing a code" under *Not in the MVP*. "As built" does not mention `POST /api/trees/:key/code`. Add it with its contract.

### 9. Search page details. LATER
`JoinTreeScreen.tsx:53-74`.
- **Retrying is hard.** After a failed search, the effect does not run again until the text changes or `submitted` flips from false to true. Pressing Search a second time does nothing. Fix: a retry counter in the effect deps, bumped on submit.
- **The error stays.** `error` is cleared only by a successful fetch. A `find-limit` message stays under the field while local results show. Fix: clear it when `step.kind !== 'fetch'`.
- **One small gap:** local filtering after a complete answer (`more: false`) never asks the server again. A tree started during the session with the same prefix won't show until the query changes.

### 10. Double taps on "Start the tree" and "Open the tree". LATER (low)
`StartScreen.tsx:163` and `JoinTreeScreen.tsx:165` guard with `busy` from state.
- Two taps in the same frame can both get past the guard. That would make two trees with the same name (counted against 3 a day and shown twice in search), or spend two of the 5 tries.
- React 18 flushing between click events makes this unlikely on web.
- **Fix:** a `useRef` guard.

### 11. `/?from=<key>` puts the tree key in the Start page URL. LATER (low)
`HomeScreen.tsx:92`.
- This is the same kind of exposure as `/t/<key>`. `Referrer-Policy: no-referrer` is set, and history already holds the key.
- Someone who copies "the app address" from Start would share the key.
- **Fix if wanted:** pass a flag (`/?from=tree`) and use `router.back()`, or read the key from `LAST_TREE_KEY`.

## Backend must-fixes from `multi-tree-backend-review.md`: verified

- **1. Parallel join: fixed.**
  - `findJoin.ts:69-75` checks and counts the address before any storage call.
  - Because of the `blockMs` limiter, the 6th request at once waits, so at most 5 are compared per address per instance.
  - `:89-95` writes the try down create-only before comparing and answers 503 without comparing if the write fails.
  - `:96-109` lists the guard folder and refuses when the folder is paused or when the count, including this try, is over 20.
  - A right code gives back the address hit and deletes its own marker.
  - Supabase `list` pages through 1000 at a time (`supabaseStore.ts:118-131`), so the count is complete.
  - Tests `multiTree.test.ts:418` (200 at once from one address: at most 5 compared) and `:427` (30 addresses: at most 20 compared, then `join-paused`) cover it.
- **2. Code-less trees: fixed.** Every create writes a mark (`service.ts:241-245`), and `MAX_TREES` counts marks. Trees made before marks are not counted; the plan says so.
- **3. Parallel create: fixed.**
  - `create.hit` runs before any await (`:196`) and is given back on every failure.
  - After the mark is written, the cap is checked again with a fresh list, and a create that went over takes its tree back (`:258-268`).
  - Test `:160` (20 creates at a cap of 5: at most 5 stay, and marks equal trees).
- **4. Blank `MAX_TREES`: fixed** (`env.ts:38`).
- **5, 7, 10, 12: fixed as described.** The cached no-match lists again. Delete reads the `findId` from the mark. A name under 2 letters is made without a code. Unknown ids count per address. `?check=1` uses the cached count and counts as a search.

## Checked and fine

- **The code endpoint's auth.**
  - The key is checked (HMAC, constant time) before anything else, then the admin token is checked with `timingSafeEqual` and equal lengths (`keys.ts:38-43`).
  - Both checks come before the body is read.
  - The body is capped at 1 KB.
  - The code is cleaned and checked for weak patterns exactly as at create.
  - The token is 256-bit HMAC, so it can't be guessed.
  - The reply holds the snapshot, never the admin token.
  - The log has only the `findId`.
- **The rewrite and the existing routes.**
  - `:key` matches one path segment, so `/api/trees/:key/code` can't capture other paths.
  - `/api/trees/:key`, `/edits`, `/photos` and `/api/trees` route as before.
  - `POST /api/trees/<key>?op=code` and `POST /api/tree?key=..&op=code` reach the same handler with the same auth, which is harmless.
  - A `?key=` query that conflicts with the path is harmless, because the token is bound to the key that is actually used.
  - The SPA fallback `/((?!api/).*)` is unchanged.
- **Function count:** 6 functions (`create`, `edits`, `find`, `join`, `photos`, `tree`). `_lib` and `__tests__` start with `_`, so they are not functions. That is well under 12.
- **No key or code leaks.**
  - `find` returns `{id: findId, name, started?}`, and the client keeps only those fields (`api.ts:142-148`).
  - `join` returns the key only for a right code.
  - The code is only in snapshots, which only key holders get.
  - Error messages hold no key, code or path.
  - Server logs hold `findId`s, counts and HMAC address tags.
  - The new screens have no `console.*`.
  - The phone's "Your family trees" list stores only key, name and last-opened time on the phone (at most 20). It is shown only on that phone, as the plan says.
  - The WhatsApp message and Share page show the code only to people who already have the link. That is the plan's decision.
- **The list removes a tree on 404 only when it is really gone.** `RemoteTreeStore.ts:387` sets `notFound` only for a 404 whose body is our own `not-found` and when no snapshot is held. A platform 404, such as a broken rewrite or a bad deploy, will not empty everyone's lists. `useTree` then forgets the row and clears `LAST_TREE_KEY` if it matches.
- **Stale search results can't attach to the wrong query.** Results are stored with the query they answer (`LastSearch.q`). `seq` drops replies that a newer fetch has overtaken. A reply that lands after the person has deleted letters is stored under its own query and never shown for another one.
- **Back keeps what was typed when using the Back arrow at the top.** On Start, `name` lives in `StartScreen`, so it survives step 2 to step 1. On Join, `typed` and `last` live in `JoinTreeScreen` (apart from finding 1). "Pick another family" shows only after `wrong-code` and when more than one tree was found.
- **Create check, then create.**
  - The check uses the cached count. The real create checks again with a fresh count, so a pass can still be refused on step 2, and that refusal shows the right text (`tree-cap`, `create-limit`, `weak-code`, `bad-code`).
  - When create is switched off, the check answers `create-disabled`, which shows `CREATE_OFF` on step 1, before anyone chooses a code.
- **Link flows and trees without a code are unchanged.**
  - `/` still reopens the remembered tree.
  - `/t/<key>` is untouched.
  - For trees without a code, the Share body, the caution line, the WhatsApp message and the Home banner are word for word as before. The new text appears only when `code` is set.
  - `applyEdits` clones the whole document, so edits keep `code` and `findId`.
  - Renames move the search entry.
  - The server still accepts creates without a code, and they are counted. Only the new UI always sends a code.
  - Every tree since the first commit has `tree.createdAt`, so the code endpoint's `createdAt.slice` is safe on the owner's old tree.
- **Docs commits** (238dd26, 22e8c03, 230f1ff) only change rules and copy. The screens use Parambil and Gomez. The old names remain only in comments and in `src/model/seed.ts`, which only the legacy demo uses.
