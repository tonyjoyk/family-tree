# Remove a wrong link: wireframe audit (before build)

28 Dec 2026. Audited: `design/wireframes/remove-link/` (README, `png/remove-link-overview.png`), option A, against `design/veedu/RULES.md` and the model (`app/src/beta/model/edits.ts`, `undo.ts`, `app/api/_lib/applyEdits.ts`, `PersonFormScreen.tsx`).

Audited with Tony's later decision: keep it simple. Removing a parent always removes him or her from every child who has that parent. There is no "only Tony" choice and never two red choices. The three-button frames (c2, c4, c5) count as replaced.

## Verdict: PASS WITH FIXES

The flow is sound and the model supports it: one batch, one save, one Undo that the server applies whole or not at all. Four fixes are needed before build. They are copy and one rule; none adds a control.

## Must fix before build

**M1. Redraw the child's-page frames and the README for the one-sheet rule.**
Drop c2, c4, c5 and the "only" paragraphs. Use one sheet for a parent link, the same from the parent's page and from a child's page, so people learn it once:
- Title: "Remove Joy as father of 5?"
- Body: "Joy will no longer be the father of Tony, Tina, Biju, Anu and Rosy. They all stay in the tree."
- Black, first: "Keep Joy as their father". Red, last: "Remove Joy as their father".
- With one child only: the sheet as drawn ("Remove Joy as Tony's father?", "Joy stays in the tree. Only this link is removed.").
- With two: name both in the title, "Remove Joy as father of Tony and Tina?" (6.9), and drop the first body sentence.
- With more than five: "Tony and his 7 brothers and sisters" from a child's page; "Tony, Tina and 6 more" from the parent's page.

**M2. The title and the red button must not say less than what happens (2.5, 6.10).**
The proposed child's-page copy, title "Remove Joy as Tony's father?" with red "Remove Joy as father", reads as a change to Tony alone, while five people change. Many elders read the title and the buttons and skip the body. The M1 copy fixes this: the number is in the title and "their" is in both buttons. Do not ship a title that names only Tony when brothers and sisters share the parent.

**M3. A parent with no name: remove this person's link only. State it as the one exception.**
An unnamed father exists only to make people brothers and sisters, so the mistake here is "Varghese is not Ouseph's brother". Removing the unnamed father from everyone would also split brothers and sisters who are right. The model already does this (clear Varghese's place; the unnamed parent is tidied away only when nobody is left, rule 11). Copy that names people instead of "the link" (2.5), and matches the status line:
- Row: "Ouseph" / "Brother · father's name not added". With more: "Ouseph and 2 more" / "Brothers and sisters · father's name not added".
- Title: "Remove Varghese as Ouseph's brother?" Body: "They are linked through a father whose name isn't added. Both stay in the tree."
- Black: "Keep Varghese as Ouseph's brother". Red: "Remove Varghese as Ouseph's brother". With more than one: "as their brother", and the body names them.
- Status: "Varghese is no longer Ouseph's brother."
- If they would still be brothers through the other parent, the promise is false: then fall back to "Remove the link to Varghese's father?" and the status "Removed the link to Varghese's father."
The README and the PNG disagree on these buttons today ("Keep the link" against "Keep Varghese linked to his father"); this replaces both.

**M4. Unsaved changes: accept the README proposal, with these exact rules.**
- A removal is saved at once, on its own. It never waits for Save and never saves the typed fields.
- Nothing else unsaved: close the form, show the person page with the status line and Undo (as drawn).
- Something unsaved: stay in the form. The row leaves the list, the typed fields stay, and the status line with Undo shows under the top bar of the form (it is fixed there, 6.3). Leaving still asks about unsaved changes, as today.
- Tapping Save afterwards replaces the Undo line with "Saved" (6.3: Undo goes on the next change). This matches the model: Undo is refused once the person's own fields change (`undoEdits` compares every field).
- Checked: Save sends only the fields that changed (`diffPerson`), so a later Save cannot put the removed parent back. The build must refresh the form's starting values after the removal so this stays true. Add an e2e test for "type a name, remove a link, Save".

## Should fix

**S1. The hint under "Linked to".** "Brothers and sisters come through the parents." does not tell an elder what to do, and it sits above the rows. Move it under the rows, show it only when the person has a brother or sister, and say: "Wrong brother or sister? Remove the father or mother they share." Two lines at 375 is fine for a hint.

**S2. Record two exceptions in RULES.md before build (9.3, 9.4).** A "Remove link" on each row breaks 5.2 (no buttons on rows), and a grey removal link breaks 2.4 (removal is red). Both are right here: these are form rows, not a list of people to open, and four red links above "Remove Joy from the tree" would frighten. Write the exception with today's date. Check the grey meets 7:1 (7.3).

**S3. Add the new status patterns to RULES 6.8.** "[Person] is no longer [person]'s [relation]." and "Joy is no longer the father of 5 children." For two: "Joy is no longer the father of Tony and Tina." After Undo: "Undone. Joy is Tony's father again." / "Undone. Joy is the father of all 5 again." Failure, as today: "Couldn't undo. Tony's family was changed." These lines wrap to two at 375 with Undo beside them; 6.7 allows that for a result line with Undo, so do not shorten them.

**S4. Say what the removal leaves behind, in the frames.** Adding a father can also make him the mother's husband, or make his wife the mother (`edits.ts`, the father-and-mother pair). Removing Joy as father does not take those back, and should not guess. The "After" frame on Joy's page still shows "Mini · Wife": keep it, and make sure the "Linked to" list still offers her row, so the second wrong link is one more removal away. No new control.

**S5. Findability: test, don't add.** "Linked to" sits under Save and above the red link, which follows the reading order (4.5). The risk is that an elder stops at Save, or sees only "Remove Tony from the tree". Do not add a pointer yet. Put one task in the elder test: "Joy is not Tony's father. Fix it." If people fail, the cheapest fix is one quiet line in the Remove sheet: "Only a wrong link? Close this and use Linked to."

## Checked and fine

- **Safe-first sheet (2.4, 2.5, 1.3):** one black Keep first, one red link last, both name the people. With M1 there is never more than one red choice.
- **Targets (8.1, 8.2):** rows are 64 tall with a 48 "Remove link"; sheet buttons are 57 apart. No overlap.
- **Wife or husband:** `unlinkSpouse` removes the link on both people and leaves the children's fathers and mothers alone, so "Rosamma stays in the tree. Only this link is removed." and "Their children keep both of them as parents." are true.
- **Undo grouping:** one `store.apply` for all the children gives one Undo. `undoEdits` puts each place back, makes a tidied-away unnamed parent again, and `undoOp` makes it whole or nothing. "One Undo puts all five back" is true. Rule 9 stops Undo from replacing a parent someone else added meanwhile.
- **Count:** "all 5" counts children with him as father, main or second (`fatherId` or `extraFatherIds`). The build must send the right edit for each (clear the place, or `unlinkParent`).
- **320 px and 200%:** names wrap, "Remove link" drops under the name and stays 48; the sheet scrolls with Keep first. The two-button sheet is shorter than the one drawn. Redraw c5 with it.
- **Section with nothing to show:** not drawn. Hide "Linked to" when the person has no links.

## Accepted, not fixed (Tony's decision: simple first)

- A man who is rightly the father of four and wrongly of a fifth can only be removed from all five and then added back. Adding him back to one child links the brothers and sisters again in one step. Watch for this in the elder test; do not build for it now.
- When a removal leaves someone under "Not linked yet" on the family page, the sheet does not say so. The Remove-person sheet already has that sentence (`removeSheet.ts`); reuse it later if testers are surprised.

## Next

Redraw only the changed frames (child's page, unnamed parent, hint, form with unsaved changes). A short second audit covers those frames only (WAYS-OF-WORKING 3).

## Built screens

28 Dec 2026. Checked: `app/e2e/artifacts/local-14-*.png` (8 screenshots) against `design/wireframes/remove-link/png/remove-link-overview.png` and `design/veedu/UX-COPY.md`. Screenshots only, plus the strings in `app/src/beta/model/removeLink.ts`; nothing was run.

### Verdict: PASS WITH FIXES

The build matches the approved frames word for word and follows UX-COPY.md. Two small fixes; neither adds a control or a word.

**Copy (matches the frames and UX-COPY patterns):**
- Father of five: "Remove Joy as father?" / "He'll be removed from Tony and 4 others. No one is deleted." / "Keep Joy" / "Remove as father".
- Wife: "Remove Rosamma as Tony's wife?" / "No one is deleted." / "Keep Rosamma" / "Remove as wife".
- Father with no name: "Remove Varghese as Ouseph's brother?" / "No one is deleted." / "Keep as brother" / "Remove as brother". This is the rewrite UX-COPY.md asks for.
- Status: "Joy is no longer father to Tony and 4 others." and "Rosamma is no longer Tony's wife.", each with Undo.
- Hint under the rows: "Wrong brother or sister? Remove the father or mother they share." Shown on Tony's form, not on Joy's.

**"Linked to" section:** reads clearly. It sits under Save with a clear gap, one quiet heading, name over relation, grey "Remove link" on the right, and the red "Remove Joy from the tree" well below. Children are one row ("Tony, Tina and 3 more" / "Children · 5"). It does not crowd the form.

**Safe-first sheet:** black Keep first, one red link last, a close X; never two red choices. Good.

**Status line and Undo:** fixed under the top bar, the form stays open, the removed row is gone, the other rows stay. The five-children line wraps to two lines with Undo beside it, as S3 accepted.

**320 px at 200%:** "Remove link" drops under the name and keeps its size; the sheet shows Keep first with both choices on screen; nothing is cut off.

### Fixes

1. **Gap under a two-line title.** In the wife and brother sheets, and at 320 px, the body ("No one is deleted.") sits tight under the title's second line; with a one-line title the gap is about twice as large. Give the body the same gap in both cases.
2. **Missing screenshots (add to the e2e run; no design change expected).** Not seen as built: the row "Ouseph" / "Brother · father's name not added" and its after state; the long children row wrapping at 320 px at 200%; the status line after Undo ("Undone. … again."); a removal with a typed field unsaved (M4). The strings exist in `removeLink.ts`; the screens are unchecked.

### Noted, no change

- At 320 px at 200% the red "Remove as father" wraps to two lines. It is the same in the approved frame and stays readable.
- The undone line for five reads "Undone. Joy is father to Tony and 4 others again.", not S3's "…father of all 5 again." It mirrors the status line, so keep it.
