# The family page as a simple list

These are wireframes for Tony's ask of 28 Dec 2026: the steps and lines are confusing to scroll and read quickly. He wants a simple list that scrolls easily, with expand and collapse. They follow `_bmad-output/planning-artifacts/family-page-critique.md`: L1 is its direction A, L2 is C, L3 is B.

Overview: `png/family-list-overview.png`. Build it with `node design/wireframes/family-list/build.js`, which reuses the remove-link helpers. Its checks are that nothing is too wide and that every target is at least 48.

## Recommended: L1, households you can fold

- **Sections.** Each household is a section with a header row: "Achachen and Peramachi", then "Appachan's son · 4 children", then a chevron. Sections come eldest first, and a household's children's households follow right after it.
- **Rows.** Rows inside are full width, with no steps and no lines.
- **Everyone appears once:**
  - under their parents, if they have parents in the family;
  - otherwise, at the top of their own household (the eldest couple, Varghese and Rosamma);
  - a married-in wife or husband appears in their spouse's household.
- **Married child.** Their row in the parents' household carries a quiet extra line, "Thomas's family ↓" (one target, RULES 5.3), which scrolls to his household and opens it.
- **Folding.**
  - Tap a header to fold it to one row; the count stays.
  - "Fold all" / "Open all" is one quiet link beside ELDEST FIRST.
  - Folds are remembered on this phone.
  - Search opens a folded household, and a new child opens their household.
- **Sticky headers.** The header stays at the top while its rows scroll. At 150% text and over it stops sticking.
- **Add rows** stay last in each household and quiet ("Add a child of Joy"). "Add Appachan's father or mother" closes the first household.
- **Not linked yet** uses the same sections.
- **Screen readers** hear a header as a button: "Achachen and Peramachi, Appachan's son, 4 children, expanded". The family line reads "Go to Thomas's family".
- **One shared tree:** no "You" tag and no pinned group.

## Compared

- **L2, generations:** quick to scan by age, but "whose child" rests on line 2 alone, and "Add a child of Joy" has no place.
- **L3, couple rows with "Children: …" opening in place:** closest to today, but every level you open adds a bar, so the steps come back.

## If L1 is chosen

Rewrite RULES 5.5 (the family page order and thread lines) instead of adding to it, and remove the thread-line rules. The UX audit comes next.
