# Backlog batch 1: design spec

Sally (UX), 27 Dec 2026. For the drawer (wireframes) and the builder. Nothing here is built.
**Updated after the wireframe audit** (`backlog-batch-1-wireframe-audit.md`, 27 Dec 2026): sections 1 to 4 and the open points. The round 2 wireframes draw this version.
Source: `_bmad-output/backlog.md`. Rules: `design/veedu/RULES.md` (cited by number) and `DESIGN.md`.
Tony's standing answers apply: short copy, minimal UI, no limits on adding connections (`search-first-add-relative.md`, section 8).

Wireframes are in `design/wireframes/backlog-batch-1/` (round 2). Sample people are the ones in `app/screenshots/beta-12`, `beta-17`, `beta-18` and `beta-34`: Ouseph, Mariakutty (in memory), Joy, Mini (Chempakamattom), Tony, Tina, Kunjamma, Rosamma; plus Jojy, Jaya and Kiran from the model tests.

## 0. Is each item still relevant?

| # | Item | Verdict | Reason (checked in code and screenshots) |
|---|---|---|---|
| 1 | Man and woman figures in avatars | **Build** | `Avatar` in `kit.tsx` still draws the first letter. |
| 2 | "Not linked yet" for a household (idea A) | **Build** | `threadView` still makes one lump: "Not linked yet · 4 people", households split only by a hairline. |
| 3 | Remove sheet repeats itself | **Build** | Both sentences are still in `PersonFormScreen.tsx` (lines 423–441). |
| 4 | Couple born in the same family | **Build** | `pagePeople` skips a husband or wife who was born here, so there is no thread and no "X's wife" line. |
| 5 | Fold a person's line | **Not now** | Explore-only. See section 5. |
| E | "So X is Tony's uncle" | **Dropped** | Conflicts with RULES 6.8. See section 6. |

Also closed, no work: "The family page's black button". It is already a quiet add row (RULES 1.1, 5.5). Tick it in the backlog.

## 1. Man and woman figures in avatars

*Updated after audit (27 Dec 2026, `backlog-batch-1-wireframe-audit.md`, section 2): two figures, not three; the man's hair is a filled cap; a release gate on the four-brothers check.*

**Problem.** The first letter says little. Tony wants a simple man or woman figure, in our own style.

### Recommendation (one option)
**A figure in `ink` on today's family tint.** No new colour. The tint keeps its job: it shows the family a person was born in (DESIGN.md, Family tints). The figure's shape shows man or woman. So colour is never the cue for gender (RULES 7.2), and we add no blue or pink (RULES 7.1).

Not recommended: two quiet tints for man and woman. It would take the tint away from the family, and a married-in wife would no longer look "from another house".

### The figure (updated after audit)
Head and shoulders, no face. **Two figures only**, plus today's letter:

| Who | Mark |
|---|---|
| Man (`gender: 'm'`) | Round head and shoulders. The hair is a **cap on the top third of the head, filled in `ink`**: the head's circle above a chord from temple to temple (y 7 on the 24 grid). No line across the face. |
| Woman (`gender: 'f'`) | Round head and shoulders, hair that falls to the jaw on both sides (a bob). Outline only. |
| No gender added (`gender` empty) | **Today's letter** on the family tint. No third figure (audit 1-C1). |

Round 1 drew a third figure for "not added" (a plain head) and the man's hair as one short stroke. At 48, and blurred, the man and "not added" were the same figure, so a person with no gender read as a man. Now the page has three marks that differ in outline: a head with a dark cap (man), a head with a ring of hair (woman), a letter (not added). The cap is the one fill in the set: a filled cap survives 48 px, a line does not. If Tony wants no fill, the man is the plain head; with the letter for no gender it no longer clashes with anything.

The wireframes show the three at true size, blurred 1.2 px (reading without glasses), at 1x pixels and in greyscale, beside round 1 (`1d-true-size-blur`).

### Sizes and stroke
Avatar sizes do not change. They are the two used today, and they do not grow with text size (DESIGN.md, Layout).

| Where | Avatar | Figure box | Stroke as drawn |
|---|---|---|---|
| Person rows, pickers, find screen, Search, Dates, children sheet | 48 circle | 28 × 28, centred | 2 px |
| Person heading | 72 circle | 42 × 42, centred | 2.5 px |

- Draw on a 24 grid, like our other icons: round caps, round joins, `fill="none"`, except the man's cap, which is filled in the stroke colour.
- Set the stroke width per size so it lands on 2 and 2.5 px. Do not let it scale to 3.5 at 72.
- Colour: `ink` (#111111) on every tint, 16:1.
- The shoulders may be cut by the circle at the bottom. The head never touches the edge: at least 8 clear at 48 (drawn: 11.9).
- Files: `design/wireframes/backlog-batch-1/svg/` (`figure-man`, `figure-woman`, their `-72` versions and the two `-placeholder` versions).

### States (updated after audit)

| State | Avatar |
|---|---|
| Photo added (next batch) | The photo. Order is fixed: **photo, then figure, then letter**. |
| Man, woman | The figure above, on the family tint. No family: slate, as today. |
| No gender added | Today's letter on the family tint. |
| "Name not added" | **Option A (default unless Tony says otherwise):** white ground and the dashed 1.5 px `border` ring, as today. Inside: the man or woman figure, faint and solid, in `border` (#868A93), 2 px. The dashed ring and white ground keep it apart from a named man or woman by shape, not colour (7.2). With no gender: today's "?". |
| In memory | Same figure. The "In memory" tag and lamp stay beside the name. Never grey the avatar. |
| Family (square avatar) | **No change.** Keeps its letter. Squares are families, circles are people. |
| Add row | **No change.** The thin plus, no avatar (RULES 5.4). |

Option B for the placeholder (the figure dashed as well) is dropped: at true size it broke the head into dots and read as damage (audit 1-m2, open point 2).

### The Tony and Tina trade-off (updated after audit)
Checked on today's page (`beta-12`): Tony and Tina are both a "T" on the same mint tint. The letter does not tell them apart now. With figures they differ (man, woman). Figures are worse for brothers or sisters side by side: four brothers are four identical avatars (`1f`). Today's letters do it weakly (B, J, J, T). The name does the work: it is 19 px, weight 600, right beside the avatar, and photos come next batch.

Decision: **figure only, no small letter on top.** A letter badge is a second mark in a 48 circle and reads as clutter.

**Release gate (audit 1-M2).** The "Open Thomas" check on the four-brothers page, built against today's page, gates item 1. If more than one elder in five is slower or opens the wrong brother, hold item 1 until photos ship. Do not add a letter badge.

### Screen readers (updated after audit)
- The avatar stays hidden from screen readers. The row's label carries the words (RULES 8.6).
- Decide from the **relation the second line was built from**, not from its words (audit 1-m1). When the line names a gendered relation (son, daughter, wife, husband, father, mother, brother, sister, and the person-page lines "Father", "Mother", "Son", "Daughter", "Wife", "Husband"), add nothing: "Tony. Joy's son, age 36."
- Otherwise add "man" or "woman" after the name: "Ouseph, man. Kokkad family, about 88."
- Gender not added: add nothing. Never say "unknown" (RULES 6.5).
- Person heading: "Joy, man" once, on the name.

### Source and licence
- Start from Health Icons (healthicons.org), People category. Redraw to our grid and stroke; do not ship their file as it is.
- Licence, read 27 Dec 2026: icons are **CC0 1.0 Universal (public domain)**. No credit is required. The website code is MIT, and we do not use it.
- The repo named in the brief, `resmapdev/healthicons`, was not found (404). The licence was read from `raw.githubusercontent.com/resolvetosavelives/healthicons/main/LICENSE`. The lead should confirm this is the repo meant.
- Builder: record the licence, the source URL and the date in `DESIGN.md` under the avatar entry.

### Rules first (audit 1-m4)
Before the screens change, the builder updates DESIGN.md "Person row" (it still says "Avatar 48 with the first letter"): the two figures, the letter for no gender, the sizes and strokes, the one fill, the placeholder, and the licence note.

### Frames drawn
**1a** Family page, 375: the `beta-12` page with figures. **1b** The same at 320. **1c** Person heading, 375: Joy at 72, with `PARENTS` and `CHILDREN` rows at 48. **1d** States at true size and 2x (man, woman, letter, "Name not added", in memory, family square, add row, greyscale); true size and blurred, round 1 against round 2; "Name not added" option A in a row. **1e** Family page at 200% text. **1f** Four brothers beside today's letters: the release gate.

### Acceptance checks (UX audit)
- No new colour token. Tints are unchanged and still follow the birth family (7.1).
- Man, woman and the letter differ by shape alone, in greyscale, at 48 and with a 1.2 px blur (7.2).
- Stroke is 2 px at 48 and 2.5 px at 72. Nothing touches the circle edge except the shoulders.
- Family squares, the add row plus and the "In memory" tag are unchanged (5.1, 5.4).
- Row height stays 76 and the thread lines still start 8 below the avatar (5.5).
- The screen reader hears man or woman once per row, by the rule above (8.6).
- The four-brothers check passes (release gate).

### Tests to add
- Unit: `Avatar` picks the man figure for `m`, the woman figure for `f`, **the letter for empty**, and for a placeholder the faint figure by gender or "?" with none; a square avatar still shows the letter.
- Unit: the row label rule, from the relation. With a "Joy's son" row nothing is added; with "Kokkad family · about 88" it adds "man"; with no gender it adds nothing.
- e2e (`09-a11y-phones`): the accessible names of Ouseph's and Tony's rows; no avatar is exposed to the screen reader.
- Screenshots: re-shoot the `beta-*` set. Add the states strip.

### Backlog line (audit 1-m3, out of scope here)
Mariakutty is mint on the family page and slate on Joy's page (live in `beta-10` and `beta-12`). Once the tint is the only family cue on the avatar, the mismatch shows more. Add to the backlog: one tint per person on every screen.

## 2. "Not linked yet" for a whole household

*Updated after audit (27 Dec 2026, audit section 3): the hairline between households runs from the gutter; the label is in `ink`; 24 above it after a hairline; the count's place at 150%; screen-reader groups.*

**Problem.** A household that is linked to each other but not to the rest shows as loose rows in one lump. Nothing says "these three belong together".

### Design
Tony's sentence, "Jojy, Jaya and Kiran · not linked to the rest of the family yet", is about 62 characters. About 40 fit on one line at 375 (RULES 6.7). So it is split in two. The header already says "not linked yet". A new one-line **household label** says who.

```
NOT LINKED YET  4 people ───────────────
Tap a person to link them.

(K) Kunjamma
    Kokkad family
─────────────────────────────────────────   ← from the gutter: a new household
Jojy, Jaya and Kiran
(J) Jojy      Kokkad family · age 64
(J) Jaya      Jojy's wife
(K) Kiran     Jojy's son · age 34
```

- **Header (updated after audit):** `NOT LINKED YET` with the count, as live: `GroupHeader` draws the title and then the count beside it, with no dot (the model string "Not linked yet · 4 people" is split there). No change at 100%. **At 150% text and over, the count drops to its own line under the header** (audit 2-m3).
- **Hint:** "Tap a person to link them." It replaces "Tap a person to link them to this family.", which is wrong for someone born in this family. One hint, under the header (5.2).
- **Household label (updated after audit):** only for a household of two or more. `meta` 16/22, weight 500, **`ink`** (not `inkMuted`, so it is not read as a second hint; audit 2-M2), at the gutter. It stays well under the names (19/600). **24 above** when it follows a hairline, 16 after the hint; 4 below (audit 2-m1; 4.1 allows 24). Plain text: not a button, not a heading (5.2, 8.2).
- **Hairlines (updated after audit, 2-M1):** under `NOT LINKED YET`, the hairline **between households runs from the gutter to the right gutter**, at every text size. It sits above the label, or above the row when the next household is one person. Hairlines inside a household (the flat list at 150% and over) stay inset at the text column. So: **full width means "a new household"; inset means "same household"**. The same full-width hairline already closes a line in `ELDEST FIRST`.
- **Label copy:** names in page order, which is the order of the rows.
  - Two: "Jojy and Jaya".
  - Three: "Jojy, Jaya and Kiran".
  - Four or more: "Jojy, Jaya and 2 more". Every person is still a row below, so no name is hidden (6.6).
- **One person alone** (Kunjamma, Rosamma): no label. The row is as today, under a full-width hairline when it follows a household.
- **Rows:** unchanged. No steps, no lines, no teal thread in this section (5.5).
- **Screen reader (updated after audit, 2-m4):** wrap each household of two or more in a group named by the full sentence: "Jojy, Jaya and Kiran. Not linked to the rest of the family yet." Hide the visible label from the reader so it is not heard twice. A lone person is not grouped.
- **Wrapping:** one line at 375 and at 320 with these names. Long names and 150% text and over wrap onto a second line. Never cut.

### Frames drawn
**2a** Family page, 375: main lines, then Kunjamma alone, then the Jojy household with its label. **2b** The same at 320. **2c** The same at 200% text (count on its own line; full and inset hairlines). **2d** A household of five ("Jojy, Jaya and 3 more"), and one with long names (Chempakamattom Mariakutty), at 375 and 200%. **2e** Rosamma alone (married in, `beta-34`). **2f** Jojy's household, then Rosamma, at 375 and 200%: the full-width hairline above Rosamma, no label on her (audit 2-m2).

### Acceptance checks
- The label is one line at 375 with the sample names (6.7) and wraps, uncut, at 200% (8.3).
- The label is `ink`, 16/22, weight 500; the hint stays `inkMuted` 400.
- The label is not a target. Every row is still one 48+ target (5.2, 8.1, 8.2).
- The hairline between households is full width at every text size; hairlines inside a household are inset.
- The count in the header equals the number of person rows. At 150% and over it is on its own line.
- No steps or lines under `NOT LINKED YET` (5.5). Spacing uses only 4, 16 and 24 (4.1).
- Reading order: header, hint, then each household's group (named by the full sentence) and its rows (4.5).

### Tests to add
- Model (`model.test.ts`, `married-in.test.ts`): `threadView` puts a label on the first row of each household of two or more, and marks where each household starts. Cover one, two, three and five people, a household then a lone person, and the order of the names.
- Update the hint text in the model tests and in e2e `03-family-order` and `11-married-in`.
- e2e: the page shows "Jojy, Jaya and Kiran"; the label is not a button; a lone person has no label; the household group's accessible name is the full sentence and the label is not read twice.
- DESIGN.md: add "Household label" and the full-width hairline to the Group header entry. RULES 5.2: update the hint example.

## 3. Remove sheet copy

*Updated after audit (27 Dec 2026, audit section 4): the last sentence names the act; the family-splits case; roles instead of "5 of Joy's relatives"; "this person" no longer repeats; straight apostrophes.*

**Problem.** Removing Joy says "Joy's wife stays in the tree, but will no longer be linked to Joy." and then "Mini stays in the Kokkad family, not linked." The same person, said twice.

### Design
Nothing moves. Title "Remove Joy from the tree?", black "Keep Joy", red link "Remove Joy" last (1.1, 2.4, 2.5). Only the body changes.

Rules for the body:
1. **Each person is named once.**
2. Say who stays. Drop "but will no longer be linked to Joy": Joy is gone, so it goes without saying (6.8).
3. Use names when three or fewer people stay. Otherwise **name the roles**, as the live sheet does: "Joy's wife and 4 children" (audit 3-M3). "5 of Joy's relatives" read as part of a larger group. One unnamed among three or fewer: the same form ("Joy's wife and 2 children").
4. Someone who will move to "Not linked yet" gets the sentence that says where. They are then left out of the "stay in the tree" sentence. When both kinds occur, the plain "stays in the tree" sentence comes first, so "not linked yet" is not read as "not in the tree" (audit 3-m1).
5. **If the family page splits** (some of the people who stay end up in a different group from the rest of the page), say so on the "stay in the tree" sentence: "…stay in the tree, not linked to the rest of the family." It reuses Tony's sentence from item 2 (audit 3-M2).
6. **End by naming the act: "Removing Joy can't be undone."** Not "This can't be undone.": after "Mini stays in the Kokkad family, not linked yet.", "This" reads as Mini's state, and she can be linked again (audit 3-M1). The nobody-stays case keeps its one sentence.
7. Straight apostrophes, as the app's strings use (audit 3-m3).

| Case (in code) | New body |
|---|---|
| No husband, wife or children | "This removes Joy for everyone and can't be undone." |
| Wife and children stay, three or fewer, the page stays whole | "Mini, Tony and Tina stay in the tree. Removing Joy can't be undone." |
| Wife and children stay, three or fewer, the page splits (the `beta-12` family: see below) | "Mini, Tony and Tina stay in the tree, not linked to the rest of the family. Removing Joy can't be undone." |
| One person stays | "Mini stays in the tree. Removing Joy can't be undone." |
| More than three stay, or one of them has no name | "Joy's wife and 4 children stay in the tree. Removing Joy can't be undone." |
| The wife or husband would drop off this family's page (`strandedByRemoval`) | "Mini stays in the Kokkad family, not linked yet. Removing Joy can't be undone." |
| *Changed after live QA (27 Dec 2026):* the row above and the two below apply only to someone with **no family of their own** (that page is then their only family). Someone born in another family only leaves their husband's, wife's or child's family page; their own family is unchanged, so "Joy stays in the Chiramel family, not linked yet" (removing Mini) read as if Joy moved or was cut off. A husband or wife born elsewhere is one of those who "stay in the tree"; a father or mother is not mentioned. The split wording also counts only people on their own family's page. | "Joy, Tony and Tina stay in the tree. Removing Mini can't be undone." |
| A father or mother would drop off the page (removing Tina; her mother is Anu) | "Anu stays in the Kokkad family, not linked yet. Removing Tina can't be undone." |
| Both kinds at once | "Roy stays in the tree. Anu stays in the Kokkad family, not linked yet. Removing Tina can't be undone." |
| No name ("this person") | "This removes them for everyone and can't be undone." Title and buttons as today (the title has just said "this person"; audit 3-m2). |

"Not linked yet" is our fixed phrase (6.5). The sheet body is sentences, so it may wrap. Keep each sentence short (6.7, 6.10).

### Model run: removing Joy splits the page (audit 3-M2)
Run on 27 Dec 2026 with the model as it is (`removePersonEdits`, then `threadView`, on the `beta-12` family: Ouseph, Mariakutty, Joy, Mini, Tony, Tina). Nothing was changed in the app.

- Before: `ELDEST FIRST` Ouseph, Mariakutty, Joy, Mini, Tony, Tina. 6 people.
- After removing Joy: `ELDEST FIRST` **Mini, Tony, Tina** ("Tony's mother · from the Chempakamattom family", "Mini's son · age 36", "Mini's daughter · age 33"); `NOT LINKED YET · 2 people` **Ouseph, Mariakutty**. 5 people. `strandedByRemoval` is empty (the children tie Mini to the page).
- `generationsFor` keeps the connected group with the most people on the page (3 against 2), so the grandparents are the ones under "Not linked yet", not Tony and Tina as the audit expected.

So the sheet uses the split wording (frame `3a-remove-375`), and frame `3a-after` draws the page the model gives. The sentence holds whichever half stays on top. Which half should stay on top is an open point (below). With Joy and Mini only (`3b`), the page does not split: Ouseph and Mariakutty stay on top and Mini moves to "Not linked yet", as the sheet says.

### Frames drawn
**3a** Sheet at 375: Joy with Mini, Tony and Tina (the split wording), and the family page after it. **3b** Sheet at 375: Joy with Mini only (she moves to "Not linked yet"). **3c** 3a at 320 and at 200% text. **3d** Both kinds at once at 320 and 200% (made-up names). The buttons stay stacked, "Remove …" last.

### Acceptance checks
- No person is named or counted twice in any case.
- No "but will no longer be linked". At most three sentences.
- The last sentence names the act ("Removing Joy can't be undone."), except the nobody-stays and no-name cases.
- Buttons name the person; the red link is last; "Keep Joy" is the only black button (2.1, 2.4, 2.5).
- Checked against 6.1 to 6.10 (6.11).

### Tests to add
- Move the sentence into a pure function, for example `removeSheetText(snapshot, id)` in the model, and unit-test every row of the table, including the split: it compares `threadView` before and after the removal and adds "not linked to the rest of the family" when anyone who stays ends up in a different group from the rest of the page.
- Model test (audit 3-M2): remove Joy from the `beta-12` family and read the page: the split above.
- Update e2e `02-people` (line 375) and `11-married-in` (line 300) to the new strings.
- e2e: after removing Joy with Mini only, Mini is under `NOT LINKED YET` on the Kokkad page, as the sheet said.

## 4. A couple both born in the same family

*Updated after audit (27 Dec 2026, audit section 5): case B is two lines and keeps the age; children hang under the father only; husband under wife drawn.*

**Problem.** When husband and wife were both born in the Kokkad family, the page shows them as two separate rows. There is no thread and no "Thomas's wife" line.

A teal thread can only join two avatars that sit one above the other. It must never cross an avatar or text (5.5). So the design depends on whether both have a parent on the page.

### Case A: one of them has no father or mother on the page
That person has no parents' line to leave. They sit **straight under their husband or wife with the teal couple thread**, exactly like someone who married in (5.5).

- Second line: "Thomas's wife". The link alone, as for a married-in wife.
- Husband under wife works the same way: when only Annie has a parent on the page, Thomas sits under her, "Annie's husband" (frame `4f`).
- If neither has a parent on the page, the wife sits under the husband. If gender is not added, the younger sits under the elder.
- The avatar keeps the family tint. The same tint on both is correct: they are from the same family.
- Children hang under the couple as for any couple: the line runs from the lower avatar (frame `4d`).
- At 150% text and over: the flat list, the wife straight after the husband, no thread (5.5).

### Case B: both have a father or mother on the page (updated after audit)
Each stays in their parents' line. **No thread. The words carry it, on both rows, in two lines, always, at every width** (audit 4-M1):

```
Thomas                         Annie
Ouseph's son · age 59          Mathew's daughter · age 55
Annie's husband                Thomas's wife
```

- The second line is the same as every other row, **age kept** (on a page that sorts by age, a row with no age looks wrong).
- The extra line is the husband or wife: `meta`, `inkMuted`, no dot, 4 below. It is not a target (5.2). RULES 5.3 allows one extra `meta` line.
- A line never wraps inside a phrase. Where a line must wrap (320, 200%), it breaks between phrases.
- Screen reader: "Thomas. Ouseph's son, age 59. Annie's husband."
- **Children hang under the father only** (audit 4-M2). Annie gets no "Children:" row: her extra line names Thomas, and the children are on the same page under him. Steps still stop at three (5.5).

Not chosen: showing the wife twice (the count would be wrong and it reads as two people); a reference row under each ("Wife: Annie"), which adds two rows for a rare case; one two-part line with the age left off (round 1: it wrapped mid-phrase and left a row with no age).

**Person page (5.6):** no design change. Audit check: Thomas's `WIFE` group shows Annie with the line "Wife", and no "from the … family" part.

**Accepted (audit 4-m3):** on the family page, the same tint is the only sign that Annie was born a Kokkad; her words are the same as a married-in wife's. Her person page says "Kokkad family" in the heading. No change.

**Moving from A to B (audit 4-m2):** adding Annie's father later moves her from under Thomas to Mathew's line. No design change; see the tests.

### Frames drawn
**4a** Case A, 375 and 200%: Annie under Thomas on the teal thread, "Thomas's wife". **4d** Case A with two children under Thomas. **4f** Case A, husband under wife. **4b** Case B, 375: both rows in two lines. **4c** Case B at 320 and 200%. **4e** Case B with two children, under the father only.

### Acceptance checks
- Every person shows once. The count is unchanged.
- Case B: neither person moves out of their parents' line. No line crosses an avatar or text (5.5).
- Case B: two lines on both rows at every width, the age kept, no wrap inside a phrase.
- Case A: the thread and spacing match a married-in couple exactly. No new component (7.4).
- Children hang under the father only; the wife in case B has no "Children:" row.
- Both rows say the relationship in words; the screen reader hears it (5.5, 8.6).

### Tests to add
- Model (`married-in.test.ts`): `pagePeople` puts a same-family husband or wife with no parent on the page under their partner, either way round. `familyCardLine` gives "Thomas's wife" or "Annie's husband".
- Model: both with parents. Both stay under their parents; the lines are "Mathew's daughter · age 55" + "Thomas's wife" and "Ouseph's son · age 59" + "Annie's husband"; the children hang under Thomas only, and Annie has no children row.
- Model: `familyCount` is unchanged; every id appears once; more than one husband or wife names the first (6.9).
- e2e (`03-family-order`): both cases on a page. Case A has the thread; Case B has none.
- e2e (audit 4-m2): link Annie's father after case A; the status line names only the two people linked (6.8) and focus lands on the page top, not on the row that moved.
- RULES first (audit 4-m4): add both cases and the 5.3 extra line to RULES 5.5 before the build.

## 5. Fold a person's line on the family page: not now

**Recommendation: do not build. No wireframe.**

- The sample page is 6 to 7 people and fits in under two screens (`beta-12`, `beta-18`). No real tree has a 30-person page yet.
- The page already keeps itself short: other-family children fold into one "Children: Bibin, Binu" row (5.3), and steps stop at three (5.5).
- Search finds any name in one step. The person page shows the close family.
- A chevron on parent rows puts a second target on a row (5.2, 8.2) and adds a control to a page you only read. Fold state per phone is one more thing an elder must learn.

**Look again when** the demo tree is loaded (backlog order, step 4) and a page has 30 or more people. In the elder test, time "Find Tina" on that page. If people scroll past her or give up without trying Search, build the cheapest step first: fold a line of more than six children into "Joy's children (8)". Never hide anyone from Search.

## 6. Dropped: idea E, "So X is Tony's uncle"

**Dropped.** RULES 6.8: a status line "names the two people and how they're now related. Nothing more." "So Jojy is Tony's uncle" adds a third person and a relation the user did not make. It would also push the line past one line (6.7). The pages already show it.

Note for the lead: the status-line half of idea D ("Their father's name isn't added yet.") is ruled out by the same rule; it is a "Don't" in 6.8. The open place on the person page ("Add Joy's father") already covers it.

## Build order and open points for Tony

*Updated after audit (27 Dec 2026).* Each audit recommendation is now the default, **unless Tony says otherwise**. The wireframes draw the defaults (`design/wireframes/backlog-batch-1/`, round 2).

Suggested order, smallest first: **3** (copy only), **2**, **4**, **1** (touches every screenshot; gated on the four-brothers check).

1. Item 1: figure in `ink` on the family tint, no letter on top. **Default unless Tony says otherwise: yes, with two figures, not three.** A person with no gender keeps today's letter (audit 1-C1); the man's hair is a filled cap (1-M1); the release is gated on the four-brothers check (1-M2). If Tony wants no fill, the man is the plain head.
2. Item 1: the placeholder figure. **Default unless Tony says otherwise: A**, the figure faint and solid inside the dashed ring; with no gender, today's "?". B (fully dashed) broke the head into dots at true size.
3. Item 2: the household label carries the names; the header carries "not linked yet"; the screen reader hears Tony's full sentence. **Default unless Tony says otherwise: yes**, with the label in `ink` and the hairline between households from the gutter (2-M1, 2-M2).
4. Item 4, case B: words only. **Default unless Tony says otherwise: words only, and the age stays.** "Ouseph's son · age 59", then "Annie's husband" on its own line (4-M1).
5. New, item 3 (from the model run, 3-M2): removing Joy from the `beta-12` family puts Mini, Tony and Tina on top and moves Ouseph and Mariakutty to "Not linked yet", because the larger group wins. The sheet's words are right either way. Should the page keep the group with the family's eldest born-here person on top instead? That is a model change, outside this batch. **Default unless Tony says otherwise: no change to the model in this batch; the sheet says the family splits.**
