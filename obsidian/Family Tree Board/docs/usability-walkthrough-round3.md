---
title: "Usability walkthrough, round 3: re-walk of the fixed wireframes (FS-15)"
status: complete
created: "2026-12-06"
method: scenario-based cognitive walkthrough (usability-scenarios.md, 12 scenarios, 4 personas)
inputs:
  - usability-scenarios.md
  - ux-audit-round2.md (FS-15, expected results, patterns P1 to P14)
  - usability-walkthrough-round2.md (previous results, U1 to U22)
  - design/wireframes/round2/png/raw (38 screens and the kit sheet)
---

# Usability walkthrough, round 3 (FS-15 re-walk)

## How to read this

- I walked all 12 scenarios on the 38 rendered screens, as the persona, using only what is on screen. Captions were not used. Numbered tap markers were ignored.
- The kit sheet (27,720 px tall) was checked from its HTML source, not from the render. HTML was also used to confirm exact copy and off-screen content.
- **Taps** are counted inside the app from Home. Scrolls and typing are listed separately.
- **"Before"** is the "with strips" result in usability-walkthrough-round2.md. **"Expected"** is the audit's "Expected after" column.
- Results: **pass**, **pass with friction**, **fail**, against the scenario's own target.

**Headline.** 0 fail. 8 pass, 4 pass with friction. No scenario is below the audit's expected result. The strips are gone from every screen. Two major issues remain that affect the elder test: a married-in viewer is told to call elders by their first name (N1), and almost nothing on Mariakutty's path is drawn at her text size (N3).

**Audit count error.** The audit's totals row forecasts "9 pass, 3 friction". Its own per-scenario table adds up to 8 pass and 4 friction (S3, S4, S8, S10). The re-walk matches the per-scenario table exactly.

## 1. Summary

| # | Scenario | Persona | Target | Result now | Taps now | Result before | Audit expected |
|---|---|---|---|---|---|---|---|
| S1 | Wedding question | Tony | 4 taps on his route, 2 by the shortest, never lost | **Pass** | 3 taps, no scroll. Shortest: 2 taps + 1 Home scroll, or search + 2 taps | Pass with friction | Pass |
| S2 | What do I call him? | Ponnu | On the first card found, 0 extra taps | **Pass** | 0 taps + Home scroll (about 1.5 screens) | Pass with friction | Pass |
| S3 | Ormma coming up | Mariakutty | 1 tap, no fine print | **Pass with friction** | 1 tap | Pass with friction | Pass with friction |
| S4 | Son-in-law learns the family | Bibin | Never lost, labels understood | **Pass with friction** | 1 tap + 2 scrolls | **Fail** | Pass with friction |
| S5 | Grandmother adds a photo | Mariakutty | 3 steps, no typing, nothing hidden | **Pass** | 3 taps (card, Add photo, Take photo) + the phone's camera | Pass with friction | Pass |
| S6 | Nickname search | Ponnu | One search, first result | **Pass** | 1 tap + 6 letters | Pass with friction | Pass |
| S7 | Name on the wedding card | Tony | Result shows the matched legal name | **Pass** | 1 tap + typing | **Fail** | Pass |
| S8 | Add a great-grandchild | Mariakutty | 3 screens, 1 field, recoverable, no duplicate | **Pass with friction** | From the parent's view: 3 taps + 1 field (4 taps if the duplicate question appears) + scroll to the Add button | Pass with friction | Pass with friction |
| S9 | Fix a wrong age | Tony | 3 taps plus typing from Details route | **Pass** | 3 taps + 1 scroll + 3 number fields, from Chikku's view. 7 from Home | Pass with friction | Pass |
| S10 | Get back home | Mariakutty | 1 tap, visible labelled control | **Pass with friction** | 1 tap | Pass with friction | Pass with friction |
| S11 | Married-in relative's family | Tony | 3 taps from Valiyamma, never mistaken for Kokkad | **Pass** | 2 taps from Valiyamma's view + 1 scroll | Pass | Pass |
| S12 | Unknown person | Ponnu | No confusion, 1 tap to "Add her name" | **Pass** | 1 tap to the button. Then button, type, Save | Pass with friction | Pass |

**Totals.** Now: 8 pass, 4 pass with friction, 0 fail. Before: 1 pass, 9 friction, 2 fail.

## 2. The product owner's ruling: strips and sideways scanning

**Result: met on all 38 screens and the kit.**

| Check | Evidence | Result |
|---|---|---|
| No strip or mini-card markup left | No screen uses `.strip`, `.mini`, `.house-title` or `.sub-head`. `kit.css` has no such rule | Clear |
| Nothing scrolls sideways | The trail clips, never scrolls. No carousel anywhere | Clear |
| One card layout in every list | A3, A4, A5, C1 to C5, E1, E4, A11: full PersonCard only | Clear |
| No box inside a list | Home household card (A2, A10) is a card of full rows plus one link row. No nested title bar | Clear |
| Remaining side-by-side groups | Age / Date of birth toggle (D2, D7), Day / Month / Year (D7). Both are standard two- and three-part controls, read once | Acceptable |
| Remaining second row layouts | Search rows (B2 to B6), Dates rows (E3), sheet rows (A8, F1). Each is the only layout on its surface | Acceptable. See N7 for A8's line order |
| Remaining disclosure | "Her birth family (Chiramel), 2 people, Show" (C1, C2). Expands downward into full cards | Acceptable. It is the one place a tap does not re-centre |

**What replaced the strip, and does it add load?** The hint line ("Her family: husband, 2 sons") is one plain line in the same card. On A4 it does its job: Annu has it, Appu does not, and Tony knows which card to tap. On sibling lists it appears on every card (see N5).

## 3. Scenario walkthroughs

Tags: [memory] [ambiguous label] [competing groups] [unfamiliar word] [no confirmation] [below fold] [not drawn] [wrong information].

### S1. The wedding question (Tony). Pass

| Step | Sees | Reads or decides | Taps | On track? |
|---|---|---|---|---|
| A1 Home | "My family", his own name top right, My household, then Grandparents with Ittoop / **Appachan** fully visible | Holds his route [memory] | Appachan (1) | Yes |
| A3 | Title "Appachan's family". Josekutty / **Achachan** / "His family: wife, 2 children" on screen, no scroll | Nothing | Josekutty (2) | Yes |
| A4 | Lissy, then "His children": Annu / **Annu Chechi** / "Her family: husband, 2 sons", fully visible | The hint confirms she is the one with sons | Annu (3) | Yes |
| A5 | **Kunjoottan** / "Annu Chechi's elder son, age 8" and Chikku, both on screen | Nothing | None | Yes |

- **3 taps, no scroll, one layout throughout.** Trail reads "My family > 2 more > Annu Chechi".
- **Shortest:** Home scroll to Dad's side, "See Achachan's family, 7 people" (1), Annu (2). Or search "annu" and tap the result.
- **Load:** route memory only. The title confirms every tap.
- **Small note:** "Achachan" still appears three times at the top of A4 (title, trail, block). Accepted by the audit (V4).

### S2. What do I call him? (Ponnu). Pass

| Step | Sees | Reads or decides | Taps | On track? |
|---|---|---|---|---|
| A1 Home | Search box, My household, Grandparents | Scroll or search | Scroll | Not yet |
| A2 | Heading "**Dad's side**". First card: Josekutty / You call him **Achachan** / Dad's eldest brother | The heading is now plain English, so she can use it as a landmark | None | Yes |

- **0 taps.** The answer is on the first card under a heading she understands.
- **Load:** a scroll past seven cards (My household 3, Grandparents 4).
- **Not drawn:** Home as Ponnu sees it, and a search result for a one-step phrase. Phrase suggestions exist on the kit sheet only (U18).

### S3. Ormma coming up (Mariakutty). Pass with friction

| Step | Sees | Reads or decides | Taps | On track? |
|---|---|---|---|---|
| A9 Home | Three tabs: My family, Search, Dates | "Dates" still does not say Ormma [ambiguous label] | Dates (1) | Unsure until it opens |
| E3 | Title "Birthdays and Ormma days". "Coming up, from today, 6 December." Header "NEXT, IN 5 WEEKS". Then **12 January / Ormma: Joymon** | The answer is the first row. The empty box is gone | None | Yes |

- **Friction that remains:**
  - [unfamiliar word] English letters only (U14, TQ1).
  - [not drawn] E3 is drawn for Tony at normal size. At her size the title (two lines already), the viewer row and the intro line come before the answer.
  - "NEXT, IN 5 WEEKS" is set in the small-capitals header style, the smallest text style on the screen (N8). The one word that answers "which is next" is the fine print.
  - E3 shows "Your father" because the viewer is Tony. For her it would read "Your son-in-law". The viewer control is there (top right), so the rule is at least visible.

### S4. Son-in-law learns the family (Bibin). Pass with friction

| Step | Sees | Reads or decides | Taps | On track? |
|---|---|---|---|---|
| A10 Home | His name top right. My household (Annu, two sons). "**Annu's family**": Josekutty / Annu's father, Lissy / Annu's mother, "See Josekutty's family, 7 people" | No Malayalam word anywhere. Every line is anchored on Annu | See Josekutty's family (1) | Yes |
| A11 | Title "Josekutty's family". Wife, children (Annu / Your wife), parents | Scroll for brothers and sisters [below fold] | 2 scrolls | Yes |
| A11 scrolled | "His brothers and sisters": Joymon / Annu's father's younger brother; Kunjumol / ...younger sister; Kunjumon / ...youngest brother. Each with a hint line | A possessive chain, but readable | None | Yes |

- **He can name the aunts and uncles and see how each relates to Annu.** That is the success test.
- **Friction:**
  - [wrong information] Every card says "You call him **Josekutty**", "You call him **Joymon**". The app is telling a son-in-law to call his father-in-law and his wife's uncles by their first names. This is the TQ2 placeholder, but on screen it reads as advice (N1).
  - "What Annu calls them", which is in the scenario's goal, is not on any walked screen. It appears once by accident: the placeholder card on A11 says "Annu calls her **Ammachi**" while every other card says "You call" (N1). The planned "Annu calls him" row in Details is on the kit sheet only.
  - [competing groups] When scrolled, three stacked bars repeat the name: "Josekutty's family", "My family > Josekutty", and a black pinned line "Josekutty, Annu's father" (N2).
- **His own family:** "My own family (Puthenpurakkal). No one from your own family has been added. Add my family". Honest and clear.

### S5. Grandmother adds a photo (Mariakutty). Pass

| Step | Sees | Reads or decides | Taps | On track? |
|---|---|---|---|---|
| A9 Home | "Now showing Mariakutty's family." My household, then My children's families: Mini, Joymon / Your son-in-law / In memory | Scroll about two screens at her size | Joymon (1) | Yes |
| Joymon's view (D8 backdrop) | Grey circle, "**Add photo**" under it, name, "View or edit details" | The words say exactly what she wants | Add photo (2) | Yes |
| D8 sheet | "Photo of Joymon. A clear photo of his face works best." Take photo / Choose from gallery, each with a second line | Two explained choices | One of them (3) | Yes |
| Camera or gallery | Not drawn (the phone's own screens) | | | |
| D11 | Hatched photo in the circle. "Photo added to Joymon." The Add photo link is gone | Nothing | None | Yes. Proof on screen |

- **3 taps, no typing, labelled control on the first screen she reaches.**
- **Risk, not friction yet:** the big circle sits directly above "Add photo". A tap on the circle opens Details, not the photo sheet (N4). She recovers there through "Photo, Not added, + ADD", one tap later.
- **Small note:** for a person in memory, "Take photo: use the camera now" comes first. She can photograph a print, so it works, but "Choose from gallery" is the likelier first choice (N10).
- Joymon's view is drawn only for Tony ("Appa's family"). The pattern is the same for her.

### S6. Nickname search (Ponnu). Pass

| Step | Sees | Taps | On track? |
|---|---|---|---|
| A1 | Search box | Search (1) | Yes |
| B1 | Hint now includes "a full name". Recent rows show "Full name:" lines | Types "chinnu" | Yes |
| B5 | "1 person matches chinnu." NAMES: **Chinnu** / You call her Chinnu Chechi / Your cousin. Ammayi's daughter / Full name: Riya Thomas. Then SIMILAR NAMES: two Chikkus, told apart by line 3 | None | Yes |

- **One search, first result, legal name on the card.**
- **Load:** three grey "C" circles in one list. Line 3 does the work (U19).

### S7. Name on the wedding card (Tony). Pass

| Step | Sees | Taps | On track? |
|---|---|---|---|
| B1 | "Try a name, a full name, ..." | Types "ann mary jose" | Yes |
| B6 | "1 person matches ann mary jose." Header FULL NAME. Annu / You call her Annu Chechi / Your cousin. Achachan's daughter / **Full name: Ann Mary Jose** in bold | None | Yes |

- **One search. The reason for the match is on the card, in bold, under a header that names the field.** No doubt, no second tap.

### S8. Grandmother adds a great-grandchild (Mariakutty). Pass with friction

Walked on the D flow (Tony adding Chikku to Annu), as the scenario says.

| Step | Sees | Reads or decides | Taps | On track? |
|---|---|---|---|---|
| Parent's view (A5, C1, E1 as examples) | Add button is the last item. On A5 it is off screen [below fold] | Nothing at the top says adding is possible | Scroll, Add (1) | Unsure until found |
| D1 | "Add to Annu Chechi's family. Who are you adding? Choose one." Son, Daughter, Brother, Sister. No icons | Four plain choices. The footnote explains what is missing | Son (2) | Yes |
| D2 | Add photo, **Name the family uses (needed)**, Full name, How old is he?, "He is with us. Change", "You will call him Chikku. Change" | One needed field. "A rough age is fine. For a new baby, type 0." The alive question is now a sentence | Types the name | Yes |
| D3 (only if a name matches) | "Already in the family? We found one person with this name." Card: Chikku / Kuttan's son, age 2. "**No, add Chikku as a new person**" (filled), "Yes, open Kuttan's son Chikku" (outlined), "If it is the same boy, we open him and add nothing." | Each button says what it does. The safe answer is the filled one | No (3) | Yes |
| D2 again | Save | | Save (4) | Yes |
| D5 | "Added Chikku to Annu Chechi's family." Card with NEW | Nothing | None | Yes |

- **3 screens, 1 field, recoverable (D4), no duplicate.**
- **Friction:**
  - The Add button is still last on the view (U11, deferred by the audit, test T4).
  - D2 still shows six groups on one page. Only one is needed and it says so.
  - The duplicate box still pushes the form down and Save disappears until she answers. It is clear now, but it is still an interruption.
  - "We open him" is odd English. "We show him and add nothing" is plainer.
- **Frame order:** D2 shows the finished form with Save as tap 2. D3 then shows the duplicate question with Full name empty as tap 3. The question fires when she leaves the name field, so D3 comes before D2's Save (N6).

### S9. Fix a wrong age (Tony). Pass

| Step | Sees | Reads or decides | Taps | On track? |
|---|---|---|---|---|
| Chikku's view | "View or edit details" | The label now promises editing | View or edit details (1) | Yes |
| D6 | Names, How you are related, then Dates just below the first screen [below fold] | One scroll. EDIT is small but where expected | EDIT (2) | Yes |
| D7 | "How old is Chikku?" The sheet is already on **Date of birth**. Day, Month (1 to 12), Year. Echo line "**14 August 2021**" | Types 14, 8, 2021. The echo proves the month | Save (3) | Yes |
| D10 | "Saved. Chikku's birthday is 14 August 2021." Row reads "5 years old. Born 14 August 2021" | Nothing | None | Yes |

- **3 taps plus typing. He never sees a full form. The ending is drawn.**
- **Remaining cost:** reaching Chikku is still 4 taps from Home by the family route (7 in all), and a tap on a five-year-old still opens "Chikku's family" first. Search is the quick way in, and B5 shows the two Chikkus apart.

### S10. Where am I, how do I get back (Mariakutty). Pass with friction

She is on A5, three people deep.

| What she can see | What it says to her | Will she use it? |
|---|---|---|
| "< Back" | Go back one | Yes. Three presses |
| House icon and "**My family**", underlined, first in the trail | The same words as the Home title and the tab. An icon with a word | Likely. This is the fix, and it is a clear one |
| "2 more", underlined | Words, not dots. Opens "How you got here" | Possibly |
| "My family" tab, filled black | Still lit on every screen | Maybe |

- **A 1-tap, visible, labelled control now exists and looks like a control.** The target is met on the normal-size render.
- **Why it is still friction:**
  - [not drawn] No re-centred view is drawn at her text size. The trail must stay on one line (P6). The large-text style sheet sets the trail to 20 px while card text doubles, so the control she needs is the smallest text on her screen (N3).
  - A8 "How you got here" starts with "Me / Tony", not "My family". Two names for the same place (N7).
  - The D8 bet is still a bet. Test T2 decides.

### S11. Married-in relative's own family (Tony). Pass

| Step | Sees | Reads or decides | Taps | On track? |
|---|---|---|---|---|
| A2 | Lissy / You call her **Valiyamma** / Achachan's wife | | Lissy (1) | Yes |
| C1 | Trail "My family > Valiyamma" (real history now). Tag "Married in, from the Chiramel family". Husband, two children. "Her birth family (Chiramel), 2 people, Show" is just below the first screen | One short scroll. No unrelated strip in the way | Show (2) | Yes |
| C2 | Ouseph / Valiyamma's father / In memory. **Shaju / Valiyamma's brother** | Confirmed in the words he was told | Shaju (3) | Yes |
| C3 | Tag "From the Chiramel family". His parents, his sister Lissy with "Her family: husband, 2 children". "No more family has been added here." | Nothing | None | Yes |

- **2 taps from Valiyamma's view, one scroll fewer than before.** Chiramel is named in the tag, the section header and the full name.
- **Small note:** tag wording differs for the same situation. Lissy and Bibin read "Married in, from the ... family". Mini (C4), who also married in, reads "From the Vadakkel family", the wording C3 uses for a blood member of another family (N9).

### S12. Unknown person (Ponnu). Pass

| Step | Sees | Reads or decides | Taps | On track? |
|---|---|---|---|---|
| A1 | Dashed circle, "Name not added", You call her **Ammachi**. No link inside the card | One target. The third line is at the fold | The card (1) | Yes |
| E1 | "Name not added / Ammachi / Dad's mother / In memory" and one filled button, "**Add her name**" | It is the only filled button | Add her name (2) | Yes |
| Name sheet | "What is her name? Name the family uses. Save." | Drawn on the kit sheet only [not drawn as a screen] | Type, Save (3) | By pattern |
| E4 | "Saved. Her name is Rosamma." The block now reads Rosamma, with Add photo | Nothing | None | Yes |

- **No confusion. 1 tap to the button. The ending is drawn.**
- **Gap:** the sheet between E1 and E4 is not one of the 38 screens. A test participant cannot be walked through it (U20, partly).

## 4. Status of U1 to U22

| ID | Was | Status now | Evidence |
|---|---|---|---|
| U1 | Critical | **Resolved** (layout). Words wait on TQ2 | A10 gives Bibin a Home with "Annu's family" second and his own family last. A11 shows a view from his side. A9 gives Mariakutty a Home. See N1 for the "You call" words |
| U2 | Critical | **Partly resolved.** Now major | Viewer name and avatar on A1, A9, A10, E3. F1 "Who is using the app?" is clear. A9 confirms "Now showing Mariakutty's family." But the control is a bare underlined name ("Tony") with no words saying what it is. The line that explains it, "Using the app as Tony. Change", is at the foot of Home. Nothing asks "who is using?" when a shared phone opens. F1 is not drawn at her text size |
| U3 | Major | **Resolved** | Hint line on A3, A4, C1, C2, C3, C4, E1, E4, A11. Annu and Appu now differ on A4. See N5 |
| U4 | Major | **Partly resolved** | Home headings are plain ("Dad's side"). For Bibin, titles and rows use called names (A10, A11). "What Annu calls him" is on the kit sheet only, and once on A11 by inconsistency |
| U5 | Major | **Resolved** | Section 2 above |
| U6 | Major | **Resolved** | "See Achachan's family, 7 people" (A2). The count checks out on A4: Josekutty, Lissy, Annu, Appu, plus "husband, 2 sons" |
| U7 | Major | **Resolved** | B5 and B6. "Full name:" on every row that has one; bold under FULL NAME when it matched. B1's hint says full names work |
| U8 | Major | **Partly resolved** | House icon with "My family" as first crumb; "2 more" in words (A5, A6, C5). The tab is still always lit. Not drawn at large text. T2 pending |
| U9 | Major | **Partly resolved** | "View or edit details"; "Add photo" under an empty avatar. A child's own view is still a detour. The avatar's own tap goes somewhere different from the link under it (N4) |
| U10 | Major | **Resolved** | D10 (date), D11 (photo), E4 (name). All three show a saved line and the changed value |
| U11 | Major | **Open, by decision** | Add is last on A5, C1, C4, E1, A11. The audit deferred it to test T4. The pinned block is drawn on A11 only (N2) |
| U12 | Major | **Resolved** | D3: each button names its result; the safe one is filled; one line explains "Yes". Copy nit: "we open him" |
| U13 | Major | **Partly resolved** | Empty box gone; "Next, in 5 weeks" first (E3). Still no large-text render, and the "next" label is in the smallest style (N8) |
| U14 | Major | **Open** (Tony's call, TQ1) | All screens are in English letters |
| U15 | Minor | **Resolved** | D2, D4: "For a new baby, type 0." and "He is with us. Change" |
| U16 | Minor | **Resolved** | D7 opens on Date of birth; "Month (1 to 12)"; echo line "14 August 2021" |
| U17 | Minor | **Resolved** | C1 reads "My family > Valiyamma" when reached from Home |
| U18 | Minor | **Partly resolved** | Suggestion rows on the kit sheet only. No screen. B1's hint is better |
| U19 | Minor | **Partly resolved** | B5 tells two Chikkus apart by line 3. A4 still has two grey "A" circles; B5 has three grey "C" |
| U20 | Minor | **Partly resolved** | Placeholder card is one target (A1, A3). E4 drawn. The name sheet is on the kit sheet only |
| U21 | Minor | **Partly resolved** (as decided) | Button relabelled. Title, trail and block still repeat the word |
| U22 | Minor | **Open** (spec text only) | No launch, sign-in, loading or offline screen |

**Count.** Resolved 10. Partly resolved 9. Open 3 (U11 and U14 are major; U22 is minor).

## 5. New issues introduced by the fixes

| ID | Severity | Issue | Screens | Evidence | Suggested fix (recognised pattern) |
|---|---|---|---|---|---|
| N1 | **Major** | **A married-in viewer is told to call elders by their first name, and one card breaks the rule.** The "You call" line falls back to the called name while TQ2 is open | A9, A10, A11, kit sections 2 and 5 | A10: Josekutty / "You call him **Josekutty**" / Annu's father. A11: "You call him **Joymon**" for his wife's late uncle. A9: "You call him **Varkeychan**" / Your husband. The kit's own rule is "never guess a family word". On A11 one card (the placeholder) says "**Annu calls her** Ammachi" instead | Do not state what is not known. Where the viewer has no confirmed word, show "**Annu calls him Achachan**" on that line (the form A11 already uses once). This is the Google Contacts rule of showing a labelled fact rather than a guessed one, and it answers S4's "what does Annu call them" with no tap. Apply it to every card on A10 and A11. For a spouse or child, the called name is fine |
| N2 | **Major** | **Scrolled state is drawn three different ways, and the pinned line adds a third bar that repeats the name** | A11, C2, D5, D10 | A11: black pinned line "Josekutty, Annu's father" under the title "Josekutty's family" and the trail "My family > Josekutty". C2 and D10: no pinned line. D5: half the block, showing only the button. On A11 the fixed bars (status, title, trail, pinned line, tabs) take about 31% of the screen at normal size | Material 3 collapsing top app bar: one rule for all scrolled views. The title bar already carries the name, so on scroll drop the block entirely and keep title and trail. If the "You call" word must stay visible, put it in the title bar ("Achachan's family") and do not add a row. Redraw C2, D5 and A11 to the same rule |
| N3 | **Major** | **Mariakutty's path is not drawn at her text size, and the one large-text screen does not enlarge the controls** | A9 only. Missing: a re-centred view, E3, F1, D2, D7 | A9 doubles card text but the large-text style sets the trail, Back, viewer name and tab labels to 20 px. On a real phone at 200% these grow too, or else stay the smallest text on her screen. S3, S5, S8 and S10 all run on screens not drawn for her. The trail "never wraps" (P6) and clips at the edge, so at true 200% the current name can be cut | Draw four more screens at 200% before the elder test: A5 (trail and way home), E3, F1 and D2. Decide the trail rule at large text: collapse to the home crumb plus current name on two lines, as iOS large-title bars do. State in the kit whether chrome scales with system text size |
| N4 | Minor | **Two touching targets with different results: the avatar opens Details, "Add photo" under it opens the photo sheet** | Every centre block without a photo (A3 to A6, C1 to C5, E4) | P7 makes the avatar and name open Details. The link sits about 10 px below the circle. An elder aiming at the circle to add a photo lands on a long Details page | WhatsApp and Google Contacts: an empty avatar is the add-photo control, with a camera badge on it. Make the empty circle and the words one target that opens the photo sheet. Keep the name and the button as the routes to Details |
| N5 | Minor | **The hint line is on every card in sibling lists, and some cards are now five lines** | E1, E4 (4 of 4 cards), A11 (3 of 3), C4 | The audit forecast "about one card in three". On E1 every child of Ammachi carries a hint. Joymon's card on A11 reads: name, You call, relationship, In memory tag, hint. On E1 the hint for Tony's own father counts Tony ("wife, 2 children") | Keep the line (T1 tests it). Cap the card at four lines by moving "In memory" beside the name, as Material list items cap at three lines of supporting text. Check with elders that a full column of hints still reads as help, not noise |
| N6 | Minor | **Add flow frames are in the wrong order** | D2, D3 | D2 shows the finished form and Save as tap 2. D3 shows the duplicate question as tap 3 with Full name empty. The question fires on leaving the name field, before Save | Renumber: D3 before D2, or fill D3's backdrop to match. A moderated test will otherwise show the question after Save |
| N7 | Minor | **"How you got here" names Home differently and reverses the card's line order** | A8 | First row is "Me / Tony". The trail and tab say "My family". Rows lead with the family word ("Appachan") and put the name second ("Ittoop. Dad's father"); cards do the opposite | First row: house icon, "My family", "Home". Other rows in card order: name, then word |
| N8 | Minor | **"Next, in 5 weeks" is the smallest text on Dates** | E3 | It uses the small-capitals month-header style. The scenario's target is "no reading of fine print" | Google Calendar schedule view: put the relative label on the row itself, in body size: "**12 January**, in 5 weeks". Or set the header in sentence case at body size |
| N9 | Minor | **Tag wording is not consistent for married-in people** | C4 against C1, C5; C3 | Lissy and Bibin: "Married in, from the ... family". Mini (also married in): "From the Vadakkel family", the same wording as Shaju, who did not marry in | One rule: "Married in, from the X family" for anyone who married into the viewer's family; "From the X family" only for members of another family |
| N10 | Minor | **Photo sheet leads with the camera for a person in memory** | D8 | "Take photo: Use the camera now" is first for Joymon, who has died | When the person is in memory, list "Choose from gallery" first. Same two rows, same copy |

**No new critical issue.** No fix reintroduced a second card layout or a sideways scan.

## 6. Cognitive-load hotspots that remain

1. **The first screen of a shared phone.** Nothing but a small underlined name says whose family this is (U2). Every "You call" line depends on it.
2. **A married-in viewer's cards.** Readable now, but the bold word on each card is a first name presented as what to call an elder (N1).
3. **A scrolled view.** Up to five fixed bars, three of them repeating one name, and no single rule (N2).
4. **Anything at 200%.** Drawn once (N3).
5. **Finding Add.** Still the last item (U11).

## 7. What works now (do not break it)

- **One card, one tap rule, no strips.** A3, A4 and A5 answer the wedding question in 3 taps with no scroll.
- **The hint line on A4.** It gives the scent for the next tap without a second layout.
- **"See Achachan's family, 7 people."** A count that can be checked on arrival.
- **The home crumb.** A house icon with the words "My family", the same words as the title and the tab.
- **Search rows with "Full name:".** S7 went from fail to pass on one bold line.
- **Saved lines that stay.** D5, D10, D11, E4 and A9 all prove the change.
- **D3's buttons.** Each says what it does, and the safe one is filled.
- **Bibin's Home.** His wife's family second, his own last, an honest empty state.
- **F1's sheet copy.** "The app shows the family from this person's side."

## 8. Verdict

**FS-15 acceptance is met: 0 fail, and no scenario is below the audit's expected result.**

| Audience | Ready? | Condition |
|---|---|---|
| **Tony's review** | **Yes** | Show him N1 and U2 as open decisions, alongside TQ1 and TQ2. The priority scenario S1 passes cleanly and his ruling on strips is fully carried out |
| **Elder test** | **Not yet** | Four things first, all small |

**Before the elder test:**

1. **N1.** Replace the guessed "You call" word for in-laws with "Annu calls him ..." (or settle TQ2). Do not put a first name in front of an elder as the word to use.
2. **N3.** Draw A5, E3, F1 and D2 at 200%, with controls scaled, and fix the trail rule at large text. Tests T2 and T4 cannot be judged without them.
3. **U2.** Give the viewer control words ("Using as Tony. Change") or show F1 when a shared phone opens. Otherwise the facilitator must set the viewer by hand and the test cannot check it.
4. **N2.** Pick one scrolled state and redraw A11, C2 and D5 to match.

TQ1 (Malayalam script) is Tony's decision and the audit already places it before the elder test. The minors (N4 to N10) can ride with the next pass; N4 and N8 are the two most likely to show up with elders.

## Fix round 3 (FS-16, FS-17, FS-18), 6 Dec 2026

| Issue | Fix | Screens |
|---|---|---|
| N1 | In-law cards say "Annu calls him X". Annu's words (Appa, Amma, Appachan, Kochachan, Ammayi) are inferred from relationship and need an elder's sign-off (TQ2) | A10, A11, kit |
| U2 | Worded viewer control "Using as Tony · Change"; F1 opens on a shared phone | A1, A2, A10, E3, F1, A9, G2, G3 |
| N2 | One collapsing-bar rule; pinned line removed | A11, D5 |
| N3 | Chrome scales at 200%, two-line trail, new G1 to G4, A9 updated | A9, G1, G2, G3, G4 |
| N4 | Camera badge; avatar and words are one target | kit; many screens |
| N8 | "12 January, in 5 weeks" on the row | E3, G2 |
| N10 | Gallery first for a person in memory | D8 |

Status: fixed, pending spot re-walk.

## Spot re-walk after fix round 3

Independent re-walk of S2, S3, S4 and S10, plus G4 against S8, on the rendered screens only. 6 Dec 2026.

### Results

| Scenario | Persona | Screens | Target | Result | Note |
|---|---|---|---|---|---|
| S2 What do I call him? | Ponnu | A1, A2, B1 to B3 | On the first card, 0 extra taps | **Pass** | A2: "Josekutty / You call him **Achachan** / Dad's eldest brother". B1 repeats it under Recent |
| S3 Ormma coming up | Mariakutty, 200% | E3, G2 | 1 tap from Home, no fine print | **Pass** | G2: "Next", then "12 January / in 5 weeks / Ormma: Joymon", all at body size or larger |
| S4 Son-in-law learns the family | Bibin | A10, A11 | Never lost; labels need no Malayalam | **Pass** | Every in-law card pairs "Annu calls him Kochachan" with "Annu's father's younger brother" |
| S10 Get back home | Mariakutty, 200% | A9, G1, A8, G3 | 1 tap, visible labelled control | **Pass with friction** | G1: house icon and "My family" on its own line, 1 tap. Friction is in the props, below |
| S8 form only | Mariakutty, 200% | G4 | 3 screens, 1 field typed | **Pass** after the fix below | Was 2 fields typed on the drawn frame |

### Issue status

| ID | Status | Evidence on screen |
|---|---|---|
| N1 | **Resolved** | A10, A11: "Annu calls him Appa / Kochachan", "Annu calls her Amma / Ammayi". No first name is offered as the word for an elder. The words still need an elder's sign-off (TQ2) |
| N2 | **Resolved** | A11 and D5 scrolled: title and trail only, no pinned line |
| N3 | **Resolved** | A9, G1 to G4: Back, trail, viewer line, tabs and buttons all scale. Trail is two lines and nothing clips. D7 is still not drawn at 200% (minor) |
| N4 | **Resolved** | Camera badge on the empty avatar with "Add photo" under it (G1, A8, D8) |
| N8 | **Resolved** | E3: "12 January, in 5 weeks" on the row. G2: "in 5 weeks" on its own line at body size |
| N10 | **Resolved** | D8: "Choose from gallery" is first for Joymon |
| U2 | **Resolved** | "Using as Tony · Change" under the title on A1, A2, A10, E3; "Using as Mariakutty / Change" on A9, G2. F1 and G3 say "This phone is shared. Tap your name." |

### Issues found

| ID | Severity | Issue | Screens | Suggested fix |
|---|---|---|---|---|
| R1 | **Major, fixed** | The 200% add form showed a second typed field ("0 years old") and a girl "Ammu", against S8's baby boy and "1 field typed" | G4 | See fixes |
| R2 | Minor | G1 is drawn from Tony's side ("You call her Annu Chechi", "Dad's eldest brother"), but Mariakutty walks it. A9, G2 and G3 are from her side | G1 | Redraw G1 as a view in her line (Tony or Unni), or have the facilitator say whose phone it is |
| R3 | Minor | At 200% the first screenful of a person view is all title, trail and name block. No relative shows without a scroll | G1 | Collapse the name block to name and "You call" at large text, as large-title bars do |
| R4 | Minor | The hint "For a new baby, type 0" still invites a second typed field for a newborn | G4, D2, D4 | "You can leave this empty", or offer "New baby" as a tap |
| R5 | Minor | In the empty age field, "years old" is full-size black and reads as a typed value | G4 | Set the unit as placeholder weight when the field is empty |
| R6 | Minor | G3's heading is smaller than the body text below it and runs into it | G3 | Give the heading a rule or space below; keep "This phone is shared." as the lead |
| R7 | Minor | "Mini's father-in-law" names Ittoop through a third person | G2 | Accept, or use "Joymon's father" |
| N5 | Minor, open | Joymon's card on A11 is five lines | A11 | As before |
| N7 | Minor, open | A8 first row is "Me / Tony", not "My family"; rows lead with the family word | A8 | As before |
| U19 | Minor, open | Two grey "M" circles on F1 and G3 | F1, G3 | Real photos remove it |

No critical issue. No sideways scan on any screen walked.

### Fix made

| Issue | Fix | Screen |
|---|---|---|
| R1 | G4 now matches S8: title "Unni's son", one typed field ("Kannan", a placeholder name not in the data table), age left empty, "He is with us", "You will call him Kannan". Caption updated. Kit untouched. Grayscale check: 43 screens, 0 with colour | G4 |

### Verdict

**Ready for the elder test**, once TQ1 and TQ2 are settled; R2 is the one prop worth redrawing first, since Mariakutty will read G1 from Tony's side.
