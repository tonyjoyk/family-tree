# "Same person as…" built screens: UX audit (strategy tier)

28 Dec 2026. Audited: the 19 screenshots `app/e2e/artifacts/local-merge-*.png` (375 wide, sample data) against `design/wireframes/merge-person/` (README final copy), the wireframe audit (M1 to M6), RULES.md, DESIGN.md, UX-COPY.md and brand/README.md. Screenshots only: screen-reader labels, offline and read-only states were not checked here.

## Verdict

**Go live after one copy fix (B1).** The build matches the wireframes and all six wireframe-audit fixes (M1 to M6) are in. The Remove sheet now makes the safe path the first thing under the warning, and it says what the children lose. The refusal sheets are one title, one reason, two outlined buttons. Sample names are Parambil and Gomez throughout; the top bar shows the A3 lockup.

The one gap is on the exact path that broke the owner's tree, case (a): the Remove sheet for a "Name not added" mother or father is the only Remove sheet that does not say what the children lose.

## Must fix before live

**B1. Remove sheet, "Name not added" person: say what the children lose** (`local-merge-remove-unnamed.png`).
- Now: "Remove this person from the tree?" / "This removes them for everyone and can't be undone." / "She is Leela". Nothing on the sheet says who "this person" or "she" is, or that children are attached. A named mother gets "Appu and 2 others will have no mother."; the unnamed one, who held 8 children in the real case, gets nothing.
- Fix, in `app/src/beta/model/removeSheet.ts` (`removeSheetText`): run `orphaned(index, p)` before the no-name return. When it gives a sentence, the body is **"Annie and 7 others will have no mother. This can't be undone."** (one child: "Annie will have no mother. This can't be undone."). When it gives none, keep today's line.
- Title and buttons stay as they are for now (see L2). Update the unit test and the e2e text for this sheet, and re-shoot the one screenshot.

## Later (not blocking)

- **L1. Confirm sheet at 200% text: no button in view on arrival** (`local-merge-b-confirm-200.png`). The sheet fills the screen with title, two rows and the body; "Keep both" and "Make one person" are below the fold with nothing to show there is more. The test proves they are reachable by scrolling, and being stuck is safe (× keeps both), so it does not block. Fix for every sheet, in `ui/overlay.tsx`, as its own item: at 150% text and over, keep the sheet's buttons outside the scrolling part, fixed at the foot, stacked and full width. Check it on this sheet and the Remove sheet with three actions. In the same pass, line the × up with the first line of a wrapped title (today it sits at the middle of four lines).
- **L2. Unnamed Remove sheet, title and buttons say "this person"** (UX-COPY checklist: names, not "this person"). Use the label "Add the name" already uses: "Remove Annie's mother from the tree?" / "Keep Annie's mother" / "Remove Annie's mother". It touches `labels.ts` for every unnamed person, so do it apart from B1.
- **L3. Pick row wraps and ends a line on a dot** (`local-merge-b-pick.png`: "Rosamma · Thomas Gomez's wife ·" / "age 66"; also "Joseph Parambil's wife ·" / "can't be linked" on the find screen). RULES 6.7 wants one line. On the pick screen drop the age when a full name is shown; everywhere, never leave "·" as the last thing on a line (break before the dot's item and drop the dot).
- **L4. Edit form, "In the tree twice?": two hairlines 24 apart** (`local-merge-b-edit-form-row.png`). The group header's rule and the row's top hairline read as a double line. Drop the row's top hairline; keep the one under it.
- **L5. Pick screen from the Remove sheet when a guess has the same name** (`local-merge-remove-several-pick.png`: title "Same person as Appu", first row "Appu"). Correct, but it reads oddly. Only if someone trips on it: put the subject's own line under the title in `meta` ("Gomez family").
- **L6. Refused sheet, different fathers: "Edit Rosy's details"** opens a form where the way on is "Remove link". Watch in use; no change now.

## What passes as built

| Screen | Screenshot | Result |
|---|---|---|
| Remove sheet, one guess | `remove-one-guess` | Pass. Body says the loss, then outlined "Same person as Rosa chechi", black "Keep Rosa", red link last. All full width, one black button. |
| Remove sheet, several guesses | `remove-several`, `remove-several-pick` | Pass. "Same person as someone else" opens the pick screen with guesses first. |
| Remove sheet, a father with children, no guess | `remove-says-what-children-lose` | Pass. "Appu and 2 others will have no father. Removing Thomas Gomez can't be undone." (wireframe-audit L1, built). |
| Edit form row | `b-edit-form-row` | Pass (M5). Full-width row, ink, chevron, above the red link. L4 is polish. |
| Pick screen | `b-pick` | Pass. Overline, title, "Type a name", "Is it one of these?", no "Add a new person", no black button. |
| Confirm sheet | `b-confirm` | Pass (M2, M3). Kept one named first, two rows with no tags, one body line, black "Keep both", red "Make one person" last. |
| Confirm at 200% | `b-confirm-200` | Pass on wrapping: no avatars, full-width rows, nothing cut, no sideways scroll. See L1. |
| Result and Undo | `b-result`, `b-undone` | Pass. One sentence and Undo; two lines beside Undo is allowed (6.7). Tick icon as well as colour. |
| "Name not added" row | `a-name-not-added-row` | Pass. Dashed avatar and words, not colour alone; "Mother of Annie and 7 others". |
| "Add the name" panel | `a-add-the-name-panel` | Pass (M6). "Already in the tree?", card, outlined button; Save stays the one black button. |
| Result, case (a) | `a-result` | Pass. "Mary Joseph is now mother to Annie and 7 others." and Undo; the unnamed row is gone. |
| Refused, loop | `refused-row`, `refused-loop` | Pass. Normal row with chevron (L2 of the wireframe audit); reason only; two outlined buttons. |
| Refused, different fathers | `refused-fathers` | Pass (M4). "They have different fathers." No "remove the wrong one". |
| Refused, sister as wife; wife as mother | `refused-sister-as-wife`, `refused-wife-as-mother` | Pass. "David can't be Clara's husband" / "David is Clara's brother." Same sheet shape as the merge refusals. |

## Checks against the lessons

- Long copy: every sheet body is one or two short sentences that say the result, never how the tree stores it. Pass (B1 is too little said, not too much).
- One black button per screen: pass on all 19.
- Aligned, full-width elements: pass. Sheet buttons share one width; the Edit form row matches "Linked to".
- Names first: pass, but for the unnamed Remove sheet (B1, L2).
- Nothing by colour alone: pass. Red actions are underlined and last; the status line has a tick; the unnamed avatar is dashed and labelled.
- 200% text: wraps correctly; L1 for the buttons below the fold.

## After B1

Re-shoot `local-merge-remove-unnamed.png` and check the body reads on two lines at 375. No other re-audit is needed.
