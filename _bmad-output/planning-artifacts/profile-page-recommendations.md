# Person page: three improvements

Sally, UX. 27 Dec 2026. For Tony. Screens: S3 (every person page) and, for Remove, the Edit form.

Tony's brief: the name and the relatives should get the attention, not "Edit details" and "Add a relative".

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

### 2. Put the relatives straight under the name

**Change:** the relatives follow the header; the birthday and other facts move below them under a `DETAILS` header.

What it looks like: header, then `PARENTS`, `WIFE`, `CHILDREN`, `BROTHERS AND SISTERS` as today (same rows, same order, 28 above each header), then the add row, then `DETAILS` (Full name, Birthday, In memory: today's fact rows, unchanged). The first relative starts about 250px from the top instead of 535, so Joy's parents and wife show without scrolling.

Pattern: iOS Contacts and WhatsApp lead with what you came for and put the rest below. FamilySearch and Ancestry give family its own block on the person page. NN/g's reading studies: people give most of their attention to the top of a screen, so the most used content goes there.

Cost to elders: the birthday is one scroll lower. It is still in the Dates tab, and each relative's age stays in their row. Nothing gets smaller. Rule 4.3 is kept: Details gets a header.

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

**2.5, add:**

> The top-bar action is one word with its icon ("Edit"). Its screen-reader name carries the person: "Edit Joy's details".

**4.3, add:**

> The add row belongs to the relatives and needs no header of its own.

**4.5.** Replace with:

> Reading order on a person page: who, status, relatives, add row, details, families. On a form: fields, Save, remove.

**New 5.4:**

> An add row is a person row whose avatar is a plus on `surface`. One per list, always last.

**Open deviations:** delete the "S3 person header" row.

**DESIGN.md:** Top bar ("Right: one action: Share on S1, Close on S0c, Edit on S3"); Person row (add the add-row and family-row variants); the note on RULES 1.2 in the duplicate panel is unaffected.

Screens affected:

- **S3, every variant:** typical, in memory, no family yet (its "Add family" link stays in Details), not linked, parent without a name, 200% text.
- **Not-linked panel (Mini, Rosamma):** stays grey with its outlined button, directly under the header. It is now the only button on the page, so it gets the attention the v2 audit wanted without breaking 1.2. With no relatives: `RELATIVES`, "No relatives added yet.", then the add row.
- **Edit form:** gains the Remove link at the foot. Save stays black.
- **200% text:** the top bar holds Back, the mark and "Edit" (about 70 wide at 200%). In the header the avatar moves above the name so a long name gets the full width (8.3). All rows wrap as today.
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
4. `PARENTS` (28 above): the two rows from A.
5. `WIFE`: Mini's row from A.
6. `CHILDREN`: Tony and Tina from A.
7. 16 below the last row, full-width hairline, then `addRow('Add a relative', 'Parent, husband or wife, child, brother or sister')`.
8. `DETAILS` (28 above): fact row from A (cake, "Birthday", "14 August 1964 · age 62"). No hairline box around it; the group header's line is enough.
9. `FAMILIES` (28 above): two rows in `prow` shape with a square avatar (radius 12): "K" mint, "Kokkad family", "Born in this family"; "C" blue, "Chempakamattom family", "Also in this family". Hairline between them starting at the text. Chevrons.
10. 24 of white, then the tab bar. No black, no red, no outlined box anywhere.

**C. After: Mini, not linked.** Start from `miniPage(false)`.

1. Top bar with "Edit" as in B.
2. Trail: Families › Kokkad family › **Mini**.
3. Identity: avatar "M" 72 blue; "Mini" `display`; "Chempakamattom family" `meta` `inkMuted`. No relationship line (she is not linked).
4. 24 below: `.lpanel`: "Mini is not linked to anyone in the Kokkad family yet." in `body` ink; 12 below, `.btn.secondary` with link icon: "Link Mini to the Kokkad family".
5. `RELATIVES` (32 above): "No relatives added yet." in `meta` `inkMuted`; 8 below, the add row from B.
6. `DETAILS`: cake, "Birthday", "Not added yet".
7. `FAMILIES`: "C" blue, "Chempakamattom family", "Born in this family"; "K" mint, "Kokkad family", "Not linked yet".
8. Tab bar.

**D. After: Joy at 200% text.** Frame B with `--k:2`, as `miniPage(true)` does.

1. Top bar: same height; "Edit" grows to about 34px text and stays on one line.
2. Trail collapsed: Families › <u>2 more</u> ›, then **Joy** on its own line.
3. Identity in one column: avatar 72 (does not scale), then "Joy" at 64px across the full width, then "Ouseph's son", then "Kokkad family", each on its own line.
4. Group headers wrap ("BROTHERS AND SISTERS" takes two lines where shown). Rows grow; avatars and chevrons keep their size; second lines wrap ("Wife · from the Chempakamattom family" takes three lines).
5. Add row: "Add a relative" on one line; its second line wraps to three.
6. Details: "14 August 1964 · age 62" wraps to two lines.
7. Families rows wrap the same way. Nothing is cut off; no sideways scroll.

Caption each frame with one line. Put A and B side by side on the first sheet so Tony sees the weight move from the buttons to the names.
