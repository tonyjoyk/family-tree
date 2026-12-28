# Same person as…: make two copies of one person into one

Wireframes for the backlog item from 28 Dec 2026. Drawing only; no app code yet. Overview: `png/merge-person-overview.png`. Each frame is also in `png/` at 375 wide, 2x. Build them with `node design/wireframes/merge-person/build.js`. It uses the batch 1 kit, the search-first find screen and the avatar v2 figures, the same way as `../remove-link/build.js`.

## Why

When a copy of a person is removed, every link it held goes with it, so children lose a father or mother. Two real cases, told here with sample names:

- **(a)** Joseph Parambil has a "Name not added" wife from an import, and also a named wife, Mary Joseph. His 8 children hang off the unnamed one. Removing her left all 8 with no mother.
- **(b)** Rosa was imported with a husband and 3 children. Later someone added "Rosa chechi" as a new person. Removing the old Rosa cut the children off from their mother.

The app had no way to say "these two are the same person". This feature adds it.

## Screens

| # | Frame | What it shows |
|---|---|---|
| 1 | Edit form | New, under "Linked to": a group `IN THE TREE TWICE?` with one underlined link, "Rosa chechi is the same person as…". It sits just above the red "Remove Rosa chechi from the tree", so anyone who came to remove a copy sees it first. |
| 2 | "Name not added" row | Case (a). On Joseph Parambil's page, his unnamed wife now shows in the Wife group as a "Name not added" row, "Mother of Annie and 7 others". Tapping it opens today's "Add the name" form. |
| 3 | Pick the other copy | The find screen. Overline "In the tree twice", title "Same person as Rosa chechi". `IS IT ONE OF THESE?` lists the same or a close name first. There is no "Add a new person" row, because a copy is always someone already in the tree. |
| 4 | Confirm, option A (recommended) | The page you started from is kept. The sheet names both people, names first, then one line saying what moves. |
| 5 | Confirm, option B | The copy with more links and details is kept. |
| 6 | Result | The kept person's page with a status line and Undo. Her husband and children are now on her page, and her empty details were filled from the copy. |
| 7 | Confirm at 200% text | Drawn taller to show the whole sheet (on a phone it scrolls). Everything wraps in one column, and the buttons stay stacked and full width. |
| 8 | Add the name, with the panel | Case (a). A yellow panel at the top asks "Is she Mary Joseph?" with an outlined "Yes, she is Mary Joseph". The name fields stay below it for someone new. |
| 9 | Result, case (a) | Back on Joseph Parambil's page. The unnamed row is gone, and all 8 children have Mary Joseph as mother. One Undo. |
| 10 | From a child's page (live today) | "Add Annie's mother" already suggests Mary Joseph first, and choosing her fills the place for all 8 children. Only its status line changes, to the one in frame 9. |
| 11 | Typed: someone she can't be | Guesses never offer someone who would be refused. When typed, such a person shows without a chevron. |
| 12 | Refused: would make a loop | Her own mother, child, grandparent or husband. |
| 13 | Refused: different fathers | Both have a named father (or mother) and they are different people. |

## Copy (final for the build; checked against `design/veedu/UX-COPY.md`)

| Where | Copy |
|---|---|
| Edit form, group header | In the tree twice? |
| Edit form, link | Rosa chechi is the same person as… · screen reader: "Rosa chechi is the same person as someone else in the tree. Choose who." |
| Pick screen | Overline: In the tree twice · Title: Same person as Rosa chechi · `IS IT ONE OF THESE?` / `IN THE TREE` |
| Confirm, title | Make Rosa chechi and Rosa one person? (the one kept is named first) |
| Confirm, rows | **Rosa chechi** / **Kept** · Paul Parambil's daughter, then **Rosa** / **Removed** · Thomas Gomez's wife |
| Confirm, body (one line: what moves) | Rosa's husband and 3 children move to Rosa chechi. (Count past two, UX-COPY 8. Only children: "Rosa's 3 children move to Rosa chechi." Nothing moves: no body.) |
| Confirm, swap link | Switch which one is kept (quiet, grey, underlined; it swaps the two rows and the body line, and acts on nothing) |
| Confirm, black | Keep both · screen reader: "Keep Rosa chechi and Rosa as two people" |
| Confirm, red, last | Make one person · screen reader: "Make one person: keep Rosa chechi, remove Rosa" |
| Result line + Undo | Rosa chechi and Rosa are one person now. |
| After Undo | Undone. Rosa chechi and Rosa are two people again. |
| Undo refused | Couldn't undo. Rosa chechi's family was changed. |
| "Name not added" row | Name not added · Mother of Annie and 7 others |
| Add the name, panel | Is she Mary Joseph? · card: Mary Joseph / Joseph Parambil's wife · outlined: Yes, she is Mary Joseph (a man: "Is he …?" / "Yes, he is …") |
| Result, unnamed copy (and frame 10) | Mary Joseph is now mother to Annie and 7 others. (One child: "Mary Joseph is now Annie's mother.") |
| Refused, loop | Title: Lucy Paul and Rosa chechi can't be one person · Body: Lucy Paul is Rosa chechi's mother. · Outlined: Choose someone else / Open Lucy Paul's page |
| Refused, parents | Title: Rosamma and Rosa chechi can't be one person · Body: They have different fathers. Remove the wrong one first. ("mothers"; "fathers and mothers") · Outlined: Choose someone else / Edit Rosamma's details (opens her form at "Linked to") |

UX-COPY checklist: each title carries the decision on its own. Each body is one short line and doesn't explain the data. Buttons say what they do, with no OK, Yes or Confirm. Names are used throughout, never "the record". Nothing is said twice. Rows, links and status lines fit one line at 375 (the build checks this; a status line with Undo may take two lines, RULES 6.7). Only sample names (Parambil, Gomez) are used. The word "merge" is never shown.

"No one is deleted." is **not** used. One copy *is* removed, so the sentence would be untrue. What reassures instead is the body line (everyone moves) and Undo.

## Rules to add (RULES.md and DESIGN.md, once Tony signs off)

1. **RULES 1.1 table**:
   - "Same person as Rosa chechi" (the pick screen): no black button; tapping a row chooses.
   - Confirm sheet: black is "Keep both", the choice that loses nothing.
   - Refusal sheet: no black button; two outlined buttons.
2. **RULES 5.6, new exception**: a "Name not added" husband or wife shows as a row in the husband-or-wife group when they are the other parent of children on the page: "Name not added", "Mother of Annie and 7 others". It doesn't count toward the group header ("Wife" stays singular while only one is named). The row opens "Add the name". An unnamed *parent* stays an open place, as now.
3. **RULES 3.2, "Add the name" panel**: show the yellow panel when there is exactly one likely person. That is the only named husband or wife of the other parent, or for a father or mother, the person the find screen would suggest first. It is never shown for someone who would be refused. Its button is outlined (1.2, 3.3). With no likely person, there is no panel; typing a name still brings up "Already in the tree?".
4. **Edit form order** (4.5): fields, Save, "Linked to", `IN THE TREE TWICE?`, "Remove … from the tree". The link is not shown for a "Name not added" person, in a read-only month, or offline.
5. **What it does**:
   - Every link of the copy moves to the one kept: as main or second father or mother of its children, and as husband or wife.
   - The copy's own father and mother fill the kept one's empty places.
   - Empty details of the kept one are filled from the copy: full name, man or woman, birthday or age, in memory and date, photo, family they were born in. A detail the kept one already has is never overwritten.
   - Then the copy is removed. All of this is one batch, one save and one Undo.
6. **No confirm sheet for a "Name not added" copy.** It has no name or details to lose, so the panel button acts at once and the status line carries Undo. This matches the find screen, where tapping a person links them at once.
7. **Refused** (the same sheet shape as "Thomas can't be Joy's brother"):
   - one would become their own ancestor or descendant;
   - the two are husband and wife;
   - both have a named father, or a named mother, and they are different people;
   - both have a gender and they differ.
   
   Guesses never offer a refused person. A "Name not added" place on one side never blocks: the named one fills it.
8. **RULES 6.8, add**: after making one person, "[Kept] and [copy] are one person now." When a "Name not added" parent is filled for several children: "[Person] is now [mother/father] to [child] and [n] others."
9. **Lands on**: the kept person's page. If the form has unsaved changes, today's "Discard your changes to …?" sheet comes first, before the pick screen opens.

## Model notes (for the build tier; checked against `app/src/beta/model/edits.ts`, `removeLink.ts`, `suggest.ts`)

- An unnamed copy already has an edit: `setParent` merges a "Name not added" parent into the named one for every child of it (`b.merge`, `mergePlaceholder`). Frames 8 to 10 reuse it. Frame 2 needs the spouse group to show unnamed spouses who are parents of the person's children (today `PersonScreen` filters them out, and so does `linkRows`).
- Two named copies need one new server edit, e.g. `mergePerson { keep, copy }`, applied whole or not at all in `api/_lib/applyEdits.ts`:
  - re-point `fatherId` / `motherId` / `extraFatherIds` / `extraMotherIds` of the copy's children;
  - move `spouseIds` on both sides, skipping duplicates;
  - fill the kept one's empty parent places from the copy, then its empty fields;
  - delete the copy.
  
  It refuses with the reasons in rule 7, so a phone that is behind can't make a loop.
- Undo, as for links: keep the views from before and after, build conditional edits with `undoEdits`, and wrap them in one `undo`. It puts the copy back under its old id with its links and clears the filled fields. If anything was changed in the meantime, nothing is undone and the line says "Couldn't undo. …".
- Guesses for the pick screen: `findDuplicates` (same name, one letter off, close spelling), minus herself and anyone rule 7 refuses. At most three, the same or exact name first.

## Recommendation

**Option A: the page you're on is kept**, with "Switch which one is kept" in the sheet.

- It is predictable: the page you started on stays, and you land back on it.
- It keeps the name the family uses now. In case (b) that is "Rosa chechi", the one someone added on purpose.

Option B (keep the copy with more links) would have kept "Rosa" and dropped that name, and the choice would change from one pair of people to the next.

For case (a), ship the "Name not added" row with its panel. It is two taps and needs no new server edit.

## Open for Tony and the audit

- Should "Remove … from the tree?" also offer "Same person as…" when someone with the same or a close name is in the tree? This would be one quiet line in that sheet, and it is the moment the original mistake happened.
- The 200% sheet is long, and its avatars stay 48 while the text doubles. Check whether the rows should drop their avatars at 150% and up.
- Not caused by this feature: on a person whose family name is a long full name, the parents' add row "Add Joseph Parambil's father or mother" wraps at 375 (RULES 6.7). In these frames Joseph has a father, so that row isn't drawn.
