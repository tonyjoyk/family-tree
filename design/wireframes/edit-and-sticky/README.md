# Edit a detail, keep the name in view, and the hidden "In memory" date

Three small explorations from watching an elder use the app (28 Dec 2026). Drawing only; no app code changed.
Every option reuses a pattern people already know from iOS, Android, Google, WhatsApp or GOV.UK. Nothing is invented.

- **Edit** (`e*`): to change an age she tapped the name itself; "Edit" in the top bar was too far out of the way.
- **Sticky** (`s*`): once the big heading scrolls away, nothing says whose page it is (or which family).
- **In memory** (`m*`): on the form, tapping "In memory" adds the Ormma day field out of sight, so she never filled it.

Sample names only (Parambil and Gomez families). The forms use the new age field, "Age | or | Date of birth" with no hint line (`../age-dob/`, option A).

**Decisions (Tony, 28 Dec 2026):** sticky name, **A** (the big name shrinks into the top bar); In memory date, **B** (the Ormma day box right under the choice, scrolled into view). Editing a profile went to round 2: see [Round 2](#round-2-editing-a-profile-one-edit) below.

Overviews: [`png/edit-overview.png`](png/edit-overview.png), [`png/sticky-overview.png`](png/sticky-overview.png), [`png/mem-overview.png`](png/mem-overview.png).
Rebuild: `node design/wireframes/edit-and-sticky/build.js` (reads the kit from `../backlog-batch-1/build.js` and the avatars from `../avatar-v2/build.js`, as `../age-dob/build.js` does). Every frame is 375 × 812 at 2x. The build checks targets of 48 px or more and that nothing runs off the side; it found no problems.

---

## 1. Changing a detail

Today the facts under the name (Full name, Birthday, In memory · Ormma) are plain text. The only way in is "Edit" at the top right, which opens the whole form at the top.

| Option | Pattern it reuses (where) | Strengths | Weaknesses for elders | Taps to change the age | Build effort |
|---|---|---|---|---|---|
| **A · Tap a detail** (recommended) | List rows that open their own setting: iOS Settings; WhatsApp's own profile (Name, About, Phone rows with a pencil) | Answers what she did: the name and each detail respond. The form opens at that field with the cursor in it. A missing detail is a quiet add row ("Add age or date of birth") in its place | Tapping the big name has no visible cue (the details' pencils carry it). The page gets a little taller (48 px rows) | 2 + typing (row, Save) | Small: detail rows, a `field` parameter on the Edit route, scroll to and focus that field |
| **B · "Edit Clara's details" under the details** | Full-width "Edit profile" button under the header (Instagram, Facebook) | Plain words, in reach, no new part (outlined button). Not black: a person page has no black button (RULES 1.1) | A new thing to find. Lands at the top of the form; the age is four fields down | 3 + scroll + typing | Very small |
| **C · A pencil beside the name** | Pencil icon by what it edits (WhatsApp's own profile, LinkedIn) | Sits where she already looks | Icon only (no word), can read as decoration. Lands at the top of the form | 3 + scroll + typing | Very small |
| **D · Change one detail in a sheet** | Material bottom sheet; WhatsApp "Enter your name"; Google Contacts single-field edit | Very short: one field, Save, keyboard | Two places to edit the same things (sheet and form). "Date of birth" in the sheet opens a second sheet on top. Each field needs its own save and errors | 2 + typing | Medium: a sheet per field |

Frames: `e0-today`; A `ea1-page`, `ea2-form`, `ea3-saved`, `ea4-missing`; B `eb1-page`, `eb2-form`, `eb3-saved`; C `ec1-page`, `ec2-form`; D `ed1-page`, `ed2-sheet`, `ed3-saved`; A at 200% `ez1-page-200`, `ez2-form-200`.

**Round 1 recommendation: A** (Tony: intuitive, but an Edit button plus a pencil on every row repeats itself; round 2 below). Each detail becomes a full-width 48 px row with a pencil at the right; tapping a row, or the name, opens the usual Edit form scrolled to that field with the cursor in it ("Birthday" lands on Age, with the number pad up). Save returns to the page with "Saved Clara's details." in the status line. "Edit" stays in the top bar for everything else. A missing detail shows as a quiet add row in its place.
Screen readers: each row is a button, "Birthday, 14 August, about 65. Edit"; the name heading stays a heading (its tap is a shortcut, not the only way in, RULES 8.4).
Fallback if rows with pencils test poorly: B, the cheapest, though it still lands at the top of the form.

## 2. Keeping the name in view while scrolling

Today the top bar shows the Veedu logo in the middle, Back on the left, Edit on the right; the big name scrolls away.

| Direction | Pattern it reuses (where) | Strengths | Weaknesses for elders | Taps | Build effort |
|---|---|---|---|---|---|
| **A · The big name shrinks into the top bar** (recommended) | iOS large title (Settings, Mail, Contacts); Material 3 large top app bar that collapses on scroll | Exactly what she described. Nothing changes on arrival; no extra space used | The bar changes while scrolling (slight); the logo goes while scrolled | 0 | Small: watch the H1 leave view, swap the bar's centre, add a hairline |
| **B · A slim bar with the photo and name** | Pinned profile header (WhatsApp and Telegram profiles on Android) | The least doubt: photo + name + family | Two bars: 56 px less page (about 110 at 200%) | 0 | Small: same trigger, one more bar |
| **C · The name is always the top-bar title** | Standard title bar (WhatsApp chat, Android Settings); logo only on Home | Nothing moves, ever | The name twice on arrival (bar and heading); the logo is gone from most pages | 0 | Very small |

Frames: today `s0-person`, `s0-family`; A `sa1-person-top`, `sa2-person-scrolled`, `sa3-family-top`, `sa4-family-scrolled`; B `sb1-person-scrolled`, `sb2-family-scrolled`; C `sc1-person-top`, `sc2-person-scrolled`, `sc3-family-top`; A at 200% `sz1-person-200`, `sz2-family-200`.

**Chosen: A** (Tony, 28 Dec 2026). On arrival nothing changes. Once the big name has gone under the bar, "Clara" (or "Parambil family") takes the logo's place in the bar, with a hairline under it; scrolling back up brings the logo back. At 200% the bar title sits left after Back (as Android does) and wraps to two lines, never cut (RULES 6.6); the bar grows.
Screen readers: the bar title is `aria-hidden`, because the H1 is still on the page and would otherwise be read twice; the document title is "Clara · Parambil family", so it is announced on arrival; Back keeps its name ("Back to Parambil family"). The status line (RULES 6.3) stays fixed under the bar, as now.
If testing shows the bar title is missed, try B next; it costs a bar's height.

## 3. "In memory" adds a field she can't see

Today: she types the age, the number pad is up, and "Alive or in memory" is the last thing above it. Tapping "In memory" adds the Ormma day field (label, hint, Day, Month, Year) below it: behind the keyboard, or below the edge of the screen. Nothing seems to happen, so she taps Save.

| Option | Pattern it reuses (where) | Strengths | Weaknesses for elders | Taps for day + month + year | Build effort |
|---|---|---|---|---|---|
| **A · Scroll the new field into view** | Progressive disclosure + scroll into view (sign-up and checkout forms; Android's `requestRectangleOnScreen`) | Smallest change; the field is unchanged | The page moves by itself (gently); three boxes still take room | 6 | Very small: `scrollIntoView` on reveal |
| **B · The date right under the choice, scrolled into view** (recommended) | GOV.UK Design System "conditionally revealing a related question", plus A's scroll; the date box and sheet from age-dob A | Joined to the choice, half today's height, so it fits near the foot. One way to enter every date (same box and sheet as Date of birth). Nothing pops up unasked | The page moves (gently); one more step (the sheet) | 6 (box, Day, Month, Year, Done; no keyboard on arrival) | Small: box + reuse the date sheet + scroll |
| **C · A sheet asks for the date at once** | Follow-up modal bottom sheet (Material); the same date sheet | Cannot be missed. "Not now" (not "Skip", RULES 6.5) leaves it empty | A pop-up she did not ask for can feel like an error; a mis-tap on "In memory" now costs a sheet | 5 | Small: open the sheet when the choice changes |
| **D · Cursor in Day, page lifted above the keyboard** | Keyboard-aware forms (iOS and Android lift the focused field) | Fewest taps; the date is in view above the pad | The keyboard appears unasked; Month is a list, so the pad closes again. iOS web focus rules make it fiddly | 5 | Small, but fiddly on iOS web |

Frames: today `m0-before`, `m0-after`, `m0-nokb`; A `ma1-after`; B `mb1-after`, `mb2-sheet`, `mb3-done`; C `mc1-sheet`, `mc2-done`; D `md1-after`; B at 200% `mz1-after-200`, `mz2-sheet-200`.

**Chosen: B, with A's scroll** (Tony, 28 Dec 2026). "In memory" reveals one box, "Ormma day (the day they passed)", 16 under the tiles inside the same field, and the page glides it into view (about a third of a second; a jump with Reduce Motion). Tapping it opens "Annie's Ormma day", the same sheet as Date of birth: Day, Month, "Year (if known)", Done. The box then reads "1 Oct 2019".
Screen readers: the reveal is announced with the choice ("In memory, selected. Ormma day, button, empty"); focus stays on the tile and is never moved.
If testing shows the box is still missed, C's sheet is the stronger nudge.

## Rules checked

One black button per screen (Save on forms, Done or Save in sheets; none on the person and family pages) · full-width, aligned rows and buttons · names first · 48 px targets (checked by the build) · nothing by colour alone (pencil + row, tick + words) · 200% text frames for each recommendation · copy per `design/veedu/UX-COPY.md` ("Saved Clara's details.", "Not now", "Add age or date of birth").

## Open questions for Tony

1. Edit A: should tapping the big name open the form at the name field (as drawn), or at the top?
2. Sticky A: keep the hairline under the bar while scrolled (drawn), or no line?
3. In memory B: the Ormma box placeholder says "Day, month, year"; the sheet already says the year is optional. Enough, or "Day, month" as on Date of birth?

## Round 2: editing a profile, one Edit

Tony's feedback on round 1: A (a pencil on every detail row) is intuitive, but with the Edit button as well it repeats itself. B's full-width "Edit Clara's details" button takes too much attention. C (a pencil by the name) is interesting, but it should say "Edit". The direction is **one** Edit control, a little more obvious than today's top-right "Edit", and no pencil on each row. Every version uses the chosen sticky name A: once scrolled, the name sits in the top bar, and the frames show where Edit goes then.

Frames are in [`round2/png/`](round2/png/); the overview is [`round2/png/e2-overview.png`](round2/png/e2-overview.png). Rebuild with `node design/wireframes/edit-and-sticky/round2/build.js`.

| Version | Pattern it reuses (where) | Strengths | Weaknesses for elders | Taps to change the age | Build effort |
|---|---|---|---|---|---|
| **1 · "Edit" just after the name** | The top bar's own labelled button (pencil + word), moved down; a Material text button with a leading icon | Where she looks and taps first; says "Edit" in words; quiet. The top bar keeps only Back and the logo | The form still opens at the top, with the age four fields down | 2 + scroll + typing | Very small |
| **2 · As 1, and the name and details answer a tap** (recommended) | 1, plus rows that open their own setting (iOS Settings), without pencils | Looks exactly like 1, so there is nothing repeated to see. Her natural tap (the name, the birthday) works and lands on that field with the cursor in it | Tapping a detail has no visible cue, though the visible Edit does the same thing (RULES 8.4) | 2 + typing | Small: detail rows (48 px, pressed state), a field parameter on the Edit route, scroll to and focus that field |
| **3 · An outlined "Edit" pill on the name row** | The "Edit profile" pill on X and Threads profiles | The most obvious of the four, and still far quieter than round 1's full-width B | A capsule beside the name is a new shape on our pages (RULES 2.6 prefers full-width buttons; this would need an exception) | 2 + scroll + typing | Very small |
| **4 · The top-bar "Edit" as a bordered pill** | iOS 26 capsule bar buttons; Material 3 top app bar with an outlined button | Stays where it is today; reads as a button | Still about 300 px from the name she tapped, which was the original problem | 2 + scroll + typing | Very small |

Once scrolled (sticky A), versions 1–3 move Edit into the top bar beside the name ("← Clara ✎ Edit"), so it is always one tap away; 4 doesn't change.

Frames:
- 1: `e2-1a-top`, `e2-1b-form`, `e2-1c-scrolled`
- 2: `e2-2a-top`, `e2-2b-pressed`, `e2-2c-form`, `e2-2d-scrolled`
- 3: `e2-3a-top`, `e2-3b-scrolled`
- 4: `e2-4a-top`, `e2-4b-scrolled`
- 2 at 200%: `e2-z1-top-200`, `e2-z2-scrolled-200`

**Recommendation: 2.** One Edit, the same pencil and word as today, moved from the top right to just after the name, where she looked first. Tapping the name or a detail also opens the form at that field, but adds nothing to see: no pencils and no second button. Once scrolled, Edit sits in the top bar beside the name. At 200% Edit stays after a short name and wraps under a long one; in the bar, the title moves left after Back.
If testing shows the plain "Edit" is still missed, give it version 3's border: same place, same word.
Screen readers: there is one Edit in reading order, "Edit Clara's details". While the bar shows its own Edit, the one in the heading is hidden. Detail rows are buttons ("Birthday, 14 August, about 65. Change").
