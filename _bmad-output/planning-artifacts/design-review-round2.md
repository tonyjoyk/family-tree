---
title: "Design review: Round 2 wireframes"
status: complete
created: "2026-12-06"
reviewer: independent usability review (did not author the wireframes)
inputs:
  - kickoff-meeting.md (D1 to D19)
  - ux-design-specification.md
  - design/wireframes/round2 (31 PNGs, HTML sources, kit.css)
---

# Design review: Round 2 wireframes

## Verdict

The set is sound and close to ready. The card hierarchy (name, then what you call them, then the relationship) answers the wedding question at a glance, the married-in rules are applied the same way on every screen, and add and edit are short enough for an 80-year-old. The problems I found outside the strip are fixed: a search screen with no way out, text and touch targets below the spec floor, add forms that kept the tab bar, two Details rows for one fact, and a storyboard in which Flow D adds a boy who already exists in Flow A. No critical or major issue is open.

**Change of direction, 6 Dec.** After this review started, Tony ruled that the horizontal HouseholdStrip adds cognitive overload and is to be removed everywhere; people tap through to a person to see their family. My one critical finding and one major finding were both about the strip on A4 (the sons' names sat below the fold while the caption claimed they showed after two taps). Both are marked superseded. The strips are still drawn in the HTML; removing them is the next piece of work and is listed under "After the strip decision" below.

**Counts.** 21 issues: 1 critical, 9 major, 11 minor.

| | Found | Fixed | Superseded (strips removed) | Open |
|---|---|---|---|---|
| Critical | 1 | 0 | 1 | 0 |
| Major | 9 | 8 | 1 | 0 |
| Minor | 11 | 5 | 0 | 6 (outcomes set, see issues 16 to 21) |

Outcomes for issues 16 to 21 were set on 6 Dec 2026 from `ux-audit-round2.md`. Where an outcome says "by plan", the change is a fix slice that may not be drawn yet.

Status values: **fixed** (changed in the HTML or kit.css and confirmed in the re-rendered PNG), **open** (not fixed yet), **superseded: strips removed**.

## Issues

| # | Screen | Severity | Issue | Fix | Status |
|---|---|---|---|---|---|
| 1 | A4 | critical | Misleading. The screen was drawn scrolled past the FocusCard with nothing to show it, and the caption said the sons' names show after 2 taps. On arrival the FocusCard and the wife card fill the screen; the strip names are below the fold. | Show the scroll openly: the foot of the FocusCard (View details) now peeks at the top, the title says scrolled, and the caption reads two taps and one short scroll. | superseded: strips removed. The honest-scroll change was applied to A4 before the ruling and is still in the HTML |
| 2 | A4, and every re-centred view | major | The answer to the most important flow is below the fold after tap 2. FocusCard (about 200dp) plus the spouse section (about 190dp) push the children's household strip off a 375 x 812 screen. | Not done in the HTML. | superseded: strips removed. With no strip the names are read on A5 after tap 3, where both sons are on screen without scrolling |
| 3 | D1 to D9 vs A4, A5, A6, C1, C5 | major | Contradiction. Flow D adds Chikku, Annu Chechi's son, age 5, and shows him as NEW. Flow A already shows the same Chikku in her family. Read in board order, the app appears to add a duplicate, and the duplicate check (D3) appears to miss him. Ages and names themselves agree everywhere (Chikku 5, Kunjoottan 8, Ethan Bibin, Aaron Bibin). | Frame Flow D as the earlier story of how Chikku was added: D1 title and caption say so, D5 says her family now matches A5. Carried the result forward: Chikku's birthday (14 August, saved in D7) now appears on the Dates tab (E3). | fixed |
| 4 | B1 | major | No way out. With the keyboard up the tab bar is hidden and the screen had no Back and no title. An elder who opened Search by mistake is stuck unless they know the system Back. | Added the standard title bar (Back, Search) above the search field. The hint line moved above Recent so nothing is cut by the keyboard; Recent shows two people. | fixed |
| 5 | B2, B3, B4 | major | Header inconsistency. Home and Dates have a title; Search had none. | Same title bar as B1 on all four search screens. | fixed |
| 6 | All screens with tags; B1 to B4 | major | Text below the 16 floor that is not a caps tag (D19): In memory, Married in, from the X family, From the X family, and the Speak label were 14. The married-in tag is a full sentence and the one place that fact is stated. | kit.css, review fixes: sentence-case tags and Speak go to 16. Only caps tags (NEW, EDIT, + ADD, group headers) stay at 14. Re-rendered all; the long Puthenpurakkal tag on C5 wraps to two lines and is not cut. | fixed |
| 7 | A2, A5, A6, A7, A8, B1 to B4, C1, C2, C3, C5, D1, D2, D6 to D9 | major | Touch targets below 48: the ... crumb was 36 x 36; See all, Show, Hide, Close, Change, Add a person and the name links in How you are related were 20 to 24 high; crumbs were 46. | kit.css, review fixes: inline links get a 48dp hit area through padding with a matching negative margin, so nothing moves. The ... crumb keeps its 36dp box, is 48 wide, and has an invisible 48dp pad. Crumbs are 48. | fixed |
| 8 | D2, D3, D4 | major | The add form kept the bottom tab bar. Simple runs entry forms full screen. A stray tap on a tab throws away what an elder has typed, and the bar cost 76dp next to the sticky Save. | Removed the tab bar from the three form screens. Back is the only way out. | fixed |
| 9 | A7, D6 and the backdrops of D7, D8, D9 | major | Two rows for one fact. Details showed Age with EDIT and Birthday with + ADD, but both open the same Age or date of birth sheet (D7). The spec lists one row. An elder cannot tell which to tap, or what the other shows afterwards. | One row, Age or birthday, with the value as 8 years old or 5 years old and one EDIT. D6 caption updated. | fixed |
| 10 | E2 | major | Details section order differed from A7 and D6 and from the spec: Dates came first, and the Photo row was missing. With the taller content the Remove link was pushed out of the render. | Reordered to Names, How you are related, Dates, Family. Added the Photo row. Raised the render height so Remove this person shows. | fixed |
| 11 | D3 | minor | While the Already in the family? question was open, the filled Save stayed live below it, so the biggest button on the screen skipped the question. | Removed Save from D3. The caption says Save comes back once you answer. | fixed |
| 12 | A1, A2 vs D3 | minor | D3 finds another Chikku, Kuttan's son, age 2, but Home counted Ammayi's family as 4 (Ammayi, Thomachan, Chinnu, Kuttan), leaving no room for Kuttan's wife and son. | Ammayi's family now reads See all (6). | fixed |
| 13 | A1, A2 | minor | Home ended with a collapsed row, Further family, 0 people, Show. A section with nobody in it should not ask to be opened. | Removed the row from both Home screens. Rule to add to the spec: hide Further family when empty. | fixed |
| 14 | E3 | minor | Birthday: Tinu (Tinu) repeats the name where the term equals the name. | Now Birthday: Tinu. | fixed |
| 15 | C5, C1 | minor | After the tag size fix, C5's Add button touched the tab bar and C1 overflowed by 16dp. | Raised the render heights. | fixed |
| 16 | A7, D6, E2 | minor | The Details header drops the Full name line and the married-in tag, which the spec says it keeps (FocusCard without the button). | None. The Names card directly below carries the full name. | won't fix on screens: the Names card and the Family card carry both. The spec follows the screens (FS-11) |
| 17 | C5 | minor | The button inside the empty birth-family box reads Add to Bibin Chettan's family, the same words as the general end-of-view button. Add his birth family would say what it does. | None. | fixed by plan: the button reads "Add his birth family" (P10, FS-09, FS-01, FS-11) |
| 18 | C5 | minor | You call him / Bibin Chettan wraps on the FocusCard at default size, while shorter terms fit on one line. Nothing is cut. | None. | won't fix: wrapping is correct, names never truncate. The spec adds that the word wraps as a unit (FS-11) |
| 19 | B2 | minor | No screen shows the ruling on legal names (matched: Ann Mary Jose). It is only in the kit sheet. | None. | fixed by plan: new screen B6 shows the legal-name match (P8, FS-05) |
| 20 | A6, C3, D1, D6, D8 | minor | Tap markers are not placed the same way everywhere. On crumbs the disc sits beside the crumb and crowds the separator; in sheets it sits inside the row; on D6 it sits left of the link. They are annotations and never read as UI. | None. | fixed by plan: one tap-marker position, top right corner of the outline (P14, FS-01 and each screen slice) |
| 21 | D9 | minor | The remove confirmation has no Close link while the other four sheets do, and the rule under its title sits tight against the text. Keep Chikku is the safe exit, so the task is not blocked. | None. | fixed by rule: a remove confirmation has no Close, and 12dp is added under the title rule (P14, FS-07) |

### Checked and found sound

- **Deep path A1 to A5.** A1, A3 and A5 read instantly: one tap marker each, the tapped card is the obvious next step, and on A5 the two sons are full cards with name, term and age, both on screen without scrolling. A4 was the weak step, and only because of the strip (issues 1 and 2).
- **Headers and crumbs.** Every re-centred view has Back, the possessive title and the trail in what Tony calls people. The collapsed trail (Me, ..., last two) is the same on A5, A6, C3, C5 and D5. Details has no trail, as specified.
- **Truncation.** No name or label is cut on any screen, including A9 at 200% text. Cards cut by the tab bar are ordinary scroll positions.
- **One primary action.** No screen has two filled buttons. Re-centred views have none, which is right: the cards are the action.
- **Married-in.** Lissy and Bibin get full, normal cards in every household; the tag appears only on their own FocusCard; Amma has From the Vadakkel family and no Married in tag; birth family is last, collapsed with a count and the word Show; the edge of the family (C3) says so and offers Add.
- **Copy.** Family words only. No jargon on any screen. The hardest phrases (Ormma, In memory, Name not added) are explained in place.
- **Names and ages.** Consistent across all 31 screens: Josekutty / Achachan, Lissy / Valiyamma (Chiramel), Annu / Annu Chechi (Ann Mary Jose), Bibin / Bibin Chettan (Bibin George, Puthenpurakkal), Kunjoottan 8 (Aaron Bibin), Chikku 5 (Ethan Bibin), Joymon Ormma 12 January on both E2 and E3.

## What works

- **The card order.** Photo, called name, You call her X, then the relationship. The answer is the largest thing on the card.
- **Tap always re-centres.** One rule, no exceptions, and Details is always one clear button away.
- **The trail.** Crumbs in kinship words, and How you got here as a plain list with You are here.
- **Married-in handling.** A spouse is a full family member on every list; the origin is stated once, where it is relevant.
- **Add in three steps.** Relationship sheet with the impossible options removed and explained, one form with one needed field, back on the list with a NEW tag and a line that stays.
- **Simple's patterns, used properly.** Search before add, Age or Date of birth, section cards with EDIT and + ADD, one-fact bottom sheets.
- **Black and white states.** Inverse block for the centre, dashed avatar for a placeholder, bordered tag for In memory, dot scrim for sheets. All of it survives a photocopy.
- **Honest states.** Name not added, No more family has been added here, and Keep Chikku as the filled button on the remove sheet.

## After the strip decision

Not review findings; this is what the ruling leaves to do in the wireframes. None of it has been started.

- **Screens that still draw a strip:** A2, A3, A4, A9, C1, C2, C4, E1 and the kit sheet (sections 5 to 8). A1 has strips further down the page, out of the render.
- **A2:** the one-tap shortcut is a tap on Annu inside the Children strip. Without the strip, Home needs another way to reach a cousin (for example children as plain rows in the household card, or See all only).
- **A4:** becomes a plain list (wife, then Annu and Appu as full cards). Its title says scrolled and its caption says the names show in the strip; both need rewriting. The deep path is then four taps on the board: A1, A3, A4, A5.
- **A9:** its purpose was to show the strip reflowing at 200% text. It needs a new purpose or should be dropped.
- **See all (n):** the counts on Home household cards include grandchildren who will no longer be visible on the card. Decide whether the count stays.
- **Spec and decisions:** D3, D4 and D5 in the kickoff record and spec sections 2.3 (look-ahead), 2.4 and 2.5 describe the strip. R13 in the elder test (finding the fourth child in a strip) no longer applies.
- **Without look-ahead,** a card gives no hint that a person has a family behind it. Worth checking in the walkthrough whether people know that tapping Annu shows her children.

## Notes for whoever picks this up

- Fixes were made in `html/*.html` and appended to `kit.css` under `/* review fixes */`. The generator scripts in `design/wireframes/round2/gen/` were **not** updated; running them again would undo the HTML fixes.
- The spec still describes the old state in three places: section 3.2 (search has no title bar), section 5.1 (`--fs-tag` used for all tags) and section 7 (Details date rows). Bring it in line when the strip sections are rewritten.
- All 31 screens were re-rendered. `python3 design/check_grayscale.py` passes: 31 screens, 0 with colour.
