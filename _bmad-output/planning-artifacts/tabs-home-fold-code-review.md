# Code review: family tabs, "Your families" Home, fold text rows

29 Dec 2026. Commits 396ab46, ec4163d, 8f6d78a, 1822f99 (diff cd9ed01..1822f99). Read-only review. `tsc --noEmit` is clean and vitest passes (65 files, 1533 tests). e2e was not run.

**Verdict: SHIP AFTER FIXES** (one must-fix)

## Must-fix

1. **A family added from Home disappears behind "Related families".** `app/src/beta/screens/HomeScreen.tsx:177` (`onAdd`). When the phone knows who she is, Home shows only her own families. A new family has 0 people, so it goes to the end of `related`, and the row reads "Gomez, Chiramel and 2 more". She sees "Added the Thomas family." but no card. Story G is not built yet, so "Add a family" is how Rosa would add the family she was born in, and she would be left looking for it. **Fix:** after the add, open the new family's page (`router.push(familyHref(key, family.id))`); its empty state already offers "Add the first person". Or keep the new card under "Your families" until Home is left. Add an e2e step to suite 41 for this.

## Should-fix

2. **Back on a tabbed page always goes to Home.** `FamilyScreen.tsx:211` calls `goFamilies` (`dismissTo` Home) from anywhere. Example: Search, then Tom's page, then the Gomez family link, then Back lands on Home, not Tom's page. Switching tabs from Tom's page does the same. The phone's or browser's Back still goes back one screen, so the two Backs disagree. RULES 9 says "Tapping the other replaces the page (Back goes to Home)", and that already happens with `replace` plus `goBack` when the page was opened from Home. **Fix:** use `goBack(treeHref(key))` here as well. Add an e2e case: person page, then tabbed page, then Back.
3. **Related page edge cases.** `HomeScreen.tsx:263`. With nobody chosen, it lists every family, hers included, under "Families added to this tree by your relatives." With nothing left in `related` (opened by a link or after a change elsewhere), it shows an empty list with no words. **Fix:** with `split` null or `related` empty, `goBack`/replace to Home, or show a one-line empty state.
4. **The sticky name can come too late once the page gains tabs.** `FamilyScreen.tsx:252/256`. `useStickyName` sums every recorded part. If a page without tabs gets tabs in the same screen (she links her husband and comes back), the stale `heading` part is still added. **Fix:** give the tabs the same part keys as the title (`'title'` with no height, plus `'heading'` with height), or clear the parts when the mode changes.

## Nits

- Dead code that could mislead:
  - `Title`'s `aside`/`asideBelow` props (`ui/chrome.tsx:340-379`) still describe "Share beside the family name", and nothing passes them now.
  - `ChildrenRow`'s `fold`/`noArrow`/`nativeID` (`ui/kit.tsx:793-820`) still document the round fold button.
  - The model still names the main section "Eldest first" (`familyPage.ts`), though no header shows it.
- `nav.ts:50-55`: `whoHref`'s JSDoc now sits above `relatedHref`, so `whoHref` has no doc.
- A fold row is placed after the "Children: …" (other families) row (`familyPage.ts:582-590`), not right under its person as RULES 5.5 says.
- For a non-spouse partner or several partners, the fold shows names ("Show Elsa and 2 children"), but the rule says "no names on screen". Either confirm this with the owner or add it to UX-COPY.
- Edit's spoken label is "Edit the Gomez family". The spec says "Edit Gomez family's details".
- At 150% text and over, the sticky name takes its own line under the bar. RULES 8.10 says "sits after Back". It looks deliberate, so update the rule to match.
- `relatedNames` can put "No family yet" in the middle of the list ("Gomez, No family yet and 1 more"). It reads oddly; consider listing it last.

Checked and fine:
- `showTabs` and `homeSections` handle nobody chosen, a stale or in-memory "you", no birth family, one family, no families and the "No family yet" page.
- Tabs: `nav` "Your families", `aria-current="page"`, spoken "Gomez family, 7 people".
- The hidden H1 and the hidden count line; the pill is `aria-hidden`.
- Fold rows: one button with `aria-expanded`, and focus stays on the row.
- Read-only: Share stays and Edit is hidden.
- The brand-mark SVG regex matches the lockup.
