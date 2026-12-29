# Code review: batch 1 fixes, story E ("You", "I'm not Rosa") and the privacy page

Commits 7843576, 3f48a71 and 1c3bd2a. Read-only review, 29 Dec 2026.
**Checks run:**
- `npx vitest run`: 1443 of 1443 pass.
- `tsc --noEmit` and `tsc -p api --noEmit`: both clean.
- e2e: not run. It needs the local server, and this review makes no calls to production.

**Verdict.** Nothing must be fixed before live.
- The earlier review's must-fixes 1 and 2 are fixed. Its release condition 3 is met: E ships with the batch.
- I found no new loop, dead end, tree write or fold-state break.
- All findings below are Low. Fix them before story F, or any time.

## Earlier review, re-checked

| Item | Status |
|---|---|
| 1. Full storage | **Fixed.** `safeStore.get` reads memory first, and a successful `setItem` deletes the memory copy (`ui/safeStore.ts:9-29`). `HomeScreen.tsx:88` lands with the value `chooseMe` returns. New vitest case: reads work, writes fail (`me.test.ts`). |
| 2. Live region on "Which one is you?" | **Fixed.** `WhoScreen.tsx:44-49,133-137`: one hidden line, debounced 500 ms ("3 people found" / `No one called "…"`). The list is no longer live. This copies `FindRelativeScreen.tsx:190`. e2e 32 asserts that no row sits inside `[aria-live]`. |
| 3. No way back after a wrong pick | **Met by E:** "I'm not Rosa" on her page, Home's "Which one is you?" link, and "Not now" clears her. |
| 4. Married-into rule | **Fixed** for the widow (husband missing or "Name not added"), remarriage, gender not set, and the married-in man on "Which one is you?". Edge cases remain: findings 1 to 3. |
| 5. Sweeps and Home marker | **Fixed:**<br>- `homeMarker` / `expectHome` ("Add a family").<br>- Welcome, Who and /privacy rows added to 08 and 09.<br>- 36 counts exactly one Maria. |
| 6. In-memory "same as" | **Fixed:** `PersonFormScreen.tsx:356` filters by `choosable` in self mode. e2e 36 covers it. |
| 7. Browser Back after the plain welcome | **Fixed** through `opened` (`HomeScreen.tsx:29,72,89`). |
| 8. Remount pushes again | Not changed. Still no live path triggers it. |
| 9. Joining skips the question | **Fixed:** `openTreeEntry(key, { ask: true })` (`JoinTreeScreen.tsx:180`) and `HomeScreen.tsx:45`. e2e 32 covers both a new phone and a phone that knows her. |

## Checked, no issue found

### Routing, Back and deep links
- E adds only plain `router.push(whoHref(key))` (non-entry) calls: Home's link at `HomeScreen.tsx:171` and "I'm not Rosa" at `PersonScreen.tsx:412`. From each:
  - Back pops.
  - "Not now" calls `passMe`, then `landOnFamily` to the home family.
  - A pick calls `landOnFamily`, which dismisses to Home and pushes. The stack does not grow.
- No loop. Deep links are unchanged; the `inner` path is still `page`.
- /privacy sits outside `/t/[key]`, so it never triggers an opening.
- Its Back falls back to `/?new=1`, which is Start with no auto-reopen. It is not a dead end.

### The "You" tag
- One source: `TreeGate` → `YouContext` (`common.tsx:57-59`). It is `choosable` only, so an in-memory or deleted `me.id` shows no tag.
- `PersonRow` (`kit.tsx:667-673`) never shows the tag on placeholder or family (square) rows.
- Every person row carries `personId` or `rowId`:
  - family page members, and the children row (`FamilyScreen.tsx:198,335`)
  - Search, both lists, and Dates (`SearchDatesScreens.tsx`)
  - a person page's relatives
  - Who, Find relative, Same person and Join's Choose
  - "Already in the tree?"
- Her heading reads "Elsa, you, woman" (`PersonScreen.tsx:128`).
- `useMe` is a `useSyncExternalStore` that `writeMe` notifies, so the tag moves at once. `noteFamilyVisit` writes only when `last` changes, so there is no re-render loop.

### Her household opens the first time
- `FamilyScreen.tsx:79-99`: `openYou` is `memory.you !== you`. The path to her is unfolded on first paint, and the effect saves those keys as `false` plus `you`. After that, `openYou` is false.
- `chooseFold` spreads `...m`, so `you` survives her own Show and Hide (`fold.ts:48-50`). `seen` is unchanged when only `openYou` fires.
- If "Not now" leaves `you` null, the next write drops `you`. Choosing her again opens it once more, which is acceptable.
- She keeps the lines she opened or closed elsewhere.

### No tree writes
- The diffs of all three commits add no `store.apply`, API call or edit.
- New writes go only to `veedu.me.<key>`, the fold key (`you`), and the in-memory `requested.ask`.
- The married-into change is read-only, and so are "Add yourself" filtering and Join's `openTreeEntry`.

### The married-into rule against the model
- `spouseIds` are appended on link (`edits.ts:191-192`), so "linked last" means the last in `spouseIds`.
- Children come elder first (`graph.ts:92`). Reversed, the youngest's family wins a tie, because the comparison is strict `>`.
- `other()` never returns her own family.
- A woman with a husband from her own family (a same-family couple) gets one family.
- vitest covers: widow (husband missing), widow ("Name not added"), remarriage (4 shapes), children in two families (most, then tie), gender not set, and the married-in man on Who.

### The privacy page
- `PrivacyScreen.tsx:15-23` matches `design/veedu/PRIVACY-NOTE.md` word for word: the title and five lines. There is no Accept.
- The email `veedusupport@gmail.com` is a real `<a href="mailto:…">` with `user-select: text`.
- Links:
  - Start, in both variants ("How Veedu keeps your tree private").
  - The Share sheet's last line ("Privacy"). This sheet is used on Home and on family pages.
  - The beta notice ("Read more"). It appears on Home only, the notice's only place.
  - Each is a `TextLink`: role link, 48 px minimum height.
- Routing:
  - `app/src/app/privacy.tsx` routes it.
  - `app.json` has `web.output: "single"`, and `vercel.json` rewrites `/((?!api/).*)` to `/index.html`. So **/privacy works as a direct URL on Vercel.**
  - `dev-server.js` sends non-API paths to the SPA the same way. 08 checks the direct URL and a reload.
- `useDocumentTitle` restores the old title on blur.

## Findings, most severe first (all Low; none must be fixed before live)

### 1. Low: a married-in man with no birth family is listed under his wife's family but lands on the home family
- **Where:** `model/me.ts:57-81` (`marriedFamilyId` skips men), `me.ts:88-96` (`myFamilies`), `me.ts:103-108` (`landingFamily`).
- **What happens:** `whoGroupOf` (`who.ts:51-57`) places him under his wife's family through `otherFamilies`. But `myFamilies` is empty for him, so `landingFamily` falls back to `homeFamily`. When his wife's family is not the home family (for example, the second family of a two-family tree), he picks himself under Chempakamattom and lands on Kokkad. Story F would also give him no tab.
- **Fix:** in `landingFamily`, when `mine` is empty, use `whoGroupOf(index, p)` before `homeFamily`. Add a vitest case.
- **Live?** No.

### 2. Low: remarriage where the first husband is "Name not added" and fathered her children
- **Where:** `me.ts:65-71`.
- **What happens:** placeholders are filtered out before the `withKids` check. A widow whose children's father is a "Name not added" placeholder, and who then married a real man from another family, gets the second husband's family, not her children's. This differs from the spec's "the one she has children with".
- **Fix:** if no real husband has children with her, but her children are tied to a placeholder father, prefer the children's family (rule 2) over `husbands[0]`.
- **Live?** No. This is rare.

### 3. Low: a couple with both genders unset take each other's family
- **Where:** `me.ts:68`. The filter `p.gender == null && s.gender !== 'f'` lets each partner treat the other as the husband.
- **What happens:** the man (gender unset) gets two families, and Who lists him under his wife's family. Section 8 says a man has one family, but with gender unknown there is no way to tell.
- **Fix:** none needed. Record it in spec section 3 as accepted.
- **Live?** No.

### 4. Low: `writeMe` during Home's render notifies `TreeGate`
- **Where:** `HomeScreen.tsx:43` (rule 7 clears a stale id inside `decideEntry`, which runs during render) and `ui/me.ts:25-28` (listeners are called synchronously).
- **What happens:**
  - `TreeGate`'s `useSyncExternalStore` gets an update while `HomeEntry` renders.
  - Dev React warns "Cannot update a component while rendering a different component".
  - Production schedules a re-render and works. `decided` caches the step, so nothing runs twice.
- **When:** only when her chosen person was removed or merged.
- **Fix:** notify in a microtask (`queueMicrotask(() => listeners.forEach(...))`), or do the rule-7 write in an effect.
- **Live?** No.

### 5. Low (a11y): "Read more" is vague out of context
- **Where:** `ui/kit.tsx` Banner `onMore`, and `HomeScreen.tsx:131`.
- **What happens:** in a screen reader's list of links, "Read more" does not say what it opens.
- **Fix:** `accessibilityLabel="Read more about privacy"`. It starts with the visible words, so it still meets WCAG 2.5.3 (Label in Name). `TextLink` already takes the prop.
- **Live?** No.

### 6. Low (test quality): suite 33 does not show that the household would be folded without "You"
- **Where:** `e2e/33-you.test.js:57-62`.
- **What happens:** the first test shows Elsa's row visible and then hides it. Nothing asserts that, on a phone where nobody is chosen, Joseph's line starts folded. If the default fold rule changed, the "opens the first time" check would pass without testing anything.
- **Fix:** add a control. A fresh phone with `{ id: null, asked: true }` on `/t/<k>/family/<P>` should show "Show Joseph's wife and children" and no "Elsa." row.
- **Gaps in 33:**
  - The Dates page and Find relative rows, which use the `withYou(accessibilityLabel)` path, are covered only by vitest (`avatar.test.ts`).
  - Nothing shows that a pending open or a choice on another line survives the first "You" open.

### 7. Low (test quality): suite 38 opens Start only with no trees
- **Where:** `e2e/38-privacy.test.js:118-134`.
- **What happens:** only `/?new=1` is used, the no-trees welcome. The trees-list variant, which has the link below the list and a pinned button, is not tapped. The 09 sweep reaches /privacy only by direct URL.
- **Fix:** seed one remembered tree and tap the link from the list variant too.

### 8. Low: the note's build notes give the wrong word count
- **Where:** `design/veedu/PRIVACY-NOTE.md`, the notes section ("About 55 words").
- **What happens:** the five lines are about 85 words. e2e 38 shows they still fit one screen at 375 × 812, so this affects the doc only.
- **Fix:** change it to "About 85 words".

### 9. Info (from before this batch): an opening request lapses after 3 s
- **Where:** `ui/entry.ts:81`.
- **What happens:** on a slow phone, joining with the code or opening from Start's list may take more than 3 s before the tree loads. The joiner then lands on Home without the question and is asked on the next open. This is not a dead end.
- **Fix:** take the request when the tree's Home first renders, whatever the time (keep it keyed by tree), or raise the window to about 15 s.

## Suites reviewed

- **30, 31 (new test for an empty tree), 32 (live region, hairline, join), 36 (exactly one Maria, in-memory Mary):** sound. They assert Home with `expectHome`, not with the title.
- **33:** good coverage of every way back from a wrong choice (UX audit must-fix 1), and of 320 px and 200%. See finding 6.
- **38:**
  - Checks the exact copy as list items, no button with words, one screen, the mailto `href`, selection and 48 px links.
  - The `overflow` helper's `&&`/`||` precedence is loose but works.
  - See finding 7.
- **08 and 09:** welcome, Home, Who and /privacy rows, with Home reached through `openHome`.
- **17:** joining now goes through Who and then "Not now". Correct.
