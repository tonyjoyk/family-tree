---
title: "Usability walkthrough: Round 2 wireframes"
status: complete
created: "2026-12-06"
method: scenario-based cognitive walkthrough (usability-scenarios.md, 12 scenarios, 4 personas)
inputs:
  - usability-scenarios.md
  - design/wireframes/round2/png/raw (30 screens and the kit sheet)
  - kickoff-meeting.md and design-review-round2.md (read only after walking)
---

# Usability walkthrough: Round 2 wireframes

## How to read this

- Each scenario was walked twice: **(a)** on the screens as drawn, with household strips; **(b)** assuming every strip is gone and each card simply opens that person's view.
- **Taps** are counted inside the app, starting on Home. Scrolls and typing are listed separately, because for Mariakutty a scroll at 200% text costs more than a tap.
- The raw PNGs still carry numbered dashed tap markers. I ignored them, as a real user never sees them.
- **Every screen is drawn for Tony as the viewer** ("Me" is Tony, "You call him Appa"). Eight of the twelve scenarios belong to other personas. I walked those on Tony's screens by analogy and say so where it matters. This is itself the largest gap (U1).
- Results: **pass**, **pass with friction**, or **fail**, against the scenario's own target. "Not drawn" means a step needs a screen that does not exist.
- This does not repeat the visual review (design-review-round2.md). Where a finding overlaps, I cite the review's issue number.

## 1. Summary

| # | Scenario | Persona | Target | With strips | Without strips | Taps with | Taps without | Top issue |
|---|---|---|---|---|---|---|---|---|
| S1 | Wedding question: cousin's son | Tony | 4 taps on his route, 2 by the shortest, never lost | Pass with friction | **Pass** | 2 taps + 1 scroll to the name; 3 taps to "elder son". Shortest: 1 tap + long Home scroll | 3 taps, no scroll. Shortest: 2 taps | On A4 the answer sits in a strip below the fold and says "son, age 8", not "elder son" |
| S2 | "What do I call him?" | Ponnu | On the first card found, 0 extra taps | Pass with friction | Pass with friction | 0 taps + long scroll, or 1 tap + typed phrase | Same; Home is shorter | Home's household headings use the word she is looking for; no result screen for a one-step phrase |
| S3 | Ormma coming up | Mariakutty | 1 tap from Home, no fine print | Pass with friction | Pass with friction | 1 | 1 | The first thing on Dates is an empty "No more dates this month" box; nothing says "next"; no 200% render |
| S4 | Son-in-law learns the family | Bibin | Browse freely, never lost, labels understood | **Fail** | **Fail** | Not walkable (about 2 taps + 2 scrolls by analogy) | Same taps, 1 scroll shorter | No Home for a married-in viewer; "what Annu calls them" is not offered anywhere; titles and crumbs are untranslated kinship words |
| S5 | Grandmother adds a photo | Mariakutty | 3 steps, no typing, nothing hidden | Pass with friction (ending not drawn) | Same | 4 taps to the photo sheet's choice, then the phone's camera | 4 | Details is two taps deep behind "View details"; no screen shows the saved photo |
| S6 | Nickname search | Ponnu | One search, first result | Pass with friction (by pattern; screen not drawn) | Same | 1 tap + 6 letters | Same | No "chinnu" result screen; unclear whether the card shows Chinnu or Riya |
| S7 | Name on the wedding card | Tony | One search; result shows the matched legal name | **Fail** | **Fail** | 1 tap + typing, then 1 more tap to confirm | Same | The result card as drawn never shows a full name; the "matched" line exists only on the kit sheet |
| S8 | Grandmother adds a great-grandchild | Mariakutty | 3 screens, 1 field typed, recoverable, no duplicate | Pass with friction | Pass with friction | From Annu's view: long scroll + 4 taps + 1 field | Same taps, shorter scroll | The Add button is the last thing on a long view; "Yes, this is him" does not say what it will do |
| S9 | Fix a wrong age | Tony | Details, EDIT, one-fact sheet, Save: 3 taps + typing | Pass with friction | Pass with friction | From Home: 7 (4 to reach Details, then EDIT, Date of birth, Save) | From Home: 8 | No screen shows the saved value; the sheet opens on Age so there is an extra tap; a child's "family" view is a detour |
| S10 | Where am I, how do I get back | Mariakutty | 1 tap, visible labelled control | Pass with friction | Pass with friction | 1 if she trusts the lit "My family" tab; 3 with Back | Same | The home control looks like a status light, not a button; "Me" is two small letters |
| S11 | Married-in relative's own family | Tony | Within 3 taps of Valiyamma; never mistaken for Kokkad | Pass | Pass | 2 from Valiyamma (3 from Home) + 2 scrolls | Same taps, 1 scroll | Birth family is collapsed below the fold, under a strip that has nothing to do with the question |
| S12 | Unknown person | Ponnu | No confusion; 1 tap to "Add her name" | Pass with friction | Pass with friction | 2 from Home, 1 from Appachan's view | Same | The name-entry step is not drawn; on Home the "Add her name" link is cut off |

**Totals.** With strips: 1 pass, 9 pass with friction, 2 fail. Without strips: 2 pass, 8 pass with friction, 2 fail. Removing the strips never makes a scenario worse in outcome. It costs one tap in S9 and on S1's shortest route, and it saves a scroll in S1, S4, S8 and S11.

## 2. Scenario walkthroughs

Tags: [memory] [ambiguous label] [competing groups] [horizontal scan] [unfamiliar word] [no confirmation] [too many choices] [icon without word] [below fold] [not drawn].

### S1. The wedding question (Tony, noisy hall, one hand)

**(a) As drawn**

| Step | Wants | Sees first | Must read, remember or decide | Taps | On track? |
|---|---|---|---|---|---|
| 0. Unlock, open the app | Home | Not drawn: no launch, sign-in or loading state | Nothing | App icon | Assumed |
| 1. A1 Home | Appachan | "My family", search box, three household cards, then "Grandparents" with Ittoop / **Appachan** at the bottom edge | Holds his route in his head: Appachan, Achachan, Annu Chechi, her son [memory]. The headline is "Ittoop"; his word is on line 2 | Appachan card (tap 1) | Yes. The card is fully visible without scrolling |
| 2. A3 Appachan's family | Achachan | Black block: Ittoop, You call him Appachan. Then the "View details" button, the loudest thing on screen | "Appachan" appears three times (title, crumb, card). Skips "His wife". Finds Josekutty / **Achachan** at the bottom edge. Three grey circles peek below, under "Achachan's family": are these more of Appachan's children? [competing groups] | Josekutty card (tap 2) | Yes. Title reads "Achachan's family" |
| 3. A4 on arrival | Annu Chechi | The black block and "His wife: Lissy" fill the screen. No children visible [below fold] | Decide to scroll | Scroll | Unsure for a second: nothing says there is more |
| 4. A4 scrolled | Her son | Annu / **Annu Chechi** / Your cousin, then a boxed row: Bibin, **Kunjoottan** "son, age 8", Chikku "son, age 5" | Scans left to right across three mini cards [horizontal scan]. Compares 8 with 5 to work out which is the elder [memory]. The mini cards use a different layout from every other card: centred, no "You call him", and Bibin has three lines while the boys have two [competing groups] | None needed | Mostly. He has the name. "Elder son" is his own deduction |
| 5. A5 (optional) | Certainty | Kunjoottan / You call him Kunjoottan / **Annu Chechi's elder son, age 8** | Nothing | Annu card (tap 3) | Yes, fully |

- **Result (a): pass with friction.** Name after 2 taps and 1 scroll. Explicit "elder son" after 3 taps. Under 30 seconds.
- **Shortest route (a):** Home scrolled to Dad's side (A2), tap "Annu" in the Children strip, land on A5. That is 1 tap, but after scrolling past seven full cards. On A2 the two mini cards both show a grey "A" (Annu, Appu), so he must read the names [horizontal scan].
- **Strip load met:** A3 (peeking circles), A4 (the answer is inside it), A2 (shortcut).

**(b) Strips gone**

| Step | Sees | Taps | On track? |
|---|---|---|---|
| A1 | As before | Appachan (1) | Yes |
| A3 | "His children" is now a plain list. Josekutty sits at the fold with no stray circles under him | Josekutty (2) | Yes |
| A4 | Black block, Lissy, then "His children": Annu and Appu as full cards. By the same measurements as A5, both fit without scrolling | Annu (3) | Yes |
| A5 | Kunjoottan, "Annu Chechi's elder son, age 8", on screen without scrolling | None | Yes |

- **Result (b): pass.** 3 taps, no scroll, every screen in one layout. One tap better than Tony's own 4-tap target.
- **Shortest route (b):** 2 taps. Either Home, scroll, Josekutty, Annu; or Search, type "annu", tap the result. Still inside the 2-tap target, but the 1-tap Home shortcut is gone.
- **New gap:** on A4 nothing on Annu's card says she has a husband and sons. Tony knows she does. A cousin he knows less well would be a guess (U3).

### S2. "What do I call him?" (Ponnu, fast, impatient)

She knows: "Dad's eldest brother". She does not know: his name, or the word.

| Step | Wants | Sees first | Must read, remember or decide | Taps | On track? |
|---|---|---|---|---|---|
| 1. A1 Home | An old man who is Dad's eldest brother | Search box, "My household", "Grandparents" | Two routes: scroll or search. She has no name to type [too many choices, mild] | Scrolls | Not yet |
| 2a. A2 Home, Dad's side | The right household | Headings "Achachan's family", "Ammayi's family" | The headings are made of the very word she is missing, so they cannot guide her [unfamiliar word]. She must read each card's third line until she hits "Dad's eldest brother" | None | Yes: "You call him **Achachan**" is on the card |
| 2b. Or B1 Search | Type what she knows | Hint: "a phrase like **dad's sister**" | Types "dad's eldest brother": 20 characters with an apostrophe. Will "dads big brother" work? Unknown [not drawn] | Search box (1), typing | By the B3 pattern, yes |

- **Result: pass with friction**, both versions. The answer is on the first card she finds, with 0 extra taps.
- **Friction:** a long scroll with no landmark she can use, or a long phrase to type. The B3 result for a one-step phrase is not drawn. "Speak" is no help in a noisy room.
- **Strip load (a):** on A2 the household she needs carries a "Children" strip she does not care about, plus "See all (7)". It adds about a third to the card's height.
- **(b):** Home is shorter and each household card is two rows. Same taps. No new gap for this task.
- **Not drawn:** Home as Ponnu sees it. Her own father is Kochachan, so her "My household" and "Dad's side" differ from Tony's.

### S3. Ormma coming up (Mariakutty, 200% text)

| Step | Wants | Sees first | Must read, remember or decide | Taps | On track? |
|---|---|---|---|---|---|
| 1. Home | The ormma day | Three words at the bottom: My family, Search, Dates | "Dates" is an English word. Nothing says "Ormma" or shows a candle or a cross. She has to guess that remembrance days live under a calendar [ambiguous label] | Dates (1) | Unsure until the screen opens |
| 2. E3 Dates | The next one | "Coming up, from today, 6 December." then DECEMBER, then a dashed box: "No more dates this month." | The first content she reads is a box saying there is nothing [competing groups]. Then small capitals "JANUARY". Then **12 January / Ormma: Joymon (Appa)** | None | Yes, once she reaches it |

- **Result: pass with friction**, both versions. 1 tap. No strips on this route, so (b) is identical.
- **Touchpoints:**
  - [unfamiliar word] The app is in English letters only. "Ormma" is spelt out in Latin letters. Malayalam script is deferred (kickoff open question 6). For this persona that is the largest reading cost in the product.
  - [below fold] There is no 200% render of Dates. At 200% the intro line, the December heading and the empty box will fill the first screen, and the answer will need a scroll. That breaks "no fine print".
  - [ambiguous label] Nothing marks the first entry as the next one: no "Next", no "in 5 weeks".
  - [not drawn] On a shared phone, whose family is this? The screen says "Joymon (Appa), Your father". Joymon is her son-in-law. If the phone is set to Tony, every label is wrong for her (U2).

### S4. New son-in-law learns the family (Bibin)

He wants: Annu's father's brothers and sisters, and what **Annu** calls them. He knows no Kokkad words.

| Step | Wants | Sees first | Must read, remember or decide | Taps | On track? |
|---|---|---|---|---|---|
| 1. His Home | His wife's side | **Not drawn.** Home's sections are My household, Grandparents, Dad's side, Mom's side. There is no "wife's side". His own Puthenpurakkal family is empty (C5) | Where is Annu's family? | Annu, in My household (1) | Guessing |
| 2. Annu's view (A5 by analogy) | Her father | Her husband (himself), her children. "Her parents" is below the fold (it peeks on D5) | Scroll. On his own card C5 shows "Married in, from the Puthenpurakkal family": he is labelled an outsider on his own page | Scroll, Josekutty (2) | Partly |
| 3. Josekutty's view (A4 by analogy) | His brothers and sisters | Title "Achachan's family", crumb "Me > Appachan > Achachan" | "Achachan" is Tony's word. What would Bibin's screen say? Not defined. He does not know that Achachan means father's elder brother, and to Annu this man is her father [unfamiliar word]. The brothers-and-sisters section is below the wife and children and is not drawn | Scroll | Lost |
| 4. The siblings | What Annu calls each | Cards say "You call him ..." | "You" is Bibin, not Annu. No screen, switch or line says what Annu calls anyone | None | No |

- **Result: fail**, both versions. Three things are missing, and none is about strips:
  1. A Home for a married-in viewer (U1).
  2. Any way to see a person's relatives through that person's eyes, which is what the scenario asks for (U4).
  3. A rule for titles and crumbs when the viewer has no word for the person (U4).
- **Strip load (a):** to reach Josekutty's siblings on A4 he scrolls past Annu's strip and Appu's card. If he goes up to Appachan instead (A3), each of the four children carries a strip, so the list of "Annu's aunts and uncles" is broken up by eight to twelve mini cards of their spouses and children [competing groups]. He wanted four names.
- **(b):** the siblings are a clean list of four or five cards. This is the scenario that gains most from removal, once the three gaps above are closed.

### S5. Grandmother adds a photo (Mariakutty)

| Step | Wants | Sees first | Must read, remember or decide | Taps | On track? |
|---|---|---|---|---|---|
| 1. Home | Her husband | His card in My household, with a grey circle and a letter | Nothing | His card (1) | Yes |
| 2. His family view (E-type FocusCard) | To put a photo on that circle | Big grey circle, his name, then "View details" | The circle is the obvious place to tap for a photo (as in WhatsApp and Contacts). It does nothing. "View details" does not say photo, change or add [ambiguous label]. She fears pressing the wrong thing | View details (2) | Unsure |
| 3. Details (E2) | Photo | A long page of boxes: Names, with EDIT, EDIT, EDIT, then "Photo, Not added, + ADD" | Reads four rows to find Photo. "+ ADD" and "EDIT" are the smallest text in the app (14, capitals), right-aligned, far from the label [competing groups]. "Remove this person" is on the same page | + ADD (3) | Yes |
| 4. D8 Photo sheet | Take or pick | "Take photo: Use the camera now" and "Choose from gallery: Pick a photo already on this phone" | Two choices, each explained. Good | One of them (4) | Yes |
| 5. Camera or gallery | Finish | **Not drawn**: permission prompt, shutter, "Use photo" | Unknown | 2 or more | Unknown |
| 6. Back in the app | To see his face on the card | **Not drawn** | Was it saved? [no confirmation] | None | Cannot be shown |

- **Result: pass with friction, and the ending is unproven.** No typing. From Details it is 3 steps; from Home it is 4 taps plus the phone's camera screens. "No hidden controls" is only half met: the control is visible, but it sits two levels down behind a button whose name does not mention it.
- **Strips:** not on this route. (b) is the same.
- **Data note:** the scenario lists E2, which is Joymon, Tony's father. Mariakutty's husband is Varkeychan, and C4 shows him without an "In memory" tag. The scenario or the sample data needs correcting.

### S6. Nickname search (Ponnu)

| Step | Wants | Sees first | Must read, remember or decide | Taps | On track? |
|---|---|---|---|---|---|
| 1. Home | Search | The search box at the top | Nothing | Search box (1) | Yes |
| 2. B1 | Type | Cursor in the field, hint, Recent | Nothing | Types "chinnu" | Yes |
| 3. Results | Chinnu, first | **Not drawn.** By the B2 pattern: "1 person matches chinnu", NAMES, one card, then SIMILAR NAMES | Does the card headline say Chinnu or Riya? The scenario expects "Riya Thomas", but cards lead with the called name, and no result card shows a full name. Under SIMILAR NAMES she would likely see two different boys called Chikku (A5 and D3), told apart only by the third line | None | By pattern, yes |

- **Result: pass with friction, by pattern only.** The screen that proves it does not exist. Halfway through typing ("chi") the list would show both Chikkus and Chinnu, all with grey letter avatars.
- **Strips:** none in Search. (b) is the same.

### S7. Name on the wedding card (Tony)

| Step | Wants | Sees first | Must read, remember or decide | Taps | On track? |
|---|---|---|---|---|---|
| 1. Home | Search | Search box | Nothing | Search box (1) | Yes |
| 2. B1 | Type the printed name | Hint mentions a name, a word like Ammayi, or a phrase. It does not say full names work | Types "ann mary jose" | Typing | Unsure |
| 3. Results | Proof that this is the Ann Mary Jose on the card | **Not drawn.** By the B2 pattern the card would read: Annu / You call her Annu Chechi / Your cousin. Achachan's daughter | Nothing on that card contains "Ann Mary Jose". He typed one name and got another, with no reason given [no confirmation] | Annu card (2) to check | No |
| 4. A5 | Confirmation | "Full name: Ann Mary Jose" on the black block | Now he knows | None | Yes, one tap late |

- **Result: fail** against "the result shows the matched legal name". The rule exists only as a line on the kit sheet (review issue 19). Until a result card carries "Full name: Ann Mary Jose", this needs a second tap and a moment of doubt.
- **Strips:** none. (b) is the same.

### S8. Grandmother adds a great-grandchild (Mariakutty)

| Step | Wants | Sees first | Must read, remember or decide | Taps | On track? |
|---|---|---|---|---|---|
| 0. Reach Annu | Annu's family | Annu is on Tony's father's side. Mariakutty is his mother's mother. Annu is not in her Home at all | She must search, which is a second typed field, or use Tony's phone | Search, type, tap | Scenario gap |
| 1. A5 Annu Chechi's family | A way to add | Black block, "View details", husband, two sons. No add control on screen [below fold] | Scroll past her children, her parents and her brother (with his strip) to the very end, where "Add to Annu Chechi's family" sits. At 200% that is four or five screens. Nothing at the top says adding is possible | Scroll, then Add (1) | Unsure until she finds it |
| 2. D1 sheet | Say it is a son | "Who are you adding? Choose one." Son, Daughter, Brother, Sister | Four clear choices. The four icons are identical and carry no meaning. The footnote about husband, father and mother is three lines she will read slowly | Son (2) | Yes: title becomes "Annu Chechi's son" |
| 3. D2 form | Type the name | Add photo, Called name (needed), Full name, How old is he?, Is he with us?, You will call him | Six things on one page. Only one is needed, and "(needed)" against "(if you know it)" does tell her. "Called name" is not a phrase she uses [unfamiliar word]. "How old is he? ... years old" cannot describe a newborn. "Is he with us? Alive / In memory" is a hard question to put to a great-grandmother about a new baby | Types the name | Yes |
| 4. D3 duplicate check | To carry on | A box jumps in under the name: "Already in the family? ... Chikku, Kuttan's son, age 2", with two equal buttons | An interruption while typing. She must decide, and "Yes, this is him" does not say what it will do. Will it move Kuttan's boy into Annu's family? [no confirmation]. Save has gone, so she cannot ignore the question | No, add a new person (3) | Nervous |
| 5. Form again | Finish | Save | Whether the keyboard hides Save is not drawn | Save (4) | Yes |
| 6. D5 | Proof | A ticked box: "Added Chikku to Annu Chechi's family." and his card with **NEW** | Nothing | None | Yes. This is the best confirmation in the set |

- **Result: pass with friction.** 3 screens, 1 field, a recoverable error (D4 is clear and polite), and a duplicate check. The friction is finding the Add button and answering the duplicate question.
- **Strip load (a):** the scroll to the Add button passes her brother's strip. On other people's views it passes more.
- **(b):** the same 4 taps, with a shorter scroll. The button is still last on the page.

### S9. Fix a wrong age (Tony)

| Step | Wants | Sees first | Must read, remember or decide | Taps | On track? |
|---|---|---|---|---|---|
| 1 to 3. Reach Chikku | Chikku | (a) Appachan, Achachan, scroll, then Chikku's mini card in the strip. (b) Appachan, Achachan, Annu, then Chikku's full card. Or search "chikku", which returns two boys | Remember the route [memory] | (a) 3 taps. (b) 4 taps | Yes |
| 4. Chikku's family (A6 type) | His age | Black block, "View details", then his parents and brother | He wanted the boy's facts. He got a five-year-old's "family", which is the screen he just left, turned round. A detour | View details | Yes |
| 5. D6 Details | Age | Names box (four rows), How you are related (four rows), then Dates: "Age or birthday, 5 years old, EDIT", just below the first screen | Skim two boxes. EDIT is small but in the expected place | EDIT | Yes |
| 6. D7 sheet | Enter a date of birth | "How old is Chikku? Give his age or his date of birth." Age / Date of birth | The sheet will open on Age, because that is what is stored. One extra tap to switch. Three boxes: Day, Month, Year, with the month as a number | Date of birth, type 14, 8, 2021 | Yes |
| 7. Save | Proof | **Not drawn.** What does the row say now: "5 years old", "14 August 2021", or both? | [no confirmation] | Save | Cannot be shown |

- **Result: pass with friction.** He never sees a full form, which is the main point. From Chikku's own view it is View details, EDIT, Date of birth, Save: 4 taps against a target of 3, plus typing. From Home it is 7 taps with strips and 8 without.
- **(b) cost:** one more tap to reach a child, because the strip let him jump from the grandparent's screen. Search then becomes the quick way in, and it shows two Chikkus.

### S10. Where am I, how do I get back (Mariakutty)

She is on A5, three people deep. Her text is at 200%.

| What she can see | What it says to her | Will she use it? |
|---|---|---|
| "< Back", top left | Go back one. Safe and familiar | **Yes.** Three presses. It works without guessing, but it is 3 taps, not 1 |
| "Me > ... > Achachan > Annu Chechi" | A line of small underlined words. "Me" is two letters. "..." is a box with dots [icon without word] | Unlikely. Nothing says "home". At 200% the trail takes its own row |
| "My family" tab, bottom left, filled black | "This is where I am." It is lit on every screen, so it reads as a status, not a button [ambiguous label] | Maybe. Its words do match Home's title, which helps. Pressing a thing that is already "on" is not something a cautious person tries |
| "..." opens A8 "How you got here" | A clear list ending "You are here", with "Me, Tony" at the top | Only if she dares to press the dots. The sheet itself is good |

- **Result: pass with friction.** A 1-tap, visible, labelled control exists (the My family tab), so the letter of the target is met. In practice I expect Back, Back, Back. That gets her home without guessing, which is the real success test, at three times the taps.
- **The D8 bet** (dropping the sticky "Back to me" bar) is not disproved by this walk, and not proved either. It hangs on whether an 82-year-old presses an already-lit tab. Test this first with real elders.
- **Strips:** no effect on these screens. But **(b)** makes people tap through more often, so they end up deeper more often, the trail collapses to "..." sooner, and the way home is needed more.

### S11. Married-in relative's own family (Tony)

| Step | Wants | Sees first | Must read, remember or decide | Taps | On track? |
|---|---|---|---|---|---|
| 1. Home, Dad's side (A2) | Valiyamma | Lissy / You call her **Valiyamma** / Achachan's wife | Scroll down Home first | Lissy (1) | Yes |
| 2. C1 Valiyamma's family | Her side | Black block with the tag "Married in, from the Chiramel family". Then husband, children, Annu's strip, Appu | The tag tells him another family exists. Where is it? Not on screen [below fold]. He scrolls past the strip (Bibin, Kunjoottan, Chikku), which has nothing to do with his question [competing groups]. Last row: "Her birth family (Chiramel), 2 people, Show" | Scroll, Show (2) | Yes |
| 3. C2 | Shaju | Ouseph (Valiyamma's father, In memory), then **Shaju / Valiyamma's brother** | Confirmed, in the exact words he was told | None needed | Yes |
| 4. C3 Shaju's family | How he connects | "Full name: Shaju Chiramel". His parents: Ouseph. His brothers and sisters: Lissy / Valiyamma. "No more family has been added here." | Nothing. The edge of the family is stated plainly | Shaju (3) | Yes |

- **Result: pass**, both versions. Confirmed 2 taps after reaching Valiyamma. The Chiramel family is named in the tag, in the section title and in Shaju's full name, and is never mixed with Kokkad.
- **Faster still:** search "shaju". B4 shows the result line "Valiyamma's brother. Chiramel family", even for the misspelling "shaji". In a noisy hall that is what he would do: 1 tap and five letters.
- **Minor:**
  - The crumb on C1 reads "Me > Achachan > Valiyamma", but he came straight from Home and never opened Achachan. Is the trail his history or the family line? [ambiguous label]
  - C3's black block has no "Chiramel family" tag. Only the surname carries it.
- **(b):** C1 loses about a quarter of its height, so the birth-family row lands at or near the fold. One scroll fewer.

### S12. Unknown person (Ponnu)

| Step | Wants | Sees first | Must read, remember or decide | Taps | On track? |
|---|---|---|---|---|---|
| 1. A1 Home | To know what the dashed card is | Dashed circle with a grey figure, "Name not added" in lighter type, "You call her **Ammachi**" | "Name not added" is plain: nobody has typed it. It does not read as hidden or unknown. The third line and any link are cut off by the tab bar | The card (1) | Yes |
| 2. E1 Ammachi's family | To fix it | Black block: Name not added, Ammachi, Dad's mother, In memory, and one filled button, "Add her name" | Nothing. It is the only button | Add her name (2) | Yes |
| 3. Name entry | Type it | **Not drawn.** Presumably a one-fact sheet like D7 | Unknown | Type, Save | Unknown |
| 4. After | Proof | **Not drawn** | [no confirmation] | None | Unknown |

- **Result: pass with friction.** No confusion about what the state means; this copy works. It is 1 tap to "Add her name" from Appachan's view (A3, where the link is inside the card) and 2 from Home.
- **Touchpoint:** on A3 the card has two targets, one inside the other: the card (opens her view) and the link (adds her name).
- **Strips (a):** E1 shows Achachan's strip under "Her children". It is noise for this task. (b) is the same in taps.

## 3. Usability gaps (consolidated)

Severity: **critical** blocks a scenario or misleads; **major** causes likely error, doubt or a missed target; **minor** slows people down.

| ID | Severity | Gap | Scenarios | Screens | Evidence | Load type | Suggested fix (recognised pattern) |
|---|---|---|---|---|---|---|---|
| U1 | Critical | **A married-in viewer has no Home.** Home's sections are My household, Grandparents, Dad's side, Mom's side. Bibin's wife's side has nowhere to go, and no screen is drawn for any viewer but Tony | S4, and by analogy S2, S3, S5, S8 | A1, A2, C5 | S4 step 1 cannot be walked. C5 shows Bibin's own birth family as empty | Not drawn; ambiguous label | Reuse the existing Home section pattern: add "Annu's side" (spouse's side) with the same household cards. Draw Home for Bibin and for Mariakutty before the elder test |
| U2 | Critical | **Shared phone: whose "Me" is it?** Mariakutty uses a shared phone, and every label ("You call him Appa", "Your father") depends on the viewer. Nothing on any screen says who the app thinks is holding it, or lets her change it | S3, S5, S8, S10 | All | E3 reads "Joymon (Appa), Your father" to a woman whose son-in-law he is. First run ("Who are you?") is listed as owed in the kickoff | Not drawn; no confirmation | Google account switcher: the viewer's avatar and name in Home's top bar ("Viewing as Tony"), tap to change. WhatsApp-style first-run "Who are you?" list |
| U3 | Major | **After the strips go, a card gives no hint of the family behind it.** No chevron, no count, no line | S1, S4, S8, S9, S11 | A3, A4, A5, C1, C4, E1 | On A4 without the strip, Annu's and Appu's cards look the same though one has a household of three and the other none. Cards have no "opens" cue even today | Ambiguous label; memory | Material 3 list item: supporting text plus trailing chevron. One plain line, "Husband and 2 sons", and the iOS disclosure chevron. No line and no chevron means nobody behind the card |
| U4 | Major | **Kinship words are used as navigation labels with no gloss, and only ever from the viewer's side.** Titles and crumbs say "Achachan's family", "Me > Appachan > Achachan". The app cannot answer "what does Annu call him?" | S4, S2 | A2 to A6, C1, C2 | Ponnu cannot use Home's headings to find the man whose word she lacks. Bibin cannot read a title. The S4 goal is unanswerable | Unfamiliar word | Google Contacts convention: name first, label second. When the viewer has no word, title by called name ("Josekutty's family"). On Home, put the plain line in the heading: "Achachan's family (Dad's eldest brother)". For S4, add one row to the Details "How you are related" card: "Annu calls him ..." |
| U5 | Major | **Household strips overload the list** (as drawn; removal resolves it). A different card layout, a sideways scan, and a box inside a list | S1, S2, S4, S8, S11, S12 | A2, A3, A4, A9, C1, C2, C4, E1 | See section 4, hotspots 1 and 2. At 200% (A9) the reflowed strip puts Bibin, Kunjoottan and Chikku under "His children", where they read as Achachan's children | Horizontal scan; competing groups | Remove, as decided. Replace with U3's one-line summary. Do not replace with an accordion: tap-through is the single rule |
| U6 | Major | **Home after removal: the children vanish and "See all (7)" counts people nobody can see** | S1, S2 | A1, A2 | With strips, 4 people are visible for a count of 7. Without, 2. The 1-tap route to a cousin is gone | Ambiguous label; memory | Material 3 list with a full-width last row: "See Achachan's family, 7 people" with a chevron, as in iOS Settings. Keep the two parent rows. Do not list children on Home (see "Home becomes long", below) |
| U7 | Major | **Search results do not show why they matched** | S7, S6 | B2, B3, B4 | Typing "ann mary jose" would return a card that says only "Annu". The legal-name rule is on the kit sheet only | No confirmation | WhatsApp and Google Contacts search: show the matched field under the name with the typed part in bold: "Full name: **Ann Mary Jose**". Draw the screen |
| U8 | Major | **The way home is not obviously a control** | S10 | A3 to A6, C1 to C5, A9 | The My family tab is lit on every screen; "Me" is two small underlined letters; "..." is an icon without a word | Ambiguous label; icon without word | Keep the Material 3 rule (tapping the current tab returns to its start). Make the first crumb a labelled home control: a house icon with "My family", 48dp high. Replace "..." with words ("2 more"). If the elder test still fails, restore the bar, as D8 already says |
| U9 | Major | **Details and editing are two taps away behind a vague label** | S5, S9, S1 | A3, A5, A6, A7, D6, E2 | Mariakutty will tap the avatar to add a photo; nothing happens. Tapping a five-year-old opens "Chikku's family" | Ambiguous label; too many choices | WhatsApp and Google Contacts: tapping the big avatar or the name block opens the profile; an empty avatar carries a camera badge that opens the photo sheet directly. Keep "View details" as the labelled route |
| U10 | Major | **Edits have no drawn ending** | S5, S9, S12 | D7, D8, E1 | No screen shows the saved photo, the saved date of birth, or the added name. D5 proves the team knows how | No confirmation | Reuse D5's own pattern: a ticked line that stays ("Photo added to Varkeychan") and the changed row shown in place. Draw three end states |
| U11 | Major | **The Add button is the last thing on a long view, and the black block plus the spouse push content below the fold** | S8, S1 | A4, A5, C1, C4, C5 | On A5 no add control is on screen. At 200% it is four or five screens down | Below fold | The Simple app's fixed full-width button at the bottom of the screen (as D2's Save already does): "Add to Annu Chechi's family". Material 3 collapsing top bar, so the black block shrinks to one line on scroll |
| U12 | Major | **The duplicate question does not say what "Yes" does, and it interrupts typing** | S8 | D3 | "Yes, this is him" and "No, add a new person" are equal in weight. The match shown is another family's child | No confirmation; too many choices | Simple's search-before-add: name the result of each button. "No, this is a new baby" (filled, because the match is in another household) and "Open Kuttan's Chikku instead". Ask on leaving the field, not on each keystroke |
| U13 | Major | **Dates: nothing first, then the answer, and no "next"** | S3 | E3 | "No more dates this month" comes before 12 January. No 200% render exists | Competing groups; below fold | Google Calendar schedule view: skip empty months. Tag the first entry "Next, in 5 weeks". Render E3 at 200% |
| U14 | Major | **English letters only, for an 82-year-old who reads Malayalam** | S3, S5, S8, S10 | All | "Called name", "View details", "Dates", "gallery" and every button are English. Script is deferred in the kickoff | Unfamiliar word | Standard per-app language setting (Android 13+, iOS). At least show kinship words and the three tab labels in Malayalam script beside the English. This is a product decision: raise it with Tony |
| U15 | Minor | **The add form asks a newborn's age in years and whether he is alive** | S8 | D2, D4 | "How old is he? ... years old"; "Is he with us? Alive / In memory" | Too many choices | Simple's Age or Date of birth, with months allowed under 2 years. Material progressive disclosure: collapse "Is he with us?" under "More" when adding a son or daughter, defaulting to Alive |
| U16 | Minor | **The edit-age sheet opens on the stored value's side, so switching costs a tap; the month is a number** | S9 | D7 | Target is 3 taps; the walk needs 4 | Too many choices | When the row holds an age and the user presses EDIT, open on Date of birth with Age one tap away. iOS and Material date fields with auto-advance |
| U17 | Minor | **The trail shows steps the user did not take** | S11, S1 | C1, A5 | C1 reads "Me > Achachan > Valiyamma" when reached straight from Home | Ambiguous label | Decide once. iOS convention: Back and the trail show real history. If it is a family line, say so in A8's title ("How you are related") |
| U18 | Minor | **Phrase search asks for long, exact typing** | S2 | B1, B3 | "dad's eldest brother" is 20 characters with an apostrophe; no one-step result is drawn | Memory | Google and WhatsApp suggestions: vertical rows under the field as she types ("Dad's brother", "Dad's eldest brother"). Not chips; D8 removed those |
| U19 | Minor | **Lookalikes: letter avatars and repeated names** | S6, S8, S9, S1 | A2, B2, D3 | Annu and Appu are both a grey "A". Two boys are called Chikku | Competing groups | Google Contacts: keep the parent on the third line (already done) and prompt for photos where two people share a name |
| U20 | Minor | **Placeholder card has a link inside a card, and its add step is not drawn** | S12 | A1, A3, E1 | Two targets, one inside the other, on A3. On A1 the link is cut off | Too many choices; not drawn | Material 3 list item with one trailing action. Draw the name sheet by reusing D7 |
| U21 | Minor | **Repetition on the centre block** | S1, S9 | A3, A5, A6, A7 | "Appachan" three times in the top 400px. "Kunjoottan / You call him Kunjoottan". "View details" is the loudest item on every view | Competing groups | Do what E3 already does: drop the "You call" line when it equals the name. Let the title bar carry the name once the block scrolls away (U11) |
| U22 | Minor | **No launch, sign-in, loading or offline state** | S1, S3 | None | S1 starts with the phone locked and a poor signal | Not drawn | Standard splash to last-seen Home from the local store; a one-line offline note in the WhatsApp style ("Showing saved family") |

### New gaps that strip removal creates

These are in the table above. Listed together here because the product owner asked for them.

- **Nothing hints that Annu Chechi has children** (U3). This is the main one. Fix it with one summary line and a chevron.
- **Home loses its 1-tap route to cousins, and "See all (7)" loses its meaning** (U6).
- **Home becomes long only if children are listed as rows.** Achachan's family would grow from two rows to four full cards, about one whole screen per household at normal size and two at 200%. With four to six households that is 6 to 12 screens. Recommendation: do not list children on Home. Parents plus a "See Achachan's family, 7 people" row keeps Home at about the height it has today, minus the strips.
- **One more tap to reach any grandchild** (S9: 8 taps instead of 7; S1 shortest route: 2 instead of 1). Search covers this for Tony and Ponnu. For Mariakutty the cost is real but the screens are simpler.
- **People go deeper, more often** (S10), so the way home (U8) matters more.
- **A child's own view is a detour** (U9). With strips, Tony rarely opened it. Without them every child is opened this way.
- **A9 has no purpose** once the strip is gone (already noted in the review). Use the slot to show A4 or E3 at 200%.

### Scenario and data notes (not design gaps)

- **S5:** names E2 (Joymon) as the screen for Mariakutty's "late husband". Her husband is Varkeychan, who has no "In memory" tag on C4.
- **S8:** Annu is not related to Mariakutty by blood (father's side against mother's mother). She can only reach Annu by search, which breaks "only one field typed". Either change the persona to Tony's Ammachi's generation on the Kokkad side, or accept search as step 0.
- **S6:** expects the result "Riya Thomas", but the card rule leads with the called name (Chinnu).
- **D flow:** uses the name Chikku, not a new baby (the review's issue 3 explains why).

## 4. Top 5 cognitive-load hotspots

1. **A re-centred view with strips: A4, and A9 at 200%.** In one list the user meets a full card, then a titled box, then three centred mini cards in a second layout, with up to four tap targets inside one border. The answer to the app's main question lives there, below the fold. At 200% it reflows so that a cousin's husband and sons sit under the heading "His children". Types: horizontal scan, competing groups, below fold. *Removal fixes this outright.*
2. **Home, Dad's side household card: A2.** One card holds a heading, a "See all (7)" link, two full rows, a "Children" label and a sideways row of mini cards in which both avatars are "A". The count never matches what is shown. Types: competing groups, ambiguous label. *Removal fixes most of it; U6 finishes the job.*
3. **Kinship words as the only navigation labels: titles, crumbs and Home headings.** They are ideal for Tony and opaque for Bibin. For Ponnu they fail in the one case where she is looking for the word. For Mariakutty they are her own words in a foreign script. Types: unfamiliar word, memory. *Not affected by removal.*
4. **Getting home from three levels down: A5, A6, C3.** There are three routes: Back, a two-letter crumb beside a dotted box, and a tab that always looks switched on. None says "home". Types: ambiguous label, icon without word. *Removal makes this matter more, because people go deeper.*
5. **The path to changing anything: person, "X's family", View details, small EDIT or + ADD, sheet, and an ending nobody drew.** The label does not promise editing, the avatar is not tappable, the action links are the smallest text in the app, and S5, S9 and S12 all end without a confirmation screen. Types: ambiguous label, no confirmation. *Removal adds one tap in front of it for grandchildren.*

Close behind: the duplicate question on D3 (U12), and the Dates screen's empty first box (U13).

## 5. What already works (do not break it)

- **The full card.** Name, then "You call him **X**" in bold, then one plain line. S2 succeeds with no taps because of it. Removing the strips makes this the only card layout. Keep it that way: do not bring in a compact card.
- **"Annu Chechi's elder son, age 8."** The plain third line carries S1, S11 and S12. It is the one thing Bibin can read.
- **One rule for a tap.** A card always opens that person's family. With no strips the rule has no exceptions left.
- **Titles that confirm the last tap.** "Achachan's family" after tapping Achachan. Tony is never lost in S1 or S11.
- **A5 as an answer screen.** Both sons, with full labels, on screen without scrolling. This is where S1 should end.
- **Search.** "Did you mean Shaju", with the line "Valiyamma's brother. Chiramel family", answers S11 without a tap. Grouped results with a count. "Speak" has a word under the icon. "Can't find them? Add a person" is always there.
- **Married-in handling.** The tag on the centre block, a normal card everywhere else, the birth family named and collapsed last, and the honest edge: "No more family has been added here."
- **"How you got here" (A8).** A plain list ending "You are here". It deserves a better door than "...".
- **Add: sheet, one form, back on the list (D1, D2, D5).** Impossible choices are removed and the reason is given. One needed field. D4's error is polite and specific. D5's ticked line and NEW tag are the model for every other confirmation.
- **One-fact sheets (D7, D8).** Tony never sees a full form. Each sheet option has a second line that explains it.
- **Keep Chikku (D9).** The safe choice is the filled button, and the sheet says an admin can undo the removal. Right for someone who fears breaking things.
- **Honest empty states.** "Name not added" in lighter type with a dashed outline; S12 shows it is understood at once.
- **"Tony, This is you, Takes you back to My family" (C4).** A home control that says what it does. U8 can borrow this wording.
- **The bottom bar.** Three tabs, each an icon with a word, present on every browsing screen and absent on forms.
