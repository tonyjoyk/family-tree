# Backlog batch 1: wireframes

Draws items 1 to 4 of `_bmad-output/planning-artifacts/backlog-batch-1-spec.md`. Item 5 (fold a line) and idea E ("So X is Tony's uncle") need none. Nothing here is built. Same kit and method as `../search-first/`: `build.js` reuses its helpers, CSS and sheet styles, so "today" frames match the live app (`app/screenshots/beta-10`, `-12`, `-13`, `-17`, `-18`, `-29`, `-34`). Sample names only; ages, no dates (the person page's birthday line is left out).

Rebuild: `node design/wireframes/backlog-batch-1/build.js` (writes `png/` and `svg/`, checks targets, overlaps, one-line labels and the head's clear space).

Items 2, 3 and 4 are drawn with today's letter avatars, as each ships on its own (spec build order: 3, 2, 4, 1).

## Overview sheets (start here)

Every PNG is 2x and at most 7,500 px on its longer side.

| File | Size (px) | What it shows |
|---|---|---|
| `png/item-1-avatars.png` | 5368 × 7126 | Figures on the family page and person page, states at true size and 2x, both placeholder options, the four-brothers trade-off |
| `png/item-2-households.png` | 4224 × 6468 | The household label under `NOT LINKED YET`: before → after, 320, 200%, five people, long names, one person alone |
| `png/item-3-remove-sheet.png` | 5342 × 3540 | The Remove sheet before → after for both cases, 320 and 200%, and the copy table |
| `png/item-4-couples.png` | 4038 × 7170 | Case A (under her husband) and case B (words on both rows), before → after, 320 and 200% |

## Frames

One PNG per frame, 375 wide (320 where named), rendered at 2x. Captions are on the sheets.

| File | Frame | Spec section |
|---|---|---|
| `png/1a-before.png` | Today: the first letter | §1 The Tony and Tina trade-off |
| `png/1a-family-375.png` | Figures on the family page | §1 Recommendation; frame 1a |
| `png/1b-family-320.png` | The same at 320 | §1 frame 1b |
| `png/1c-before.png` | Today: Joy's page | §1 frame 1c (before) |
| `png/1c-person-375.png` | Joy's page with figures | §1 frame 1c; States: in memory, family square |
| `png/1d-states-1x.png` | States at true size, with a greyscale check | §1 The figure; States; frame 1d |
| `png/1d-states-2x.png` | States at 2x | §1 Sizes and stroke; frame 1d |
| `png/1d-placeholder-a.png` | Placeholder A: solid figure (recommended) | §1 States: "Name not added"; open point 2 |
| `png/1d-placeholder-b.png` | Placeholder B: dashed figure | §1 States: "Name not added"; open point 2 |
| `png/1e-family-200.png` | Family page at 200% text | §1 Sizes and stroke; frame 1e |
| `png/1f-brothers-before.png` | Four brothers today | §1 The Tony and Tina trade-off; frame 1f |
| `png/1f-brothers-after.png` | Four brothers with figures | §1 The Tony and Tina trade-off; frame 1f |
| `png/2-before.png` | Today | §2 Problem |
| `png/2a-households-375.png` | Household label, 375 | §2 Design; frame 2a |
| `png/2b-households-320.png` | The same at 320 | §2 Design: wrapping; frame 2b |
| `png/2c-households-200.png` | At 200% text | §2 Acceptance: wraps at 200%; frame 2c |
| `png/2d-household-of-five.png` | A household of five | §2 Label copy: four or more; frame 2d |
| `png/2d-household-long-names.png` | Long names | §2 Design: wrapping; frame 2d |
| `png/2d-household-long-names-200.png` | Long names at 200% text | §2 Design: wrapping; acceptance (8.3) |
| `png/2e-rosamma-alone.png` | Rosamma alone | §2 One person alone; frame 2e |
| `png/3a-before.png` | Today: wife and children | §3 Problem |
| `png/3a-remove-375.png` | Mini, Tony and Tina stay | §3 Design: wife and children stay; frame 3a |
| `png/3b-before.png` | Today: Mini only | §3 Problem |
| `png/3b-remove-375.png` | Mini moves to "Not linked yet" | §3 Design: rule 4 (strandedByRemoval); frame 3b |
| `png/3c-remove-320.png` | 3a at 320 | §3 frame 3c |
| `png/3c-remove-200.png` | 3a at 200% text | §3 frame 3c |
| `png/4a-before.png` | Today, case A | §4 Problem |
| `png/4a-couple-375.png` | Case A: under her husband | §4 Case A; frame 4a |
| `png/4a-couple-200.png` | Case A at 200% text | §4 Case A: 150% and over |
| `png/4b-before.png` | Today, case B | §4 Problem |
| `png/4b-couple-375.png` | Case B: the words carry it | §4 Case B; frame 4b |
| `png/4c-couple-320.png` | Case B at 320 | §4 Case B; frame 4c |
| `png/4c-couple-200.png` | Case B at 200% text | §4 Case B; frame 4c |

## Avatar figures (`svg/`)

Our own drawing on a 24 grid, after the Health Icons "person" outline (CC0 1.0 Universal, `github.com/resolvetosavelives/healthicons`, `public/icons/svg/outline/people/person.svg`; licence read 27 Dec 2026). Head and shoulders, outline only, no face, no fill, round caps and joins, open at the bottom. Stroke is set per size so it lands on 2 px at 48 and 2.5 px at 72 (§1 Sizes and stroke).

| File | Use | Box | Stroke (grid units → px) |
|---|---|---|---|
| `figure-man.svg` | `gender: 'm'`, 48 avatar. One short hair line across the top of the head | 28 | 1.7143 → 2 |
| `figure-woman.svg` | `gender: 'f'`, 48 avatar. Hair falls to the jaw on both sides (a bob) | 28 | 1.7143 → 2 |
| `figure-not-added.svg` | No gender, 48 avatar. Head and shoulders only | 28 | 1.7143 → 2 |
| `figure-man-72.svg`, `figure-woman-72.svg`, `figure-not-added-72.svg` | Person heading, 72 avatar | 42 | 1.4286 → 2.5 |
| `figure-neutral.svg` | "Name not added", option A (recommended): the plain figure, solid, in `border` #868A93, inside the dashed 1.5 ring on white | 28 | 1.7143 → 2 |
| `figure-neutral-dashed.svg` | "Name not added", option B: the same, dashed (2 px dashes and gaps) | 28 | 1.7143 → 2 |

The ink figures use `currentColor` (set it to `ink` #111111 on every tint). The head is at least 11.9 clear of the circle edge at 48 (the rule is 8). Family squares keep their letter; the add row keeps its plus.

## Interpretations

- **"Neutral" figure** = the plain figure used for "Name not added" (in `border`), saved in both placeholder versions. "Not added" = the same shape in ink, for a person with no gender.
- **Item 2:** the hairline between households stays where the live app draws it (from the text column, 82 in), now above the label. The header count is shown as the live app does ("NOT LINKED YET  4 people").
- **Item 2:** with the sample names the label fits on one line at 375 and 320, even with "Chempakamattom Mariakutty", so the wrap is shown at 200% (`2d-household-long-names-200`).
- **Item 4, case A "today":** Annie is drawn as her own line head after Ouseph's line, with the two add rows a born-here head gets today. **Case B:** Mathew has no age added ("Kokkad family").
- **Item 3 copy table:** the spec's "both kinds at once" row is left out because its second name is not in the sample data.
