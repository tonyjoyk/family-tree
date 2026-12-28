# Age or date of birth: one field, four options

Tony, 28 Dec 2026, after watching an elder use the app. Age decides the order in "Eldest first", birth years are often not known, and changing an age should be fast. Today the Add and Edit form (`app/src/beta/screens/PersonFormScreen.tsx`) asks for a Birthday (Day, Month, Year, "Leave the year empty if you don't know it.") and hides a rough age behind a link, "Don't know the birthday? Type a rough age.", which people did not find. Tony's note: make the rough age a first-class field, with the date of birth beside it, and make it plain that the year can be skipped.

Drawing only; no app code. Sample names (the Parambil family). The form is "Edit Annie's details", today is 28 December 2026. Build: `node design/wireframes/age-dob/build.js` (same kit and method as `../merge-person/build.js`).

- Overview, all options side by side: [`png/age-dob-overview.png`](png/age-dob-overview.png)
- One PNG per frame, 375 wide at 2x: `png/a*.png` (A), `png/b*.png`, `png/c*.png`, `png/d*.png`, `png/r*.png` (reads back), `png/z*.png` (A at 200% text)

## What is stored today (no option changes it)

`app/src/beta/model/dates.ts` and `edits.ts`:

- `birthDate` is a partial date: `1956-08-14`, `1956`, or `--08-14` (day and month, no year).
- A rough age is `ageRecorded` plus `ageRecordedOn` (the day it was typed). It counts up each year (`ageOn`) and reads "about 70" (`ageText`). It is kept only when `birthDate` has no year (`formFields`, `isRoughAge`).
- So `--08-14` **and** a rough age can already be stored together. Today's form never does it: choosing the rough age throws the birthday away.
- "Eldest first" (`compareElder`, `elderKey`): birth year (or the year a rough age points to), then month and day, a full date before a year only before a rough age. No year and no age: last in their group.

Every option below saves into these same fields. Options A, C and D keep the age and a day and month together; that needs the form change and one small change to the person page (`personDetails` in `labels.ts` shows only "Age About 70 years old" when the age is rough, and would show "Birthday 14 August · about 70"). No new fields, no migration.

## The options

Taps count the taps to enter: age only / day and month / full date (typing not counted; Month is two taps, open and pick).

### A. Side by side (recommended)

Tony's screenshot: "Age" | or | "Date of birth", two equal boxes. Age is typed straight into its box ("Years"; "70 years"). The date box shows "Day, month" and a calendar icon; it opens a sheet "Annie's date of birth" with Day, Month, "Year (if known)" and Done. One hint under both: "A rough age is fine. The year can stay empty." Frames `a1` to `a6`, and `z1` to `z3` at 200%.

- **Strengths.** Both ways in view at once, with equal weight: the elder sees the age box without hunting. Age is one tap and quick to change. "Day, month" and "Year (if known)" say the year is optional before anyone is asked for it. A year fills the age in, so the two never disagree. The age and a day and month are kept together ("Birthday 14 August · about 70"): a place in Eldest first and a row on Dates.
- **Weaknesses for elders.** The date is one step away, in a sheet, with its own Done. "or" reads as "fill only one", though both can be kept. Rule to learn once: with a year, the age is worked out; changing the age clears the year (the line under it says so). At 375 the date box is narrow: it shows "14 Aug 1956", and the line under it gives "14 August 1956 · age 70" in full.
- **Taps.** 1 / 5 / 6.
- **Data.** None. Form, plus the one person-page label.
- **New parts.** A pair of boxes with "or" (stacks at 150% text and over: Age, or, Date of birth) and a date sheet (counts as its own screen; its one black button is Done, RULES 1.1 "Other sheets").

### B. One field, two ways

"Age or date of birth", then the choice tiles already used for "Man or woman" ("Age" / "Date of birth"), then one input: the age box, or Day, Month, Year (if known). Age is chosen first. Frames `b1` to `b5`.

- **Strengths.** Nothing new to build or learn: the tiles and the date row exist. Age is in view on arrival. One way at a time keeps the screen short.
- **Weaknesses for elders.** Choosing "Date of birth" hides the age, and the other way back hides the date: whatever was typed there seems gone. It cannot keep a rough age **and** a birthday, so an elder whose day and month are known but not the year loses either the order or the Dates row. Three choice pairs in a row on one form (Man or woman, Age or date, Alive or in memory) look alike.
- **Taps.** 1 / 4 / 5.
- **Data.** None; it stores exactly what today's form stores.

### C. Age first, birthday optional

"Age", hint "A rough age is fine.", a full-width "Years" box. Under it a quiet add row, "Add birthday", which opens Day, Month, "Year if known" in place. Frames `c1` to `c5`.

- **Strengths.** The age is the field: the clearest answer to "age matters for the order". The calmest screen. Keeps the age and a birthday together. Uses only parts we have (the quiet add row, RULES 5.4). Same "year wins" rule as A.
- **Weaknesses for elders.** The birthday is behind a quiet row, the same kind of hidden extra that the age link was today; fewer birthdays get added, so Dates gets thinner. People who know the full date have to type an age first or find the row.
- **Taps.** 1 / 4 / 5.
- **Data.** None. Form, plus the one person-page label.

### D. Birthday with "Don't know the year"

Today's Birthday row (Day, Month, Year) with a tick under it, "Don't know the year" (the pattern of phone contacts). Ticked, the year box goes and "About how old?" appears. Frames `d1` to `d5`.

- **Strengths.** Familiar from contacts. Fewest taps for a full date. The tick says plainly that the year can be skipped.
- **Weaknesses for elders.** The age is not in view until a tick is found and ticked: the opposite of Tony's note. Age only means ticking "Don't know the year" under an empty "Birthday", which reads oddly (`d2`). A tick for a missing thing is a double negative. A tick box is a new control: the app has none.
- **Taps.** 2 / 3 / 4.
- **Data.** None. Form, plus the one person-page label.

## How it reads back (all options)

The data is the same, so every option reads back the same way (`r1`, `r2`):

| What was entered | Person page | Eldest first | Dates |
|---|---|---|---|
| Full date | Birthday 14 August 1956 · age 70 | "age 70", by the date | Birthday · 14 August · turns 71 |
| Age only | Age About 70 years old | "about 70", after a full date of the same year | not shown |
| Day and month, and an age (A, C, D) | Birthday 14 August · about 70 *(new line, `labels.ts`)* | "about 70" | Birthday · 14 August |
| Day and month only | Birthday 14 August | no age; last in the group | Birthday · 14 August |

## "In memory" (noted, not redesigned)

Frames `a6`, `b5`, `c5`, `d5`. The age field sits above "Alive or in memory", so the choice that changes its meaning comes after it. For someone in memory a rough age is never shown (`ageText`) but still orders them, and it counts up from the day it was typed: "85" is read as "85 now", while a family usually means "85 when she passed". Possible later (not drawn): when "In memory" is chosen, the age box reads "Age when they passed" and counts from the Ormma year (store `ageRecordedOn` as the Ormma date; no new field). In A, a full date for someone in memory should not fill in an age, as `ageText` already shows none. The Ormma day keeps today's Day, Month, Year row; if A is chosen, the same box and sheet could serve it later.

## Compared

| | A · Side by side | B · Two ways | C · Age first | D · Year tick |
|---|---|---|---|---|
| Age in view on arrival | Yes, one of two equal boxes | Yes (chosen first) | Yes, the only field | No: only after the tick |
| Taps: age / day and month / full date | 1 / 5 / 6 | 1 / 4 / 5 | 1 / 4 / 5 | 2 / 3 / 4 |
| Age and birthday kept together | Yes | No: one or the other | Yes | Yes |
| "The year can be left out" is plain | Yes: "Day, month", "Year (if known)" | Yes: "Year (if known)" | Yes: "Year if known" | Yes, but a tick for a missing thing |
| Birthday easy to find | Yes | Yes, one tap away | Behind a quiet row | Yes |
| New parts | Box pair, date sheet | None | None | Tick box |
| Data change | None (form + one label) | None | None (form + one label) | None (form + one label) |

## Recommendation

**A.** It is Tony's layout and the only option with age and date of birth both in view, with equal weight; age is one tap, and "Day, month" / "Year (if known)" make skipping the year plain.
Keep the age and a day and month together when there is no year, so an elder gets both a place in Eldest first and a row on Dates; a year simply fills the age in.
If the sheet proves one step too many in testing, fall back to C: the same rules, with the birthday behind "Add birthday".

## Checked

- Every PNG looked at. The build checks for anything wider than the frame, text cut inside a box, and targets under 48: no warnings.
- 200% text (A): the boxes stack (Age, or, Date of birth), the sheet's Day, Month, Year stack, Done stays in view, "age 70" never splits.
- Copy against `UX-COPY.md`: short labels, one hint line, fixed words ("In memory", "Ormma day"), one black button per screen (Save on the form, Done in the sheet), sample names only.
