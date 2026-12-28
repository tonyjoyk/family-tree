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

## L1 with the family path (Tony, 28 Dec 2026)

`png/family-list-L1-path.png`. Tony: flat sections lose the grandfather → father → son hierarchy. The earlier L1 frames on the first overview are now labelled "L1 first draft".

- **Path line.** Under each couple: "Appachan › Achachen › Joy".
  - The earlier names are links, each with a 48 hit area, that scroll to that household and open it.
  - The current head is plain text.
  - It wraps only after "›", and four generations fit on one line at 375.
  - The eldest household has no path line.
- **Count.** It moves to the couple line, beside the chevron: "2 children ˄". The couple line is the 48-tall fold button.
- **No "↑" control.** The path already leads up. Going down stays "Joy's family ↓" on the child's row.
- **Sticky header.** It carries the path, so the generation stays in view while scrolling. It doesn't stick at 150% text and over.
- **Fold all.** The headers then read like an outline of the family.
- **Screen readers.** The fold button reads "Joy and Mini, 2 children, expanded". Then a navigation labelled "Family line": links "Appachan's family" and "Achachen's family", then "Joy".
- **Sample.** A fourth generation is added: Tony and Neha, with Kevin. 30 people.
