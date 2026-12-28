# Fold a person's line on the family page

These are exploration wireframes for the backlog item. Tony wants to fold a parent's children like an accordion (28 Dec 2026). Overview: `png/fold-line-overview.png`. Build it with `node design/wireframes/fold-line/build.js`, which reuses the remove-link helpers.

## Recommended: F1, a fold button on the thread line

- **Where:** a quiet round "−" (22 visual, 48 target) sits on the thread line, just under the avatar where the line to the children starts.
- **Folded:** the children and their lines become one summary row in the Children-row style: "Children: Memachan, Baby and 3 more". The button shows "+". Tapping the button or the row unfolds them.
- **Screen readers** hear "Fold Achachen's children" (button, expanded) or "Show Achachen's 5 children" (button, collapsed). The summary row reads "Achachen's children: Memachan, Baby and 3 more. Show all 5."
- **Tapping a row or a photo** does the same as today.
- **Fold state** is remembered on this phone only.
- **Search** still finds folded people. Opening one unfolds their line.
- **A new child** linked or added to a folded line unfolds it.
- **At 150% text and over** there are no steps or lines, and the button stays under the avatar.
- **Married-out children** keep today's Children row.
- **Rules:** the button sits on the line, not on a row, so rule 5.2 (no buttons on rows) still holds. If this is built, record that in RULES.md.

## Compared

- **F2, a chevron on the row.** It puts two chevrons side by side, one to fold and one to open the person, and it breaks 5.2.
- **F3, fold automatically past 4 children.** There is nothing to learn, but people can't choose.

## Before building

Run the elder test from the backlog: time "Find Tina" on a 30-person page. If people use Search or open a parent anyway, keep this as a wireframe.
