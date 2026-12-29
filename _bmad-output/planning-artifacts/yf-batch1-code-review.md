# Code review: Your families step 1, batch 1 (stories A, B, C, D, H)

Commits 6d9778a, be33e83, 0c48362, 44fec36, 6eb1d48, 6425ecd. Read-only review, 29 Dec 2026.
Checks run: `npx vitest run` 1434/1434 pass; `tsc --noEmit` and `tsc -p api --noEmit` clean. e2e not run (no production calls).

**Verdict.** No data-loss path and no navigation loop found. Two items to fix before live (1, 2), one release condition (3). The rest can follow.

## Findings, most severe first

### 1. Medium: a full store crashes "Open the Parambil tree" on a link for one person. Fix before live (two lines)
- `app/src/beta/ui/safeStore.ts:12-19`: `get` returns `localStorage.getItem(k)` whenever storage exists. It reads the memory fallback only when `getItem` throws. When storage is full, `setItem` throws, so `set` writes to memory, but `get` still reads the old value (or null) from localStorage. Fold choices and `me` are then lost silently. The tree cache uses the same localStorage (AsyncStorage on the web), so a full store is possible on a phone with a large cached tree.
- `app/src/beta/screens/HomeScreen.tsx:81`: after `chooseMe(key, named)`, the code calls `landingFamily(index, treeName, readMe(key)!)`. With a full store, `readMe` returns null, and `landingFamily` reads `me.id` and throws a TypeError. The "For Rosa" open then hits the error boundary.
- **Fix.** Use the value `chooseMe` returns: `const me = chooseMe(key, named)`. In `safeStore`, prefer memory when a write fell back to it (`if (memory.has(k)) return memory.get(k)!`), and delete the memory copy after a successful `setItem`. Add a vitest case where `getItem` works and `setItem` throws. `me.test.ts:191` covers only the case where `getItem` throws.

### 2. Medium (a11y): "Which one is you?" reads the whole list aloud on every keystroke. Fix before live
- `app/src/beta/screens/WhoScreen.tsx:126`: `aria-live="polite"` wraps the entire result area, which holds up to 40+ rows, the button and the no-match line. Each typed letter re-announces every row. The spec (section 7) says the count is announced as on Search.
- **Fix.** Copy `FindRelativeScreen.tsx:189`: a visually hidden live region with one short line ("3 people found" / `No one called "Maria" in this tree yet.`). Remove `aria-live` from the list.

### 3. Medium: batch 1 alone has no way to undo a wrong pick or a "Not now". Release condition: ship with story E
- After a mis-tap on "Which one is you?", "I'm not Elsa" exists only on the greeting line, and it goes when she leaves the page. After "Not now", nothing reopens the question. The Home link (rule 6) and the "I'm not Rosa" at the end of her own page are story E.
- She is never stuck: Back still reaches Home. But every open then lands on the wrong family's page until site data is cleared, which is likely for an elderly user who mis-taps.
- **Fix.** Don't deploy batch 1 without E. If it must go first, add a temporary "Which one is you?" link on Home.

### 4. Medium (before story F; low for batch 1): the "married into" rule misses two real shapes
`app/src/beta/model/me.ts:50-61`, `app/src/beta/model/who.ts:48`. Checked against `pagePeople` and `otherFamilies` (`labels.ts:115`):
- **Same-family couple:** correct. The husband's family equals her own, so she has one family.
- **Married-in man (son-in-law):** he gets one family, his own, which matches plan section 8. But when he has no birth family (`familyId` null, the common "Not sure yet" case), "Which one is you?" lists him under "No family yet" at the very end, although the Parambil page shows him under his wife.
- **Missing spouse:** a widow whose husband is not in the tree, or is a "Name not added" placeholder, but whose children were born Parambil. Rule 3 puts her on the Parambil page. `marriedFamilyId` ignores children, and `joinedFamilyId` was cleared when she was linked (11-married-in). So she lands on, and is listed under, her birth family. Story F will then give her no Parambil tab.
- **Remarriage:** the first non-female spouse in index order wins, which is arbitrary. Acceptable at "two at most", but prefer a living spouse.
- **Gender not set:** a married-in woman with no gender falls back to `joinedFamilyId` only.
- **Fix.** For women (and gender null), take the spouse's birth family, else a child's birth family, which is rule 3 of `otherFamilies(...).linked`. In `whoGroupOf`, when there is no birth family, use where the family page places the person.

### 5. Low-Medium (test quality): Home lost its first-open coverage, and the new screens are not in the sweeps
- `e2e/08-routes.test.js:43` ('S1 tree home') and `e2e/09-a11y-phones.test.js:40` ('S1') open `/t/<key>` in a fresh context. The marker is "Kokkad/Chempakamattom family tree", which is also the welcome page's title. So their first-open checks now audit the welcome page, not Home, at 200% and 320, for unnamed controls and small targets. The builder did not edit these rows, but this is the effect.
- The welcome page and "Which one is you?" are in neither sweep. The plan says "the wrap and accessibility e2e checks cover every new screen".
- In `32-which-one-is-you.test.js:181` and `36-add-yourself.test.js:83`, "Back reaches Home" is asserted with `expectText('Parambil family tree')`, which the welcome page also satisfies.
- `h.openHome` taps whatever shows (welcome, then "Not now", then Families) up to 4 times. Used only to reach Home, that is fine. But 03/06/09/11/23/29 no longer show that a plain open reaches Home in one step. Suites 30-32 cover that.
- 06's guarantee changed from "no screen asks who you are" to "only 'Which one is you?' (passed)". That change is intended.
- 08's `/` and unknown-address checks now stop at "Which one is you?". They are correct, but no longer prove Home is reachable from there.
- **Fix.** Home marker: 'Add a family' (as openHome uses) or seed `me` with asked true for the S1 rows. Add rows for `/t/<k>` on a new phone (welcome) and `/t/<k>/who` to both sweeps. In 36, assert exactly one Maria (`filter(...).length === 1`), not `some`.

### 6. Low: "Yes, it's the same …" in "Add yourself" can make an in-memory person "you"
- `app/src/beta/screens/PersonFormScreen.tsx:490`: `sameAs` → `landOnSelf(p.id)` for any duplicate shown, including people in memory. Nothing is written to the tree. On the next open rule 7 clears `me` (asked back to false), so she is asked again.
- **Fix.** In self mode, offer only `choosable` people under "Already in the tree?", or let an in-memory match fall through to the normal save.

### 7. Low: browser Back from "Which one is you?" after the plain welcome shows the welcome again
- Home's focus effect (`HomeScreen.tsx:63`) reads `me` before Who's unmount cleanup (`WhoScreen.tsx:53-58`) writes `asked`. The welcome stays, and "Open" asks again. This repeats the question but does not loop: the second time, `asked` is already true. The top-bar Back is correct (it is the same as "Not now").
- **Fix.** Pass in a `beforeRemove` listener (synchronous, before Home focuses), or re-check `me` in Home on the next tick.

### 8. Low: a remount of Home with the same route key would push the family page again
- `HomeScreen.tsx:29,59`: `decided` keeps the step per route key, and a remount re-runs `useState` ('blank') and the push effect. This happens only if `TreeGate` unmounts its children and mounts them again (index lost, then back). I found no live path that does this.
- **Fix.** Store the step as consumed after the first push (`decided.set(page, null)` once used).

### 9. Low (spec gap, not a regression): joining with a code skips the welcome and the question
- `JoinTreeScreen.tsx:178` replaces to `treeHref` without `openTreeEntry`, so the joiner lands on Home, as today. They are asked on the next open (rule 5), never welcomed. This affects the second beta tester if they join by code rather than by link.
- **Fix.** Call `openTreeEntry(key)` before the replace, if the welcome is wanted there.

## Checked, no issue found
- **Routing:**
  - A deep link (inner path) never moves to another page.
  - A reload or a `back_forward` into `/t/<key>` stays on Home.
  - The Families tab (`dismissTo`) never re-enters the flow.
  - `/` and "Your family trees" open only through `openTreeEntry` (it lapses after 3 s, and then falls back to today's Home).
  - `/t/<key>/share` and join behave as today.
  - Switching trees is per key.
  - `landOnFamily` handles Home below, a deep-linked stack with no Home, and no family.
  - No loop and no state that never reaches Home.
- **Small trees:** a tree with no family stays on Home. With no living people, the welcome goes to the home family page with no question. A tree of one person works.
- **Data safety:** welcome, "Which one is you?", entry, `noteFamilyVisit`, "I'm not …" and "Not now" write only `veedu.me.<key>` on the phone. "Add yourself" is the normal add path (`addPersonEdits`, family from "Family you were born in", the same Discard guard), followed by `chooseMe`. There is no second save and no field is dropped. "Yes, it's the same" saves nothing. Keeping `startedBy`/`findId` in `snapshotFromWire` is read-only.
- **`#p=`:**
  - It is a fragment, so it is never sent to the server and never in a Referer (the site also sends `no-referrer`).
  - It is removed by `replaceState` before the router starts (`_layout.tsx` import order) and again in `TreeGate`.
  - There is no analytics or logging of `location`.
  - An unknown id, an in-memory person or a placeholder counts as no name. A stale or deleted `me.id` is cleared by rule 7.
  - A phone that knows someone ignores the name on a forwarded link. With two people on one phone, the last one chosen wins (accepted in plan section 8).
  - Blocked storage (`getItem` throws) falls back to memory correctly. Only the full-store case (1) is wrong.
- **Accessibility:**
  - Focus lands on the "Which one is you?" H1, not the field.
  - The "Not now" text slot is 48 high and at least 72 wide. Row names read "Elsa. Joseph's wife, age 58".
  - "Hello Elsa." is in the status live region, with `I'm not Elsa` as the button's spoken name.
  - The 'thin' button text is ink on the background.
  - The welcome page does not move focus on arrival. That is the same as other pages, so not flagged.
