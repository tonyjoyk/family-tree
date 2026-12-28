# Same person as…: make two copies of one person into one

Wireframes for the backlog item from 28 Dec 2026. Drawing only; no app code yet.

- Overview: `png/merge-person-overview.png`. Each frame is also in `png/`, at 375 wide, 2x.
- Build: `node design/wireframes/merge-person/build.js`. It uses the batch 1 kit, the search-first find screen and the avatar v2 figures, as `../remove-link/build.js` does.
- The top bar shows the live A3 lockup, `brand/marks/veedu-lockup-colour.svg`, at 91 × 28, as `app/src/beta/ui/brand.ts` does.

**Round 2** applies the UX audit (`_bmad-output/planning-artifacts/merge-person-wireframe-audit.md`): M1 to M6 and its final copy.

## Decisions (round 2)

- **Option A only: the page you're on is kept.** When the flow starts from the Remove sheet, the kept one is the person *not* being removed. There is no option B and no "Switch which one is kept". If someone wants the other name, they start from the other page or edit the name afterwards.
- **The Remove sheet suggests it: yes** (M1). Both of the owner's breaks happened through that sheet.
- **Avatars are dropped in the confirm sheet's two rows at 150% text and over.** At normal text they stay, because a photo is the quickest way to tell two Rosas apart.

## Why

When a copy of a person is removed, every link it held goes with it, so children lose a father or mother. Two real cases, told here with sample names:

- **(a)** Joseph Parambil has a "Name not added" wife (from an import) and a named wife, Mary Joseph. His 8 children are linked to the unnamed one.
- **(b)** Rosa was imported with a husband and 3 children. Later someone added "Rosa chechi" as a new person. Removing the old Rosa cut the children off from their mother.

## Screens

| # | Frame | What it shows |
|---|---|---|
| 1 | Edit form | Under "Linked to": the group `IN THE TREE TWICE?` with one full-width row, "Rosa chechi is the same person as…" (M5). It has the "Linked to" row shape: hairlines above and below, 56 high, ink text, not underlined, chevron at the right. It sits above "Remove … from the tree". |
| 2 | "Name not added" row | Case (a). The unnamed wife shows in the Wife group while she is a mother of his children: "Mother of Annie and 7 others". It opens "Add the name". |
| 3 | Pick the other copy | The find screen: guesses first (same or close name), then typing. There is no "Add a new person" row. |
| 4 | Confirm | The two people, each with a name and one line, and no tags (M2). One body line says what moves and who stays. Black "Keep both", then red "Make one person" last. Nothing else (M3). |
| 6 | Result | The kept person's page, with the status line and Undo. |
| 7 | Confirm at 200% text | The rows lose their avatars and run the full width. The sheet scrolls, and the buttons stay stacked. |
| 8 | Add the name | A yellow panel, titled with the fixed words "Already in the tree?" (M6), then the card for Mary Joseph and the outlined "Yes, she is Mary Joseph". |
| 9 | Result, case (a) | Back on his page. The unnamed row is gone, and one Undo is offered. |
| 10 | From a child's page (live today) | "Add Annie's mother" already suggests Mary Joseph and fills the place for all 8. Only its status line changes. |
| 11 | Typed: someone she can't be | Not redrawn. For the build, use a normal row (with a chevron) that opens the refused sheet (audit L2). |
| 12 | Refused: loop | The reason only, then two outlined buttons. |
| 13 | Refused: different fathers | Body "They have different fathers." The audit's M4 removed "Remove the wrong one first." |
| 14 | Remove sheet, one guess (M1) | Title and body as today. Then the outlined "Same person as Rosa chechi" (first, full width), the black "Keep Rosa", and the red "Remove Rosa" last. The outlined button opens frame 4 with Rosa chechi kept. |
| 15 | Remove sheet, two or three guesses | The outlined "Same person as someone else". It opens the pick screen (frame 3). |
| 16 | Remove sheet, "Name not added" with one likely person | The outlined "She is Mary Joseph" ("He is …" for a man). It acts at once, like the panel, with Undo. |

Frame 5 (option B) is gone, and frame numbers are kept so earlier notes still match.

## Final copy (from the audit)

| Screen, state | Copy |
|---|---|
| Edit form, group header | In the tree twice? |
| Edit form, row | Rosa chechi is the same person as… (screen reader: "Rosa chechi is the same person as someone else in the tree. Choose who.") |
| Pick screen | Overline: In the tree twice. Title: Same person as Rosa chechi. Field: Type a name. Headers: Is it one of these? / In the tree |
| Confirm, title | Make Rosa chechi and Rosa one person? (the one kept is named first) |
| Confirm, rows | Rosa chechi / Paul Parambil's daughter. Rosa / Thomas Gomez's wife. No tags |
| Confirm, body | Rosa's husband and 3 children move to Rosa chechi. · only children: Rosa's 3 children move to Rosa chechi. · nothing moves: Rosa chechi's details are kept. |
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
| Refused, body | Loop: Lucy Paul is Rosa chechi's mother. (also daughter, son, grandmother, husband…) · Parents differ: They have different fathers. / They have different mothers. · Man and woman: One is a man and one is a woman. |
| Refused, buttons (outlined) | Choose someone else. Second, loop only: Open Lucy Paul's page. When parents differ, or one is a man and one a woman: Edit Rosamma's details |

The Remove sheet's title and body are unchanged ("Remove Rosa from the tree?" / "Rosa's husband and 3 children stay in the tree. Removing Rosa can't be undone."). Changing the body is audit L1, a separate item.

## Rules to add (RULES.md and DESIGN.md, once Tony signs off)

1. **RULES 1.1 table**:
   - Pick screen ("Same person as Rosa chechi"): no black button; tapping a row chooses.
   - Confirm sheet: black is "Keep both".
   - Refused sheet: no black button; two outlined buttons.
   - Remove sheet: unchanged ("Keep Rosa" stays black). When a copy is likely, one outlined button comes first.
2. **RULES 5.6, new exception**: a "Name not added" husband or wife shows as a row in the husband-or-wife group when they are the other parent of children on the page. The row doesn't count toward the group header, and it opens "Add the name". An unnamed *parent* stays an open place.
3. **RULES 3.2, "Add the name" panel**: "Already in the tree?" is shown when there is exactly one likely named person who would not be refused. Its button is outlined.
4. **The Remove sheet's safe path** (M1):
   - It shows when the person has a guess (`findDuplicates`, minus anyone refused), or is a "Name not added" father, mother, husband or wife with one likely person.
   - Order: title, body, the outlined button, black "Keep …", red link.
   - From there, the person being removed is the copy, and the page lands on the one kept.
5. **Edit form order** (4.5): fields, Save, "Linked to", `IN THE TREE TWICE?` row, "Remove … from the tree". The row is not shown for a "Name not added" person, in a read-only month, or offline.
6. **Confirm sheet** (DESIGN.md): title, two rows (avatar, name, one line, no chevron, no tags), body line, a gap of 24, black, then red. At 150% text and over, the rows have no avatar and run the full width.
7. **What it does**: every link of the copy moves to the one kept (as main or second father or mother of its children, and as husband or wife). The copy's father and mother fill the kept one's empty places. Empty details are filled from the copy and never overwritten. The copy is removed. All of this is one batch, one save and one Undo. Photos (code review 1 and 5, as built): the copy's photo fills the kept one's empty place and stays there after Undo (the files are never deleted by an Undo); when both have one, the kept one's stays and the confirm body adds "Rosa's photo is not kept." A father and a mother are never one person ("One is a father and one is a mother.").
8. **No confirm sheet for a "Name not added" copy**: she has nothing to lose, so the app acts at once and the status line carries Undo.
9. **Refused** (the checks run on the server too): one would become their own ancestor or descendant; the two are husband and wife; both have a named father, or a named mother, and they differ; one is a man and one a woman. Guesses never offer someone who would be refused.
10. **RULES 6.8, add**: "[Kept] and [copy] are one person now." and "[Person] is now [mother/father] to [child] and [n] others."

## Model notes (for the build tier)

- **Case (a) needs no server edit.** `setParent` already merges a "Name not added" parent into a named one for all its children (`b.merge`, `mergePlaceholder`). Frame 2 needs the spouse group to keep unnamed spouses who are parents of the person's children (`PersonScreen` and `linkRows` filter them out today).
- **Case (b) needs one server edit**, `mergePerson { keep, copy }`, applied whole or not at all in `api/_lib/applyEdits.ts`, with the refusals in rule 9. It:
  - re-points the parent ids of the copy's children;
  - moves `spouseIds` on both sides, skipping duplicates;
  - fills the kept one's empty parent places, then its empty fields;
  - deletes the copy.
- **Undo** works as it does for links: `undoEdits` builds conditional edits from the before and after views, and they are sent wrapped in one `undo` edit. If anything was changed in the meantime, nothing is undone.

## Build order (from the audit)

1. Case (a): the row (frame 2), the panel (frame 8), and the result lines (frames 9 and 10).
2. Case (b): `mergePerson` with its refusals, then the Edit form row (frame 1), the pick screen, the confirm sheet, and the result with Undo.
3. M1: the outlined button in the Remove sheet (frames 14 to 16).
4. One refused sheet with the three body lines.

## Later (audit, not blocking)

- L1: the Remove sheet body could say what the children lose ("Annie and 7 others will have no mother."). This changes every Remove sheet, so it needs its own audit.
- L2: frame 11's chevron-less row. Build a normal row instead.
- L3: "Switch which one is kept" and option B, only if someone asks for them.
- L4: the parents' add row wraps for long full names ("Add Joseph Parambil's father or mother", RULES 6.7). This is a separate item.
- Open: today a "Name not added" person has no Remove in the form. Frame 16 applies wherever such a person can be removed.
