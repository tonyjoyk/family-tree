# Veedu backlog

Ideas and fixes agreed for later. Not being built yet. Newest first within each section.
When an item starts, move it to a plan file and mark it here with the date.

## Product and design

- [ ] **One fixed order on the family page; remove the "By seniority / By age" switch.** (Tony, 27 Dec 2026)
  The switch takes attention for little value. Use one order everywhere:
  - eldest generation at the top (a grandfather above his children);
  - within a generation, and under each parent, the eldest first;
  - people with no birthday or age at the bottom of their group.
  Remove the switch and its "By age" view. Check the Children row and "Not linked yet" still read well, and update RULES.md and the tests.

- [ ] **Make relations as clear as a tree.** (Fable's ideas, 27 Dec 2026; full note in the private data repo, `design-notes/ux-ideas-adding-relations.md`)
  Recommended first:
  - A. Split "Not linked yet" into named households ("X, Y and Z · not linked to the rest of the family yet").
  - B. One grey "Link X to the family" card on the family page: who is X closest to, then how they are related, with one-tap rows.
  - C. Ask "how are they related?" after every add from a family page, with a brother/sister row.
  - D and E as the wording: explain the unnamed parent ("Their father's name is not added yet."), and say the relation back ("So X is Tony's uncle").
  Second wave: F, open parent places on the profile ("Add Joy's father"). Later: H, suggestions from names and ages. Not now: a drawn mini map or a full tree view.
  Open questions for Tony are in the note.

- [ ] **The family page's black "Add someone to this family" button.** After the profile redesign, it's the only page you read that still has a black button. Decide whether it becomes an add row too.

- [ ] **"Not linked yet" label for a whole household.** The label and its hint were written for one person who married in. Covered by idea A above.

## Fixes

- [ ] **Linking someone as a brother or sister can replace their real parents.** When linking an existing person as a sibling, `linkRelative` in `app/src/beta/model/edits.ts` copies the first person's parents onto the second with no check. It should refuse, as other links do, when the second person already has a real father or mother. Must be fixed before idea B or C ships.
- [ ] **Two Remove sheet sentences say the same thing.** "Joy's wife stays in the tree, but will no longer be linked to Joy" and "Mini stays in the Kokkad family, not linked" repeat each other.
- [ ] **A couple both born in the same family shows no couple line** on that family's page, and no "X's wife" label.

## Before production

See `_bmad-output/planning-artifacts/production-readiness.md`.
