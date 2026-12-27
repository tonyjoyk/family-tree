# Search first when adding a relative: wireframe audit

**Date:** 27 Dec 2026
**By:** Sally (UX)
**Audited:** `design/wireframes/search-first/` (frames 01 to 16, F0 to F6d)
**Against:** `search-first-add-relative.md` section 0 and Tony's answers in section 8; `design/veedu/RULES.md`; `design/veedu/DESIGN.md`; the live family and person pages.

All names are the repo's fictional sample family.

---

## 1. Verdict: pass with fixes

The frames solve Tony's problem. Connecting two people who are already in the tree drops to **2 taps and no typing** from either page, and "Add a new person" is always the last thing offered, never the first. Nothing in the frames breaks Tony's answers.

No frame has to be thrown away. There are **2 blockers, both for the build** (not the drawings), **9 majors** and a list of minors. Five small wireframe changes should be made before the build starts, because the build will copy what is drawn.

## 2. Family page: build option 1, tightened

**Build option 1 (quiet rows in place), with four changes.** Tony can still switch to option 2 later: the flow behind the rows is the same.

Why option 1:

- It is the only option that answers Tony's own examples on the page itself: more children for Joy, parents for Ouseph, a brother for Joy.
- Each row sits where the new person will appear and says what it does in words. Nothing to learn, nothing hidden. That is right for elders.
- Option 2 is calmer but still sends you to Joy's page for Joy's child. That is the problem Tony reported.
- Option 3 is a mode: 15 rows become 29, and an elder can get lost in it. Not recommended.

The four changes (details in findings W1 to W4):

1. **Reword and separate the head's brother row.** "Add a brother or sister of Ouseph" becomes **"Add Ouseph's brother or sister"**, below the hairline that ends Ouseph's line. Today it sits directly under a row that also says "brother or sister", and the two are easy to mix up.
2. **Say "brother or sister" on every line row, not just one.** Each row that closes a line gets the same short second line: "A brother or sister of Tony and Tina". One pattern to learn.
3. **A small family gets the head's rows too.** In F1c, Joy has no way on the page to add a brother or a child. That is Tony's example, in the state where most adding happens.
4. **Name the eldest in the second line**, as the page is eldest first: "A brother or sister of Baby, Lissy and 6 others", not "Joy, Jojy and the others".

Is it too many grey rows? On the 15-person page: 5 quiet rows plus the foot row. That is inside the plan's cap of 6. They are 48 high against 76 for a person, muted, with no chevron, so names still lead. It reads as calm. The one busy spot is the foot of the page, where three plus rows stack; change 1 fixes that.

---

## 3. Tap counts

Counted from the page named, as a first-time user. "Typing" means the name only.

| Flow | From the person page | From the family page | Today |
|---|---|---|---|
| Joy's brother Jojy, already in the tree, suggested | **2 taps** (add row, Jojy) | **2 taps** (line row, Jojy). In a small family today's F1c gives 3 (Joy, add row, Jojy); 2 after fix W3 | 3 taps and a full name |
| The same, not suggested | 2 taps and 3 letters | the same | 3 taps and a full name, or a duplicate |
| Joy's son, new | **4 taps and the name** (add row, "Add … as a new person", Man, Save) | the same 4 | 3 taps and the name |
| Ouseph's father, new (grow upward) | 4 taps and the name | **4 taps and the name** (F5) | cannot be done from the family page |
| A second mother for Tony | 3 taps if she is in the tree ("Add a relative", Mother, her row); 4 and the name if new | not offered, by Tony's answer 8: open Tony first, so 4 | not possible |
| Tina's husband, married in, new | 3 taps and the name (add row, "Add … as a new person", Save) | 4 (Tina, then as left). Phase 2 foot row: 4 taps and the name | 3 taps and the name |
| New tree, Joy is the only person | 3 taps and the name (find screen skipped, frame 11) | the same | the same |

Notes:

- A new person costs one extra tap, as the plan allowed.
- The F4 heading says "3 taps". From the family page it is 2. Correct the caption (W9).
- On Joy's page the add row for a brother is near the foot of a long page. That scroll is the real cost, not the taps.

### Where someone would hesitate, mis-tap or make a duplicate

| Where | What happens | Finding |
|---|---|---|
| Foot of the family page (F1a) | Wants Joy's brother, taps "Add a brother or sister of Ouseph". Jojy becomes Joy's uncle | W1 |
| Small family (F1c) | Looks for "brother" on the page, finds only a parent row | W3 |
| Find screen, a name spelled another way | Types "Joji", reads "No one called "Joji" yet", adds a second Jojy | W5 |
| Find screen, 375 wide | Two guesses show; nothing says there are more. Taps "Add a new person" for someone who is guess 3 | B-req 9 |
| Find screen, 200% text (13) | One guess, no title, no add row in view | W6 |
| Back on Joy's page | Scrolled to the foot where the new row is; the status line and Undo are at the top, out of view | Blocker 1 |
| Offline | The yellow offline line replaces "Linked …" and Undo | Blocker 2 |
| Undo next to Edit (05, 06, 14) | Two small targets one above the other, top right | B-req 5 |
| Scrolling to see more guesses | The keyboard closes, the rows move, the finger lands on a different row, and that row links at once | B-req 8 |
| "Father or mother", person with no Man or Woman set | No sheet is left to ask which | W7 |

---

## 4. Is the status line with Undo enough?

**Yes, on four conditions.** Without them the safety net is not there when it is needed.

1. The line and Undo are **in view** when you land (Blocker 1).
2. They show **offline** too (Blocker 2).
3. Undo takes back **everything the sentence listed**, including an unnamed father made by the link (B-req 3).
4. The line **stays** long enough for a slow reader (below).

**How long Undo stays.** No timer. The line with Undo stays until the person leaves the page, makes another change, or taps Undo. Today a result line goes after 10 seconds; a three-sentence line at 200% text cannot be read and acted on in that time. Leaving the page clears it (RULES 6.4), so it cannot follow anyone to another screen.

**Is the knock-on sentence understandable?** Nearly. Frame 06 reads: "Linked Ouseph as Thomas's father. Mariakutty is his mother; Joy and Jojy are his brothers." Three problems: "his" could be Ouseph or Thomas; "is" does not say anything changed; a semicolon is not a grandmother's punctuation. Fix in W8.

---

## 5. Findings

Rule numbers are RULES.md.

### Blockers (build)

**Blocker 1. The status line and Undo must be in view on landing.** Frames 05, 06, F4c.
Tapping Jojy links him and returns to Joy's page. The add row was at the foot of the page; the status line is under the top bar. If the page returns to where it was, the line is off screen and the one safety net is never seen. F4c draws it in view while scrolled, so the drawings already assume this.
Hurts: everyone, elders most.
Fix: the status line stays fixed under the top bar while the page scrolls. The page lands with the new row in view. Both are in view at once at 100% and 200% text.

**Blocker 2. Offline must not hide the link or Undo.** Not drawn.
Today "You're offline. Your changes will be sent when you're back online." replaces every other line (`StatusLine` in `app/src/beta/ui/chrome.tsx`). Offline, the person would link Jojy and see no "Linked …" and no Undo.
Hurts: anyone with poor signal, which is common where the family lives.
Fix: offline, show the result with Undo: **"Linked Jojy as Joy's brother. It will be sent when you're back online."** Undo then removes the waiting change. Add one frame (W10).

### Majors: wireframe fixes before the build

**W1. Two "brother or sister" rows stacked at the foot of the family page.** F1a, F1b, F3b.
"Add a son or daughter of Ouseph / A brother or sister of Joy, Jojy and the others" sits directly above "Add a brother or sister of Ouseph". Someone scanning for "brother" picks the wrong one and adds an uncle. At 200% (F1b) the two are one block of grey text.
Hurts: elders; anyone in a hurry.
Fix: the head's row becomes **"Add Ouseph's brother or sister"** (the same shape as "Add Ouseph's father or mother", so the two head rows read as a pair). Put it below the hairline that closes Ouseph's line, since a brother starts a new line. Order at the foot: line row, hairline, head's row, hairline, "Add someone to this family".

**W2. The "brother or sister" second line is on one row only, and names the wrong people.** F1a, F2a.
Only Ouseph's line row has it. Joy's and Jojy's line rows do not, though the same is true of them. And it names "Joy, Jojy" on a page that is eldest first.
Fix: every line row carries it, in one form: first two names in page order, then the count.
- "Add a son or daughter of Ouseph" / "A brother or sister of Baby, Lissy and 6 others"
- "Add a son or daughter of Joy" / "A brother or sister of Tony and Tina"
- "Add a son or daughter of Jojy" / "A brother or sister of Kiran"
Never "and the others".

**W3. A small family has no way to add a brother or a child on the page.** F1c.
Joy and Mini: only "Add Joy's father or mother" and the foot row. Tony's words were "right now it's not clear how to, for example, add a brother". This frame keeps that problem in the state where most adding is done.
On the illustrator's conflict (README choice 9): Tony's answers 5 and 8 come after section 6 of the plan, so they win. Section 6's "a family of one or two shows only the foot row" no longer holds.
Fix: a head always has their rows, whatever the size of the family:
- above: "Add Joy's father or mother" (while both are missing)
- one step in, after the wife or husband: "Add a son or daughter of Joy" (when the head has a wife, husband or child on the page)
- after the line: "Add Joy's brother or sister" (while the head has no parent on the page)
People who are not heads keep the plan's rule: a line row only where they already have children on the page. Redraw F1c with this. A family of one shows the parent row, the brother or sister row and the foot row.

**W4. A second mother is not drawn anywhere.** Missing frame.
Tony's answer 8 is the newest rule and no frame shows it: "Add a relative" on a page that already has a mother, the choice with Mother still in it, the find screen "Tony's mother", and the Parents group afterwards with two mothers.
Hurts: the build, which will have to invent it.
Fix: add three frames. The choice sheet lists every relation with no note beside Mother. The find screen is the usual one. After: `PARENTS` shows Joy, Mini and the second mother, each a normal row; the status line is "Linked Lissy as Tony's mother." with Undo and no knock-on links (a second mother is never passed on to brothers and sisters). No warning anywhere. If the data change for two mothers moves to phase 2, the row still shows and the build says so here first; it must never answer "already has a mother".

**W5. "No one called … yet" can be wrong, and it sends people to make a duplicate.** Frame 09.
The plan lists names one letter away in phase 1 ("Did you mean:"), and the spellings elders vary (Jojy and Joji, Ouseph and Ousep) only in phase 2. With no confirmation sheet, the find screen is the only check left. Telling someone "No one called "Joji" yet" when Jojy is there is the duplicate this work exists to stop.
Fix: draw the near-miss state: under `IN THE TREE`, Jojy with his usual line, above `Add "Joji" as a new person`. No "Did you mean" header is needed; a close name is simply listed. Move the spelling variants (plan story 10) into phase 1. Change the empty line to **"No one called "Jojy" in the tree yet."**

**W6. At 200% text the find screen loses its title and the add row.** Frame 13.
The title "Joy's brother or sister" is scrolled away, one guess shows, the next is cut by the keyboard, and "Add a new person" is under the keyboard. The person this hurts most (large text, slow typing) sees the least.
Fix for the build, keeping Tony's answer 4: keep the frame as drawn but (a) the field's label for screen readers carries the title, (b) the cut row must be cut mid-row so it is clear the list goes on, (c) the keyboard's action key closes the keyboard. Redraw 13 with the cut row clearly a cut row.
Question for Tony (does not stop the build): at 150% text and above, when there are guesses, open without the keyboard? The guesses are the fast path and one tap on the field brings the keyboard. Build it as a one-line switch.

**W7. Nothing asks "Father or mother?" for a person with no Man or Woman set.** Missing frame.
The plan put that question on the confirmation sheet. The sheet is gone.
Fix: when the place is "father or mother" and the tapped person has no Man or Woman set, a small sheet asks, title **"Is Baby Thomas's father or mother?"**, two choice rows "Father" and "Mother", a visible Close. This is a question the app cannot answer, not a confirmation, so it does not go against Tony's answer 2. Add one frame.

**W8. Status sentences: say what changed and whose.** Frames 06, F4c, 16.

| Frame | Now | Change to |
|---|---|---|
| 05 | Linked Jojy as Joy's brother. Their father's name isn't added yet. | Keep |
| 06 | Linked Ouseph as Thomas's father. Mariakutty is his mother; Joy and Jojy are his brothers. | Linked Ouseph as Thomas's father. Mariakutty is now Thomas's mother. Joy and Jojy are now his brothers. |
| F4c | Linked Tina as Joy's daughter. Mini is her mother. | Linked Tina as Joy's daughter. Mini is now her mother. |
| 16 | Linked Jojy as Joy's brother. Ouseph, Jojy's father, is Joy's father too. | Linked Jojy as Joy's brother. Ouseph is now Joy's father too. |
| F5d | Added Appachan as Ouseph's father. | Keep. No Undo for a new person: they are removed from their own page |
| After Undo (new) | not drawn | Undone. Jojy is no longer linked as Joy's brother. |
| Offline (new) | not drawn | Linked Jojy as Joy's brother. It will be sent when you're back online. |

Rules for the words: one short sentence per change. "now" marks what the link changed. Use the name, not "his" or "her", the first time a new person is the subject. "brother", "sister", "brothers", "sisters" or "brothers and sisters" to match the people. More than three people: two names and a count ("Baby, Lissy and 4 others are now his brothers and sisters.").

### Majors: build requirements

See the list in section 7. The majors there are B-req 3 (Undo takes back everything), B-req 5 (Undo and Edit targets), B-req 8 (rows must not move under the finger) and B-req 9 (show that more guesses exist).

### Minors: wireframes

**W9. Captions.** The F4 heading says "3 taps"; it is 2 from the family page. F5b says "No one in the tree fits … so there are no guesses" but shows a typed name; the before-typing state is frame 08's hint. Say so.

**W10. Add an offline frame** (Blocker 2) and an after-Undo frame (W8).

**W11. Loop sheet, frame 07.** The wording is good and plain: keep "Thomas can't be linked as Joy's brother" and "Thomas is Joy's grandson, so he can't also be his brother." Put **"Choose someone else" first** and "Open Thomas's page" second: the first is what nearly everyone wants, and leaving the flow should be the lower button. Close does the same as "Choose someone else"; that is fine (8.4).

**W12. The row that can't be linked looks the same as the rows that can.** Frame 04.
Same avatar, same chevron; only the second line differs, and it wraps under the held add row. Keep it tappable (the tap explains why). Shorten the line so it does not wrap: **"Joy's grandson"** is enough on the row; the sheet gives the "so". Drop the chevron on rows that cannot be linked, so shape as well as words mark the difference (7.2).

**W13. The form sentence has a tick.** Frames 10, 11, F5c.
"Jojy will be Joy's brother." is about something not saved yet. A tick is what the status line uses for "done". Remove the tick; set the sentence in `meta`, `inkMuted`.

**W14. "Father of Tony and Tina" in the husband picker.** F6d.
It is only a reason if Mini is the mother of Tony and Tina. Use it only then, worded **"Tony and Tina's father"** to match "Joy's wife" and "Mini's son" elsewhere. Otherwise Joy's line is the usual "Ouseph's son · age 62" and he is not first for that reason. The header note "men with no wife added" reads as a limit; with Tony's answer 8 it should be a plain header, and a married man must still be reachable by typing.

**W15. Phase 2 question, frame 16.** "No" and "Not sure" look the same and do the same. Either make "No" stop the app offering Ouseph first for Lissy, or drop "No" and keep "Yes, Ouseph is Lissy's father" and "Not sure". Lean: drop "No".

**W16. No frame at 320 wide.** Draw 02 and F1a at 320 (steps of 24, as 5.5), to see the line rows wrap.

**W17. F1b right edge.** "A brother or sister of" runs closer to the right edge than the rows around it. Check the gutter is 20 (4.1).

**W18. Which head gets a parent row once one parent is added.** F5d shows the row moving up to Appachan. Not drawn: Ouseph's mother. Rule to draw or note: the family page offers a parent only for a head with no parent on the page; a missing second parent is added from the person's page.

### Minors: rules and the live app

**R1. Change the rules first (9.4).** Before any screen: 1.1 (family page has no black button except "Add the first person"; "Find or add a relative" has none; the loop sheet and the Father or Mother sheet have none), 4.3 (`IS IT ONE OF THESE?`, `IN THE TREE`), 5.4 and 5.5 (the quiet line row; a parent row above a head, which is an add row that is first, not last; the head's brother or sister row), 6.3 (a result line may carry one "Undo" link and then has no timer), and the plan's section 6 line about families of one or two. DESIGN.md: the quiet line row as a component (48 high, plus 22 in a 32 circle of `surface`, text `meta` in `inkMuted`, optional second line, no chevron), the find field ("Type a name"), the status line with Undo.

**R2. Tokens and shapes are right.** Thread lines in `border`; line rows 48; person rows unchanged; text 16 and over; `inkMuted` on white is 8.5:1; no new colour; no black button on the find screen; the form keeps its one black Save. The top bar on the find screen has Back and no right action, as other inner screens.

**R3. A chevron means "opens" on every other list of people (5.2); here a tap links.** The live pickers already work this way, so it is consistent, and Undo covers the surprise. The screen-reader hint must say "links", not "opens" (B-req 10).

---

## 6. Wireframe fixes before the build (short list)

Must redraw or add:

1. F1a, F1b: head's row reworded and moved below the hairline (W1); second line on every line row, eldest names and a count (W2).
2. F1c: the head's three places (W3).
3. Second mother: three frames (W4).
4. Find screen with a close spelling listed; the new empty line (W5).
5. Status sentences in 06, F4c, 16 (W8); add the offline frame and the after-Undo frame (W10).
6. "Father or mother?" sheet (W7).
7. Frame 13 with a clear cut row (W6).

Can be fixed in the same pass, small: W9, W11 to W18.

Items 1, 2 and 5 are the ones the build copies most directly; do those first if time is short.

---

## 7. Requirements the build must meet

Things a drawing cannot show.

**Undo and the status line**

1. **(Blocker)** The status line is fixed under the top bar while the page scrolls, and the page lands with the new row in view.
2. **(Blocker)** Offline: the result line and Undo still show, with "It will be sent when you're back online."
3. **(Major)** Undo takes back every change the sentence listed, in one step: the link, the mother that came with it, an unnamed father made for the two, husband and wife shown by it. Afterwards the tree is as it was. A test compares before and after for every row of the plan's level 1 table.
4. No timer on a line that has Undo. It clears on leaving the page, on the next change, or on Undo. After Undo: "Undone. Jojy is no longer linked as Joy's brother." (no Undo on that line; it follows the usual 10 seconds).
5. **(Major)** Undo is a 48 high target that does not overlap Edit in the top bar above it (8.1, 8.2). When Undo is present the line is at least 48 high, with 8 clear between the two targets. At 200% it stays beside the text, as frame 14.
6. If another phone changed the same people and Undo can no longer be done cleanly, nothing changes and the line says why in plain words: "Couldn't undo. Someone else changed Jojy's family just now."
7. Undo only on links to someone already in the tree. A new person is removed from their own page.

**The find screen**

8. **(Major)** When scrolling closes the keyboard, rows must not move under the finger. Keep the list's scroll position; only the held add row moves. A touch that began as a scroll never counts as a tap.
9. **(Major)** When more guesses exist than fit above the held row, the next row shows partly (cut mid-row, at least 24 px), so it is clear the list goes on. 375 × 812 shows two full rows; that is fine as long as the third peeks.
10. Screen reader, on arrival: focus is in the field, whose name is "Joy's brother or sister. Type a name". Then one announcement: "2 people it could be. Jojy first." Rows: "Jojy, Kokkad family, not linked yet. Links Jojy as Joy's brother." A row that cannot be linked: "Thomas, Joy's grandson. Can't be linked as Joy's brother." The add row: "Add a new person as Joy's brother or sister". The list is announced when it settles, not on each letter.
11. Screen reader, on landing: the status sentence is announced in full, then "Undo" is the next stop after the top bar. Its name is "Undo linking Jojy as Joy's brother".
12. Keyboard: opens on arrival where the browser allows; where it does not (iPhone Safari), the field shows the focus ring and one tap opens it. The action key reads "done" and only closes the keyboard. It closes on the first scroll movement.
13. The held add row falls back to the plain last row at 150% text and above, under about 420 px of visible height, and when the browser gives no keyboard height. It is one row in both cases, never shown twice.
14. "Add a new person" with nothing typed opens the form with the yellow "Already in the tree?" check still on. It is skipped only when the name is the one just searched.
15. A close spelling is always listed before "No one called …" is shown: one letter away, and y/i, ph/f/p, doubled letters, th/t (W5).
16. Two people with the same name are told apart by the second line every time; a row never shows a name alone.
17. Nothing is refused but a loop. A second mother, father, wife or husband links like any other, with no warning (answer 8). A second parent is never passed on to brothers and sisters.
18. The form opened from the find screen: for a husband or wife, "Family they were born in" does not default to the anchor's family.

**The family page**

19. Rows as in section 2 and W1 to W3. A test holds the count on the sample page (5 quiet rows and the foot row on the 15-person page).
20. Quiet rows are 48 high targets with the whole row tappable; screen readers hear "Add a son or daughter of Joy. A brother or sister of Tony and Tina." Lines stay hidden from them.
21. After a link or an add from the family page, land on the family page with the new row in view and the status line fixed above.
22. At 150% text and above: flat list, each quiet row after the people it belongs to, the head's brother or sister row and the foot row each divided by a hairline.

**Checks**

23. 320 wide and 200% text: no sideways scroll, nothing cut, every target 48 or more, on the find screen, the status line with Undo and the family page.
24. The whole flow with the network off, then on: link, Undo, link again.
25. On real phones: iPhone Safari and Android Chrome for the keyboard and the held row; VoiceOver and TalkBack once through "Joy's brother is already in the tree".
26. Count kinds of change on the server with no names (answer 7): a new person, a link to an existing person, an Undo. The share of Undo is the measure of wrong taps; if it is high, bring back a confirmation for links that change other people.

---

## 8. The illustrator's doubts, answered

| Doubt | Answer |
|---|---|
| Only two guesses fit above the keyboard at 375 × 812 | Fine. The best guess is first; make the third peek (B-req 9). Do not shrink rows to fit three |
| Frame 13: the add row is under the keyboard at 200% | Accept for now with the three guards in W6; ask Tony about opening without the keyboard at large text |
| Long reason lines wrap | Wrapping is right (6.6, 8.3). Shorten the one that says the same thing twice (W12). Never cut a line |
| F1c shows a parent row though section 6 says foot row only | The brief is right and should go further: Tony's later answers override section 6 (W3) |
| Wording of the loop sheet | Good. Keep; swap the button order (W11) |
| Wording of the status sentences | Good base; add "now" and names (W8) |
| "Father of Tony and Tina" in the husband picker | Only when she is their mother; "Tony and Tina's father" (W14) |
| The line row's second line, "A brother or sister of Joy, Jojy and the others" | Right idea, and it is what makes "add a brother" findable. Put it on every line row, eldest names, a count (W2) |
| Unlinkable example is a loop, not "a different father" | Correct, given answer 8 |

---

## 9. What works

- **2 taps to connect two people already in the tree, from either page.** The north star is met.
- "Add a new person" is always last and always in view at normal text, and carries the typed name. Making someone new is never the first thing offered.
- Every guess says why it is there ("Kokkad family · not linked yet", "Joy's wife · from the Chempakamattom family"), and no guess is shown when there is no reason (frame 08).
- The header is a question, "Is it one of these?", in the family's own words. No "match", "suggestion" or "duplicate" anywhere.
- One find screen behind both pages, with the same title, guesses and result.
- The result is in the status line, not a toast, and names both people (6.3, 2.5). The live app already says "Linked Tony as Joy's son.", so this is the same voice.
- The quiet line rows sit where the person will appear, and the thread lines carry on through them.
- The family page loses its black button and reads as a page again (1.1).
- Frame 05's father place after the link, "Name not added yet. Also the father of Jojy.", shows the knock-on on the page as well as in the line.
- The loop sheet says why in one sentence and changes nothing.
- 200% frames (14, F1b) wrap in one column with nothing cut.
