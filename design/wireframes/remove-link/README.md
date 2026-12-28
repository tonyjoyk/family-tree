# Remove a wrong link without removing the person

Wireframes for the backlog item from 28 Dec 2026. Overview: `png/remove-link-overview.png`. Build it with `node design/wireframes/remove-link/build.js`, which uses the batch 1 kit and the avatar v2 figures in the B2 colours.

## Recommendation: option A

The person's Edit form gets a **"Linked to"** section between Save and "Remove … from the tree".

- It lists each stored link: father or fathers, mother or mothers, wife or husband, and children. Each row shows the name first, then the relation, then a quiet **"Remove link"** with a 48 target. Screen readers hear "Remove Joy as Tony's father".
- A hint under the section says "Brothers and sisters come through the parents." Brothers and sisters are not stored, so the hint points to the parent link instead.

Option B puts a "⋯" on every relation row of the person page. It was dropped for three reasons:

- It adds controls on the page that is meant to put names first.
- An unnamed parent has no row to put a "⋯" on.
- It brings in a second removal pattern.

## Flow (A)

1. Tap Edit, go to "Linked to", and tap "Remove link".
2. A safe-first sheet opens. Title: "Remove Joy as Tony's father?" Body: "Joy stays in the tree. Only this link is removed." The first button is "Keep Joy as Tony's father", in black. The last is "Remove Joy as Tony's father", a red underlined link (RULES 2.4 and 2.5; the buttons name the person rather than say "the link").
3. You return to the person page. The status line says "Joy is no longer Tony's father." with Undo (RULES 6.3).

For a wife or husband, the sheet works the same way. If the couple has children together, the body also says "Their children keep both of them as parents."

## Unnamed parent ("Name not added")

On the person page, an unnamed parent shows only as an open place (RULES 5.6). The link to that parent shows up only as a brother or sister. In the form, it gets a row: "Name not added", "Father · also Ouseph's father".

- The sheet: "Remove the link to Varghese's father?" / "His name isn't added yet. He is also Ouseph's father, so Varghese will no longer be Ouseph's brother." The buttons are "Keep the link" and "Remove the link", because there is no name to use.
- The status line: "Varghese is no longer Ouseph's brother."

## What the model does (checked in `api/_lib/applyEdits.ts`, `app/src/beta/model/graph.ts`)

| Link | Edit to send | Effect |
|---|---|---|
| Main father or mother (`fatherId` / `motherId`) | Clear the place (putPerson with `null`, allowed by rule 9) | Only this child changes. Other children keep the parent. |
| Second father or mother | `unlinkParent` (rule 12) | Same |
| Wife or husband | `unlinkSpouse` (rule 8) | Removed on both people. Children keep both parents. |
| Child (from the parent's page) | Clear the child's place | Same as the first row |
| Brothers and sisters | none | Not stored. A brother or sister is anyone who shares a parent (`siblings()`). They stay brothers and sisters while they still share another parent, for example Tony and Tina through Mini. |
| Unnamed parent left with no one linked | `deletePlaceholder` in the same batch (rule 11) | The empty parent is tidied away |

Undo puts back exactly what was removed, using the conditional edits from rule 13.

## Open for the audit

- **Unsaved changes in the form when a link is removed.** Proposal: the removal is saved on its own, and the form closes only if nothing else is unsaved.
- **The "Linked to" hint wraps to two lines at 375.** Hints are not covered by the one-line rule (6.7), but it could be shorter.
