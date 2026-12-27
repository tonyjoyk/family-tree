# UX audit v2: S3 Mini's page, not linked

> Superseded on the button question by design/veedu/RULES.md rule 1.2: 'Add a relative' stays the black button; Link is outlined inside the grey panel.

## 08, "Not linked yet" list

The After is an improvement. Every row matches the rest of the page, the count sits in the header, and one note explains the group. Yes, tapping a person opens their page, and the link button is there.

## 09, Mini's page

### Working well

- One black button, and it is the link action.
- The status is no longer in a box that looks like a text field.
- Order is right: link, then edit, then relatives, then remove.

### Not working well

My earlier advice caused most of this.

- **No focal point.** Before, the box drew the eye to the link action. Now the page is four full-width rectangles, and the black one is just the first of them.
- **Status reads as a fact.** In the Birthday pattern, "Not linked to anyone yet" looks like something to read, not something to fix. It is cut off from its button by a hairline.
- **"Add a relative" is lost.** Three stacked buttons with 8 to 20px gaps and no header. Before, it was black and stood alone.
- **Gaps under the name.** I asked for 48px lines for the two family links. That put about 30px of air between them, so they read as unrelated items.
- **Nothing marks where relatives start.** "No relatives added yet." floats between buttons.

### Could be improved

- Join the status sentence and the link button in one quiet panel.
- Give relatives a group header, so "Add a relative" belongs to a section.
- Keep family links at normal line height; extend the tap area invisibly.
- Vary the gaps: 8 inside a group, 32 between groups.

## Revised layout for 09

Top to bottom, 20 gutter:

1. **Trail**, as today.
2. **Identity.** Avatar, name in `display`. Under it two links in `meta` (16/22), 4 apart: "Chempakamattom family", "Also in the Kokkad family". Tap areas: the first extends 24 up, the second 24 down, so each is 48 high with no overlap and no visible gap.
3. **Link panel**, 24 below. The duplicate-panel pattern in `surface`: fill #F5F6F8, no border, radius 12, padding 16. Inside: `body` in ink, "Mini is not linked to anyone in the Kokkad family yet." Then 12 below, the **primary button**: "Link Mini to the Kokkad family". This is the only black button on the page.
4. **Birthday fact row**, if known, 16 below the panel, as on the live page.
5. **Secondary button**, 16 below: "Edit Mini's details".
6. **Group header**, 32 above, 4 below: `RELATIVES`. With relatives, today's headers (PARENTS, HUSBAND, CHILDREN) take its place.
7. `meta` in `inkMuted`: "No relatives added yet."
8. **Secondary button**, 16 below: "Add a relative".
9. **Destructive link**, 24 below, 48 high: "Remove Mini from the tree".

The fill makes the panel the first thing seen. It has no border, so it does not look like an input, and the duplicate panel already holds buttons this way. Edit is next as the first outlined button. The header and the 32 gap set "Add a relative" apart.

Once Mini is linked, the panel goes and "Add a relative" is black again.

## Elder checks

- **Targets.** Buttons 56, family links 48 each, remove link 48. The panel itself is not tappable, so no target sits inside another.
- **200% text.** The panel sentence and button label wrap and the panel grows. Family links wrap; the 4 gap holds.
- **Screen reader.** The panel sentence is read before its button. `RELATIVES` is a heading.
