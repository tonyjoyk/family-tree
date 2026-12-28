# Fold lines (F1): UX check before build

28 Dec 2026. Checked against RULES 5.2, 5.3, 5.4, 5.5, 6.7, 6.9, 8.1, 8.3, DESIGN.md "Thread line", UX-COPY.md, `design/wireframes/fold-line/` and the screenshots `local-15-family-375`, `local-03-thread-lines`, `local-03-thread-200-320`. Verdict: **build F1 after the four must-fixes.** Nothing was built or measured here; widths below are estimates.

## 1. What "third generation" means
Count people, not indents. Generation 1 is a head at the margin and their wife or husband. Generation 2 is their children (first step in). Generation 3 is the grandchildren (second step in). The build rule in one sentence: **on first load only a head's own line is open; every other parent's line starts folded.** So opening Memachan's line shows Tony, Tina and Anu with their own children still folded. Each head under `ELDEST FIRST` is its own generation 1. `NOT LINKED YET` has no lines and never folds.

## 2. What is folded on first load
- **Wireframe family (27 people):** open: Achachen, Peramachi and their five children with husbands and wives; Mathew, Annie and their three children. Folded: Memachan's line (Tony, Tina, Anu), Joy's (Rosy, Biju), Thomas's (Jose, Mary). Baby's "Bibin, Binu" row is unchanged. 7 of 27 people are hidden.
- **`local-15` (9 people):** Ammachi has one child, so generation 3 is Thomas and Baby. The page opens as Ammachi, Achachen, Peramachi and one summary row: most of the family is hidden. See M3.
- **`local-03` (8 people):** only Appu is folded, into "Children: Appu". A row replaces a row. See M4.

## 3. Summary row copy
- Same words as the Household label (DESIGN.md): "Children: Tony" · "Children: Tony and Tina" · "Children: Tony, Tina and Anu" · "Children: Tony, Tina and 2 more". "Children: " in `inkMuted`, names 600 `ink`, a down chevron at the right, the whole row one 48 target.
- It will wrap to two lines at 375 (about 217 wide at the first step). Allowed, as the existing Children row is two lines. Never cut a name; keep "and 2 more" together.
- Screen readers: folded "Memachan's children: Tony, Tina and Anu. Show all 3." Open: "Hide Memachan's children". Use "Show" and "Hide", not "Fold" (UX-COPY 4). Name the father when there are two parents (6.9).
- The page count stays the full number ("27 people").

## 4. Button
- Round, 24 across (22 is off the 4.1 scale), white fill, 1px `border` ring, glyph in `inkMuted`. It sits on the line where it starts, 8 under the parent's avatar, or under the wife's avatar when she sits under him.
- Target 48 by 48, pushed left: it must end at the left edge of the first child's avatar, or a tap on the child's photo folds the line.
- Folded: the circle and the summary row are **one** target and one screen-reader stop. The wireframe has two that do the same thing.
- After a tap, focus stays on the control. No animation when reduce motion is on.

## 5. At 150% text and over (flat list)
The wireframe keeps a circle under the avatar. With no line it points at nothing, and nobody can see which rows will go. Use a full-width row under the parent (after the wife or husband) in both states instead: folded "Children: Tony, Tina and 2 more" with a down chevron; open "Hide Memachan's children" with an up chevron, `meta` `inkMuted`, 48 target, wraps. No circle. Same default. Folding matters most here: `local-03-thread-200-320` shows about one person per screen. Use the same row for parents deeper than the third step, who have no line of their own.

## 6. Must-fix
- **M1. One Children pattern (5.3).** Both rows read "Children: names" in the same style and the same name format (so "Bibin and Binu", not "Bibin, Binu"). The chevron tells them apart: down opens here; right, with the family line under it, opens the sheet for children in another family. A married-out row never gets a fold button.
- **M2. "+" already means add (5.4).** A plus in a circle beside "Add a child of Achachen" will be read as add a child, and 5.4 bans the circled plus. Put a chevron in the circle: down when folded, up when open. If Tony keeps "−/+", test it with an elder first.
- **M3. Small families.** Default folding empties a 9-person page (`local-15`). Recommended: fold by default only on pages of more than 12 people; smaller pages start open with the buttons there. Tony decides.
- **M4. Rewrite 5.5.** It says "Nobody is folded away, and the count is the rows." Record the fold, the default, that the button sits on the line (5.2 holds), and that a line with one child who has no children gets no button.

## 7. Should-fix
- A new or linked child opens the parent's line and every line above it, and the new row is in view when the status line shows. Search does the same.
- A folded head's line keeps its "Add a child of Achachen" row under the summary row (5.5: add rows don't come and go).
- Fold state is kept per family and per parent. A parent first seen later starts from the default.
- Write the copy above into UX-COPY.md "Patterns" before drawing.
- The elder test in the wireframe README ("Find Tina") matters more now that Tina starts hidden. Run it on the built page before it goes live.
