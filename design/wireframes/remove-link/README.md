# Remove a wrong link without removing the person

Wireframes for the backlog item from 28 Dec 2026. Overview: `png/remove-link-overview.png`. Build it with `node design/wireframes/remove-link/build.js`, which uses the batch 1 kit and the avatar v2 figures in the B2 colours.

## Chosen: option A (Tony, 28 Dec 2026)

The person's Edit form gets a **"Linked to"** section between Save and "Remove … from the tree".

- It lists each stored link: father or fathers, mother or mothers, wife or husband, and children. Each row shows the name first, then the relation, then a quiet **"Remove link"** with a 48 target. Screen readers hear "Remove Joy as Tony's father".
- Children are one row: "Tony, Tina and 3 more", "Children · 5".
- If the person has brothers or sisters, a hint goes under the rows: "Wrong brother or sister? Remove the father or mother they share."
- If the person has no links, the section is not shown.

Option B, not chosen, puts a "⋯" on every relation row of the person page. It was dropped for three reasons:

- It adds controls on the page that is meant to put names first.
- An unnamed parent has no row to put a "⋯" on.
- It brings in a second removal pattern.

## Sheet copy (final; supersedes the audit's copy where they differ)

All of it follows the confirm pattern in `design/veedu/UX-COPY.md`: a one-line question that names the change, at most one short line of body, "Keep <name>" first in black, "Remove as <relation>" last in red, then a status line that says what changed, with Undo.

| Case | Title | Body | Black | Red | Status line (+ Undo) |
|---|---|---|---|---|---|
| Father of one child | Remove Joy as Tony's father? | No one is deleted. | Keep Joy | Remove as father | Joy is no longer Tony's father. |
| Father of several | Remove Joy as father? | He'll be removed from Tony and 4 others. No one is deleted. | Keep Joy | Remove as father | Joy is no longer father to Tony and 4 others. |
| Wife or husband | Remove Rosamma as Tony's wife? | No one is deleted. | Keep Rosamma | Remove as wife | Rosamma is no longer Tony's wife. |
| Brother through a "Name not added" parent | Remove Varghese as Ouseph's brother? | No one is deleted. | Keep as brother | Remove as brother | Varghese is no longer Ouseph's brother. |
| Same, several brothers and sisters (built, code review 28 Dec 2026) | Remove Varghese as brother? | He'll no longer be a brother to Ouseph and 2 others. No one is deleted. | Keep as brother | Remove as brother | Varghese is no longer a brother to Ouseph and 2 others. |

Mother, sister and daughter follow the same forms: "Remove Mini as mother?", "She'll be removed from…", "Remove as sister", and so on.

## Rules

- **One sheet for a parent link.** It is the same from the parent's page and from a child's page. Removing a father or mother removes them from every child who has them as father or mother, main or second. There is no "only this child" choice and never a second red button (Tony, 28 Dec 2026). "Others" counts those children. Brothers and sisters who share only the other parent are not counted.
- **The one exception: a "Name not added" parent.** On the person page this parent shows only as an open place (RULES 5.6), so the link shows up as a brother or sister. In the form it is a row: "Ouseph", "Brother · father's name not added". Removing it removes only this person's link. The unnamed parent stays for the others, and is tidied away only when no one is left.
- **Unsaved changes.** A removal is saved at once, on its own. It never waits for Save and never saves the typed fields. The form stays open: the row leaves the list, typed fields stay, and the status line with Undo shows under the form's top bar. Tapping Save later replaces the Undo line with "Saved". After a removal, refresh the form's starting values so that a later Save can't put the parent back. Add an e2e test: type a name, remove a link, Save.
- **What a removal leaves.** Removing Joy as father doesn't take back Mini as his wife. Her row stays in "Linked to" (audit S4).

## What the model does (checked in `api/_lib/applyEdits.ts`, `app/src/beta/model/graph.ts`)

| Link | Edit to send | Effect |
|---|---|---|
| Main father or mother (`fatherId` / `motherId`) | Clear the place with `unsetParent { ifParentId }` (as built, code review 28 Dec 2026: a phone that is behind never clears a father another phone put there; the line then says "Couldn't remove. Tony's father was changed.") | Only this child changes. Other children keep the parent. |
| Second father or mother | `unlinkParent` (rule 12) | Same |
| Wife or husband | `unlinkSpouse` (rule 8) | Removed on both people. Children keep both parents. |
| Child (from the parent's page) | Clear the child's place | Same as the first row |
| Brothers and sisters | none | Not stored. A brother or sister is anyone who shares a parent (`siblings()`). They stay brothers and sisters while they still share another parent, for example Tony and Tina through Mini. |
| Brother through a "Name not added" parent | Clear this person's place only (`unsetParent` with `ifUnnamed`: refused once he has been named) | The unnamed parent stays for the others. If no one is left, `deletePlaceholder` goes in the same batch (rule 11). |

**Several children in one go.** Build the list of edits, one per child, as in the table above. Send them in one `store.apply(edits)` call: that is one batch and one save, applied as it arrives.

**Undo** works as it does for a link (`linking.ts`, `linkWithUndo` / `undoLink`):
- Keep the view from before and the view from after.
- When Undo is tapped, `undoEdits(before, after, now)` builds the edits that put things back. Each one is conditional (`unsetParent` with `ifParentId`, `strict` for `unlinkParent` / `unlinkSpouse`, rule 13).
- `undoOp` wraps them in one `undo` edit. The server applies it whole or not at all.

So one Undo puts all five children back. If someone changed one of them in the meantime, nothing is undone, and the line says "Couldn't undo. Tony's family was changed."

Before it is sent, a batch can still be withdrawn (`store.withdraw`).

## Open for the audit

- A short second audit of the changed frames only: the child's page, the unnamed parent, the hint, and the form after a removal.
- The "Linked to" row "Brother · father's name not added" wraps at 375, and "Remove link" drops under it. Check whether that is acceptable.
