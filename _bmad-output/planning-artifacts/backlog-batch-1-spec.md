# Backlog batch 1: design spec

Sally (UX), 27 Dec 2026. For the drawer (wireframes) and the builder. Nothing here is built.
Source: `_bmad-output/backlog.md`. Rules: `design/veedu/RULES.md` (cited by number) and `DESIGN.md`.
Tony's standing answers apply: short copy, minimal UI, no limits on adding connections (`search-first-add-relative.md`, section 8).

Wireframes go in `design/wireframes/backlog-batch-1/`. Sample people are the ones in `app/screenshots/beta-12`, `beta-17`, `beta-18` and `beta-34`: Ouseph, Mariakutty (in memory), Joy, Mini (Chempakamattom), Tony, Tina, Kunjamma, Rosamma; plus Jojy, Jaya and Kiran from the model tests.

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

**Problem.** The first letter says little. Tony wants a simple man or woman figure, in our own style.

### Recommendation (one option)
**An outline figure in `ink` on today's family tint.** No new colour. The tint keeps its job: it shows the family a person was born in (DESIGN.md, Family tints). The figure's shape shows man or woman. So colour is never the cue for gender (RULES 7.2), and we add no blue or pink (RULES 7.1).

Not recommended: two quiet tints for man and woman. It would take the tint away from the family, and a married-in wife would no longer look "from another house".

### The figure
Head and shoulders, outline only, no face, no fill. Three shapes:

| Who | Shape |
|---|---|
| Man (`gender: 'm'`) | Round head, shoulders, one short hair line across the top of the head. |
| Woman (`gender: 'f'`) | Round head, shoulders, hair that falls to the jaw on both sides (a bob). |
| Not added (`gender` empty) | Round head and shoulders only. No hair line. |

The three must be told apart at 48 px by an elder without glasses. The drawer shows them side by side at true size (1x) as well as 2x.

### Sizes and stroke
Avatar sizes do not change. They are the two used today, and they do not grow with text size (DESIGN.md, Layout).

| Where | Avatar | Figure box | Stroke as drawn |
|---|---|---|---|
| Person rows, pickers, find screen, Search, Dates, children sheet | 48 circle | 28 × 28, centred | 2 px |
| Person heading | 72 circle | 42 × 42, centred | 2.5 px |

- Draw on a 24 grid, like our other icons: round caps, round joins, `fill="none"`.
- Set the stroke width per size so it lands on 2 and 2.5 px. Do not let it scale to 3.5 at 72.
- Colour: `ink` (#111111) on every tint, 16:1.
- The shoulders may be cut by the circle at the bottom. The head never touches the edge: at least 8 clear at 48.

### States

| State | Avatar |
|---|---|
| Photo added (next batch) | The photo. Order is fixed: **photo, then figure, then letter**. |
| Man, woman, not added | The figure above, on the family tint. No family: slate, as today. |
| "Name not added" | White ground and the dashed 1.5 px `border` ring, as today. Inside: the plain figure (no hair) in `border` (#868A93), solid 2 px. It replaces the "?". |
| In memory | Same figure. The "In memory" tag and lamp stay beside the name. Never grey the avatar. |
| Family (square avatar) | **No change.** Keeps its letter. Squares are families, circles are people. |
| Add row | **No change.** The thin plus, no avatar (RULES 5.4). |
| Letter | Now only the fallback if the figure cannot be drawn. |

One change from the backlog words, for Tony to see drawn: the placeholder figure is **faint and solid; the ring is dashed**. A dashed 2 px outline at 28 px breaks the head into dots. The drawer shows both versions at true size so Tony can choose.

### The Tony and Tina trade-off
Checked on today's page (`beta-12`): Tony and Tina are both a "T" on the same mint tint. The letter does not tell them apart now. With figures they differ (man, woman). Figures are worse only for two brothers or two sisters with different first letters, for example Joy and Thomas. There the name does the work: it is 19 px, weight 600, right beside the avatar.

Decision: **figure only, no small letter on top.** A letter badge is a second mark in a 48 circle and reads as clutter. Check it in the elder test: on a page with four brothers, ask "Open Thomas". If people slow down against today's page, the fallback is the letter for people with no gender added. Do not build the fallback now.

### Screen readers
- The avatar stays hidden from screen readers. The row's label carries the words (RULES 8.6).
- If the second line already says it (son, daughter, wife, husband, father, mother, brother, sister), add nothing: "Tony. Joy's son · age 36."
- If it does not, add "man" or "woman" after the name: "Ouseph, man. Kokkad family · about 88."
- Gender not added: add nothing. Never say "unknown" (RULES 6.5).
- Person heading: "Joy, man" once, on the name.

### Source and licence
- Start from Health Icons (healthicons.org), People category. Redraw to our grid and stroke; do not ship their file as it is.
- Licence, read 27 Dec 2026: icons are **CC0 1.0 Universal (public domain)**. No credit is required. The website code is MIT, and we do not use it.
- The repo named in the brief, `resmapdev/healthicons`, was not found (404). The licence was read from `raw.githubusercontent.com/resolvetosavelives/healthicons/main/LICENSE`. The lead should confirm this is the repo meant.
- Builder: record the licence, the source URL and the date in `DESIGN.md` under the avatar entry.

### Frames to draw (one sheet)
**1a** Family page, 375: the `beta-12` page with figures. Tony above Tina; Mini on her blue tint. **1b** The same at 320. **1c** Person heading, 375: Joy at 72, with `PARENTS` and `CHILDREN` rows at 48. **1d** States strip at true size and 2x: man, woman, not added, "Name not added" (both versions), in memory, family square, add row. Each on mint, blue and slate. **1e** Family page at 200% text (flat list): avatars stay 48. **1f** Four brothers in a row (Baby, Joy, Thomas, Jojy) beside today's letters, for the trade-off.

### Acceptance checks (UX audit)
- No new colour token. Tints are unchanged and still follow the birth family (7.1).
- Man, woman and not-added differ by shape alone, in greyscale, at 48 (7.2).
- Stroke is 2 px at 48 and 2.5 px at 72. Nothing touches the circle edge except the shoulders.
- Family squares, the add row plus and the "In memory" tag are unchanged (5.1, 5.4).
- Row height stays 76 and the thread lines still start 8 below the avatar (5.5).
- The screen reader hears man or woman once per row, by the rule above (8.6).

### Tests to add
- Unit: `Avatar` picks the figure for `m`, `f`, empty and placeholder; a square avatar still shows the letter.
- Unit: the row label rule. With "Joy's son" nothing is added; with "Kokkad family · about 88" it adds "man"; with no gender it adds nothing.
- e2e (`09-a11y-phones`): the accessible names of Ouseph's and Tony's rows; no avatar is exposed to the screen reader.
- Screenshots: re-shoot the `beta-*` set. Add the states strip.

## 2. "Not linked yet" for a whole household

**Problem.** A household that is linked to each other but not to the rest shows as loose rows in one lump. Nothing says "these three belong together".

### Design
Tony's sentence, "Jojy, Jaya and Kiran · not linked to the rest of the family yet", is about 62 characters. About 40 fit on one line at 375 (RULES 6.7). So it is split in two. The header already says "not linked yet". A new one-line **household label** says who.

```
NOT LINKED YET · 4 people ──────────────
Tap a person to link them.

(K) Kunjamma
    Kokkad family
─────────────────────────────────────────
Jojy, Jaya and Kiran
(J) Jojy      Kokkad family · age 64
(J) Jaya      Jojy's wife
(K) Kiran     Jojy's son · age 34
```

- **Header:** `NOT LINKED YET`, with the count as today ("· 4 people"). No change.
- **Hint:** "Tap a person to link them." It replaces "Tap a person to link them to this family.", which is wrong for someone born in this family. One hint, under the header (5.2).
- **Household label:** only for a household of two or more. `meta` 16/22, weight 500, `inkMuted`, at the gutter. 16 above (after the hairline), 4 below. Plain text: not a button, not a heading (5.2, 8.2).
- **Label copy:** names in page order, which is the order of the rows.
  - Two: "Jojy and Jaya".
  - Three: "Jojy, Jaya and Kiran".
  - Four or more: "Jojy, Jaya and 2 more". Every person is still a row below, so no name is hidden (6.6).
- **One person alone** (Kunjamma, Rosamma): no label. The row is as today.
- **Rows:** unchanged. No steps, no lines, no teal thread in this section (5.5). The hairline between households stays, above the label.
- **Screen reader:** the label is read with Tony's full sentence: "Jojy, Jaya and Kiran. Not linked to the rest of the family yet."
- **Wrapping:** one line at 375 and at 320 with these names. Long names and 150% text and over wrap onto a second line. Never cut.

### Frames to draw
**2a** Family page, 375: main lines, then Kunjamma alone, then the Jojy household with its label. **2b** The same at 320. **2c** The same at 200% text. **2d** A household of five ("Jojy, Jaya and 3 more"), and one with long names (Chempakamattom Mariakutty), at 375. **2e** Rosamma alone (married in, `beta-34`), to show a single person does not change.

### Acceptance checks
- The label is one line at 375 with the sample names (6.7) and wraps, uncut, at 200% (8.3).
- The label is not a target. Every row is still one 48+ target (5.2, 8.1, 8.2).
- The count in the header equals the number of person rows.
- No steps or lines under `NOT LINKED YET` (5.5). Spacing uses only 4 and 16 (4.1).
- Reading order: header, hint, then each household's label and its rows (4.5).

### Tests to add
- Model (`model.test.ts`, `married-in.test.ts`): `threadView` puts a label on the first row of each household of two or more. Cover one, two, three and five people, and the order of the names.
- Update the hint text in the model tests and in e2e `03-family-order` and `11-married-in`.
- e2e: the page shows "Jojy, Jaya and Kiran"; the label is not a button; a lone person has no label.
- DESIGN.md: add "Household label" to the Group header entry. RULES 5.2: update the hint example.

## 3. Remove sheet copy

**Problem.** Removing Joy says "Joy's wife stays in the tree, but will no longer be linked to Joy." and then "Mini stays in the Kokkad family, not linked." The same person, said twice.

### Design
Nothing moves. Title "Remove Joy from the tree?", black "Keep Joy", red link "Remove Joy" last (1.1, 2.4, 2.5). Only the body changes.

Rules for the body:
1. **Each person is named once.**
2. Say who stays. Drop "but will no longer be linked to Joy": Joy is gone, so it goes without saying (6.8).
3. Use names when three or fewer people stay. Otherwise count them.
4. Someone who will move to "Not linked yet" gets the sentence that says where. They are then left out of the "stay in the tree" sentence.
5. End with "This can't be undone."

| Case (in code) | New body |
|---|---|
| No husband, wife or children | "This removes Joy for everyone and can't be undone." |
| Wife and children stay, three or fewer | "Mini, Tony and Tina stay in the tree. This can't be undone." |
| One person stays | "Mini stays in the tree. This can't be undone." |
| More than three stay, or one of them has no name | "5 of Joy's relatives stay in the tree. This can't be undone." |
| The wife or husband would drop off this family's page (`strandedByRemoval`) | "Mini stays in the Kokkad family, not linked yet. This can't be undone." |
| A father or mother would drop off the page (removing Tina; her mother is Anu) | "Anu stays in the Kokkad family, not linked yet. This can't be undone." |
| Both kinds at once | "Anu stays in the Kokkad family, not linked yet. Roy stays in the tree. This can't be undone." |
| No name ("this person") | "This removes this person for everyone and can't be undone." Title and buttons as today. |

"Not linked yet" is our fixed phrase (6.5). The sheet body is sentences, so it may wrap. Keep each sentence short (6.7, 6.10).

### Frames to draw
**3a** Sheet at 375: Joy with Mini, Tony and Tina. **3b** Sheet at 375: Joy with Mini only (she moves to "Not linked yet"). **3c** 3a at 320 and at 200% text. The buttons stay stacked, "Remove Joy" last.

### Acceptance checks
- No person is named or counted twice in any case.
- No "but will no longer be linked". At most three sentences.
- Buttons name the person; the red link is last; "Keep Joy" is the only black button (2.1, 2.4, 2.5).
- Checked against 6.1 to 6.10 (6.11).

### Tests to add
- Move the sentence into a pure function, for example `removeSheetText(snapshot, id)` in the model, and unit-test every row of the table.
- Update e2e `02-people` (line 375) and `11-married-in` (line 300) to the new strings.
- e2e: after removing Joy, Mini is under `NOT LINKED YET` on the Kokkad page, as the sheet said.

## 4. A couple both born in the same family

**Problem.** When husband and wife were both born in the Kokkad family, the page shows them as two separate rows. There is no thread and no "Thomas's wife" line.

A teal thread can only join two avatars that sit one above the other. It must never cross an avatar or text (5.5). So the design depends on whether both have a parent on the page.

### Case A: one of them has no father or mother on the page
That person has no parents' line to leave. They sit **straight under their husband or wife with the teal couple thread**, exactly like someone who married in (5.5).

- Second line: "Thomas's wife". The link alone, as for a married-in wife.
- If neither has a parent on the page, the wife sits under the husband. If gender is not added, the younger sits under the elder.
- The avatar keeps the family tint. The same tint on both is correct: they are from the same family.
- At 150% text and over: the flat list, the wife straight after the husband, no thread (5.5).

### Case B: both have a father or mother on the page
Each stays in their parents' line. **No thread. The words carry it, on both rows:**

- Annie: "Mathew's daughter · Thomas's wife"
- Thomas: "Ouseph's son · Annie's husband"

Two parts at most: the parent first (it explains where the row sits), then the husband or wife. The age is left off these rows; it is on the person's page. The line may wrap in a stepped row, as "from the Chempakamattom family" does today. Children hang under the father, as now.

Not chosen: showing the wife twice (the count would be wrong and it reads as two people); a reference row under each ("Wife: Annie"), which adds two rows for a rare case.

**Person page (5.6):** no design change. Audit check: Thomas's `WIFE` group shows Annie with the line "Wife", and no "from the … family" part.

### Frames to draw
**4a** Case A, 375: Thomas (Ouseph's son) with Annie under him on the teal thread, "Thomas's wife", same tint. **4b** Case B, 375: Ouseph's line and Mathew's line; Thomas and Annie each with the two-part line. **4c** Case B at 320 (the line wraps) and at 200% text (flat list).

### Acceptance checks
- Every person shows once. The count is unchanged.
- Case B: neither person moves out of their parents' line. No line crosses an avatar or text (5.5).
- Case A: the thread and spacing match a married-in couple exactly. No new component (7.4).
- Both rows say the relationship in words; the screen reader hears it (5.5, 8.6).
- Second lines have at most two parts and wrap without cutting (6.6).

### Tests to add
- Model (`married-in.test.ts`): `pagePeople` puts a same-family husband or wife with no parent on the page under their partner. `familyCardLine` gives "Thomas's wife".
- Model: both with parents. Both stay under their parents; the lines are "Mathew's daughter · Thomas's wife" and "Ouseph's son · Annie's husband".
- Model: `familyCount` is unchanged; every id appears once; more than one husband or wife names the first (6.9).
- e2e (`03-family-order`): both cases on a page. Case A has the thread; Case B has none.
- RULES 5.5: add both cases to the married-in bullet.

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

Suggested order, smallest first: **3** (copy only), **2**, **4**, **1** (touches every screenshot).

1. Item 1: figure in `ink` on the family tint, no letter on top. Agree?
2. Item 1: the placeholder figure, faint and solid inside a dashed ring, or fully dashed? Both will be drawn.
3. Item 2: the household label carries the names; the header carries "not linked yet". Tony's full sentence is what a screen reader hears. Agree?
4. Item 4, case B: words only, and the age is left off those two rows. Agree?
