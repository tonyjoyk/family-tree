# Miro hand-off: Round 2 chapter

Board: https://miro.com/app/board/uXjVEGfATO4=/

On the Free plan, the Miro MCP allows 100 tool calls a day. The upload stopped on 6 Dec 2026 when it reached that limit.

## How a screen is placed
1. Call `image_get_upload_url` with `miro_url=<board>?moveToWidget=<frameId>`, x, y and width 443. The x/y values are the image centre, measured from the frame's top-left corner.
2. `curl -X PUT -H 'Content-Type: image/png' --data-binary @design/wireframes/round2/png/<file> '<upload_url>'`
3. Call `image_create(image_token=…)`. A token expires 10 minutes after it is issued.

**Layout rule:**
- The screen at index i (from 0) is centred at x = 285.5 + i × 533.
- y = 240 + (display height ÷ 2).
- Display height = the framed PNG pixel height ÷ 2.

## Frames
| Frame | Id | Board position (top-left) | Size |
|---|---|---|---|
| R2 Kickoff decisions | 3458764692609298952 | 0, 11360 | 2600 × 1960 (text updated 6 Dec) |
| R2 Information hierarchy | 3458764692609298953 | 2760, 11360 | 1700 × 1960 |
| R2 Questions for Tony | 3458764692609298954 | 4620, 11360 | 1400 × 1960 (TQ1 to TQ6 and T1 to T4 added 6 Dec) |
| R2 Flow A Deep path | 3458764692609418045 | 0, 13560 | 4300 × 1990 |
| R2 Other viewers | 3458764692612145115 | 4460, 13560 | 2170 × 1990 |
| R2 Flow B Search | 3458764692609418046 | 0, 15750 | 3240 × 1890 |
| R2 Flow C Married in | 3458764692609418047 | 3400, 15750 | 2710 × 1890 |
| R2 Flow D Add and edit | 3458764692609418048 | 0, 17840 | 5900 × 1990 |
| R2 Flow E States | 3458764692609418049 | 0, 20030 | 2170 × 2660 |
| R2 Component kit | 3458764692609418050 | 2330, 20030 | 3240 × 2660 (widen to about 3780 for 7 slices) |
| R2 Large text (200%) | to create | 6270, 20030 (proposed) | about 2710 × 3600 (A9 plus G1 to G4) |
| Start here (Round 1) | 3458764692585799566 | | add links to the R2 frames |

## Placed
| Screen | Image id |
|---|---|
| A1 | 3458764692626073770 |
| A3 | 3458764692626073837 |
| A4 | 3458764692626115179 |
| A5 | 3458764692626115213 |
| A6 | 3458764692626115260 |
| A7 | 3458764692626115347 |
| A8 | 3458764692626115403 |
| C1 | 3458764692626209582 |
| C2 | 3458764692626209673 |
| C3 | 3458764692626209755 |
| C4 | 3458764692626209829 |
| C5 | 3458764692626209909 |

## Still to place
- **Flow A frame:** A2, at index 1.
- **Other viewers frame:** A10, A11 and F1 at index 0 to 2. Update the subtitle to say A9 moved to the Large text frame.
- **B frame:** B1 to B6.
- **D frame:** D1 to D11. D2 and D4 may have changed in FS-19, so use the current PNGs.
- **E frame:** E1 to E4.
- **New "R2 Large text (200%)" frame:** A9 and G1 to G4.
- **Kit frame:** slice `png/00-kit.png` into 7 parts of about 2170 display px.
- **Connectors:** a `line` with data-start and data-end on consecutive image ids and an arrow at the end, in frames A, B, C and D.
- **Flow A callout:** "Answer in 2 taps (A2 → A4 → A5) or Tony's 3-tap route A1 → A3 → A4 → A5".
- **Start here:** links to the R2 frames.
- **Read back:** check for overlaps.

## Paused: FS-19 polish (ask Tony before restarting)
Tony paused this on 6 Dec so he can check the screens in Miro himself. **Ask Tony whether to restart it.** It was a strategy agent, and it had not changed any files when it stopped. It covers these spot re-walk issues, all logged in `usability-walkthrough-round3.md`:
- R2: redraw G1 from Mariakutty's side, as Mini's family at 200%.
- R3: the first screenful at 200% should show a relative.
- R4: change "For a new baby, type 0" to "Leave age empty".
- R5: the "years old" suffix should be lighter.
- R6: the G3 heading size.

## Placed 26 Dec
| Screen | Image id |
|---|---|
| Large text frame | 3458764694329514739 |
| A2 | 3458764694329650917 |
| A10 | 3458764694329696097 |
| A11 | 3458764694329696163 |
| F1 | 3458764694329696230 |
| B1 | 3458764694329696252 |
| B2 | 3458764694329696324 |
| B3 | 3458764694329696346 |
| B4 | 3458764694329887565 |
| B5 | 3458764694329887586 |
| B6 | 3458764694329887594 |
| E1 | 3458764694329887602 |
| E2 | 3458764694329887651 |
| E3 | 3458764694329887657 |
| E4 | 3458764694329887663 |
| D1 | 3458764694329994925 |
| D2 | 3458764694330054943 |
| D3 | 3458764694330054950 |
| D4 | 3458764694330054952 |
| D5 | 3458764694330055005 |
| D6 | 3458764694330055035 |
| D7 | 3458764694330055078 |
| D8 | 3458764694330129858 |
| D9 | 3458764694330189961 |
| D10 | 3458764694330190522 |
| D11 | 3458764694330190543 |
| A9 (Large text) | 3458764694330190563 |
| G1 | 3458764694330190570 |
| G2 | 3458764694330190578 |
| G3 | 3458764694330239886 |
| G4 | 3458764694330299053 |
| kit1 | 3458764694330299084 |
| kit2 | 3458764694330299120 |
| kit3 | 3458764694330299207 |
| kit4 | 3458764694330299238 |
| kit5 | 3458764694330299290 |
| kit6 | 3458764694330340570 |
| kit7 | 3458764694330340606 |

All 42 screens and the kit are on the board as of 26 Dec.

## 26 Dec close-out
- Start here (3458764692585799566): the "How to read" box now links every Round 2 frame and states the deep-path routes.
- Connectors were NOT added. canvas_update_from_svg skipped them all ("endpoint unresolved"): the images must be in the same SVG document. Tony now prefers the Obsidian board, so they are left out.
- About 81 Miro calls were used on 26 Dec.

## Round 3 (26 Dec onward)
| Item | Id | Notes |
|---|---|---|
| Round 3 title | 3458764694331004286 | board 0, 24000 |
| Round 3 intro | 3458764694331004287 | board 0, 24150 |
| R3 Brand routes frame | 3458764694331004276 | board 0, 24400, 4260 × 4400 |
| Comparison page (index) | 3458764694331058959 | 1100 wide |
| Route A Kinline | 3458764694331058972 | 700 wide |
| Route B Hearth | 3458764694331058981 | 700 wide |
| Route C circles | 3458764694331058988 | 700 wide |
| Route D Canopy | 3458764694331059002 | 700 wide |

| R3 First run frame (explored, replaced by the beta) | 3458764694337863052 | board 0, 29000, 6460 × 1854 |
| R3 Updated screens frame | 3458764694337863053 | board 6660, 29000, 3262 × 2786 |
| R3 App v1 frame | 3458764694337863054 | board 0, 31986, 6128 × 4099 |
| Beta: Veedu shared tree frame | 3458764694337863055 | board 0, 36245, 6368 × 6970 |
| O1 to O5 | 3458764694337911376, …911388, …911423, …911454, …911466, …911500, …911537 | O1, O2, O3, O3b, O4, O4b, O5; 443 wide |
| O6 to O10 | 3458764694337911599, …934282, …934295, …934305, …934320 | O6, O7, O8, O9, O10 |
| Updated A2, A9, A10, D2, D4, G4 | 3458764694337934334, …934341, …934344, …934347, …934351, …934402 | 443 wide |
| App v1 strips | 3458764694337934479, …934483, …934498 | first run, large text, example family |
| Veedu design system | 3458764694337934501 | 2400 wide |
| Beta screen strips 01–10, 11–20, 21–30 | 3458764694337934504, …934510, …934521 | 5440 wide each |
| Route B Veedu board (renamed) | 3458764694337934533 | 700 wide; the older "Hearth" image 3458764694331058981 is still in Brand routes, awaiting Tony's OK to delete |
| Start here: Round 3 links | 3458764694337934698 | box at the bottom of Start here |

Images placed 27 Dec from raw GitHub URLs; the combined strips are in `design/miro/round3/`.
Uploaded images are 1600-wide JPEG copies of `design/moodboards/png/*.png` (Miro max is 6 MB per image).

## Round 3 (uploaded 27 Dec; source list)
First run and first family (O1 to O10), from `_bmad-output/planning-artifacts/onboarding-first-family.md`. Built 26 Dec 2026, not yet on the board. Sizes are the framed PNGs in `design/wireframes/round2/png/` (width x height in pixels, @2x). Display size on the board is half: width 443, height = pixel height ÷ 2.

**New screens (12).** Proposed frame "R3 First run", one row in this order, laid out with the rule above (index 0 to 11).
| Index | File | Pixels |
|---|---|---|
| 0 | O1-welcome.png | 886 x 1988 |
| 1 | O2-you.png | 886 x 1988 |
| 2 | O3-father.png | 886 x 1988 |
| 3 | O3b-father-in-memory.png | 886 x 1988 |
| 4 | O4-mother.png | 886 x 1988 |
| 5 | O4b-same-family-name.png | 886 x 1988 |
| 6 | O5-family-words.png | 886 x 1988 |
| 7 | O6-family-started.png | 886 x 1988 |
| 8 | O7-home-day-one.png | 886 x 3068 |
| 9 | O8-add-joys-father.png | 886 x 2032 |
| 10 | O9-family-words-change.png | 886 x 1988 |
| 11 | O10-father-200.png | 886 x 2804 |

Frame size: about 12 x 533 = 6400 wide, and 240 + 1534 (O7) + 120 = about 1900 tall.

**Changed Round 2 screens (replace the placed image, same frame and index).**
| File | Pixels | Placed image id | What changed |
|---|---|---|---|
| A2-home-dads-side.png | 886 x 1944 | 3458764694329650917 | Header "Dad's side · Kokkad family" |
| A9-home-200.png | 886 x 4932 | 3458764694330190563 | Family words foot line. Taller (was 886 x 4700) |
| A10-home-bibin.png | 886 x 2776 | 3458764694329696097 | Headers name the family, foot line. Taller (was 886 x 2592) |
| D2-add-form-filled.png | 886 x 1944 | 3458764694330054943 | "Family: Puthenpurakkal. Change" |
| D4-name-missing.png | 886 x 1944 | 3458764694330054952 | "Family: Puthenpurakkal. Change" |
| G4-add-form-200.png | 886 x 3684 | 3458764694330299053 | "Family: Chempakamattom. Change". Taller (was 886 x 3380) |
| D6-chikku-details.png | 886 x 3368 | 3458764694330055035 | Caption only |
| E2-appa-in-memory.png | 886 x 3300 | 3458764694329887651 | Caption only |
| E3-dates.png | 886 x 2120 | 3458764694329887657 | Caption only |
| F1-who-is-using.png | 886 x 2120 | 3458764694329696230 | Caption only |

A1 needs no new upload: its first screenful is unchanged (the new headers and foot line are below the fold in the HTML). Taller images need their y re-centred: y = 240 + (new display height ÷ 2).

Budget: 12 new uploads plus 10 replacements, at 3 calls each, is about 66 Miro calls, plus the frame and its title.

## Married-in flow (placed 27 Dec 2026)
Frame "Beta: married-in flow (live 27 Dec 2026)": `3458764694340662489`, board top-left (0, 44000), 6820 × 5100. Images come from raw.githubusercontent.com at commit `79065ac`.
- **Row 1, approved wireframes** (`design/wireframes/beta-married-in/png/`): 01 to 12 including 05b, 05c and 09 at 200%. Fifteen images, 390 wide.
- **Row 2, live app after the review fixes** (`app/screenshots/`): beta-31 to 37, beta-10, beta-17 and beta-16. Ten images, 375 wide.
- **Flow overview:** `3458764694340662577`.
- **Rules fixes:** `3458764694340662571`.
- **Title text:** `3458764694340662502`.

## Round 3+ features (placed 27 Dec 2026)
All placed in one `canvas_create_from_svg` call, below the married-in frame. Images come from raw.githubusercontent.com at commit `b688b7d`, shown at half their pixel size (the PNGs are @2x), aspect ratio kept, 80 px gaps, images start 240 px below each frame's top.

| Item | Id | Board position (top-left) | Size |
|---|---|---|---|
| Heading "Live features (27 Dec 2026)" | 3458764694357360905 | 0, 49340 | 6000 wide |
| Heading subtitle (links to the married-in frame) | 3458764694357360906 | 0, 49490 | 6000 wide |
| Frame "Profile page redesign (live)" | 3458764694357360890 | 0, 49760 | 3100 × 2610 |
| Frame "Relations: slots and thread lines (live)" | 3458764694357360891 | 0, 52610 | 6140 × 3180 |
| Frame "Search-first adding (live)" | 3458764694357360892 | 0, 56030 | 11440 × 6550 |

Each frame has a title text and a one-line subtitle: profile 3458764694357360907 / …908, relations …909 / …910, search-first …911 / …912.

**Married-in flow:** no new frame. `flow-overview.png` and `rules-fixes.png` have not changed since commit `79065ac`, and both are already in "Beta: married-in flow (live 27 Dec 2026)" (3458764694340662489): flow overview 3458764694340662577, rules fixes 3458764694340662571. The new heading links to that frame.

| Frame | Image (file) | Image id | Display size |
|---|---|---|---|
| Profile | profile-page/png/compare-joy.png | 3458764694357408940 | 1193 × 1686 |
| Profile | profile-page/png/compare-mini.png | 3458764694357408935 | 1192 × 1440 |
| Profile | profile-page/png/D-after-joy-200.png | 3458764694357360928 | 390 × 2281 |
| Relations | relations/png/overview.png | 3458764694357408951 | 1752 × 2139 |
| Relations | relations/png/concept-1.png | 3458764694357408946 | 2032 × 1929 |
| Relations | relations/png/concept-4.png | 3458764694357408959 | 2032 × 2860 |
| Search-first, row 1 | search-first/png/overview-1.png | 3458764694357408932 | 902 × 3398 |
| Search-first, row 1 | search-first/png/overview-2.png | 3458764694357408934 | 870 × 3260 |
| Search-first, row 1 | search-first/png/overview-3.png | 3458764694357408930 | 870 × 1557 |
| Search-first, row 1 | search-first/png/person-page.png | 3458764694357408954 | 1612 × 2973 |
| Search-first, row 2 | search-first/png/find-flow-1.png | 3458764694357409291 | 3073 × 2488 |
| Search-first, row 2 | search-first/png/find-flow-2.png | 3458764694357409283 | 2211 × 2626 |
| Search-first, row 2 | search-first/png/find-flow-3.png | 3458764694357408964 | 2112 × 1451 |
| Search-first, row 2 | search-first/png/family-flows-1.png | 3458764694357409279 | 1780 × 2597 |
| Search-first, row 2 | search-first/png/family-flows-2.png | 3458764694357408958 | 1780 × 1307 |

Not placed (not asked for): `search-first/png/family-options-1..3.png` and the single-frame PNGs. Free space starts below y = 62580.

About 6 Miro calls were used on 27 Dec for this (1 overview search, 3 skill reads, 1 area read, 1 create).
