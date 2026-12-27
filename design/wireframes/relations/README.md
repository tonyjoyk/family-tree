# Adding relatives: four concepts, wireframes

Draws `CONCEPTS.md` (this folder): four ways to add and show relatives, each walked through Tony's three cases (add wife Mini, add son Tony, add brother Jojy). Nothing here is built and no rule has changed. Fictional sample people and ages.

## Files

| File | What it shows |
|---|---|
| `png/overview.png` | Start here. Joy's page in state S2 in all four concepts side by side, the comparison table and the recommendation. |
| `png/concept-1.png` … `concept-4.png` | One sheet per concept: the idea, the three cases as steps, and its four frames. |
| `png/1a-joy-page.png` … `png/4d-joy-page-threads-200.png` | The 16 frames, one per file, with their caption. Blue numbers beside a frame mark what is tapped for case 1 (wife), 2 (son) and 3 (brother). |

Phone frame 390 px wide, rendered at 2x.

To rebuild: `node design/wireframes/relations/build.js`. It takes its helpers from `../beta-married-in/build.js` and `../profile-page/build.js`, and its styles from `veedu.css`, `wire.css`, `profile.css` and `relations.css` here (map, picture tile, thread lines, line add row, Show row). Page HTML goes to a temporary folder. The script checks every frame for sideways scroll, clipped or overlapping text, and targets under 48 px.

## Calls made while drawing

1. **Map: 12 between the grey panel and the brothers and sisters, not 16.** With four chips in the middle band (2c), 16 makes it 352 wide in a 350 space. Chips beside the panel touch; children chips are 8 apart.
2. **Map: the plus circle inside the grey panel is white.** A grey circle on the grey panel disappears.
3. **Map: ticks in `border` at 55%, not `hairline`.** A 1.5 px hairline tick could not be seen.
4. **Thread lines in #C9CCD2 (the disabled grey), not `border`.** In `border` grey the lines were as heavy as the teal couple thread. Every row still says the relation in words, so the lines are decoration only (7.2).
5. **No dividers inside a thread.** Hairlines between indented rows plus the lines was too many lines.
6. **A line ends level with the centre of the last avatar or plus on it.**
7. **Mariakutty and Jaya are slate on the family page (4a)**, as Mariakutty is on the approved person page; the spec said mint for her and gave no tint for Jaya.
8. **Form title in `title` (26), as the live form and the married-in frames**, not `heading` (20).
9. **"Name not added" avatar is plain `surface`, as the spec says.** The live app draws a dashed ring with "?".
10. **3b marks "Joy's wife" with the blue ring, not the kit's grey-fill pressed state**, which would hide the grey picture tile.
11. **Markers on map chips are small badges on the chip**, not brackets beside the frame, because several chips share one band.
12. **4d at 390 px: the status line wraps to three lines and Mini's second line to three**, not four as the spec guessed.

## Looked good, looked off

- **1 Slots.** The relation of every add row is plain from its group header. Off: with nothing added (1a) there are four plus rows; single-line add rows look emptier than person rows.
- **2 Map.** "Beside" and "below" are literal. Off: 80-wide chips force three-line labels ("Add son / or / daughter"); the parents sit over the couple, so they read as Mini's parents too; the page says everything twice.
- **3 One add.** The calmest page. Off: one more tap every time; the wife and brother pictures are close at 48 px; the plain grey "Name not added" avatar almost vanishes on white.
- **4 Threads.** The only concept that shows Joy and Jojy share a father; the Joy, teal, Mini, grey, children spine reads well, and the small add rows stay second to names. Off: at 200% text the 16 px step puts the outer line under the left edge of five avatars; "Add a son or daughter of Joy" and "Add a brother or sister of Joy" sit one under the other, told apart only by 32 px and their words.
