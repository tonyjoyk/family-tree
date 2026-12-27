# Profile photos: built-screens UX audit

Sally (UX), 27 Dec 2026. Commits 9838ff4..e3f4d87. Audited against `design/veedu/RULES.md`, `DESIGN.md` ("Avatar"), `photos-plan.md` and `photos-architecture.md`.

## Verdict: PASS WITH FIXES

The flow is short, calm and safe: one link, pick, crop, one black button, "Photo saved.". Nothing found that loses a photo or shows a wrong face. Fix the three **Must** items before going live; the **Should** items go in the same fix round; **Later** items go to the backlog.

## What was checked, and how

| Evidence | What it shows |
|---|---|
| `app/screenshots/beta-58` to `beta-62` | Cropper (375), person page with photo, Remove sheet, family row, person page at 320 px and 200% text |
| `app/e2e/artifacts/videos/11-add-photo.mp4`, 22 frames at 1 a second | Add photo, zoom with the slider, Use this photo, "Photo saved.", Remove sheet, Keep, family page |
| Code: `app/src/beta/photo/`, `PersonScreen.tsx`, `ui/kit.tsx` (`Avatar`), `ui/status.ts`, `remote/RemoteTreeStore.ts` | Copy, states, labels |

**Not seen on a screen, read from code only:** the uploading spinner (the upload is faster than one video frame), the offline line, every failure line, the blur preview, the cropper at 320 px and at 200% text, and the cropper's two failure states. Finding 3 asks for the missing shots.

## The builder's two questions

**Q1. Is "Use this photo" as the black button OK under RULES 1.1? Yes.**
The cropper is a full screen of its own (1.3) where the person does one job, like a form or Share ("Pages where you do one job … have one"). It is always the same button on that screen (1.1), it is not a state-specific action (1.2), and it is the only black button visible (2.1). "Cancel" as a text button under it is right, and Cancel loses nothing.
One thing is missing: the 1.1 table has no row for this screen, and 9.4 says the rule changes first. Add the row (finding 1).

**Q2. Are underlined links right for Add, Change and Remove? Links yes; the layout no.**
- **"Add photo" as a link: keep.** It is a low-emphasis action on a page you read (2.3). An outlined button would be the loudest thing on every person page, and most people will have no photo for a long time. 1.2 also reserves the page's single outlined button for "Link Mini to the Kokkad family". The link is body size, blue, underlined, directly under the name and the only link in the heading, so it is found.
- **Make the avatar a second way in (finding 2).** People who use WhatsApp tap the picture. Today the 72 px avatar does nothing.
- **"Remove photo" should not sit on the page (finding 4).** A red link at the top of every person page with a photo, 24 px beside "Change photo", breaks 2.4 ("placed last", "hardest to hit by mistake") and 4.5 (remove comes last). It also puts permanent red on a page that is meant to be calm.

## Findings

### Must fix before live

**1. RULES 1.1 has no row for the cropper (9.4).**
Fix: add to the 1.1 table: `Photo crop ("Joy's photo") | Use this photo`. No screen change.

**2. Tapping the avatar does nothing (discoverability; 6.10).**
Fix, on the person heading only (never in rows, 8.2):
- The 72 px avatar becomes a pointer target that does what the link does: no photo, it opens the picker; with a photo, it opens the "Joy's photo" sheet (finding 4).
- Keep it hidden from screen readers and out of the tab order, so the link stays the one named control (8.6). Pressed state: the existing `scrim` at half strength.
- No photo yet: draw a camera icon, 20 px in `ink`, on a 28 px white circle with a 1 px hairline, at the avatar's lower right. It is the cue that the picture can be tapped. Not shown on "Name not added" or once a photo exists.
- Add the same camera icon, 20 px in `link`, before the "Add photo" label (the icon stays beside the label at 200%, 8.3).

**3. The cropper has no evidence at 320 px or 200% text, and the page can be hard to scroll there (8.3).**
The crop square takes drags for itself, so the page scrolls only from the 20 px gutters and the text. At 200% the title and the two-line hint grow, and "Use this photo" falls below the fold.
Fix:
- Cap the crop square at `min(100%, 400px, 50vh)`, so there is always room to scroll beside it.
- Add `13-photo-crop-320-200` to suite 13: 320 × 568 at `textScale=2`; no sideways scroll; `smallTargets` empty; "Use this photo" reachable by scrolling from the title; screenshot saved.
- Save shots of: uploading (spinner on the avatar, hold the request), offline, "This photo couldn't be opened.", "The photo tool couldn't load."

### Should fix in the same round

**4. Move "Remove photo" off the page into a sheet (2.4, 4.5).**
Fix: with a photo, the heading shows one link, "Change photo" (screen readers: "Change Joy's photo"). It opens a sheet titled "Joy's photo":
- Choice row "Choose another photo": opens the picker.
- Red underlined link "Remove Joy's photo", last, 32 below: opens the existing confirmation sheet, unchanged.
- Close with the sheet's ✕. No black button (1.1, "Other sheets").
Update DESIGN.md "Avatar" to match. If Tony prefers one tap to remove, keep today's layout as a recorded exception (9.3); it is safe, because Remove always asks first.

**5. The Zoom slider is a fine-motor control; its thumb is about 16 px (8.1 in spirit).**
The slider is the right visible partner to pinch (8.4), and its row is 48 high. An elder still has to land on and drag a small dot.
Fix:
- Thumb 28 px, track 6 px (style `::-webkit-slider-thumb` and `::-moz-range-thumb`; `accentColor` alone doesn't size it).
- A 48 px outlined icon button at each end, minus and plus, labelled "Make the photo smaller" and "Make the photo bigger", each tap moving zoom by 0.5. Disabled at the ends.
- Slider: `aria-valuetext` as a percentage ("150%"), not "1.5".

**6. Hint copy (6.1, 6.10).** "Pinch or use the slider" names two controls in jargon, in muted `meta`.
Fix: `body` in `ink`: "Move the photo until Ouseph's face is in the circle." The Zoom label becomes "Make it bigger or smaller". Pinch still works and needs no words.

**7. "Photo saved." can appear on another screen with no name (6.4, 2.5).**
A photo that waited offline is saved later, wherever the person is by then (Search, another person's page). The flash is set at that moment, so it shows there, and nobody knows whose photo.
Fix: "Saved Joy's photo." and "Removed Joy's photo." (the pattern of "Added Tony…", "Removed Kunjamma…"). Same for the failure lines: "Joy's photo couldn't be saved. Try another one."

**8. A person can crop a photo that is certain to be dropped.**
- Read-only month (423): the links still show; the photo is cropped, shown, then silently taken away under the read-only line.
- "Name not added" or no called name: the link shows, but the avatar never draws a photo for a placeholder.
Fix: hide the photo links (and the avatar tap) when `state.sync === 'readonly'` and when the heading avatar is a placeholder.

**9. Limit and "can't right now" lines don't say what happened to the photo.**
After cropping, the picture shows for a moment, then goes back to the figure.
Fix (two short sentences, the loss first):
- 429: "Joy's photo was not saved. This month's photo limit is reached."
- 503: "Joy's photo was not saved. Photos can't be added right now."
- Warning lines stay 20 seconds (as now). These two may wrap at 375, as the offline line already does.

**10. A photo has no edge (lists and heading).**
A pale or white-background photo loses its circle on the white page, beside tinted figures that keep theirs.
Fix: a 1 px inner ring in `hairline` over the photo layer, at 48 and 72. No change to figures or letters.

### Later (backlog)

**11.** Cropper failure wording: "The photo tool couldn't load." → "The photo couldn't be opened. Check your connection and try again." ("tool" is our word, 6.1).
**12.** Uploading is heard only as the generic "Saving…". Make it "Saving Joy's photo…" when only a photo is waiting.
**13.** While "Preparing the photo…" shows, Cancel still works but the button gives no sign of progress on a slow phone. Add the spinner inside the button.
**14.** `photos-plan.md` says "progress ring"; the build has a spinner on a scrim. DESIGN.md is already right; correct the plan's wording.

## Checked and fine

- **Remove sheet.** Safe-first: black "Keep Ouseph's photo" first, red link "Remove Ouseph's photo" last, both named (1.1, 2.4, 2.5). The body says who is affected: "…removed for everyone in this family tree."
- **Photos in lists** (`beta-61`). Same 48 circle, same column, and the couple thread and parents' line meet the photo as they meet a figure. Photo, figure and letter rows mix without the row shape changing (5.1). Family squares never take a photo.
- **Blur preview to image.** The soft colour shows at once, the photo fades in over 200 ms, and a failed load falls back to the figure or letter (tested). No layout shift: the sizes are fixed.
- **Offline.** The avatar shows the phone's own copy at once; the line says "You're offline. The photo will upload when you're back online." No spinner while offline, which is honest.
- **320 px at 200% text, person page** (`beta-62`). The avatar sits above the name, the links stack, each 48 high, nothing is cut off and nothing scrolls sideways (8.1, 8.3).
- **Screen readers.** Links: "Add a photo of Joy", "Change Joy's photo", "Remove Joy's photo". The crop dialog is named "Joy's photo" with a level-1 heading; the crop area says "Photo of Joy. Use the arrow keys to move it."; the slider is labelled. The avatar stays hidden, so the name is read once.
- **Copy.** Sentence case, plain words, no "upload failed", "sync" or "image" (6.1, 6.6). "Use this photo", "Cancel", "Close" are clear alone.
- **Picker.** The phone's own photo picker opens straight from the tap; closing it changes nothing.

## For the fix round

One builder, one round (WAYS-OF-WORKING 2.4, 3). The second audit re-checks only: the heading with and without a photo (375, and 320 at 200%), the new "Joy's photo" sheet, the cropper at 375 and at 320 with 200%, and the four state shots from finding 3.
