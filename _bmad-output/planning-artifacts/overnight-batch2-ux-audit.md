# Overnight batch 2: UX audit of the built screens

29 Dec 2026. Strategy-tier audit of 21 screenshots in `app/e2e/artifacts/` (`local-names-*`, `local-sticky-*`, `local-mem-*`, `local-photo-*`, `local-edit-v2-*`, `local-sheet-keyboard`, `local-age-dob-7-sheet-text200`) against the chosen wireframes, RULES 8.9–8.12 and Exceptions, DESIGN.md and UX-COPY.md. Screenshots only, plus a few code reads to settle doubts; nothing was run and no app code was changed.

## Verdict

**Go, once M1 and M2 are cleared.** All five changes match the chosen designs. Every screen has one black button, rows and buttons are full-width and aligned, names come first, and the 200% frames wrap without cutting. Neither must-fix is a design fault: M1 is a possible sheet bug that the screenshots can't rule out, and M2 is evidence that is out of date or missing.

## The builder's three deviations

| Deviation | Judgement |
|---|---|
| "Choose another" instead of "Take again" after a gallery pick | **Correct, and not a deviation.** The photo-badge README (option 3) and the RULES Exceptions row both name it. "Take again" after a gallery pick would wrongly open the camera. |
| Fact rows are buttons labelled "… Change" | **Accept.** It matches the round 2 screen-reader line ("Birthday, 14 August, about 65. Change") and the date boxes ("Date of birth: 14 August. Change"). No pencil shows, as 8.12 asks. |
| Sticky title centred between Back and the right button | **Accept.** It takes the logo's place as sticky A says, and Back and Edit stay where the hand expects them. The drawn "← Clara ✎ Edit" cluster would have moved Edit with the name's length. The wording of 8.12 needs to catch up (L1). |

## Must fix before live

**M1. The Ormma day sheets show through each other (`local-mem-sheet.png`, `local-mem-done.png`).**
- In `mem-sheet`, taken after the month was chosen and the year typed, "Choose the month" is still on top of "Annie's Ormma day", both half transparent.
- In `mem-done`, taken after Done, the date sheet and a ghost of the month grid are both still over the form.
- The Date of birth sheet in `local-age-dob-3-sheet.png` is clean at the same step, so this may be particular to the Ormma path.
- It may only be a closing animation caught mid-way: `e2e/26-in-memory-date.test.js` doesn't wait for the sheets to go, where test 19 does (`sheetGone()`).
- Fix: in test 26, wait for the month dialog to be gone before `shot('mem-sheet')` and for the date sheet to be gone before `shot('mem-done')`, then look again.
- If either sheet is still visible about 500 ms after it closes, it is a real bug (RULES 8.11, 3.x): the month sheet must be fully gone before the date sheet takes taps again. Fix that before deploy.

**M2. Three screenshots show the old person page, and the one Tony asked about is missing.**
- `local-names-person.png`, `local-photo-badge.png` and `local-photo-sheet.png` show "Edit" at the top right with no Edit after the name. `names-person` also shows the old white 28 px badge, and `photo-badge` shows "Born 1961" where the new page says "Birthday".
- The code is right: `PersonScreen.tsx` line 262 shows the bar's Edit only while the sticky name is shown. These frames were captured before edit version 2 and the new badge landed.
- Fix: re-run those specs on the final build and replace the three files. Confirm no frame shows two Edits (8.12).
- Add `local-photo-badge-with-photo.png`: the 32 px badge on a real photo. Tony shrank the badge because it hid the photo, and no built frame shows that state. Check that about a quarter of the badge overlaps and the white ring is visible.

## Later (not blocking)

**L1. RULES 8.12 wording.** It says Edit sits "in the top bar beside the name". Change it to "in the top bar, at the right; the name is centred in the logo's place" (RULES 9.4: the rule first).

**L2. Sticky title at 200% (`local-sticky-200.png`).** "Paul Parambil" takes two lines at full size, so the bar is about 120 px, roughly 15% of the screen. It is never cut, which is what 8.10 asks. Consider capping the bar title's scale at 1.35, as the bar's Edit label already is, so two lines cost about 80 px.

**L3. No frame with a long name in the bar at 100%.** The code wraps it (no line limit, `overflowWrap: anywhere`), so nothing is cut. Add one frame, such as "Chempakamattom family", to see the bar's height.

**L4. Before the camera (`local-photo-before-camera.png`).** "The ✓ is at the bottom, on the right." is true for most Android cameras. An iPhone says "Use Photo" and some Samsungs say "OK". Suggested copy: "After the photo, tap ✓ (or OK) to use it." and drop the position line, or keep it only on Android. The 64 px "Open the camera" and the plain "Cancel" are right.

**L5. Cropper at 200% (`local-photo-crop-200.png`).** "Use this photo" is in view, as designed. "Choose another" and "Cancel" are below the fold. Confirm the screen scrolls to them, and add a scrolled frame.

**L6. Cropper circle.** The 1 px white guide ring is faint on a pale photo. Make it 2 px white with a 1 px dark outer line so the edge shows on any photo (nothing by colour alone).

**L7. Second name box placeholder (`local-names-opens-called.png`).** The placeholder "Full name" repeats the label "Full name (if you know it)". Either drop it or give an example, as the other box does ("What the family calls them").

**L8. Tap cue on the name and fact rows (`local-edit-v2-top.png`).** There is none, as chosen in version 2. The rows are 48 px apart and the visible Edit does the same job (8.4). Watch for it in the next session with an elder. The agreed fallback is version 3's border on Edit.

**L9. Form order differs between Add and Edit.** On Add, "Family they were born in" comes before Age. On Edit it comes after "Alive or in memory". This is older than this batch. Pick one order.

## Checked and fine

- **Names (8.9):**
  - "Name", then the tiles, then the other box, with the labels swapping correctly.
  - "Rosa" opens as Called name and "Rosa Maria Gomez" as Full name.
  - "Same as above. Saved once." is grey with an icon and ignores capitals.
  - The person page shows "Full name Clara Paul".
- **Sticky (8.10):**
  - The name replaces the logo, with a hairline, on the person and family pages.
  - At 200% it sits left after Back and wraps.
  - The bar title is hidden from screen readers.
- **In memory (8.11):** the box appears right under the tiles, in view above Save, with a calendar icon. Focus stays on the tile (asserted in the test). At 200% the tiles stack and the box reads "1 Oct 2019".
- **Photo:**
  - The badge is 32 px deep teal with a white ring, at the lower right.
  - The sheet lists "Choose photo" first.
  - The before-camera step is clear.
  - The cropper has the black 64 px "Use this photo" with a tick, an outlined second button, and "Cancel" last.
- **Edit version 2 (8.12):** one "✎ Edit" after the name and none at the top right until scrolled. At 200% Edit stays beside "Clara".
- **`local-sheet-keyboard.png` and `local-age-dob-7-sheet-text200.png`:** one black button each, in view, with nothing cut.
