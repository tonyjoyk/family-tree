# Search first when adding a relative: review wireframes (round 2)

Draws section 10 of `_bmad-output/planning-artifacts/search-first-add-relative.md` with the owner's answers (section 8), the UX audit (`search-first-wireframe-audit.md`) and the independent expert opinion (`family-page-add-expert-opinion.md`). Nothing here is built and no rule has changed yet. Fictional sample family; every name is already in the repo.

## Send in this order

Every PNG is 2x and at most 7,500 px on its longer side.

| File | Size (px) | What it shows |
|---|---|---|
| `png/overview-1.png` | 1804 × 6796 | Start here. From a person's page: the brother row in view, find, link with Undo, close spelling, a second mother, a new person |
| `png/overview-2.png` | 1740 × 6520 | The family page, recommended and fallback (15 and 30 people), and the person page |
| `png/overview-3.png` | 1740 × 3114 | From the family page into the flow, and the owner's open questions |
| `png/family-options-1.png` | 4224 × 7276 | 15 people: today, recommended (A + B), fallback (option 1, max 5). A small family in both |
| `png/family-options-2.png` | 3648 × 5704 | 30 people, first two screenfuls of each, Joy's page (G), and a comparison table |
| `png/family-options-3.png` | 2698 × 2482 | The recommended page at 200% text and on a 320 px phone |
| `png/person-page.png` | 3224 × 5946 | Before (the live app) and after (quiet add rows), Joy's full and nearly empty pages, the quiet row spec |
| `png/find-flow-1.png` | 6146 × 4976 | Connect someone already in the tree; Undo, offline, the two sheets left |
| `png/find-flow-2.png` | 4422 × 5252 | Nothing to suggest, new people, large text, 320 px |
| `png/find-flow-3.png` | 4224 × 2902 | A second mother, and phase 2 |
| `png/family-flows-1.png` | 3560 × 5194 | Family page to find screen and back; growing upward |
| `png/family-flows-2.png` | 3560 × 2614 | Phase 2: the foot row, person first |
| `png/<frame>.png` | 974 wide | One PNG per frame with its caption. Long pages are full length here (up to 6562 high) |

## What changed in this round, and why

**From the expert opinion (overrides the audit's option-1 recommendation for the family page):**
- **Recommended family page = A + B + G.** A: the hint "Tap a person to add their relatives." under the section label, one "Add Ouseph's father or mother" row above the head, one "Add a child of Ouseph" row closing each **top** line, and the plain foot row "Add someone to this family" (no black button). B: while the family has three lines or fewer, every line keeps its row (M1, M2); past that, only the top line does (M3, F5d). G: the person page shows "Add a brother or sister", in words, without scrolling (01, P2).
- **"Add Ouseph's brother or sister" is dropped from the family page** (expert's suggestion, owner to confirm). It stays on Ouseph's own page.
- **Fallback drawn beside it:** option 1 capped at five quiet rows (O1 to O3), with the audit's fixes. The cap keeps the parent row, the top lines, the head's brother or sister row, then other lines in page order.
- **A 30-person family** (eight parents with children) for both, two screenfuls each, so busyness at scale is visible.
- **Removed:** option 2 (now A), option 3 (the mode), and placements B and C for "Add a new person" (the owner picked A and the audit agreed). They are in this folder's git history.

**From the audit:**
- Section 5 copy everywhere: "Linked Jojy as Joy's brother." (two people only), "Add a child of Joy", "Joy's grandson · can't be linked", `New person: "Jojy"`, "Type a name to check the tree.", "Thomas can't be Joy's brother" / "Thomas is Joy's grandson." with "Choose someone else" first, "Joy's wife" with no family name, "Add a relative" with no second line, "No" gone from frame 16, F6d header "KOKKAD FAMILY" and "Tony and Tina's father".
- Fixes 1 to 7: copy (all frames); option 1 with one-line rows and the head's row below the hairline (O1); the small family's head rows (O2); a second mother (17a to 17c); a close spelling listed (04b); offline with Undo (05b), after Undo (05c), "Father or mother?" (07b); frame 13 with a cut row.
- Small fixes: the F4 heading says 2 taps; F5b's caption; no chevron on a row that can't be linked (W9); no tick on the form sentence (W10); 320 px frames (02w, M5; W12); a parent row only for a head with no parent (F5d, W14); a find field in the husband picker (F6d, W15).
- Blocker 1: 05, 06, 17c and F4c land with the new row in view and the status line fixed under the top bar. Blocker 2: 05b.
- Undo is a 48 px target 8.5 px clear of Edit (the line is 58 high when it has Undo). It stays until the person leaves the page or makes another change.
- The keyboard's action key reads "done" (B-req 12), and a third guess peeks above "Add a new person" at 375 (B-req 9).

**From the owner, this round:** add rows look the same everywhere, and quieter than people (next section). On the person page each group still ends with its own add row, and "Add a relative" still closes the relatives.

## Quiet add row

One add-row style on every page: the person page, the family page, the find screen ("Add a new person", `New person: "…"`) and pickers ("Add her husband"). It replaces the person-row-shaped add row (plus in a 48 `surface` circle, 19/600 ink label, chevron, 76 high) and the family page's `ladd` (plus in a 32 `surface` circle).

| Part | Spec |
|---|---|
| Target | The whole row, at least 48 high (`size.target`). 13 above and below a 22 line. One row, one target; no target inside it |
| Plus | `plus` icon, 20 × 20, 2 px stroke, `inkMuted` #4A4D55, no circle or fill. Centred in a 48-wide column where a person row's avatar goes (at the row's step on the family page), and on the first text line |
| Label | `meta` size, 16/22, weight 500, `inkMuted` #4A4D55. Starts 14 after the plus column, lined up with the names (82 from the edge at step 0). One line at normal text on a 375 phone (RULES 6.7); wraps at 150% and over, and for long names |
| Chevron | None. A chevron means "opens a person"; this row adds |
| Divider | None above it on the person page. On the family page it follows the thread line rules; in the flat list at 150% and over it has the hairline like every row |
| Pressed | Row background `surfacePressed` #ECEEF2 |
| Focus | The 3 px `focus` ring, inset 6 |
| Screen reader | A button named with the person: "Add a brother or sister to Joy", "Add a child of Joy" |

Contrast, from `design/veedu/check-contrast.js` and the same formula:

| Pair | Ratio | Needed |
|---|---|---|
| `inkMuted` #4A4D55 on `bg` #FFFFFF (label and plus) | 8.45:1 | 7:1 for text (RULES 7.3); 3:1 for the icon |
| `inkMuted` on `surfacePressed` #ECEEF2 (pressed) | 7.28:1 | 7:1 |
| `inkMuted` on `surface` #F5F6F8 (inside a grey panel) | 7.82:1 | 7:1 |

Why it is lighter but still findable: a person row has a 48 filled avatar, a 19/600 ink name, a second line and a chevron, and is 76 high; the quiet row has a thin plus, one grey line and no chevron, and is 48 high. The words still say what it does ("Add a brother or sister"), which older readers rely on, and the plus keeps the same column as the avatars, so the eye finds it where people are.

## Frames

### The find flow

| # | Frame |
|---|---|
| 01 | Joy's page: BROTHERS AND SISTERS first, ring on "Add a brother or sister" (G) |
| 02 | Find screen before typing: Jojy, Thomas, Lissy peeking; keyboard up; "Add a new person" held above it |
| 03 | Scrolled: keyboard gone, five guesses, "Add a new person" last |
| 04 | Typing "tho": Thomas, and a second Thomas "Joy's grandson · can't be linked" with no chevron; `New person: "Tho"` |
| 04b | Close spelling: "Joji" lists Jojy |
| 05 | Linked: "Linked Jojy as Joy's brother." with Undo; Jojy's row in view |
| 05b | Offline: the result line with Undo, today's offline line under it |
| 05c | After Undo: "Undone. Jojy is not Joy's brother now." |
| 06 | From Thomas's page: "Linked Ouseph as Thomas's father." with Undo; PARENTS in view |
| 07 | The loop sheet: "Thomas can't be Joy's brother" |
| 07b | "Father or mother?" for Baby, who has no Man or Woman set |
| 08 | No good guess: "Type a name to check the tree." |
| 09 | Not found (in a tree without Jojy): `New person: "Jojy"` |
| 10, 11 | The form, name carried over; empty tree straight to the form |
| 12 | Tony's mother: Mini, "Joy's wife" |
| 13 | 150% text and up, drawn at 200%: no keyboard when there are guesses (our default) |
| 13b | 200% with the keyboard (the other choice) |
| 14 | Status line with Undo at 200% |
| 02w | Find screen on a 320 px phone |
| 16 | Phase 2: "Is Ouseph also Lissy's father?" with "Yes, Ouseph is Lissy's father" and "Not sure" |
| 17a–c | A second mother: "Add a relative" sheet (every relation, no note), find "Kun", PARENTS with Joy, Mini and Kunjamma |

### The family page

| # | Frame |
|---|---|
| F0 | Today, 15 people |
| M1 | Recommended (A + B), 15 people: hint, parent row, three child rows (at B's cap), foot row. Full length |
| M2 | Recommended, Joy and Mini: parent row, "Add a child of Joy", foot row |
| M3a, M3b | Recommended, 30 people, screens 1 and 2 |
| M3 | Recommended, 30 people, full length |
| M4a, M4b | Recommended at 200% text: flat list |
| M5 | Recommended on a 320 px phone |
| O1 | Fallback (option 1, max 5), 15 people. Full length |
| O2 | Fallback, Joy and Mini: the head's three rows |
| O3a, O3b, O3 | Fallback, 30 people: screens 1 and 2, full length |
| F4a–c | Tina linked as Joy's daughter from the family page, 2 taps |
| F5a–d | Growing upward: Appachan as Ouseph's father; past B's cap afterwards |
| F6a–d | Phase 2: the foot row, find, "How is Mini part of the Kokkad family?", "Who is Mini's husband?" |

### The person page

| # | Frame |
|---|---|
| Live | Tony's page today (`app/screenshots/beta-39-s3-person-slots.png`), on `person-page.png` only |
| P1 | Tony's page with quiet add rows, full length |
| P2, P3 | Joy's page with every group filled, at 375 × 812: top, then scrolled to the end |
| P4 | Joy's page with only Mini |
| P5 | The quiet add row beside a person row, pressed, and on a family-page line |

## For the owner to decide

1. **Drop "Add Ouseph's brother or sister" from the family page?** The expert's suggestion: it is the row most often tapped by mistake (it makes Jojy Joy's uncle). It stays on Ouseph's page. The fallback keeps it.
2. **Keyboard at 150% text and above.** Our default (frame 13): when there are guesses, the find screen opens without the keyboard, so the title and guesses show; one tap on the field opens it. The other choice (13b) keeps the keyboard at every size, as the owner asked, and shows one guess.
3. **Brothers and sisters first on the person page** (G). It is the only order change; heading, details, relatives, families stay in RULES order, and every group keeps its own add row. Without it, "Add a brother or sister" is below the fold on a full page.
4. **The quiet add row on the find screen too**, for "Add a new person". We drew it that way for one style everywhere; it is the screen's second main path, so the owner may prefer it louder.

## Rebuild

`node design/wireframes/search-first/build.js`

The script takes its helpers from `../beta-married-in/build.js` and `../profile-page/build.js`, and its styles from `veedu.css`, `wire.css`, `profile.css`, `relations.css` and `search-first.css`. Frames are 375 × 812 at 2x (320 for the narrow ones). Page HTML goes to a temporary folder (set `KEEP=1` to keep it). It checks every frame for sideways scroll, clipped text, text that overlaps, targets under 48 px (buttons under 56), Undo's target and its gap to Edit, quiet rows and status lines that wrap at normal text, thread lines under avatars, and the keyboard covering "Add a new person"; it fails a sheet over 7,500 px and deletes PNGs that are no longer drawn. Frames 13 and 13b show rows below the fold on purpose.

## Choices made while drawing

1. **375 × 812 phone.** With the 48 quiet row held above the keyboard, two guesses and the top of a third fit.
2. **The keyboard is a drawing.** A web page cannot put a button on the keyboard, so "Add a new person" is held just above it.
3. **B's cap counts lines, not people.** Three lines or fewer: every line's row. The 15-person family has exactly three, so M1 is at the cap; F5d shows the rows going when a fourth line appears. The expert's trap 3 applies: once rows go, they never come back and go again.
4. **The 30-person family has one top line**, headed by Ouseph, so "each top line" is one row here. A family with two heads would get one child row per head.
5. **No line to a child row when there are no children** (M2, O2): the quiet row sits one step in, without a line.
6. **Lissy and Annie's children** hang under their husbands on the page (RULES 5.5); Annie's line has a row only in an uncapped option 1, never drawn here.
7. **"Add Joy's father" without "Also Jojy's father"** (05): quiet rows are one line. The find screen and the form say the rest.
8. **Kunjamma** is the second mother (17), in the Pallathu family; **Appachan** is the new father (F5), from the repo's QA walkthrough.

## What still looks off

- **Frame 13**: only the top 28 px of the third guess shows at the foot, which reads as a cut row but shows no name.
- **Frame 02w (320 px)**: Jojy's second line wraps, so only 14 px of the third guess shows, under B-req 9's 24 px.
- **"Add Ouseph's father or mother" wraps at 320 px** (M5), as the audit allows for names under 360 wide.
- **Two status lines wrap at 375** with Undo beside them: "Linked Kunjamma as Tony's mother." (17c), as the audit allows for long names; and today's offline line (05b), which is the live app's string.
- **Joy's child in a 30-person family** takes two taps and a scroll on the recommended page: G puts the brother row in view, not the children's row.
- **G holds for a short list of brothers and sisters** (two in P2). With Joy’s seven in the 15-person family, "Add a brother or sister" would be below the fold again.
- The teal couple thread still shows above each wife in the 200% flat list (M4), as the earlier round drew it.
