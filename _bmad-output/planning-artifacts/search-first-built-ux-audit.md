# Search first when adding a relative: audit of the built screens

**Date:** 27 Dec 2026
**By:** Sally (UX)
**Audited:** the built app at commit `c5d6d38`, not deployed. `app/screenshots/beta-40` to `beta-47`, the 18 older `beta-*` shots re-rendered in `86a3739`, and a local run of the mock build at 375 × 812, 320 wide and 200% text for the states the set does not cover (family-page link, second mother, offline link and Undo, new person, the relation sheet).
**Against:** the two wireframe audits, the owner's answers (section 8 of `search-first-add-relative.md`), `design/veedu/RULES.md` and `DESIGN.md`.

All names are the repo's fictional sample family. Nothing here has been tested with elders, and nothing was checked on a real phone.

---

## 1. Verdict

**Pass with fixes.** No blocker. Three majors to close before families get it: two are small code changes, one is a ten-minute check on two real phones.

The round-2 decisions are built as decided: family page "A only", person page in RULES order with "Add a relative" under the details, the outlined "Add … as a new person" when nobody matches, quiet add rows everywhere, no black button on either page. One planned part is not built (the foot row, m1).

---

## 2. Findings

### Blocker

None.

### Major

**M1. The guesses offer a grandmother as a mother.**
Where: Tony's page, "Add a relative", Mother. Not in the screenshot set; seen in the local run.
Problem: under `IS IT ONE OF THESE?` the only guess is Mariakutty, "Ouseph's wife". She is already Tony's grandmother. One tap makes her his mother too. The line does not say how she is related to Tony, so nothing warns the reader. This is the screen's first answer to the owner's "a second mother" case, and it is a wrong link.
Fix:
1. A guess is never someone who is already the person's ancestor or descendant (father, grandmother, son, grandchild), in any place. With no other guess, show "Type a name to check the tree."
2. When such a person is found by typing, their second line says the tie to the person first: "Tony's grandmother". They stay linkable (answer 8), and the reader sees what they are about to do.
3. Add this state to the screenshot script: "Tony's mother" with Mini already added.

**M2. "Saved" shows on the find screen before anything is done.**
Where: beta-41, beta-42, beta-43, beta-44. Also "Ouseph's father or mother" opened from the family page.
Problem: a green tick and "Saved" sit above "Tony's brother or sister" while the person is still choosing. Read plainly, it says the brother is saved. It breaks 6.4 on a new screen, so the "open deviations" note does not cover it. It is not only a fast-script effect: on a slow connection the earlier change finishes saving while the find screen is open, and the line appears there.
Severity: major by rule, low harm (nothing is lost, and it goes after 10 seconds). Not a blocker.
Fix: on the find screen the status line shows warnings only ("You're offline…", "Couldn't save. We'll try again."). No "Saved", "Saving…", "Updated just now." and no result line carried from the page before. Re-shoot beta-41 to 44.

**M3. The keyboard rules have not been seen on a phone.**
Where: every find-screen shot; none shows a keyboard.
Problem: the owner's answer 4 and round-2 requirements 12 and 13 are about the keyboard. In the browser test the field is focused on arrival, the action key is "done", and at 200% with a guess the field is not focused. That is all a screenshot can show. Whether the keyboard opens, whether "Add a new person" is held above it, whether the first scroll closes it without a row moving under the finger: unknown.
Fix: before it goes to families, one pass on iPhone Safari and one on Android Chrome (round-1 requirement 26):
1. Tony, "Add a brother or sister": the keyboard is open, or one tap on the field opens it. Kuttan and "Add a new person" are both in view.
2. Scroll the list: the keyboard closes, and no row is tapped by the scroll.
3. Type "Babu": the outlined "Add Babu as a new person" is above the keyboard.
4. Larger text, same screen: no keyboard until the field is tapped.
5. Tap Kuttan: the line with Undo is under the top bar and Kuttan's row is in view.
If 1 or 3 fails, hold the release.

### Minor

**m1. The foot row opens the empty form, not the find screen.**
Where: family page, "Add someone to this family" (beta-47, last row).
Problem: RULES 5.5 says all four rows open the find screen. The build notes leave the foot row for phase 2. The form still asks "Already in the tree?", so a duplicate is caught, but the rule and the app disagree (9.4).
Fix: change the sentence in 5.5 to "The parent row and the child row open the find screen; the foot row opens the form until phase 2", and add a line under "Open deviations". Build the person-first foot row next.

**m2. A link from "Already in the tree?" has no Undo.**
Where: beta-12, beta-13 ("Linked Tony as Joy's son.").
Problem: 6.3 gives Undo to every link to someone already in the tree. This link was confirmed with "Yes, it's the same Tony", so the risk is lower, but the same sentence now comes with Undo on one path and without on another.
Fix: use the same link-with-Undo there. Or narrow 6.3 to "a link made from the find screen".

**m3. The same guess for every place.**
Where: beta-41, and "Ouseph's father or mother" from the family page.
Problem: Kuttan, "Kokkad family · not linked yet", is offered as Tony's brother, Ouseph's son and Ouseph's father. As the father of a man of about 88 he is a poor guess, and one tap links him.
Fix: for a father or mother place, guess a not-linked person only when their age is known and fits (older than the child). Otherwise no guess for that reason.

**m4. Result lines still follow to the next page in the reference shots.**
Where: beta-40 ("Added Kuttan." on Tony's page), beta-47 ("Undone. Kuttan is not Tony's brother now." on the family page), beta-12 and beta-13.
Problem: the old 6.4 deviation (a line carried for 2.5 seconds). At a person's pace it clears; the script moves faster. The reference set should not show a rule being broken.
Fix: a 3-second pause in the script before these shots. No app change for this release.

**m5. The plus does not grow with the text.**
Where: beta-28, beta-29, and the find screen at 200%.
Problem: at 200% the label is about 32 px and the plus is still 20 px, so the sign that says "add" is the smallest thing on the row for the people who see least. The tick on the status line has the same fault.
Fix: scale the plus and the tick with the text size, to 32 at most.

**m6. The teal couple thread still shows in the flat list at 200%.**
Where: beta-29 (short teal strokes between Ouseph and Mariakutty, Joy and Mini).
Problem: round 2, m4, still open. 5.5 says steps and lines go at 150% and above.
Fix: hide it there, or add "the couple thread stays" to 5.5. One or the other.

**m7. The relation sheet says everything twice.**
Where: beta-07, and "Add to Tony's family" in the local run: "Father / Tony's father", "Mother / Tony's mother", seven times.
Problem: 14 lines to read where 7 would do; the title already names Tony.
Fix: drop the second lines. Keep the screen-reader names as they are.

**m8. With Undo, the result line wraps for most real names.**
Where: local run: "Linked Rosamma as Tony's mother." takes two lines at 375; beta-45 fits only because "Kuttan" is short. At 320 every name wraps.
Problem: none that needs a change. Round 1 allowed it for long names; in practice it is the usual case (Mariakutty, Rosamma). The line stays whole, Undo stays beside it, 48 high.
Fix: none. Do not shorten the sentence. Note in 6.7 that the line with Undo may take two lines.

**m9. A young person's page is mostly add rows.**
Where: beta-39, beta-40: Tony has three relatives and four add rows ("Add a relative", "Add Tony's wife", "Add a child", "Add a brother or sister").
Problem: `WIFE` and `CHILDREN` are headers over a lone grey row. The rows are quiet enough that the people still lead, so this passes. It is the page most likely to look like a form.
Fix: none now. Watch it in the test with people; if it reads as busy, an empty group could fold into "Add a relative".

---

## 3. The six flows

| Flow | Taps | Result |
|---|---|---|
| An existing brother, from the person page | 2: "Add a brother or sister", Kuttan | Pass. Lands on Tony's page with Kuttan's row in view and "Linked Kuttan as Tony's brother." with Undo (beta-45) |
| A child of Ouseph, from the family page | 2, after a scroll to the end of his line | Pass. Lands on the family page, Kuttan under Ouseph on the line, the line with Undo fixed on top |
| A new person | Add row, type, "Add Babu as a new person", Man, Save | Pass. The name is carried into the form; "Babu will be Tony's brother or sister."; then "Added Babu as Tony's brother." Typing Babu again lists him as "Already Tony's brother" |
| Undo | 1 | Pass. The row goes; "Undone. Kuttan is not Tony's brother now." (beta-46). Kuttan is back under `NOT LINKED YET` |
| A second mother | 3 and a name: "Add a relative", Mother, type, tap | Pass, with M1. No warning; Mini and Rosamma both show as "Mother" |
| Offline | The same | Pass. The result line with Undo stays, the yellow offline line sits under it; after Undo, "Undone…" sits above the offline line |

No duplicate was made by mistake on any path. The wrong link in M1 is the one way the flow can mislead.

---

## 4. Visual hierarchy

- **People outrank add rows on both pages.** Avatar, black name, chevron, 76 high, against a thin plus and one grey line, 48 high. beta-36 and beta-10 show it best.
- **Nothing is loud that should be quiet.** No black button on the family page, the person page or the find screen. The only outlined button is "Add Babu as a new person", where it is the one thing to do (beta-44).
- **Nothing is too quiet to find.** "Add a relative" is in view on arrival at 375 and at 200% (beta-40, beta-28). The hint and the parent row no longer read as two grey sentences: the plus and the 16 gap part them (beta-47). Undo is a blue underlined link beside the sentence, clear of Edit.
- "Add a child of Ouseph" sits six rows below Ouseph, after Tina's household (beta-36). The words name him, so it passes. Watch it in the test.
- Rows that can't be linked have no chevron (beta-43), as round 1 asked.

---

## 5. Copy, RULES 6.7 to 6.10

Every visible string was checked.

| String | Result |
|---|---|
| Tap a person to add their relatives. | Pass |
| Add Ouseph's father or mother | Pass. One line at 375; wraps at 320 (allowed) |
| Add a child of Ouseph · Add someone to this family | Pass (6.9) |
| Add a relative · Add Tony's wife · Add a child · Add a brother or sister | Pass. No second lines |
| Add to Tony's family / Tony's brother or sister / Type a name | Pass |
| Is it one of these? · In the tree | Pass |
| Kokkad family · not linked yet | Pass |
| Tony's father · can't be linked · Already Tony's sister | Pass |
| Chempakamattom family · also in the Kokkad family | Pass. Wraps; a long family name, never cut (6.6) |
| Add a new person · New person: "Kutan" | Pass |
| No one called "Babu" yet. · Add Babu as a new person | Pass |
| Joy can't be Tony's brother / Joy is Tony's father. / Choose someone else / Open Joy's page | Pass (2.5) |
| Linked Kuttan as Tony's brother. · Linked Kuttan as Ouseph's son. · Added Babu as Tony's brother. | Pass (6.8). Two people and the relation, nothing more |
| Undone. Kuttan is not Tony's brother now. | Pass |
| Babu will be Tony's brother or sister. | Pass |
| Father / Tony's father (the sheet) | m7 |
| Saved (on the find screen) | M2 |

Ages keep to their word ("age 33", "about 88"): the break falls after the dot (beta-13, beta-29).

---

## 6. Against the round-2 decisions

| Decision | Built |
|---|---|
| Family page "A only": hint, parent row, one child row per top line, quiet foot row, no black button | Yes. Two quiet rows and the foot row, before and after a link. The foot row's target is m1 |
| Person page in RULES order, "Add a relative" under the details, once | Yes |
| Outlined "Add … as a new person" only when a typed name finds nobody | Yes. Quiet row while people are listed, close spellings included (beta-42) |
| Keyboard: open on arrival; closed at 150% and above when there are guesses; closes on scroll | Focus behaves as decided in the browser. Not seen on a phone (M3) |
| Undo: fixed line, 48 high, clear of Edit, no timer, offline too | Yes |
| 320 wide and 200% text: nothing cut, no sideways scroll, targets 48 or more | Yes |

---

## 7. What works

- Two taps and no typing to link someone already in the tree, from either page, with Undo in view.
- The page lands on the new row every time, with the sentence fixed above it.
- A close spelling finds the person ("Kutan" lists Kuttan), so the quiet "New person" row is never the only answer when a match exists.
- The not-found state is one sentence and one button.
- The loop sheet says why in the family's words and changes nothing.
- Offline is the same flow with one extra yellow line.
- The family page reads as people first at 9 people; the add rows sit at the edges and do not move when the family grows.
- At 200% the find screen opens with the guess in view and no keyboard.

---

## 8. To add to the screenshot set

The second mother (after M1), a link from the family page, an offline link with Undo, the find screen at 200% and at 320, and the relation sheet. All were checked by hand for this audit and are not in `app/screenshots/`.
