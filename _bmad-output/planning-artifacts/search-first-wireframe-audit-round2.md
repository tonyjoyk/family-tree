# Search first when adding a relative: wireframe audit, round 2

**Date:** 27 Dec 2026
**By:** Sally (UX)
**Audited:** `design/wireframes/search-first/` round 2 (frames 01 to 17c, F0 to F6d, M1 to M5, O1 to O3, P1 to P5)
**Against:** round 1 (`search-first-wireframe-audit.md`), the expert opinion (`family-page-add-expert-opinion.md`), the owner's answers (section 8 of `search-first-add-relative.md`), `design/veedu/RULES.md` and `DESIGN.md`.

All names are the repo's fictional sample family. Nothing here has been tested with elders yet.

---

## 1. Decisions

**Verdict: pass with fixes. Build can start.** No frame needs redrawing first; the three changes below can be built from the words in this file.

| Question | Decision for the build |
|---|---|
| Family page | **A only.** Hint, parent row above the head, one child row closing each top line, plain foot row. **Drop B** (the extra rows while the family is small). Option 1 capped stays the fallback, not built |
| Quiet add row | **Pass as specified**, on the family page, person page, pickers and the find screen |
| "Add a new person" on the find screen | **Quiet while people are listed. An outlined button when nobody is listed** (frame 09) |
| Person page order | **Do not move brothers and sisters up.** Keep parents, wife or husband, children, brothers and sisters. Move the one "Add a relative" row from the foot to directly under the details, so an add row is in view on arrival |

What the build does differently from the drawings:

1. Family page: no child rows on Jojy's and Joy's lines in M1. Build M2 and M3 as drawn.
2. Person page: groups in RULES order, not the order in 01, 05, 06, 17c and P1 to P4. "Add a relative" sits under the details, once, and is gone from the foot.
3. Find screen, nobody listed after typing: an outlined button under the message, not the quiet row above the keyboard.

---

## 2. Family page: A, without B

I recommended option 1 in round 1. The 30-person frames change my mind, and they also count against B.

**Where the expert is right and I was wrong**

- My main point was that option 1 "answers Joy's child on the page". At 30 people, capped at five, it does not: O3 gives rows to Baby and Jojy and none to Joy, Thomas, Annie or Babu. The cap goes by page order, so who gets a row looks random. A rule the reader cannot see is worse than no row.
- Uncapped, option 1 shows ten grey rows among 30 people. That is the form-like page the owner asked us to avoid.
- M3 is calm and has one rule at any size: the rows are at the edges, the people are in the middle.

**Why not B**

- B is on only while the family has three lines or fewer. A grandfather with three married children already has four lines. Most families pass the cap in the first sitting, so the teaching window is short.
- When the fourth line appears, every extra row goes at once, while the person is in the middle of building (F5d: three rows gone after one add). The trigger is a count nobody can see. The expert rejected idea E because "the page looks different on each visit"; B has the same fault, once.
- B adds little. In the smallest family (M2) A and B draw the same page. B only adds rows on a married child's line, for a short time.
- The owner asked whether the rows are worth it if people open the person anyway. With the person page fixed (section 4), they are not.

**What A costs, plainly**

| Task | Taps to the find screen |
|---|---|
| Ouseph's father or mother | 1 |
| A child of the head (Joy's brother, when Ouseph heads the page) | 1, after scrolling to the end of his line |
| A child of Joy, any family size | 3: Joy, "Add a relative", Son. Or 2 and a scroll: Joy, "Add a son or daughter" |
| Joy's brother, from Joy | 3: Joy, "Add a relative", Brother |

Two more taps than a row in place, and no hunting. The expert's point holds: the extra tap is cheap; not finding the way is what costs.

**Build rules for the family page**

1. Under `ELDEST FIRST`: the hint "Tap a person to add their relatives."
2. Above a head who has no parent on the page: "Add Ouseph's father or mother".
3. Closing each top line (one per head): "Add a child of Ouseph".
4. Last, after a hairline: "Add someone to this family". No black button, except "Add the first person" on an empty family.
5. No other add rows, at any size. The rows never appear and disappear as the family grows.
6. Which lines get a row is one function, so the fallback is a small change.

**Fallback and test.** Run the expert's test (his section 4) on the built page. If fewer than four in five elders reach the find screen for "add Joy's brother" and "add a child for Thomas" unaided, switch on a child row for every line whose parent has children, up to five rows. Decide from the test, not before.

---

## 3. Quiet add row

**Pass.** It does what the owner asked: people outrank add rows on every page.

Findable and tappable enough, for these reasons:

- It keeps the two things elders rely on: a plus and words that start with "Add". Both are in the same column as avatars and names, so the eye meets them where people are.
- 16 px, weight 500, 8.45:1 on white. It is grey, but far from the pale grey that reads as switched off.
- The whole row is a 48 px target with a pressed state.
- Dropping the chevron is right. On every list a chevron means "opens this person". A plus means "adds".

Guards for the build:

1. Never lighter or smaller than the spec: `inkMuted`, 16/22, weight 500, plus 20 px with a 2 px stroke. Person second lines stay weight 400, so the add row is not mistaken for one.
2. One step up is agreed now, in case the test shows elders missing the row (two or more in five): the label and plus go to `ink`. Still no circle and no chevron.
3. Change RULES 5.4 and add the row to DESIGN.md before the screens change (9.4).

### "Add a new person" on the find screen

How loud it is should follow the risk of a duplicate.

| State | Frames | Treatment |
|---|---|---|
| People are listed (guesses, results, a close spelling) | 02, 03, 04, 04b, 12, 17b | Quiet row, as drawn. The listed people are the better answer |
| Nothing typed, no guesses | 08 | Quiet row, as drawn. The hint "Type a name to check the tree." comes first |
| A name is typed and nobody is listed | 09, F5b | **Outlined button** (RULES 2.2), 56 high, full width, 16 under "No one called "Jojy" yet.". Label: **Add Jojy as a new person**. The held row above the keyboard is not shown in this state, so the action appears once |
| Empty tree | 11 | Straight to the form, as drawn |

Why: in 09 the quiet row is the only thing to do on the screen, in grey, 200 px below the message, against the keyboard. That is the one place where quiet hurts. Everywhere else quiet is correct, because a loud "new person" beside real matches invites the duplicate this work exists to stop.

The button shows only after the list has settled and the close-spelling check (round 1, B-req 15) found nobody.

---

## 4. Person page: keep the order, one add row in view

**Not a good trade.** Do not move brothers and sisters above parents.

- It reorders a page people read, to help one add row. Most visits are to look, and the first questions are "whose son, whose husband".
- It stops working when it is needed. Joy has seven brothers and sisters in the 15-person family: about 530 px of rows, so "Add a brother or sister" is below the fold again, and parents and wife are now far down too.
- It helps the brother and not the child. The illustrator's own note: Joy's child still needs a scroll.
- The live page already has an order people have learnt.

**Build this instead**

- Groups stay in RULES order: `PARENTS`, wife or husband, `CHILDREN`, `BROTHERS AND SISTERS`. Each group keeps its own quiet add row, last in the group.
- **One quiet row, "Add a relative", directly under the person's details and above the first group.** It opens the sheet in 17a, which lists every relation in words.
- It is the same row that closed the relatives; it moves and is not shown twice. The hairline that sat above it at the foot goes.
- A page with no relatives at all stays as RULES 5.6 has it: one `RELATIVES` group with the likely place, then "Add a relative".
- Screen reader: "Add a relative of Joy".

Why this one:

- It is in view on arrival on every page, short or long, at 375 and at 200%.
- It covers every relation, not only brothers.
- It matches the family page's hint word for word: "Tap a person to add their relatives" leads to a page whose first row is "Add a relative".
- All seven relations fit in the sheet at 375 × 812 (17a), so "Brother" is read without scrolling.
- The group order needs no rule change.

Cost: Joy's brother is 3 taps from the family page (Joy, "Add a relative", Brother), where the sibling-first page gives 2 when the list is short. I accept that for a page that does not move.

Rejected: a compact line "Add: parent · brother or sister · child". Three targets side by side break 2.6 and 8.2 and fall apart at 200% (8.3).

---

## 5. The owner's four questions

| # | Question | Recommendation |
|---|---|---|
| 1 | Drop "Add Ouseph's brother or sister" from the family page? | **Yes.** It is the row most likely to be tapped by mistake (Jojy becomes Joy's uncle, round 1 W2). It stays on Ouseph's page, and "Add a relative" there is in view |
| 2 | No keyboard at 150% text and above, when there are guesses? | **Yes, frame 13.** With the keyboard (13b) the title is gone, one guess shows and the add row is hidden, for the people who see least. One tap on the field opens it. With no guesses, the keyboard opens at every size, as the owner asked |
| 3 | Brothers and sisters first on the person page? | **No.** Keep the order; move "Add a relative" under the details (section 4) |
| 4 | Quiet "Add a new person" on the find screen? | **Yes while people are listed. No when nobody is listed:** an outlined button there (section 3) |

---

## 6. Findings

Round 1's two blockers are answered in the drawings (05, 05b) and stay as build requirements 1 and 2. No new blocker.

### Major

**M1. Person page drawn sibling-first.** Frames 01, 05, 06, 17c, P1 to P4.
Fix: section 4. After a link the page still lands with the new row in view and the status line fixed (B-req 1); with brothers and sisters last, that means landing scrolled to Jojy's row.

**M2. B's rows vanish as the family grows.** M1, F5d.
Fix: section 2, A only.

**M3. In the not-found state the only action is the quietest thing on the screen.** 09, F5b.
Fix: section 3, the outlined button.

### Minor

**m1. The hint and the parent row read as two grey sentences.** M1 to M3, F5d. Same colour and size, 35 px apart.
Fix: 16 between the hint and the first row; the hint stays weight 400 with no plus and starts at the gutter.

**m2. Ages split from their word at deeper steps.** M3 ("Annie's daughter · age" / "31"), F5d ("age" / "66").
Fix: a non-breaking space in "age 31" and "about 88", so the break falls after the dot.

**m3. The peek of the next guess is too thin to read as a row.** 13 (dots only), 02w (14 px).
Fix: change B-req 9 to "at least 24 px at 375 and wider; at 320, or at 150% text and above, any visible cut of the next avatar or name is enough". Do not shrink rows to gain it.

**m4. The teal couple thread still shows in the 200% flat list.** M4a, M4b. RULES 5.5 says lines go at 150% and above.
Fix: follow the live app. If it hides the thread there, hide it here; "Ouseph's wife" already says it.

**m5. "Add a son or daughter" on the person page, "Add a child of Joy" on the family page.** P1, P3.
Fix: one word for one thing. Person page: **Add a child**. The sheet keeps Son and Daughter. The owner's call, as in round 1.

**m6. Captions to correct** if the frames are redrawn: 01, P1, P2, M1 and F5d describe G and B.

### Copy, RULES 6.7 to 6.10

Checked every visible string. Round 1's table is applied.

- **6.7 one line at 375:** passes. The wraps left are the ones round 1 allowed: long names with Undo (17c), the live offline line (05b), and the parent row at 320 (M5).
- **6.8 only what happened:** passes. "Linked Jojy as Joy's brother.", "Added Appachan as Ouseph's father.", "Undone. Jojy is not Joy's brother now."
- **6.9 one person:** passes. "Add a child of Joy".
- **6.10 clear before short:** passes, with the new strings here: "Add Jojy as a new person" (longer than `New person: "Jojy"` on purpose; it is a button and says what it does) and "Add a child" (m5).
- "Tap a person to add their relatives." passes 6.1 and 6.7.

### Rules to change first (9.4)

| Rule | Change |
|---|---|
| 1.1 | Family page: no black button except "Add the first person". Find screen: none; an outlined "Add … as a new person" only when nobody is listed |
| 5.4, DESIGN.md | The quiet add row replaces the plus-in-a-circle row everywhere |
| 5.5 | The hint, the parent row above a head, a child row on each top line, the foot row. No other add rows on a family page |
| 5.6 | "Add a relative" sits under the details, once, with no second line. "Don't: an add row above the people it adds to" keeps its meaning for group rows; "Add a relative" is the one exception. Group order unchanged |

---

## 7. Build requirements that changed

Numbers are round 1's section 8. Everything not listed stands.

| # | Round 1 | Now |
|---|---|---|
| 9 | Next guess peeks at least 24 px | As m3 |
| 12 | Keyboard opens on arrival | At 150% text and above, with guesses, it stays closed until the field is tapped. One switch |
| 13 | Held add row above the keyboard, with fall-backs | Also not shown when a name is typed and nobody is listed; the outlined button takes its place |
| 19 | 5 quiet rows and the foot row on the 15-person page | **2 quiet rows and the foot row** on the 15-person and the 30-person page (parent row, "Add a child of Ouseph"). A test holds the count at both sizes and after F5d |
| 20 | Quiet rows 48 high | Add: one component on every page, to the spec in the wireframes' README, with section 3's guards |
| 22 | Head's brother or sister row at 150% | Gone with the row. Flat list: hint, parent row, people, child row, foot row |
| New 29 | | Person page: groups in RULES order; "Add a relative" directly under the details, once; in view on arrival at 375 × 812 and at 200% text. A test checks it on Joy's full page and on a page with seven brothers and sisters |
| New 30 | | Family page add rows come from one function (which lines get a row), so the fallback in section 2 is a small change |
| 28 | Test with people | Use the expert's seven tasks. Add: "add a child for Joy" on the 30-person page, and "add someone who is not in the tree" to check the not-found button is seen. Note every missed quiet row (section 3, guard 2) |

---

## 8. What works

- The find flow: 2 taps and no typing to link someone already in the tree, with Undo in view, offline too.
- The quiet row makes every page read as people first. P2 and M3 show it best.
- The 30-person frames. Without them this decision would have gone the other way.
- A second mother links like any other relation, with no warning (17a to 17c).
