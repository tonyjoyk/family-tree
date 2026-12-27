# UX audit: the two "not linked" screens

> Superseded on the button question by design/veedu/RULES.md rule 1.2: 'Add a relative' stays the black button; Link is outlined inside the grey panel.

Scope: `08-s2-not-linked` and `09-s3-not-linked` in `design/wireframes/beta-married-in/`. Checked against `design/veedu/DESIGN.md` and the live beta.

## S2 Kokkad page, "Not linked yet"

### Findings

- **Major, cognitive load.** One 56px button per person doubles the section. Fifteen people means fifteen buttons that differ by one word.
- **Major, consistency.** No other person row carries a button. The outlined button reads as an action for the whole section.
- **Minor, elder usability.** Each person has two targets that go to different places.
- **Minor, plain words.** "Add a parent, husband, wife or child to place them" does not say where to do it.

### Recommended design: plain rows, one section note, link on the person's page

Rows stay identical to every other person row. Tapping a row opens the person's page, where the one link button lives. The list stays scannable at 15 people because every row is the same height and shape as the rest of the page. Linking costs one more tap, but the person sees who they are linking before they choose.

Top to bottom, inside the section:

1. **Group header** (design-system pattern): `NOT LINKED YET`, with the count as the lower-case note: "3 people". Leave the note out for one person.
2. **Section note**, `meta` in `inkMuted`, once: "Tap a person to link them to this family."
3. **Person rows**, standard: avatar, name, NEW tag, line 2, chevron. Hairline between rows. No button.
4. **Add someone to this family**, the page's primary button, 28 below the last row, as today.

Line 2 of the row:

| Person | Line 2 | Avatar tint |
|---|---|---|
| Born in another family | "from the Chempakamattom family" | Birth family's |
| Born in this family, no links | "Kokkad family" (as today) | This family's |
| Birth family "Not sure yet" | "No family yet" | Slate |

By age adds the age: "from the Chempakamattom family · age 58".

Tapping a row opens S3 for that person. The status line after "Not now" stays as drawn.

## S3 Mini's page, not linked

### Findings

- **Major, consistency.** The bordered note is not a design-system part. Its 1.5px `border` colour is the text-field border, so it looks like an input.
- **Major, hierarchy.** A button inside a box, then an identical outlined button right under it. Three rectangles of equal weight, and the black button is last.
- **Major, cognitive load.** "Link Mini to the Kokkad family" and "Add a relative" then "Husband" do the same job. The page does not say which to use.
- **Minor, elder usability.** Two links stacked 6px apart under the name are below 48px each.

### Recommended design

Order: identity, status, one primary action, secondary actions.

1. **Trail**, as today.
2. **Identity.** Avatar and name in `display`. Then two links, each on its own 48px line: "Chempakamattom family" and "Also in the Kokkad family". Each opens that family's page.
3. **Status, as a fact row** (the Birthday pattern: hairline above and below, icon, small label, value). Link icon. Small label: "Kokkad family". Value: "Not linked to anyone yet". Not tappable. A birthday, if known, is the fact row above it.
4. **Primary button** (black), 20 below the facts: **Link Mini to the Kokkad family**. Opens S4b.
5. **Secondary button**, 8 below: **Edit Mini's details**. Opens S5.
6. **Relatives.** Group headers and rows as today, or the line "No relatives added yet."
7. **Secondary button:** **Add a relative**. Opens the add-relative sheet, as today.
8. **Remove Mini from the tree**, destructive link, last.

**Link is the primary action here.** It answers the status line directly above it, and it is what the person came to do. "Add a relative" keeps its label and place but is outlined while the status row is showing. Once Mini is linked, the status row and the link button go away and "Add a relative" is black again.

A person born in Kokkad with no links has no status row. Their page is today's page, with "Add a relative" as the primary button.

## Accessibility checks

- **Names.** Row: "Mini, new, from the Chempakamattom family. Opens Mini's page." The group header is a heading and reads "Not linked yet, 3 people". The fact row reads "Kokkad family: not linked to anyone yet". Every button label names the person and the family, so it makes sense out of context.
- **Targets.** Rows 76, buttons 56, header links 48 each. No target sits inside another.
- **200% text.** Row line 2 wraps and the row grows. Button labels wrap to two or three lines and the button grows; nothing is cut. Avatar and chevron keep their size.
- **Focus.** After linking, focus goes to the status line on S2, which is announced.
