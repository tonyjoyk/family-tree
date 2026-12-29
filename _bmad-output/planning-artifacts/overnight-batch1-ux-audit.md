# Overnight batch 1: UX audit of the built screens

29 Dec 2026. Strategy-tier audit of 15 builder screenshots in `app/e2e/artifacts/` (`local-age-dob-1..8`, `local-family-2a-{folded,open,200}`, `local-search-addnew-{matches,nobody}`, `local-back-guard`, `local-sheet-keyboard`), against `design/wireframes/age-dob` (A, no hint line), `married-in-partner/round2` (2A), RULES 5.5 (2A), 5.8, 8.7, 8.8, DESIGN.md and UX-COPY.md. Screenshots only, plus one look at `src/beta/ui/overlay.tsx`; nothing was run.

## Verdict

**Pass. All five can go live. No must-fix.** Every screen matches its chosen design and rule: one black button per screen, names first, words beside every arrow and colour, 200% text holds. Two small defects are worth fixing first if cheap (F1, F2); two things were not shown and should be checked once by hand (V1, V2); one design question is for Tony (Q1).

## What matches (no action)

- **Age / date of birth.** "Age" | or | "Date of birth", equal boxes (150 and 149 wide), both in view, no hint line. "Years" and "Day, month" placeholders, "70 years" suffix. Sheet "Annie's date of birth": Day, Month, "Year (if known)", the read-back line with a tick ("Birthday 14 August"), black Done. Person page reads "Birthday 14 August · about 70". Stacks at 200% (Age, or, Date of birth); sheet fits at 320 wide and at 200% with Done in view.
- **Family page 2A.** Same as `2a-folded` / `2a-open`: "Married to Elsa" as the extra line, the fold row at the person's step with the 24 round button, "Children: Jose and Mary" folded, "Hide wife and children" open, teal thread through the button to Elsa, children one step in. Starts folded. At 200% it is the flat list of frame `z2a`.
- **Search add-new.** Nobody found: "No one called "Jojy" yet." and the outlined full-width "Add Jojy as a new person" (55 high, about 20 below). People found: the list ends with the quiet row "Add a new person". No black button, no link, no pinned footer.
- **Back guard.** "Discard your changes to Annie?", "What you typed here hasn't been saved.", black "Keep editing" first, red underlined "Discard" last.
- **Sheet above the keyboard.** "Add a family" sits on the keyboard line with its field and "Add family" both in view.

## Findings

**F1. The focus ring is cut off at the sides inside a sheet** (`local-sheet-keyboard`). The blue ring shows above and below the "What is this family called?" field but not left or right; on Search it is whole. Cause: the sheet body is a `ScrollView` (`overlay.tsx` line 79), which clips the 3 to 4 px ring that sits outside the field.
Fix: give the sheet's `ScrollView` `contentContainerStyle={{ paddingHorizontal: 4 }}` and `style={{ marginHorizontal: -4 }}` (or draw the ring inside the field in sheets). Check the date sheet's three fields the same way.

**F2. At 200% the Month box is shorter than Day and Year** (`local-age-dob-7-sheet-text200`). Day and Year are about 73 high, Month about 55, and its chevron stays small. Three stacked full-width boxes of two heights look like a mistake.
Fix: the Month select takes the same `minHeight` as the text fields at every text size (the field height token times the text scale), and its chevron scales with the text (24 at 200%).

**F3. At 150% and over, two fold rows on one page look different** (`local-family-2a-200`). "Hide Paul Parambil's children" has a bare up chevron at the right; "Children: Jose and Mary" has the round button at the left. Both follow RULES 5.5 as written (F1 row and 2A row), so this is a rule gap, not a build error.
Fix (later, one rule line): at 150% and over every fold row uses the 2A form, the 24 round button in the avatar column, words in the name column, no right chevron. Then the right edge holds only "open this person" chevrons.

**F4. A filled date box loses its calendar icon** (`4-full`, `6-text200`). Empty, the icon says "this opens something"; filled ("14 Aug"), the box looks like a field to type in. At 375 side by side there is no room beside "14 Aug 1956", so that is right; stacked at 150% and over there is room.
Fix (later): keep the icon whenever the box is full width (stacked).

**F5. Placeholder grey is light** ("Years", "Day, month", "Year"). It looks lighter than the body grey (judged by eye, not measured). Each box has a label above, so nothing rests on it.
Fix (later): set placeholders in `inkMuted` (the grey of "years" inside the filled Age box).

**F6. "Daughter ·" ends a line with the dot at 200%** (`local-family-2a-200`; the same in frame `z2a`).
Fix (later): tie the dot to the words after it (non-breaking space before "age"), so the break falls before " · age 59".

## Check by hand once (not in the screenshots)

**V1. The date sheet with the keyboard up at 200% text.** The keyboard shot is the one-field "Add a family" sheet. The date sheet is the tallest, and at 200% it fills the screen with no keyboard. The code scrolls the sheet (max 90% of the space above the keyboard), so Done should be reachable by scrolling: confirm on a phone that a scroll reaches Done and the field being typed in stays in view.
**V2. The back guard at 200%, and the "Discard" link's target** (48 high, at least 16 clear of "Keep editing"). Also that "Add a new person" under matches opens the form with the typed name filled in, as the "Add Jojy…" button does.

## For Tony (design, not build)

**Q1. Changing the age clears a known year, with no word of warning.** RULES 8.7 says so, and the hint line that explained it was removed on purpose. Risk: an elder corrects "70" to "71" for someone whose year (1956) was known, and the year is gone. The back guard does not catch it, since Save is pressed. Simplest guard, no new line on the form: when a year is stored and the age is changed, the Date of birth box should show the change at once ("14 Aug", the year gone); the screenshots do not show this moment, so check it with V1. If this bites in use, add one line under the pair only in that moment: "Year 1956 removed. Age is now about 71."

## Must-fix before live

None. Recommended before live if each takes under 15 minutes: **F1**, **F2**. Check by hand: **V1**, **V2**.

## Later

F3 (needs a line in RULES 5.5), F4, F5, F6, Q1.
