# Search first when adding a relative: wireframe audit

**Date:** 27 Dec 2026
**By:** Sally (UX)
**Audited:** `design/wireframes/search-first/` (frames 01 to 16, F0 to F6d)
**Against:** `search-first-add-relative.md` section 0 and Tony's answers in section 8; `design/veedu/RULES.md`, including the copy rules 6.7 to 6.11 added from Tony's feedback on these frames; `design/veedu/DESIGN.md`; the live family and person pages.

All names are the repo's fictional sample family.

---

## 1. Verdict: pass with fixes

The frames solve Tony's problem. Connecting two people who are already in the tree drops to **2 taps and no typing** from either page, and "Add a new person" is always the last thing offered, never the first.

The flow and layout pass. **The copy does not yet pass rules 6.7 to 6.10**: status lines say too much, and several rows run to two lines. Section 5 gives the exact replacement for every string.

There are **2 blockers, both for the build** (not the drawings), **8 majors** and a list of minors. No frame has to be thrown away.

## 2. Family page: build option 1, with one-line rows

**Build option 1 (quiet rows in place).** Tony can still switch to option 2 later: the flow behind the rows is the same.

With Tony's shorter copy, option 1 gets much calmer. Every quiet row is one line, 48 high: "Add a child of Joy". The second line under Ouseph's row goes. On the 15-person page that is 5 short grey lines and the foot row, against 15 people at 76 each. Option 2's only advantage was calm, and that advantage is now small.

Why option 1:

- It is the only option that answers Tony's examples on the page itself: more children for Joy, parents for Ouseph, a brother for Joy.
- Each row sits where the new person will appear and says what it does. Nothing to learn, nothing hidden.
- Option 2 still sends you to Joy's page for Joy's child, which is the problem Tony reported.
- Option 3 is a mode: 15 rows become 29, and an elder can get lost in it. Not recommended.

Three changes to option 1 as drawn (findings W1 to W3):

1. **One-line rows.** "Add a child of Joy", not "Add a son or daughter of Joy". No second line.
2. **Reword and separate the head's brother row.** "Add a brother or sister of Ouseph" becomes **"Add Ouseph's brother or sister"**, below the hairline that ends Ouseph's line.
3. **A small family gets the head's rows too.** In F1c, Joy has no way on the page to add a brother or a child.

### Is "how do I add a brother" still answered without the second line?

Yes, in the two cases that matter, and the second line should go.

- **Joy has no father or mother on the page** (a new or small family, which is where Tony met the problem): the page says it outright, under Joy's line: "Add Joy's brother or sister".
- **Joy's father is on the page:** Joy's brother is Ouseph's child. The row "Add a child of Ouseph" sits at the end of the list of Joy's brothers and sisters, at their step, on their line: exactly where the new brother will appear. Position does the work the second line was doing.
- Joy's own page still has "Add a brother or sister" in every case.

Why not keep "A brother or sister of Joy, Jojy and the others": it made the busiest row on the page three lines tall, it was on one row only, and "and the others" is vague. It breaks 6.7. A short label in the right place is clearer than a long one.

The honest risk: an aunt looking for the word "brother" sees it only in "Add Ouseph's brother or sister", directly under Joy's brothers and sisters, and adds an uncle by mistake. Three things guard against it: the name comes first in that row ("Add Ouseph's…"), a hairline separates it from the children's line, and the find screen's title says "Ouseph's brother or sister" before anything is linked. **Test it:** in the usability round, ask each person to "add Joy's brother" from the family page. If 2 of 5 go wrong, the fix is to move the head's row up beside "Add Ouseph's father or mother", away from the children.

---

## 3. Tap counts

Counted from the page named, as a first-time user. "Typing" means the name only.

| Flow | From the person page | From the family page | Today |
|---|---|---|---|
| Joy's brother Jojy, already in the tree, suggested | **2 taps** (add row, Jojy) | **2 taps** (row, Jojy). In a small family F1c as drawn gives 3 (Joy, add row, Jojy); 2 after fix W3 | 3 taps and a full name |
| The same, not suggested | 2 taps and 3 letters | the same | 3 taps and a full name, or a duplicate |
| Joy's son, new | **4 taps and the name** (add row, the new-person row, Man, Save) | the same 4 | 3 taps and the name |
| Ouseph's father, new (grow upward) | 4 taps and the name | **4 taps and the name** (F5) | cannot be done from the family page |
| A second mother for Tony | 3 taps if she is in the tree ("Add a relative", Mother, her row); 4 and the name if new | not offered, by Tony's answer 8: open Tony first, so 4 | not possible |
| Tina's husband, married in, new | 3 taps and the name (add row, the new-person row, Save) | 4 (Tina, then as left). Phase 2 foot row: 4 taps and the name | 3 taps and the name |
| New tree, Joy is the only person | 3 taps and the name (find screen skipped, frame 11) | the same | the same |

Notes:

- A new person costs one extra tap, as the plan allowed.
- The F4 heading says "3 taps". From the family page it is 2. Correct the caption.
- On Joy's page the add row for a brother is near the foot of a long page. That scroll is the real cost, not the taps.

### Where someone would hesitate, mis-tap or make a duplicate

| Where | What happens | Finding |
|---|---|---|
| Foot of the family page (F1a) | Wants Joy's brother, taps the head's "brother or sister" row. Jojy becomes Joy's uncle | W2 |
| Small family (F1c) | Looks for "brother" on the page, finds only a parent row | W3 |
| Find screen, a name spelled another way | Types "Joji", reads "No one called "Joji" yet.", adds a second Jojy | W5 |
| Find screen, 375 wide | Two guesses show; nothing says there are more. Taps "Add a new person" for someone who is guess 3 | B-req 9 |
| Find screen, 200% text (13) | One guess, no title, no add row in view | W6 |
| Back on Joy's page | Scrolled to the foot where the new row is; the status line and Undo are at the top, out of view | Blocker 1 |
| Offline | The yellow offline line replaces "Linked …" and Undo | Blocker 2 |
| Undo next to Edit (05, 06, 14) | Two small targets one above the other, top right | B-req 5 |
| Scrolling to see more guesses | The keyboard closes, the rows move, the finger lands on a different row, and that row links at once | B-req 8 |
| "Father or mother", person with no Man or Woman set | No sheet is left to ask which | W7 |

---

## 4. Is the status line with Undo enough?

**Yes, on four conditions.**

1. The line and Undo are **in view** when you land (Blocker 1).
2. They show **offline** too (Blocker 2).
3. Undo takes back **everything the link did**, not only what the sentence says (B-req 3).
4. The line **stays** long enough for a slow reader.

**The sentence.** By rule 6.8 it now names the two people and how they are related, and nothing more: "Linked Ouseph as Thomas's father." This is easier to read than frame 06's three facts, and it fits one line. The links that come with it (Mariakutty as mother, Joy and Jojy as brothers) are still made; the page shows them.

That shifts some of the safety from the sentence to the page, so two things matter more than before:

- **The page you land on must show what changed.** On Thomas's page, `PARENTS` now lists Ouseph and Mariakutty and `BROTHERS AND SISTERS` lists Joy and Jojy; on the family page Tina sits on Joy and Mini's line. Frames 06 and F4c already draw this. Land with the new row in view.
- **Undo must be complete.** One tap on Undo removes the father and the mother and the brothers that came with him. The person never has to know the list to get back to where they were.

**How long Undo stays.** No timer. The line with Undo stays until the person leaves the page, makes another change, or taps Undo. Today a result line goes after 10 seconds, which is too short for an elder. Leaving the page clears it (6.4).

---

## 5. Copy: every string, old and new (RULES 6.7 to 6.10)

Tested on each: does it fit one line at normal text on a 375 phone, and would a 70-year-old know what tapping it does and who it is about?

### Status lines (6.8)

One pattern for every link: **"Linked [person] as [person]'s [relation]."** It is the pattern the live app already uses ("Linked Tony as Joy's son."), it works for a brother and a sister together, and it is the shortest. Rule 6.8's other example, "Linked Jojy and Joy as brothers.", is fine but has no short form for a brother and a sister; use the one pattern.

| Frame | Old | New |
|---|---|---|
| 05, 14 | Linked Jojy as Joy's brother. Their father's name isn't added yet. | Linked Jojy as Joy's brother. |
| 06 | Linked Ouseph as Thomas's father. Mariakutty is his mother; Joy and Jojy are his brothers. | Linked Ouseph as Thomas's father. |
| F4c | Linked Tina as Joy's daughter. Mini is her mother. | Linked Tina as Joy's daughter. |
| 16 | Linked Jojy as Joy's brother. Ouseph, Jojy's father, is Joy's father too. | Linked Jojy as Joy's brother. |
| F5d | Added Appachan as Ouseph's father. | Keep |
| After Undo (new) | not drawn | Undone. Jojy is not Joy's brother now. |
| Could not undo (new) | not drawn | Couldn't undo. Jojy's family was changed. |
| Offline (new) | not drawn | Linked Jojy as Joy's brother. (with Undo; today's yellow "You're offline…" line sits under it) |

### Family page rows (6.7, 6.9)

| Frame | Old | New |
|---|---|---|
| F1a, F1b, F2a, F3b, F5 | Add Ouseph's father or mother | Keep (one line; the same words as the person page) |
| F1a, F1b, F4a, F4c | Add a son or daughter of Joy | Add a child of Joy |
| F1a, F1b | Add a son or daughter of Jojy | Add a child of Jojy |
| F1a, F1b, F2a | Add a son or daughter of Ouseph | Add a child of Ouseph |
| F1a, F1b, F2a | A brother or sister of Joy, Jojy and the others (second line) | Remove |
| F1a, F1b, F3b | Add a brother or sister of Ouseph | Add Ouseph's brother or sister |
| F1c (new rows, W3) | not drawn | Add a child of Joy · Add Joy's brother or sister |
| F1a, F1c, F2a | Add someone to this family | Keep |
| F2a | Tap a person to add their relatives. | Keep |
| F3b | Tap a place to add someone. | Keep (option not recommended) |

### Find screen

| Frame | Old | New |
|---|---|---|
| all | Add to Joy's family (overline) · Joy's brother or sister (title) | Keep |
| all | Type a name | Keep |
| 02, 12, F4b | IS IT ONE OF THESE? | Keep |
| 04, F6b | IN THE TREE | Keep |
| 02 | Kokkad family · not linked yet | Keep |
| 02, 03 | Kokkad family · age 59 | Keep |
| 12 | Joy's wife · from the Chempakamattom family | Joy's wife |
| F4b | Kokkad family · not linked yet · age 33 | Kokkad family · not linked yet |
| 04 | Joy's grandson, so not his brother | Joy's grandson · can't be linked |
| 02, 03, 08 | Add a new person | Keep |
| 04, 09, F5b, F6b | Add "Appachan" as a new person | New person: "Appachan" |
| 08 | Type a name to see if they are already in the tree. | Type a name to check the tree. |
| 09, F5b | No one called "Jojy" yet. | Keep |

The reason-line rule that follows: **at most two parts, strongest first.** A link ("Joy's wife", "Mini's son") stands alone. Otherwise the family, then one of "not linked yet" or the age.

The new-person row: the plus circle carries "add", so the label can lead with what matters. `New person: "Appachan"` fits one line for names up to about 12 letters; the old wording wrapped at 8.

### Form, sheets, phase 2

| Frame | Old | New |
|---|---|---|
| 10 | Jojy will be Joy's brother. You can add their father's name later. | Jojy will be Joy's brother. |
| 11 | This person will be Joy's brother or sister. | Keep |
| F5c | Appachan will be Ouseph's father. | Keep |
| 07 title | Thomas can't be linked as Joy's brother | Thomas can't be Joy's brother |
| 07 sentence | Thomas is Joy's grandson, so he can't also be his brother. | Thomas is Joy's grandson. |
| 07 buttons | Open Thomas's page · Choose someone else | Choose someone else · Open Thomas's page (this order) |
| W7 sheet (new) | not drawn | Title: Father or mother? Rows: Baby is Thomas's father · Baby is Thomas's mother |
| 16 | Is Ouseph also Lissy's father? · Yes, Ouseph is Lissy's father · No · Not sure | Keep the title and "Yes, Ouseph is Lissy's father"; drop "No"; keep "Not sure" |
| F6b | Add to the Kokkad family | Keep |
| F6c | She is someone's sister · Choose her brother or sister | Keep (matches the live rows on that screen; each line fits) |
| F6d header | KOKKAD FAMILY men with no wife added | KOKKAD FAMILY |
| F6d | Father of Tony and Tina · age 62 | Tony and Tina's father (only when Mini is their mother) |
| F6d | Add her husband · He is not in the tree yet. | Add her husband |

### Still two lines at 375 after these changes

| What | When | What to do |
|---|---|---|
| Status line with Undo beside it | The two names and the relation pass about 33 letters: "Linked Mariakutty as Thomas's mother." | Let it wrap. A name is never cut (6.6). Undo stays beside the text, 48 high |
| `New person: "…"` | A typed name over about 12 letters | Let it wrap; the typed name must show in full |
| "Add a child of …" at the third step | A name over about 10 letters | Let it wrap. Do not drop the name |
| "Add Mariakutty's brother or sister" | Names over about 12 letters, and any name under 360 wide | Let it wrap |
| Titles: "Mariakutty's brother or sister" | Long names | Titles may wrap; 6.7 is about labels, add rows and status lines |
| F6c choice rows | Always two lines by design (answer, then what happens next) | Leave: each line is short and the second is what makes the answer clear |

Rows on the **live app** that the frames show and that also break 6.7. Not part of this work; listed so they are not lost:

| Where | Now | Suggest |
|---|---|---|
| Person page (01, 05) | Add a relative / Father, mother, wife, child, brother or sister | Add a relative (no second line; with Tony's answer 8 every relation is always there) |
| Person page (01) | Add a brother or sister / You don't need their father's name. | Add a brother or sister |
| Person page (05) | Add Joy's father / Name not added yet. Also the father of Jojy. | Add Joy's father / Also Jojy's father |
| Family page (F0) | Joy's wife · from the Chempakamattom family | Joy's wife |
| Person page | Add a son or daughter | Keep, or "Add a child" to match the family page. Tony's call |

---

## 6. Findings

Rule numbers are RULES.md.

### Blockers (build)

**Blocker 1. The status line and Undo must be in view on landing.** Frames 05, 06, F4c.
Tapping Jojy links him and returns to Joy's page. The add row was at the foot of the page; the status line is under the top bar. If the page returns to where it was, the line is off screen and the one safety net is never seen.
Hurts: everyone, elders most.
Fix: the status line stays fixed under the top bar while the page scrolls. The page lands with the new row in view. Both are in view at once at 100% and 200% text.

**Blocker 2. Offline must not hide the link or Undo.** Not drawn.
Today "You're offline. Your changes will be sent when you're back online." replaces every other line (`StatusLine` in `app/src/beta/ui/chrome.tsx`). Offline, the person would link Jojy and see no "Linked …" and no Undo.
Hurts: anyone with poor signal.
Fix: the result line with Undo shows first; the offline line sits under it. Undo removes the waiting change. Add one frame.

### Majors: wireframe fixes before the build

**W1. Copy breaks 6.7 to 6.9.** Frames 04, 05, 06, 07, 08, 10, 12, 14, 16, F1a, F1b, F2a, F4, F5b, F6d.
Status lines carry knock-on links and missing-data notes; family rows and reason lines run to two and three lines.
Hurts: everyone who reads slowly. Tony's words: "too much cognitive load".
Fix: the tables in section 5, string for string.

**W2. The head's brother row sits under the children and reads like theirs.** F1a, F1b.
"Add a brother or sister of Ouseph" is directly under the list of Joy's brothers and sisters. With the second line gone it is the only row near them that says "brother".
Hurts: elders; anyone in a hurry.
Fix: **"Add Ouseph's brother or sister"**, name first, the same shape as "Add Ouseph's father or mother". Put it below the hairline that closes Ouseph's line, since a brother starts a new line. Order at the foot: "Add a child of Ouseph" on the line, hairline, the head's row, hairline, "Add someone to this family". Test as in section 2.

**W3. A small family has no way to add a brother or a child on the page.** F1c.
Joy and Mini: only "Add Joy's father or mother" and the foot row. Tony's words were "right now it's not clear how to, for example, add a brother". This frame keeps that problem in the state where most adding is done.
On the illustrator's conflict (README choice 9): Tony's answers 5 and 8 come after section 6 of the plan, so they win. "A family of one or two shows only the foot row" no longer holds.
Fix: a head always has their rows, whatever the size of the family:
- above: "Add Joy's father or mother" (while both are missing)
- one step in, after the wife or husband: "Add a child of Joy" (when the head has a wife, husband or child on the page)
- after the line: "Add Joy's brother or sister" (while the head has no parent on the page)
People who are not heads keep the plan's rule: a child row only where they already have children on the page. A family of one shows the parent row, the brother or sister row and the foot row. All one line each.

**W4. A second mother is not drawn anywhere.** Missing frames.
Tony's answer 8 is the newest rule and no frame shows it.
Hurts: the build, which will have to invent it.
Fix: add three frames. The "Add a relative" sheet lists every relation with no note beside Mother. The find screen is the usual one, "Tony's mother". After: `PARENTS` shows Joy, Mini and the second mother, each a normal row; the status line is "Linked Lissy as Tony's mother." with Undo. A second mother is never passed on to brothers and sisters. No warning anywhere. If the data change for two mothers moves to phase 2, record that here first; the app must never answer "already has a mother".

**W5. "No one called … yet." can be wrong, and it sends people to make a duplicate.** Frame 09.
The plan lists names one letter away in phase 1, and the spellings elders vary (Jojy and Joji, Ouseph and Ousep) only in phase 2. With no confirmation sheet, the find screen is the only check left. Telling someone "No one called "Joji" yet." when Jojy is there makes the duplicate this work exists to stop.
Fix: draw the near-miss state: under `IN THE TREE`, Jojy with his usual line, above `New person: "Joji"`. No "Did you mean" header; a close name is simply listed. Move the spelling variants (plan story 10) into phase 1.

**W6. At 200% text the find screen loses its title and the add row.** Frame 13.
The title is scrolled away, one guess shows, the next is cut by the keyboard, and "Add a new person" is under the keyboard. The person this hurts most sees the least.
Fix, keeping Tony's answer 4: keep the frame but (a) the field's screen-reader name carries the title, (b) the cut row is cut mid-row so it is clear the list goes on, (c) the keyboard's action key closes the keyboard.
Question for Tony (does not stop the build): at 150% text and above, when there are guesses, open without the keyboard? Build it as a one-line switch.

**W7. Nothing asks "Father or mother?" for a person with no Man or Woman set.** Missing frame.
The plan put that question on the confirmation sheet. The sheet is gone.
Fix: when the place is "father or mother" and the tapped person has no Man or Woman set, a small sheet asks. Title "Father or mother?", two choice rows "Baby is Thomas's father" and "Baby is Thomas's mother", a visible Close. This is a question the app cannot answer, not a confirmation, so it does not go against Tony's answer 2.

### Majors: build requirements

B-req 3 (Undo takes back everything), B-req 5 (Undo and Edit targets), B-req 8 (rows must not move under the finger), B-req 9 (show that more guesses exist). See section 8.

### Minors: wireframes

**W8. Captions.** The F4 heading says "3 taps"; it is 2. F5b says "no guesses" but shows a typed name; the before-typing state is frame 08's hint. Frames 05, 06 and F4c captions still say "what came with it"; rewrite to match 6.8.

**W9. The row that can't be linked looks the same as the rows that can.** Frame 04. Same avatar, same chevron. Keep it tappable (the tap explains why) but drop its chevron, so shape as well as words mark the difference (7.2).

**W10. The form sentence has a tick.** Frames 10, 11, F5c. "Jojy will be Joy's brother." is not saved yet; a tick means "done" on the status line. Remove the tick; set the sentence in `meta`, `inkMuted`.

**W11. Phase 2 question, frame 16.** "No" and "Not sure" look the same and do the same. Drop "No".

**W12. No frame at 320 wide.** Draw 02 and F1a at 320 (steps of 24, as 5.5).

**W13. F1b right edge.** Check the gutter is 20 on every row once the second line is gone (4.1).

**W14. Which head gets a parent row once one parent is added.** F5d. Rule to note: the family page offers a parent only for a head with no parent on the page; a missing second parent is added from the person's page.

**W15. F6d.** A married man must still be reachable by typing (answer 8), so the picker needs the find field in phase 2.

### Minors: rules and the live app

**R1. Change the rules first (9.4).** 1.1 (family page has no black button except "Add the first person"; "Find or add a relative" has none; the loop sheet and the Father or mother sheet have none), 4.3 (`IS IT ONE OF THESE?`, `IN THE TREE`), 5.4 and 5.5 (the quiet row; a parent row above a head, which is an add row that is first, not last; the head's brother or sister row), 5.6 (second lines on add rows, see the live-app table in section 5), 6.3 (a result line may carry one "Undo" link and then has no timer), 6.8 (one pattern, "Linked Jojy as Joy's brother."), and the plan's section 6 line about families of one or two. DESIGN.md: the quiet row as a component (48 high, plus 22 in a 32 circle of `surface`, one line of `meta` in `inkMuted`, no chevron), the find field ("Type a name"), the status line with Undo.

**R2. Tokens and shapes are right.** Thread lines in `border`; quiet rows 48; person rows unchanged; text 16 and over; `inkMuted` on white is 8.5:1; no new colour; no black button on the find screen; the form keeps its one black Save. The find screen's top bar has Back and no right action, as other inner screens.

**R3. A chevron means "opens" on other lists of people (5.2); here a tap links.** The live pickers already work this way, and Undo covers the surprise. The screen-reader hint must say "links", not "opens" (B-req 10).

---

## 7. Wireframe fixes before the build (short list)

1. **Copy, everywhere:** apply section 5 (W1). This is the largest change and the one the build copies most directly.
2. F1a, F1b: one-line rows; the head's row reworded and moved below the hairline (W2).
3. F1c: the head's three places (W3).
4. Second mother: three frames (W4).
5. Find screen with a close spelling listed (W5).
6. New frames: offline with Undo, after Undo, "Father or mother?" (Blocker 2, W7).
7. Frame 13 with a clear cut row (W6).

Small, in the same pass: W8 to W15.

If time is short, do 1, 2 and 3 and build from those; 4 to 7 can be built from the words in this file.

---

## 8. Requirements the build must meet

Things a drawing cannot show.

**Undo and the status line**

1. **(Blocker)** The status line is fixed under the top bar while the page scrolls, and the page lands with the new row in view.
2. **(Blocker)** Offline: the result line and Undo still show; the offline line sits under it.
3. **(Major)** Undo takes back every change the link made, in one step: the link, the mother that came with it, the brothers and sisters, an unnamed father made for the two, husband and wife shown by it. Afterwards the tree is as it was. A test compares before and after for every row of the plan's level 1 table.
4. No timer on a line that has Undo. It clears on leaving the page, on the next change, or on Undo. After Undo: "Undone. Jojy is not Joy's brother now." (no Undo on that line; it follows the usual 10 seconds).
5. **(Major)** Undo is a 48 high target that does not overlap Edit in the top bar above it (8.1, 8.2). When Undo is present the line is at least 48 high, with 8 clear between the two targets. At 200% it stays beside the text, as frame 14.
6. If another phone changed the same people and Undo can no longer be done cleanly, nothing changes and the line says: "Couldn't undo. Jojy's family was changed."
7. Undo only on links to someone already in the tree. A new person is removed from their own page.

**The find screen**

8. **(Major)** When scrolling closes the keyboard, rows must not move under the finger. Keep the list's scroll position; only the held add row moves. A touch that began as a scroll never counts as a tap.
9. **(Major)** When more guesses exist than fit above the held row, the next row shows partly (cut mid-row, at least 24 px), so it is clear the list goes on. 375 × 812 shows two full rows; that is fine as long as the third peeks.
10. Screen reader, on arrival: focus is in the field, whose name is "Joy's brother or sister. Type a name". Then one announcement: "2 people it could be. Jojy first." Rows: "Jojy, Kokkad family, not linked yet. Links Jojy as Joy's brother." A row that cannot be linked: "Thomas, Joy's grandson. Can't be linked." The add row: "Add a new person as Joy's brother or sister". The list is announced when it settles, not on each letter. Screen-reader names may be longer than the visible label; 6.7 is about what is seen.
11. Screen reader, on landing: the status sentence is announced, then "Undo" is the next stop after the top bar. Its name is "Undo linking Jojy as Joy's brother".
12. Keyboard: opens on arrival where the browser allows; where it does not (iPhone Safari), the field shows the focus ring and one tap opens it. The action key reads "done" and only closes the keyboard. It closes on the first scroll movement.
13. The held add row falls back to the plain last row at 150% text and above, under about 420 px of visible height, and when the browser gives no keyboard height. It is one row in both cases, never shown twice.
14. "Add a new person" with nothing typed opens the form with the yellow "Already in the tree?" check still on. It is skipped only when the name is the one just searched.
15. A close spelling is always listed before "No one called …" is shown: one letter away, and y/i, ph/f/p, doubled letters, th/t (W5).
16. Two people with the same name are told apart by the second line every time; a row never shows a name alone.
17. Nothing is refused but a loop. A second mother, father, wife or husband links like any other, with no warning (answer 8). A second parent is never passed on to brothers and sisters.
18. The form opened from the find screen: for a husband or wife, "Family they were born in" does not default to the anchor's family.

**The family page**

19. Rows as in section 2 and W2, W3. A test holds the count on the sample page (5 quiet rows and the foot row on the 15-person page) and that each quiet row is one line at 375 with the sample names.
20. Quiet rows are 48 high targets with the whole row tappable. Screen readers hear "Add a child of Joy"; lines stay hidden from them.
21. After a link or an add from the family page, land on the family page with the new row in view and the status line fixed above.
22. At 150% text and above: flat list, each quiet row after the people it belongs to, the head's brother or sister row and the foot row each divided by a hairline.

**Copy**

23. Every new string is checked against 6.1 to 6.10 (6.11). A test renders each label, add row and status line at 375 with the sample names and fails if one wraps, apart from the cases listed in section 5.

**Checks**

24. 320 wide and 200% text: no sideways scroll, nothing cut, every target 48 or more, on the find screen, the status line with Undo and the family page.
25. The whole flow with the network off, then on: link, Undo, link again.
26. On real phones: iPhone Safari and Android Chrome for the keyboard and the held row; VoiceOver and TalkBack once through "Joy's brother is already in the tree".
27. Count kinds of change on the server with no names (answer 7): a new person, a link to an existing person, an Undo. The share of Undo is the measure of wrong taps.
28. With people: "add Joy's brother from the family page" (section 2), and after linking Ouseph as Thomas's father, ask "who is Thomas's mother now?" to see that the page, not the sentence, tells them.

---

## 9. The illustrator's doubts, answered

| Doubt | Answer |
|---|---|
| Only two guesses fit above the keyboard at 375 × 812 | Fine. The best guess is first; make the third peek (B-req 9). Do not shrink rows to fit three |
| Frame 13: the add row is under the keyboard at 200% | Accept with the three guards in W6; ask Tony about opening without the keyboard at large text |
| Long reason lines wrap | Now a rule: at most two parts (section 5). A long name may still wrap; never cut it |
| F1c shows a parent row though section 6 says foot row only | The brief is right and should go further: Tony's later answers override section 6 (W3) |
| Wording of the loop sheet | Right idea; shorter in section 5, and swap the button order |
| Wording of the status sentences | Replaced by 6.8: two people and the relation only |
| "Father of Tony and Tina" in the husband picker | Only when she is their mother; "Tony and Tina's father" |
| The second line, "A brother or sister of Joy, Jojy and the others" | Remove. Position answers it where a parent is on the page, and the head's own row answers it where none is (section 2) |
| Unlinkable example is a loop, not "a different father" | Correct, given answer 8 |

---

## 10. What works

- **2 taps to connect two people already in the tree, from either page.** The north star is met.
- "Add a new person" is always last and always in view at normal text, and carries the typed name. Making someone new is never the first thing offered.
- Every guess says why it is there, and no guess is shown when there is no reason (frame 08).
- The header is a question, "Is it one of these?", in the family's own words. No "match", "suggestion" or "duplicate" anywhere.
- One find screen behind both pages, with the same title, guesses and result.
- The result is in the status line, not a toast, and names both people (6.3, 2.5), in the voice the live app already uses.
- The quiet rows sit where the person will appear, and the thread lines carry on through them. With one-line labels the family page stays a page you read.
- The family page loses its black button (1.1).
- The landing pages (06, F4c) already show what the link changed, which is what lets the sentence be short.
- The loop sheet changes nothing and says why.
- 200% frames (14, F1b) wrap in one column with nothing cut.
