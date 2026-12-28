# "Same person as…" wireframe audit (strategy tier)

28 Dec 2026. Audited: `design/wireframes/merge-person/` (README, frames 01 to 13, overview) against RULES.md, DESIGN.md and UX-COPY.md. Sample names are Parambil and Gomez throughout: pass. The top-bar logo is the old kit one; build with the teal A3 lockup (build note, not a finding).

## Verdict

**Build it, after 6 fixes.** The model is right: option A (the page you're on is kept), the "Name not added" row with its panel, one save and one Undo. Two things are wrong.

- The safe path is missing from the one place the mistake happened: the "Remove … from the tree?" sheet.
- The confirm sheet explains how the merge works (Kept, Removed, Switch) instead of what the family will see. This is the long-copy mistake again.

## Answers to the open questions

1. **Yes, the Remove sheet must suggest it. Must-fix.** Both of the owner's breaks went through that sheet. Use one outlined full-width button, placed first, not a quiet line: a quiet line under a red link is not where the eye is. Spec in M1.
2. **Yes, drop the avatars in the confirm sheet's two rows at 150% text and over.** At 200% they push "Paul Parambil's daughter" onto three lines. The sheet rows are not a list of people to open, so DESIGN.md's "avatars keep their size" still holds for lists. At normal text keep them: a photo is the quickest way to tell two Rosas apart. With M2 and M3 as well, the 200% sheet is about a third shorter.

## Must fix before build

**M1. Remove sheet: offer the safe path (new frame needed).**
- When: the person being removed has a guess (`findDuplicates`, minus anyone refused), or is a "Name not added" father, mother, husband or wife with one likely named person (the panel rule).
- Layout: title and body as today. Then an outlined button, full width, first. Then the black "Keep Rosa". Then the red link, last.
- One guess: "Same person as Rosa chechi". It opens the confirm sheet with Rosa chechi kept, because Rosa is the one the person came to remove.
- Two or three guesses: "Same person as someone else". It opens the pick screen.
- Unnamed: "She is Mary Joseph" (or "He is …"). It acts at once, like the panel, with Undo.

**M2. Confirm sheet: drop the "Kept" and "Removed" tags.** "Removed" in bold beside a person's name frightens, and it describes storage, not the result. The rows only say who the two people are: name, then one line ("Paul Parambil's daughter"). The body line already says who stays ("… move to Rosa chechi").

**M3. Confirm sheet: cut "Switch which one is kept".** It is a third control in a two-answer question and exists for an edge case. Whoever wants the other name starts from the other page, or edits the name afterwards. Option B goes with it.

**M4. Refused sheet: remove "Remove the wrong one first."** (frame 13). It tells the reader to remove something, with no name, straight after a failure. That is how the tree was broken. The body is the reason only: "They have different fathers."

**M5. Edit form entry: make it a full-width row, not a short link** (frame 1). Today a left-aligned link sits over a centred red link: two alignments, and the red one wins the eye. Use the "Linked to" row shape: full width, hairline above and below, 56 high, chevron at the right, text in ink, not underlined. Copy unchanged.

**M6. "Add the name" panel: say the name once less** (frame 8). The title, the card and the button all say "Mary Joseph". Title becomes the fixed words "Already in the tree?" (RULES 3.2). The card and the button stay.

## Later (not blocking)

- L1. Remove sheet body, when the person has children: say what they lose ("Annie and 7 others will have no mother.") in place of who stays. It is the real cause of the breaks, but it changes `removeSheet.ts` for every remove, so audit it on its own.
- L2. Frame 11, the typed row with no chevron that still opens a sheet: build it as a normal row that opens the refused sheet. One fewer row type.
- L3. "Switch which one is kept" and option B: only if someone asks.
- L4. The parents' add row that wraps for long full names (the designer's third note): separate item.

## What passes as drawn

- Frame 2, the "Name not added" row in the Wife group: it makes the hidden copy visible. Keep.
- Frame 3, the pick screen: guesses first, no "Add a new person". Keep.
- One black button per screen on every frame; red is last; panel button outlined; nothing by colour alone.
- Confirm sheet shape (black "Keep both", red "Make one person" last): keep. It matches every other confirm, and merging two different people is the one mistake that is hard to unpick once Undo has gone.
- Frames 6 and 9 result lines: one sentence, then Undo. A two-line wrap beside Undo is allowed (RULES 6.7).
- No confirm sheet for an unnamed copy: right, nothing can be lost.

## Final copy

| Screen, state | Copy |
|---|---|
| Edit form, group header | In the tree twice? |
| Edit form, row | Rosa chechi is the same person as… (screen reader: "Rosa chechi is the same person as someone else in the tree. Choose who.") |
| Pick screen | Overline: In the tree twice. Title: Same person as Rosa chechi. Field: Type a name. Headers: Is it one of these? / In the tree |
| Confirm, title | Make Rosa chechi and Rosa one person? (the one kept is named first) |
| Confirm, rows | Rosa chechi / Paul Parambil's daughter. Rosa / Thomas Gomez's wife. No tags |
| Confirm, body: husband or wife and children move | Rosa's husband and 3 children move to Rosa chechi. |
| Confirm, body: only children move | Rosa's 3 children move to Rosa chechi. |
| Confirm, body: nothing moves | Rosa chechi's details are kept. |
| Confirm, black | Keep both (screen reader: "Keep Rosa chechi and Rosa as two people") |
| Confirm, red, last | Make one person (screen reader: "Make one person: keep Rosa chechi, remove Rosa") |
| Result | Rosa chechi and Rosa are one person now. · Undo |
| After Undo | Undone. Rosa chechi and Rosa are two people again. |
| Undo refused | Couldn't undo. Rosa chechi's family was changed. |
| Remove sheet, one guess (outlined, first) | Same person as Rosa chechi |
| Remove sheet, two or three guesses | Same person as someone else |
| Remove sheet, unnamed with a likely person | She is Mary Joseph / He is Joseph Parambil |
| "Name not added" row | Name not added / Mother of Annie and 7 others (one child: "Annie's mother") |
| Add the name, panel | Already in the tree? Card: Mary Joseph / Joseph Parambil's wife. Outlined: Yes, she is Mary Joseph ("Yes, he is …") |
| Result, unnamed copy (also frame 10) | Mary Joseph is now mother to Annie and 7 others. · Undo (one child: "Mary Joseph is now Annie's mother.") |
| Refused, title | Lucy Paul and Rosa chechi can't be one person |
| Refused, body: loop | Lucy Paul is Rosa chechi's mother. (also: daughter, son, grandmother, husband…) |
| Refused, body: parents differ | They have different fathers. / They have different mothers. |
| Refused, body: man and woman | One is a man and one is a woman. |
| Refused, buttons (outlined) | Choose someone else. Second, loop only: Open Lucy Paul's page. Parents differ and man or woman: Edit Rosamma's details |

## Layout notes for the build

- Confirm sheet order: title, two rows, body line, 24 gap, black, red. Nothing else.
- At 150% text and over: the two rows lose their avatars and run the full width; the sheet scrolls; buttons stay stacked and full width.
- The row in M5 is not shown for a "Name not added" person, in a read-only month, or offline (README rule 4, unchanged).
- From the Remove sheet, the person being removed is the copy; the page lands on the one kept.

## Minimal build scope

Build, in this order:
1. **Case (a), no server edit:** the "Name not added" row in the husband or wife group (frame 2), the panel on "Add the name" (frame 8, with M6), the result line (frames 9 and 10).
2. **Case (b):** one server edit `mergePerson { keep, copy }` with its refusals; the Edit form row (M5); the pick screen; the confirm sheet (M2, M3); the result line with Undo.
3. **M1:** the outlined button in the Remove sheet.
4. **One refused sheet** with the three body lines above (M4).

Cut from this round: option B; "Switch which one is kept"; the chevron-less typed row (L2); any change to the Remove sheet's body (L1). The four refusal rules stay on the server, so a phone that is behind can't make a loop.

Needs a redraw before build: frame 1 (M5), frames 4 and 7 (M2, M3, avatars), frame 8 (M6), frame 13 (M4), and one new frame for M1. Then a short re-check of those frames only.
