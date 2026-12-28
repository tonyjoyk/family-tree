# Real names (option 3) and person header (H1): wireframe audit

28 Dec 2026. Audited: `design/wireframes/real-names/png/real-names-overview.png` (option 3), `design/wireframes/person-header/png/person-header-overview.png` (H1), against RULES.md, DESIGN.md "Person row" and "Person heading", UX-COPY.md. Drawings only; nothing was built or measured in a browser.

**Verdict: PASS WITH FIXES.** Both choices are sound. Six fixes, all in the build; no redraw needed unless Tony wants to see F2.

## Answers

**Option 3 at 320 px and 200% text.** The idea holds, but the drawn breaks do not follow the row rule (`labels.lineBreaks`) and must not be copied:
- 320: drawn "Sebastian · Baby's / husband · age 54" and "Annamma · Achachen's / mother" split a short phrase. Correct: "Sebastian · / Baby's husband · age 54" and "Annamma · / Achachen's mother".
- 375, stepped row: drawn "Elizabeth · Achachen's / daughter · age 52". Correct: "Elizabeth · / Achachen's daughter · / age 52" (three lines; accepted, it is rare and every phrase stays whole).
- 200%: drawn "Baby's husband / · age 54" starts a line with the dot, and "Kunjoonjamm / a" cuts a name mid-word. Correct: the dot ends its phrase; names break between syllables with a hyphen ("Kunjoon- / jamma"), as today.
- Cost Tony should know: at 375 most rows with a real name go from one second line to two ("Monamma · Achachen's wife · / age 80"). That is the price of option 3 and still calmer than option 1.

**Where it shows.** One rule: any person row whose second line says who the person is.
- Family page rows: yes.
- Person page relation rows: yes ("Monamma · Wife · age 80").
- Search and the find screen: yes; it is why "Mon" found Peramachi.
- Dates: no. The line is already "Birthday · 30 December · turns 62" and takes three lines at 200%; a fourth phrase hides the date.
- Edit form "Linked to", household labels, status lines, sheet titles, the trail: no. Pet name only.

**Person header: no real name in the relation line.** Keep today's labelled fact, "Full name Monamma Varkey", as the first line of the facts block. Reasons: it is labelled, so nobody has to guess what "Monamma ·" means; it shows the whole name, not only the first word; it is already built; and it keeps the H1 line "Achachen's wife · Kokkad family" short. Drop the heading drawn in the real-names option 3 frame.

**H1 with a long relation.** "Memma Antony's husband · / Kokkad family" at 375 is right: break after the dot. At 200% the drawing shows "husband · Kokkad / family"; correct is "Memma Antony's / husband · / Kokkad family" (same three lines, "Kokkad family" whole). "Add a relative" stays in view at 375 with two relation lines.

**Screen-reader order.**
- Row (one label, one stop): "Peramachi, Monamma. Achachen's wife, age 80." With a state: "Ammachi, Annamma, in memory. Achachen's mother." Where "man"/"woman" is added today it follows the real name: "Achachen, Varkey, man. Kokkad family, age 84."
- Header, in screen order: heading "Peramachi, woman" (plus ", in memory"), relation and family, photo link, then facts starting "Full name, Monamma Varkey". The chip stays hidden from screen readers.
- No soft hyphens in any label.

## Fixes for the builder

- **F1 (must). Wrapping.** Add the real name as the first phrase of line 2 (`join(realName, …)`), so it goes through `Phrases` / `lineBreaks` like any phrase. It may stand alone on a line ("Sebastian ·"); never split "Baby's husband", "Kokkad family" or "age 54" to avoid that. Add wrap tests for the four cases above at 375, 320 and 200%.
- **F2 (should). Make it read as a name.** "Varkey · Kokkad family" reads as two family names and "Monamma ·" as a relation. Set the real name in `meta` weight 500 `ink`; the rest of line 2 stays `inkMuted`. No new token (the household label uses the same style). This is the one change from the drawing; show Tony one row if in doubt.
- **F3 (must). Which word.** One helper, `realName(p)`: from `legalName`, skip leading initials (one letter, with or without a full stop: "C T Varkey" gives "Varkey", never "C"); take the first word of two or more letters. Return nothing when that word equals any word of the pet name (ignore case and accents), when there is no full name, or for "Name not added". Never truncate it.
- **F4 (must). Where.** Opt in per screen: family page, person page relation rows, Search, find screen. Not Dates, not the header relation line, not "Linked to", labels, status lines or titles.
- **F5 (must). Header.** Build H1 as drawn. Facts stay one labelled line each, in this order: Full name, Birthday or Age, Ormma (the "In memory" chip sits on the Ormma line; alone when there is no date). Relation line through `Phrases`. At 200% the avatar sits above the name, as today.
- **F6 (must). Screen readers.** Labels as above; the real name is part of the row's single label, not a second stop. Update `dateRowLabel` users only if Dates changes (it does not).

Then update DESIGN.md "Person row" and "Person heading" and the real-names README ("For the build" still describes option 1).

## Not checked

Real widths in a browser: the breaks above follow the written rule, not a measurement. The builder's own screenshots at 375, 320 and 200% are the check; the built-screens audit re-reads only those frames.
