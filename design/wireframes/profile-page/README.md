# Person page: before and after wireframes

Approved by Tony on 27 Dec 2026, with one change: the person's own details (birthday and the rest) sit at the top, right under the heading, not in a Details group below the relatives. B, C, D and both compare sheets are redrawn that way. The three improvements, the rule changes and the drawing spec are in `_bmad-output/planning-artifacts/profile-page-recommendations.md`. These frames draw section 4 of that doc.

## Files

| File | What it shows |
|---|---|
| `png/compare-joy.png` | Start here. Today and proposed side by side, with numbered callouts on the proposed page and one line per improvement. |
| `png/compare-mini.png` | Someone not linked yet: the live screen before the redesign (`png/today-rosamma-not-linked.png`, kept from `app/screenshots/beta-35-s3-not-linked.png` as it was on 27 Dec 2026) beside frame C. |
| `png/A-before-joy.png` | A. Joy's page today, drawn to match `app/screenshots/beta-10-s3-person-joy.png`. |
| `png/B-after-joy.png` | B. Joy's page, approved: heading, birthday line, relatives, add row, families. |
| `png/C-after-mini-not-linked.png` | C. Mini's page, not linked yet, approved. No birthday added, so no details line. |
| `png/D-after-joy-200.png` | D. Frame B at 200% text. |

Phone frame 390 px wide, rendered at 2x. Same tokens and parts as `design/veedu/comps` and the married-in kit.

To rebuild: `node design/wireframes/profile-page/build.js`. It reuses the married-in kit: the helpers come from `../beta-married-in/build.js` and the styles from `../beta-married-in/wire.css`, plus `profile.css` here for the new parts (top-bar Edit, the calmer header, the hairline above the add row). The script also checks every frame for sideways scroll, clipped text and targets under 48 px.

## Calls made while drawing

1. **No status line in A.** The live screenshot shows "Added Mariakutty as Joy's mother." It only shows right after that step and the spec leaves it out, so A and B start at the same height and compare fairly.
2. **D's trail says "1 more", not "2 more".** Opened from the Kokkad family, Joy's trail hides one step (Kokkad family). The live 200% screenshot says "2 more" because it shows Tony, opened through Joy.
3. **No BROTHERS AND SISTERS group in D.** Joy has no brothers or sisters in this example, so no group header wraps. The live 200% screenshot already shows that header wrapping to two lines.
4. **"Chempakamattom" breaks as "Chempaka-" / "mattom" at 200% text.** The word is wider than the text column. Without a break point it splits at a random letter ("Chempakamatto" / "m"). The frame uses a soft hyphen; the app needs the same or will split mid-word.
5. **Callout 1 appears twice on `compare-joy.png`.** Improvement 1 shows in two places: Edit in the top bar and the add row at the end of the relatives.
6. **`compare-mini.png` shows Rosamma on the left.** The live run used Rosamma, not Mini. The layout is the same.

## Things to look at

- **Edit in the top bar is easy to overlook.** At normal size it is a quiet word at the far right, away from where the reader is looking. That is the point of the change, but it is also the risk. The doc's test ("change Joy's birthday") and its fallback (an "Edit Joy's details" row at the foot of Details) still stand.
- **At 200% text, "Edit" grows only to 135% (23 px), like the tab labels.** At full 200% (34 px) it became the heaviest thing in the top bar, and "Share" on S1 ran into the centred mark on a 360 px phone. Changed while building, 27 Dec 2026.
- **"Add a relative" has the same weight as a relative's name.** The plus avatar, the second line and the hairline above set it apart, but it is still a row in the list. That is what the doc asks for.
- **The birthday is one line under the heading** in B (Tony's change). Label in grey, value in ink 500, cake icon in grey: quieter than the name, louder than nothing.
- **Where the first relative starts.** Measured from the top of the phone frame, including the 44 px status bar: today 504 px (without the status line), approved 338 px.

## Rules check, against the proposed wording in the doc

| Frame | Result |
|---|---|
| B | No black, red or outlined button (1.1 new row and note). Edit is a word with its icon, and screen readers hear "Edit Joy's details" (2.5 addition). The add row comes last in the relatives, has a plus avatar on `surface` and no header of its own (4.3 addition, new 5.4). Order: who (with the birthday line), relatives, add row, families (4.5 new). The details lines belong to the heading and have no header (4.3 addition). Rows 76 high, Edit 48 high and 80 wide (8.1). |
| C | The outlined Link button in the grey panel is the only button on the page (1.2 new Do). Order: who, status panel, relatives, add row, families (4.5 new). "No relatives added yet." sits under a RELATIVES header (4.3). |
| D | One column, no sideways scroll, nothing cut off (8.3). Edit stays on one line in a 56 px top bar. Avatars and chevrons keep their size. |
| A | Today's screen, drawn for comparison. Not checked against the new wording. |
