# Backlog batch 1: wireframes (round 2)

Draws items 1 to 4 of `_bmad-output/planning-artifacts/backlog-batch-1-spec.md`. Item 5 (fold a line) and idea E ("So X is Tony's uncle") need none. Nothing here is built. Same kit and method as `../search-first/`: `build.js` reuses its helpers, CSS and sheet styles, so "today" frames match the live app (`app/screenshots/beta-10`, `-12`, `-13`, `-17`, `-18`, `-29`, `-34`). Sample names only; ages, no dates (the person page's birthday line is left out).

**Round 2** fixes every finding in `_bmad-output/planning-artifacts/backlog-batch-1-wireframe-audit.md` that touches a drawing or copy. Where the audit answered one of Tony's open points, that answer is drawn as the default, unless Tony says otherwise.

Rebuild: `node design/wireframes/backlog-batch-1/build.js` (writes `png/` and `svg/`, removes stale files, checks targets, overlaps, one-line labels, the head's clear space and the sheet size).

Items 2, 3 and 4 are drawn with today's letter avatars, as each ships on its own (spec build order: 3, 2, 4, 1).

## Overview sheets (start here)

Every PNG is 2x and at most 7,500 px on its longer side.

| File | Size (px) | What it shows |
|---|---|---|
| `png/item-1-avatars.png` | 5368 × 7386 | Two figures (man with a filled cap, woman) and today's letter for no gender, on the family page and person page; states at true size and 2x; true size and blurred, round 1 against round 2; "Name not added"; the four-brothers release gate |
| `png/item-2-households.png` | 5284 × 6600 | The household label in ink under `NOT LINKED YET`, the hairline from the gutter between households: before → after, 320, 200%, five people, long names, one person alone, a household then one person |
| `png/item-3-remove-sheet.png` | 4590 × 6258 | The Remove sheet before → after, the family page after removing Joy (model run), 320 and 200%, both kinds at once, and the copy table |
| `png/item-4-couples.png` | 4506 × 7126 | Case A (under the husband, with children, husband under wife) and case B (two lines on both rows, with children), before → after, 320 and 200% |

## Frames

One PNG per frame, 375 wide (320 where named), rendered at 2x. Captions are on the sheets.

| File | Frame | Spec section (audit finding) |
|---|---|---|
| `png/1a-before.png` | Today: the first letter | §1 The Tony and Tina trade-off |
| `png/1a-family-375.png` | Figures on the family page | §1 frame 1a (1-M1) |
| `png/1b-family-320.png` | The same at 320 | §1 frame 1b |
| `png/1c-before.png` | Today: Joy's page | §1 frame 1c (before) |
| `png/1c-person-375.png` | Joy's page with figures | §1 frame 1c; States: in memory, family square |
| `png/1d-states-1x.png` | States at true size, with a greyscale check | §1 The figure; States (1-C1) |
| `png/1d-true-size-blur.png` | Man, woman and letter at 48, blurred 1.2 px, at 1x pixels; round 1 against round 2 | §1 The figure (1-C1, 1-M1) |
| `png/1d-states-2x.png` | States at 2x | §1 Sizes and stroke |
| `png/1d-placeholder.png` | "Name not added": option A, the default | §1 States; open point 2 (1-m2) |
| `png/1e-family-200.png` | Family page at 200% text | §1 Sizes and stroke |
| `png/1f-brothers-before.png` | Four brothers today | §1 The Tony and Tina trade-off |
| `png/1f-brothers-after.png` | Four brothers with figures: the release gate | §1 Release gate (1-M2) |
| `png/2-before.png` | Today | §2 Problem |
| `png/2a-households-375.png` | Household label, 375 | §2 Design (2-M1, 2-M2, 2-m1) |
| `png/2b-households-320.png` | The same at 320 | §2 Wrapping |
| `png/2c-households-200.png` | At 200% text: count on its own line, full and inset hairlines | §2 Hairlines; header (2-M1, 2-m3) |
| `png/2d-household-of-five.png` | A household of five | §2 Label copy |
| `png/2d-household-long-names.png` | Long names | §2 Wrapping |
| `png/2d-household-long-names-200.png` | Long names at 200% text | §2 Wrapping (8.3) |
| `png/2e-rosamma-alone.png` | Rosamma alone | §2 One person alone |
| `png/2f-household-then-alone.png` | Jojy's household, then Rosamma | §2 Hairlines (2-m2) |
| `png/2f-household-then-alone-200.png` | The same at 200% text | §2 Hairlines (2-m2) |
| `png/3a-before.png` | Today: wife and children | §3 Problem |
| `png/3a-remove-375.png` | Mini, Tony and Tina stay, not linked to the rest of the family | §3 The family splits (3-M1, 3-M2) |
| `png/3a-after.png` | The family page after removing Joy, as the model gives it | §3 The family splits (3-M2) |
| `png/3b-before.png` | Today: Mini only | §3 Problem |
| `png/3b-remove-375.png` | Mini moves to "Not linked yet" | §3 Rules 4 and 5 (3-M1) |
| `png/3c-remove-320.png` | 3a at 320 | §3 frame 3c |
| `png/3c-remove-200.png` | 3a at 200% text | §3 frame 3c |
| `png/3d-both-320.png` | Both kinds at once, 320 | §3 Both kinds (3-m1) |
| `png/3d-both-200.png` | Both kinds at once, 200% text | §3 Both kinds (3-m1) |
| `png/4a-before.png` | Today, case A | §4 Problem |
| `png/4a-couple-375.png` | Case A: under her husband | §4 Case A |
| `png/4a-couple-200.png` | Case A at 200% text | §4 Case A: 150% and over |
| `png/4d-children-case-a.png` | Case A with two children | §4 Children (4-M2) |
| `png/4f-husband-under-wife.png` | Case A: husband under wife | §4 Case A (4-m1) |
| `png/4b-before.png` | Today, case B | §4 Problem |
| `png/4b-couple-375.png` | Case B: two lines on both rows | §4 Case B (4-M1) |
| `png/4c-couple-320.png` | Case B at 320 | §4 Case B (4-M1) |
| `png/4c-couple-200.png` | Case B at 200% text | §4 Case B (4-M1) |
| `png/4e-children-case-b.png` | Case B with two children | §4 Children (4-M2) |

## Avatar figures (`svg/`)

Our own drawing on a 24 grid, after the Health Icons "person" outline (CC0 1.0 Universal, `github.com/resolvetosavelives/healthicons`, `public/icons/svg/outline/people/person.svg`; licence read 27 Dec 2026). Head and shoulders, no face, round caps and joins, open at the bottom. Stroke is set per size so it lands on 2 px at 48 and 2.5 px at 72 (§1 Sizes and stroke).

**Two figures only** (audit 1-C1). A person with no gender added keeps today's letter on the family tint; there is no "not added" figure. The man's hair is a **cap filled in ink** on the top third of the head (the head's circle above a chord from temple to temple at y 7), not a line (1-M1). It is the one fill in the set.

| File | Use | Box | Stroke (grid units → px) |
|---|---|---|---|
| `figure-man.svg` | `gender: 'm'`, 48 avatar. Head with a filled cap of hair | 28 | 1.7143 → 2 |
| `figure-woman.svg` | `gender: 'f'`, 48 avatar. Hair falls to the jaw on both sides (a bob) | 28 | 1.7143 → 2 |
| `figure-man-72.svg`, `figure-woman-72.svg` | Person heading, 72 avatar | 42 | 1.4286 → 2.5 |
| `figure-man-placeholder.svg`, `figure-woman-placeholder.svg` | "Name not added" with a gender: option A, faint and solid, in `border` #868A93, inside the dashed 1.5 ring on white. With no gender: today's "?" | 28 | 1.7143 → 2 |

The ink figures use `currentColor` (set it to `ink` #111111 on every tint), for the stroke and the cap. The head is 11.9 clear of the circle edge at 48 (the rule is 8). Family squares keep their letter; the add row keeps its plus. Round 1's `figure-not-added*.svg`, `figure-neutral.svg` and `figure-neutral-dashed.svg` are deleted.

## Interpretations

- **"Name not added" with no gender** keeps today's "?" rather than a plain neutral figure: a plain head would be the third figure that 1-C1 removes, and "?" is today's mark, as the letter is for a named person. Option B (dashed figure) is dropped (open point 2).
- **The blur check** (`1d-true-size-blur`) uses the audit's method: 48 at true size, then a 1.2 px blur. The "1x pixels" strip is the same avatars drawn on a 1x screen and placed in the frame.
- **Item 2 header:** drawn as the live app draws it (`GroupHeader`: the title, then the count beside it with no dot). The model string "Not linked yet · 4 people" is split there. At 150% and over the count drops to its own line.
- **Item 3, 3a:** a model run (`generationsFor` and `threadView` on the beta-12 family, with Joy removed) splits the page: the larger group, Mini, Tony and Tina, stays under `ELDEST FIRST`; Ouseph and Mariakutty move to `NOT LINKED YET`. So 3a uses the audit's split wording, and `3a-after` draws the page the model gives (with item 2's label). Which group stays on top is an open point in the spec.
- **Item 3, both kinds:** made-up names, as the audit asks (removing Tina; her husband Roy stays; her mother Anu drops off the page).
- **Item 4:** Annie is 55 (the audit's example). Children are Anil and Asha, made up. A second line breaks only between phrases (`.ph` spans); the dot stays at the end of the first phrase, as the live app wraps it.
- **Item 4, case A "today":** Annie is drawn as her own line head after Ouseph's line, with the two add rows a born-here head gets today. **Case B:** Mathew has no age added ("Kokkad family").
