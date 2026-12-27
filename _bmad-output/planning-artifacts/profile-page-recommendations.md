# Person page: three improvements

Sally, UX. 27 Dec 2026. For Tony. Screens: S3 (every person page) and, for Remove, the Edit form.

Tony's brief: the name and the relatives should get the attention, not "Edit details" and "Add a relative".

> Update 27 Dec 2026: the single "Add a relative" row that closed the relatives was replaced by an add row at the end of each group ("Add Joy's mother", "Add a son or daughter"), Concept 1 "Slots in place". A page with no relatives keeps "Add a relative" after one likely place. See design/veedu/RULES.md 5.6.

## Decision, 27 Dec 2026

Tony approved all three improvements with one change, in his words: "currently the details, like birthday, are below the family members. Those should be at the top alongside the person's profile information. Details that are directly relevant to that individual should be at the top." He also asked for the design system to be updated so the change reflects everywhere.

So the built page is: heading (name, how they are related, family), then the person's own details as short lines right under it, then the relatives, the add row, and `FAMILIES`. There is no `DETAILS` group below the relatives. Sections 2 to 4 below are updated to match; where they differ from the first proposal, the change is marked "(changed 27 Dec)".

**Details at the top, as built:**

- 16 below the heading, one line per detail, 4 apart, full width from the gutter. Icon 20 in `inkMuted`, 12 gap, then the label in `body` `inkMuted` and the value in `body` 500 ink on the same line ("Birthday 14 August 1964 · age 62"). The line wraps under itself at 200%. No box, no hairlines, no group header: the lines belong to the heading.
- Lines, in today's order: "Full name" when one was added; Birthday (or "Born" with a month or year only, or "Age" with "About 88 years old" for a rough age); "Ormma" with the date for someone in memory; and, for someone with no family yet, an "Add family" link on its own 48 line with a house icon.
- A detail that has not been added is left out, not shown as "Not added yet". Edit is where it gets added, and an empty line says nothing a reader needs. A person with no details at all goes straight from the heading to the relatives. The same goes for "Ormma day not added" and "Age not added".
- The not-linked panel comes after the details: who (with their details), status, relatives.

## 1. What the eye goes to today

Joy's page (`beta-10-s3-person-joy.png`), heaviest first:

1. **"Add a relative"**: a full-width black slab, the darkest thing on a white page.
2. **"Edit Joy's details"**: a full-width box with a 1.5px black border, above every relative.
3. **Joy**, 32px bold. Right size, but two blue underlined links sit beside it and compete.
4. **"Remove Joy from the tree"**: the only red on the page.
5. **The relatives**: 19px names in plain rows. They are the content, and they are the quietest thing here.

Why it is wrong: people open this page to see who someone is, how they are related, and to jump to a relative. Adding and editing happen once per person; looking up happens every visit. Yet the first relative starts about 535px down, under the birthday and the Edit button. On a small phone you scroll before you see one relative. The page is laid out for the person entering data, not the person reading it.

## 2. Three improvements, ranked

### 1. Take the buttons off the page

**Change:** the person page has no black button and no outlined button; Edit goes to the top bar, "Add a relative" becomes the last row of the relatives, and Remove moves into the Edit form.

What it looks like:

- **Edit:** top bar, right slot. Pencil icon (20) plus the word "Edit", text button style (17/600 ink), target 48 high and at least 72 wide. Screen readers hear "Edit Joy's details".
- **Add a relative:** the add row already in our kit (S4c "Add her husband"): 48 circle in `surface` with a plus, "Add a relative" in `name`, second line in `meta` `inkMuted`: "Parent, husband or wife, child, brother or sister". Chevron. Min height 76, the whole row is the target. It opens the same sheet as today.
- **Remove:** red underlined link, last thing on "Edit Joy's details", 32 below Save. Same confirmation sheet.

Pattern behind it:

- **iOS Contacts** shows the name and details as plain content, with "Edit" as a text button at the top right. "Delete Contact" is at the very bottom of the edit screen. **Google Contacts** also puts edit in the top bar; **WhatsApp** contact info keeps its red actions at the very bottom.
- **Material 3** ranks buttons by emphasis (filled, outlined, text) and reserves the filled one for the single most important action on a screen. On a page people read, no action earns that.
- **FamilySearch** places its add links inside the family section of the person page, next to the relatives they add to.
- **Nielsen Norman Group** on visual hierarchy: size, contrast and position should follow importance to the reader.

Cost to elders, and how we hold group 8:

- "Edit" at the top right is easier to miss than a full-width button, and it is a reach. We keep a word, not a bare icon (NN/g: unlabelled icons are guessed at), in the same place on every person page. Target 48 (8.1). No gesture is involved (8.4).
- The add row is 76 high: a bigger target than the 56 button it replaces. It sits where the eye already is when someone notices a relative is missing.
- Remove is one tap further away. That suits rule 2.4: the hardest action to undo should be the hardest to hit by mistake.
- Test with two elders before release: "change Joy's birthday" and "add Joy's sister". If either fails, the fallback is an "Edit Joy's details" row at the foot of the Details group.

### 2. Put the relatives straight under the person

**Change (changed 27 Dec):** the relatives follow the heading and the person's own details; nothing else sits between them.

What it looks like: heading, the details lines (see "Details at the top" above), then `PARENTS`, `WIFE`, `CHILDREN`, `BROTHERS AND SISTERS` as today (same rows, same order, 28 above each header), then the add row. The first relative starts about 340px from the top instead of 504, so Joy's parents show without scrolling.

Pattern: iOS Contacts and WhatsApp lead with what you came for and put the rest below. FamilySearch and Ancestry give family its own block on the person page. NN/g's reading studies: people give most of their attention to the top of a screen, so the most used content goes there.

Cost to elders: none for the birthday: it stays at the top, now as one line instead of a boxed row. Each extra detail (full name, ormma) adds one 26 line above the relatives.

### 3. A calmer header that says who this is

**Change:** the header is name, relationship, family, in plain text; the family links become family rows in a `FAMILIES` group at the end of the page.

What it looks like:

- Avatar 72. Name in `display` (32/38, 700). "In memory" tag under the name when it applies.
- Line 2, `body` (17/26) weight 500, ink: "Ouseph's son". Today it is 16px grey, the weakest line in the header, yet it answers "how are they related?".
- Line 3, `meta` (16/22) `inkMuted`: "Kokkad family". Plain text, not a link.
- At the end of the page, `FAMILIES`: one row per family. Square tinted avatar 48 (our family shape), family name in `name`, second line in `meta`: "Born in this family" or "Also in this family". Chevron. Min height 76.

Pattern: iOS Contacts, Google Contacts and WhatsApp headers hold the name and one or two quiet lines, and no links. NN/g: blue underlined text pulls the eye, so it should not sit beside the one thing we want read first. Material 3: one clear headline per screen.

Cost to elders: the family is no longer one tap from the header. It is still in the trail at the top, and the new rows are 76 high instead of a 22px line of text. This also closes the open deviation "S3 person header" (4.4, 8.1) in RULES.md.

## 3. Rule changes this needs

Change RULES.md first, then the screens (9.4).

Applied to `design/veedu/RULES.md` and `DESIGN.md` on 27 Dec 2026, adjusted for details at the top.

**1.1, table row.** Replace `| Person page | Add a relative |` with:

> | Person page | None. "Add a relative" is the add row that closes the relatives. "Edit" is in the top bar |

**1.1, add after the table:**

> Pages you read (Home, Person page, Search, Dates) have no black button. Pages where you do one job (forms, Share, confirmations) have one.

**1.2, Do and Don't.** Replace with:

> Do: "Link Mini to the Kokkad family" is outlined, inside a panel. On a person page it is the only button.
> Don't: make it black because nothing else on the page is.

**2.2, Do.** Replace "Edit Joy's details" with "Link Mini to the Kokkad family".

**2.4, Do.** Replace with:

> Do: "Remove Joy from the tree" at the foot of "Edit Joy's details", under Save.

As applied (27 Dec): "32 below the last field (Save stays docked at the bottom of the screen)". Save on the form is a docked button, so "under Save" in the scroll is not possible; the link is the last thing in the form's scroll.

**2.5, add:**

> The top-bar action is one word with its icon ("Edit"). Its screen-reader name carries the person: "Edit Joy's details".

**4.3, add:**

> The add row belongs to the relatives and needs no header of its own.

**4.5.** Replace with:

> Reading order on a person page: who (name, relationship, family, then their own details), status, relatives, add row, families. On a form: fields, Save, remove. (changed 27 Dec)

**New 5.4:**

> An add row is a person row whose avatar is a plus on `surface`. One per list, always last.

**4.3, add (changed 27 Dec):**

> The person's own details under the heading are part of the heading and need no header.

**Open deviations:** delete the "S3 person header" row.

**DESIGN.md:** Top bar ("Right: one action: Share on S1, Close on S0c, Edit on S3"); Person row (add the add-row and family-row variants); the note on RULES 1.2 in the duplicate panel is unaffected.

Screens affected:

- **S3, every variant:** typical, in memory, no family yet (its "Add family" link is a details line), not linked, parent without a name, 200% text.
- **Not-linked panel (Mini, Rosamma):** stays grey with its outlined button, directly under the heading and its details. It is now the only button on the page, so it gets the attention the v2 audit wanted without breaking 1.2. With no relatives: `RELATIVES`, "No relatives added yet.", then the add row.
- **Edit form:** gains the Remove link at the foot. Save stays black.
- **200% text:** the top bar holds Back, the mark and "Edit" (about 70 wide at 200%). In the header the avatar moves above the name so a long name gets the full width (8.3). Details lines and all rows wrap as today.
- **Family page:** not changed here. It is the one page you read that keeps a black button. Decide after this ships whether it follows.

## 4. Spec for the drawing

Four frames, drawn with `design/wireframes/beta-married-in/build.js` and `wire.css`. Use the existing helpers: `topbar`, `trail`, `av`, `prow`, `addRow`, `group`, `.lpanel`, `.btn`, `tabs`. Gutter 20. Mint tint for Kokkad, blue for Chempakamattom.

**A. Before: Joy (today).** Top to bottom:

1. Top bar: Back, mark and "Veedu". Right slot empty.
2. Trail: Families › Kokkad family › **Joy**.
3. Identity row: avatar "J" 72 mint; "Joy" `display`; "Ouseph's son" `meta` `inkMuted`; two blue underlined links, 4 apart: "Kokkad family", "Also in the Chempakamattom family".
4. Hairline. Fact row: cake icon, "Birthday" `meta` `inkMuted`, "14 August 1964 · age 62" `body` 500. Hairline.
5. 16 below: `.btn.secondary` with pencil: "Edit Joy's details".
6. `PARENTS`: Ouseph, "Father · about 88"; Mariakutty with "In memory" tag (slate avatar), "Mother".
7. `WIFE`: Mini (blue avatar), "Wife · from the Chempakamattom family".
8. `CHILDREN`: Tony, "Son · age 36"; Tina, "Daughter · age 33".
9. 20 below: `.btn.primary` with plus: "Add a relative".
10. 12 below: `.btn.danger`: "Remove Joy from the tree".
11. Tab bar, Families active.

**B. After: Joy.**

1. Top bar: Back; mark and "Veedu"; right: pencil icon 20 and "Edit", 17/600 ink, no border, no underline.
2. Trail, as before.
3. Identity row, 12 below: avatar "J" 72 mint. Beside it: "Joy" `display`; 2 below, "Ouseph's son" 17/26 weight 500 ink; 2 below, "Kokkad family" `meta` `inkMuted`. No links, no hairline under the header.
3a. (changed 27 Dec) 16 below: cake icon 20 `inkMuted`, "Birthday" `body` `inkMuted`, "14 August 1964 · age 62" `body` 500 ink, one line.
4. `PARENTS` (28 above): the two rows from A.
5. `WIFE`: Mini's row from A.
6. `CHILDREN`: Tony and Tina from A.
7. 16 below the last row, full-width hairline, then `addRow('Add a relative', 'Parent, husband or wife, child, brother or sister')`.
8. (changed 27 Dec) No `DETAILS` group: the birthday is line 3a.
9. `FAMILIES` (28 above): two rows in `prow` shape with a square avatar (radius 12): "K" mint, "Kokkad family", "Born in this family"; "C" blue, "Chempakamattom family", "Also in this family". Hairline between them starting at the text. Chevrons.
10. 24 of white, then the tab bar. No black, no red, no outlined box anywhere.

**C. After: Mini, not linked.** Start from `miniPage(false)`.

1. Top bar with "Edit" as in B.
2. Trail: Families › Kokkad family › **Mini**.
3. Identity: avatar "M" 72 blue; "Mini" `display`; "Chempakamattom family" `meta` `inkMuted`. No relationship line (she is not linked).
4. 24 below: `.lpanel`: "Mini is not linked to anyone in the Kokkad family yet." in `body` ink; 12 below, `.btn.secondary` with link icon: "Link Mini to the Kokkad family".
5. `RELATIVES` (32 above): "No relatives added yet." in `meta` `inkMuted`; 8 below, the add row from B.
6. (changed 27 Dec) No details line: Mini has no birthday yet, and an empty detail is left out. With a birthday it would sit under her heading, above the panel.
7. `FAMILIES`: "C" blue, "Chempakamattom family", "Born in this family"; "K" mint, "Kokkad family", "Not linked yet".
8. Tab bar.

**D. After: Joy at 200% text.** Frame B with `--k:2`, as `miniPage(true)` does.

1. Top bar: same height; "Edit" grows to about 23px text (135%, the tab-label cap; changed while building, 27 Dec: at 34px "Share" on S1 ran into the mark) and stays on one line.
2. Trail collapsed: Families › <u>2 more</u> ›, then **Joy** on its own line.
3. Identity in one column: avatar 72 (does not scale), then "Joy" at 64px across the full width, then "Ouseph's son", then "Kokkad family", each on its own line.
4. Group headers wrap ("BROTHERS AND SISTERS" takes two lines where shown). Rows grow; avatars and chevrons keep their size; second lines wrap ("Wife · from the Chempakamattom family" takes three lines).
5. Add row: "Add a relative" on one line; its second line wraps to three.
6. Details, under the heading: "Birthday 14 August 1964 · age 62" wraps to two lines.
7. Families rows wrap the same way. Nothing is cut off; no sideways scroll.

Caption each frame with one line. Put A and B side by side on the first sheet so Tony sees the weight move from the buttons to the names.
