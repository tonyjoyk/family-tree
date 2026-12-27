# Backlog batch 1: wireframe audit

**Date:** 27 Dec 2026
**By:** Sally (UX)
**Audited:** `design/wireframes/backlog-batch-1/` (sheets item-1 to item-4, frames 1a to 4c, `svg/`)
**Against:** `backlog-batch-1-spec.md`, `design/veedu/RULES.md` and `DESIGN.md`, the live screens `beta-10`, `-12`, `-17`, `-18`, `-34`.

All names are the repo's sample family. Nothing here has been tested with elders. Figures were checked at true size (the 2x PNGs scaled to 1x) and again with a light blur (1.2 px) to stand in for reading without glasses. The removal finding 3-M2 is read from the model code, not run.

---

## 1. Verdicts

| Item | Verdict | In one line |
|---|---|---|
| 1 Figures in avatars | **FAIL** (one frame to redraw: 1d) | Man and "not added" are the same shape at 48. Everything else passes |
| 2 Household label | **PASS WITH FIXES** | Label and hairline do not line up; label looks like a second hint |
| 3 Remove sheet | **PASS WITH FIXES** | Layout passes. Three copy fixes, words only |
| 4 Same-family couple | **PASS WITH FIXES** | Case A passes. Case B breaks its line in the wrong place and leaves off the age |

Items 3, 2 and 4 can be built from the words in this file, once the frames named in 2-m2, 3-m1, 4-M2 and 4-m1 are drawn and the 3-M2 model test is run. Item 1 is last in the build order, so its redraw blocks nothing.

**Must fix before build**

1. Item 1: do not draw a third figure. A person with no gender added keeps today's letter. (1-C1)
2. Item 1: redraw the man's hair. No line across the face. (1-M1)
3. Item 2: the hairline between households starts at the gutter, where the label starts. (2-M1)
4. Item 2: the label is `ink`, not grey, so it is not read as a second hint. (2-M2)
5. Item 3: end with "Removing Joy can't be undone.", not "This can't be undone." (3-M1)
6. Item 3: check what the family page looks like after 3a, and say it if the family splits. (3-M2)
7. Item 3: "Joy's wife and 4 children stay in the tree.", not "5 of Joy's relatives". (3-M3)
8. Item 4, case B: two lines, never a wrap in mid-phrase, and keep the age. (4-M1)
9. Item 4: draw the couple with children before the build. (4-M2)

---

## 2. Item 1: man and woman figures. FAIL on the figure set

**What passes.** Ink on the family tint, no new colour (7.1). Woman reads at once, at 48 and blurred: the hair ring changes the outline. Greyscale strip holds for man against woman (7.2). Head is clear of the circle edge. Row height, thread lines, family squares, add rows and the "In memory" tag are unchanged (5.1, 5.4, 5.5). 320 and 200% frames pass: avatars stay 48, nothing is cut (8.3).

### Critical

**1-C1. Man and "not added" cannot be told apart at 48.** The only difference is one 2 px stroke inside a head 10 px wide. At true size it is a speck; blurred, the two are the same figure. The spec's own check ("differ by shape alone, at 48") fails. The risk is worse than a lost cue: a person with no gender reads as a man.
*Fix:* drop the third figure. A person with no gender added keeps **today's letter** on the family tint. The spec already names this as its fallback. Then the page has three marks that differ in outline: single head (man), head with hair (woman), letter (not added). Delete `figure-not-added.svg` and `figure-not-added-72.svg`. Redraw 1d and re-check at 1x.

### Major

**1-M1. The man's hair line reads as a slash across the face.** The spec asks for "one short hair line across the top of the head". The drawing is a diagonal chord from the left temple to the top right, through the face. At 72 it looks like a ball with a stripe.
*Fix:* draw the hair as a cap on the top third of the head: a chord from temple to temple at about y 6.5 on the 24 grid, with the cap above it **filled in `ink`**. This is the one fill in the set; a filled cap survives 48 px, a line does not. If Tony wants no fill, use the plain head for the man; with 1-C1 fixed it no longer clashes with anything.

**1-M2. Four brothers are four identical avatars (1f).** Yes: figures lose the power to tell same-gender rows apart. Today's letters do it weakly (B, J, J, T; Tony and Tina are both T). The name at 19/600 carries it, and photos come next batch. Accept, with a gate.
*Fix:* make the spec's "Open Thomas" check a release gate for item 1, on the four-brothers page, built against today's page. If more than one in five elders is slower or opens the wrong brother, hold item 1 until photos ship. Do not add a letter badge.

### Minor

**1-m1. Screen-reader rule is built on matching words.** "Add man or woman unless the second line says son, daughter, wife…" will break when a line changes.
*Fix:* decide from the relation the line was built from, not its text. Add nothing when the line names a gendered relation (the person-page lines "Father", "Mother", "Son", "Daughter", "Wife", "Husband" included). Otherwise "Ouseph, man. Kokkad family, about 88." No gender: nothing (6.5). Avatar stays hidden (8.6).

**1-m2. Placeholder.** Option A passes; B fails (see open point 2). The faint figure is #868A93 on white, 3.5:1, enough for a graphic. The dashed ring and white ground keep it apart from a man by shape, not colour (7.2).

**1-m3. Mariakutty is mint on the family page (1a) and slate on Joy's page (1c).** This is in the live app too (`beta-10`, `beta-12`). Once the tint is the only family cue on the avatar, the mismatch shows more.
*Fix:* out of scope here. Add a backlog line: one tint per person on every screen.

**1-m4. Rules first (9.4).** DESIGN.md "Person row" still says "Avatar 48 with the first letter".
*Fix:* update it and add the figure, sizes, strokes and licence note before the screens change.

---

## 3. Item 2: household label. PASS WITH FIXES

**What passes.** One line at 375 and 320 with the sample names and with "Chempakamattom Mariakutty" (6.7). Wraps uncut at 200% (8.3). Not a target; each row is still one target (5.2, 8.2). No steps or lines (5.5). A lone person has no label (2e). The shorter hint "Tap a person to link them." is right. The screen-reader sentence is right.

### Major

**2-M1. The label and its hairline do not line up.** The label starts at the gutter (20). The hairline above it starts at the text column (82). An inset hairline means "next row in the same list", so the label reads as a stray line of Kunjamma's row. At 200% (2c) it is worse: every row has the same inset hairline, so nothing marks where a household starts or ends.
*Fix:* under `NOT LINKED YET`, the hairline **between households** runs from the gutter (20) to the right gutter, at every text size. It sits above the label, or above the row when the next household is one person. Hairlines inside a household at 150% and over stay inset at the text column. So: full width means "a new household"; inset means "same household". The same full-width hairline already closes a line in `ELDEST FIRST` (4b).

**2-M2. The label looks like a second hint.** In 2d the hint "Tap a person to link them." is followed 16 below by "Jojy, Jaya and 3 more", both grey 16 px. They read as one two-line note.
*Fix:* label in **`ink`**, 16/22, weight 500. It stays well under the names (19/600). The hint stays `inkMuted` 400.

### Minor

**2-m1. The label floats.** 16 above and 4 below, but the row's own padding puts the avatar 18 under the label. It sits midway between the hairline and its rows.
*Fix:* 24 above the label when it follows a hairline (4.1 allows 24), 4 below.

**2-m2. Missing frame: a lone person after a household.** Only "lone, then household" is drawn.
*Fix:* draw Jojy's household, then Rosamma, at 375 and 200%, with the 2-M1 hairline. No label on Rosamma.

**2-m3. Header at 200% (2c).** "NOT LINKED YET" and "4 people" wrap side by side into two ragged columns.
*Fix:* at 150% and over the count drops to its own line under the header. Also settle the header's form: the spec writes "· 4 people", the frames draw a gap and no dot. Use the live form.

**2-m4. Screen readers cannot tell where a household ends.**
*Fix:* wrap each household of two or more in a group named by the full sentence ("Jojy, Jaya and Kiran. Not linked to the rest of the family yet."). Hide the visible label from the reader so it is not heard twice.

---

## 4. Item 3: Remove sheet. PASS WITH FIXES

**What passes.** Title, black "Keep Joy", red "Remove Joy" link last, stacked (1.1, 2.4, 2.5, 2.6). 320 and 200% frames wrap cleanly; the buttons grow (8.3). No person is named twice. "No longer be linked to Joy" is rightly gone.

Copy checked case by case against 6.1 to 6.10 and the editorial check for unclear "this" and "it":

| Case | Spec | Finding | Use |
|---|---|---|---|
| Nobody stays | "This removes Joy for everyone and can't be undone." | Pass | As spec |
| Three or fewer stay | "Mini, Tony and Tina stay in the tree. This can't be undone." | 3-M1, 3-M2 | "Mini, Tony and Tina stay in the tree. Removing Joy can't be undone." |
| One stays | "Mini stays in the tree. This can't be undone." | 3-M1 | "Mini stays in the tree. Removing Joy can't be undone." |
| More than three, or one unnamed | "5 of Joy's relatives stay in the tree. …" | 3-M3 | "Joy's wife and 4 children stay in the tree. Removing Joy can't be undone." |
| Wife or husband drops off the page | "Mini stays in the Kokkad family, not linked yet. This can't be undone." | 3-M1 | "Mini stays in the Kokkad family, not linked yet. Removing Joy can't be undone." |
| A parent drops off | "Anu stays in the Kokkad family, not linked yet. …" | 3-M1 | Same pattern, "Removing Tina can't be undone." |
| Both kinds | "Anu stays in the Kokkad family, not linked yet. Roy stays in the tree. …" | 3-m1 | "Roy stays in the tree. Anu stays in the Kokkad family, not linked yet. Removing Tina can't be undone." |
| No name | "This removes this person for everyone and can't be undone." | 3-m2 | "This removes them for everyone and can't be undone." |

### Major

**3-M1. "This can't be undone." points at the wrong thing.** After "Mini stays in the Kokkad family, not linked yet.", "This" reads as Mini's state. That is false: she can be linked again. An elder may think Mini is lost for good.
*Fix:* the last sentence names the act: **"Removing Joy can't be undone."** The nobody-stays case keeps its one sentence. Change spec rule 5 to match.

**3-M2. 3a may hide the biggest result.** With Joy gone, Tony and Tina have no father on the page. Reading `generations.ts`, the page then splits in two groups, and one group goes under `NOT LINKED YET`. "Mini, Tony and Tina stay in the tree" is true but leaves out the thing the user will see next. Spec rule 4 covers only a wife or husband who drops off the page.
*Fix:* before the build, add a model test: remove Joy from the `beta-12` family and read the page. If anyone moves to `NOT LINKED YET`, the sheet says: **"Mini, Tony and Tina stay in the tree, not linked to the rest of the family. Removing Joy can't be undone."** It reuses Tony's sentence from item 2. If nobody moves, keep the plain sentence.

**3-M3. "5 of Joy's relatives" suggests others do not stay.** "5 of" reads as a part of a larger group.
*Fix:* name the roles, as the live sheet does: "Joy's wife and 4 children stay in the tree." One unnamed among three or fewer: the same form ("Joy's wife and 2 children").

### Minor

**3-m1. Both kinds at once is not drawn.** It is the longest body. *Fix:* draw it at 320 and 200%, with made-up names; put the plain "stays in the tree" sentence first so "Kokkad family, not linked yet" is not read as "not in the tree".

**3-m2. "This removes this person"** repeats "this". *Fix:* "This removes them for everyone and can't be undone." The title has just said "this person".

**3-m3. Apostrophes.** The frames use straight ' and the table uses curly ’. *Fix:* one form, whichever the app's strings use.

---

## 5. Item 4: a couple born in the same family. PASS WITH FIXES

**Is it clear to an elder?** Case A, yes. Annie sits under Thomas on the teal thread with "Thomas's wife": the picture every other couple on the page uses, with no new part (7.4). Case B is clear in its words and unclear in its drawing. The rule that picks A or B cannot be seen, but each page reads right on its own, and that is enough.

**What passes.** Every person shows once; the count is right. No line crosses an avatar or text (5.5). Case A at 200% puts Annie straight after Thomas (4a-200). Not showing the wife twice is the right call.

### Major

**4-M1. Case B breaks its line in the worst place.** At 375 the line wraps as "Ouseph's son · Annie's / husband" and "Mathew's daughter · / Thomas's wife" (4b). At 320 and 200% the same. A name is split from its relation, or a dot is left hanging. The frame notes say "the line wraps"; it should never wrap inside a phrase. Leaving the age off also makes Thomas look like a person with no age, on a page that sorts by age.
*Fix:* two lines, always, at every width. RULES 5.3 allows one extra `meta` line.

```
Thomas                         Annie
Ouseph's son · age 59          Mathew's daughter · age 55
Annie's husband                Thomas's wife
```

The second line is the same as every other row. The extra line is the husband or wife, `meta`, `inkMuted`, no dot, 4 below. It is not a target (5.2). Screen reader: "Thomas. Ouseph's son, age 59. Annie's husband."

**4-M2. No frame shows the couple with children.** That is the usual case. The spec says children hang under the father. In case B Annie then has no children under her in Mathew's line, while a daughter who married into another family gets a "Children: Bibin, Binu" row (5.3).
*Fix:* draw case A and case B with two children, at 375. Children under the father only. Annie gets no "Children:" row: her extra line names Thomas, and the children are on the same page under him. Check the third step (5.5) in the same frame.

### Minor

**4-m1. Husband under wife is not drawn.** Case A when only Annie has a parent on the page: Thomas sits under her, "Annie's husband". *Fix:* one frame at 375.

**4-m2. A to B is a jump.** Adding Annie's father later moves her from under Thomas to Mathew's line. *Fix:* no design change. Add the e2e check that the status line still names only the two people linked (6.8) and that focus lands on the page top, not on a row that moved.

**4-m3. Same tint is the only sign Annie was born a Kokkad (7.2).** Her words are the same as a married-in wife's. *Fix:* none on the family page; her person page says "Kokkad family" in the heading. Record it as accepted.

**4-m4. Rules first (9.4).** *Fix:* add both cases and the 5.3 extra line to RULES 5.5 before the build.

---

## 6. 320 and 200% frames

All frames pass 8.3: one column, nothing cut, no sideways scroll, avatars 48. Three things seen that are in the live app already and are not batch 1 work: a dot left hanging at a wrap ("Joy's daughter · / age 33"); "Add Ouseph's father or mother" on two lines at 320 (6.7 is a 375 rule); and "Chempakama / ttom" broken off a syllable in an unstepped row at 200% (2d). Put the third on the backlog: 5.5 asks for syllable breaks.

---

## 7. The four open points for Tony

| # | Point | Recommendation |
|---|---|---|
| 1 | Ink figure on the family tint, no letter on top | **Agree, with one change.** Two figures, not three: a person with no gender keeps the letter (1-C1). Redraw the man's hair (1-M1). Gate the release on the four-brothers check (1-M2) |
| 2 | Placeholder: solid and faint in a dashed ring, or fully dashed | **A, solid and faint.** B breaks the head into dots at true size and reads as damage. The dashed ring already says "not added" |
| 3 | Label carries the names, header carries "not linked yet", the screen reader hears the full sentence | **Agree.** With the label in `ink` and the hairline from the gutter (2-M1, 2-M2) |
| 4 | Case B: words only, age left off | **Words only: agree. Age left off: no.** Keep "Ouseph's son · age 59" and put "Annie's husband" on its own line under it (4-M1). Clearer, and no row looks as if its age is missing |

---

## 8. Round 2 (27 Dec 2026, wireframes at commit e4a5eb9)

Checked: every round 1 finding against the round 2 frames, the README and the updated spec. Frames read at true size. Still not tested with elders. No frame needs a redraw; what is left is for the builder, in code.

| Item | Round 1 | Round 2 | In one line |
|---|---|---|---|
| 1 Figures in avatars | FAIL | **PASS** | Two figures and the letter differ in outline at 48, blurred and in greyscale. The release gate stays |
| 2 Household label | PASS WITH FIXES | **PASS** | Hairline from the gutter, label in `ink`. One wrap to fix in code (B1) |
| 3 Remove sheet | PASS WITH FIXES | **PASS** | All eight bodies are right. The split is real; the page after it is a separate fix (below) |
| 4 Same-family couple | PASS WITH FIXES | **PASS** | Case B is two lines with the age, at 375, 320 and 200% |

### Findings, one by one

| Finding | Status | Note |
|---|---|---|
| 1-C1 third figure | Fixed | No "not added" figure. Letter for no gender, "?" for a placeholder with no gender. Files deleted |
| 1-M1 man's hair | Fixed | Filled cap above a chord at y 7. Blurred, it stays a dark top; the woman stays a ring (`1d-true-size-blur`) |
| 1-M2 four brothers | Fixed in spec | Release gate written. Not run: it needs elders. `1f` shows four identical avatars, as expected |
| 1-m1 screen-reader rule | Fixed in spec | Decided from the relation. Builder to implement |
| 1-m2 placeholder | Fixed | Option A drawn, B dropped |
| 1-m3 one tint per person | Not done | Named in the spec, but not yet a line in `backlog.md` |
| 1-m4 rules first | Open, by design | Builder updates DESIGN.md before the screens |
| 2-M1 hairline | Fixed | Full width between households, inset inside one (`2a`, `2c`, `2f`) |
| 2-M2 label colour | Fixed | `ink` 500. No longer reads as a second hint |
| 2-m1 spacing | Fixed | 24 above after a hairline, 16 after the hint, 4 below |
| 2-m2 household then lone person | Fixed | `2f` at 375 and 200% |
| 2-m3 header at 200% | Fixed | Count on its own line; live form, no dot |
| 2-m4 screen-reader group | Fixed in spec | Builder to implement |
| 3-M1 "This can't be undone" | Fixed | "Removing Joy can't be undone." in every frame |
| 3-M2 the split | Fixed, with a new finding | Model run done; `3a` says the family splits; `3a-after` drawn. See "The split" |
| 3-M3 "5 of Joy's relatives" | Fixed | "Joy's wife and 4 children" |
| 3-m1 both kinds | Fixed | `3d` at 320 and 200%, plain sentence first |
| 3-m2 "this person" twice | Fixed | "This removes them for everyone…" |
| 3-m3 apostrophes | Fixed | Straight, as the app's strings |
| 4-M1 case B line | Fixed | Two lines, age kept, breaks only between phrases (`4b`, `4c`) |
| 4-M2 couple with children | Fixed | `4d`, `4e`: under the father only; no "Children:" row on Annie |
| 4-m1 husband under wife | Fixed | `4f` |
| 4-m2, 4-m3, 4-m4 | Fixed in spec | Tests, the accepted note, and RULES 5.5 first |
| Section 6, syllable break | Not done | Not yet a line in `backlog.md` |

### New, small: for the builder, in code

**B1. One phrase rule for every second line.** Item 4 breaks only between phrases. Item 2's frames do not: "Jojy's son · age / 34" (`2f` at 200%), and "Tony's mother · from the / Chempakamattom family" (`3a-after`). *Fix:* build every row's second line from phrases, on every screen. Join the words inside a phrase with a no-break space (U+00A0); keep a plain space after the dot. A phrase longer than the line still wraps, uncut. Add a unit test on the built string.

**B2. Case B extra line.** Keep the 4 gap above "Annie's husband" at every text size, so it is not read as a wrapped part of the line above (`4c`). No dot, not a target.

**B3. The cap is the one fill.** `fill="currentColor"` on the cap path only; the placeholder's cap takes `border`, like its stroke. Check 48 on a 1x Android screen: the cap must stay a solid top, not a grey smear.

**B4. Lead, not builder:** add three lines to `backlog.md`: one tint per person (1-m3), syllable breaks for long names (section 6), and the split fix below.

### The split: removing Joy

The drawer's finding is right and my round 1 guess was wrong: the larger group stays on top, so Mini, Tony and Tina stay under `ELDEST FIRST` and Ouseph and Mariakutty move to `NOT LINKED YET`.

**The sheet: acceptable as drawn.** "Mini, Tony and Tina stay in the tree, not linked to the rest of the family." is true whichever group stays on top, so it will not need to change again. Do not add a sentence that names Ouseph and Mariakutty: they are not Joy's wife or children, and the sheet would grow to three sentences.

**The page after (`3a-after`): acceptable for this batch, and to be raised as a separate fix.** It is today's model, not something batch 1 adds; nobody is lost; one link puts it right. But it reads wrong to an elder, in three ways:

- The family's eldest man is "not linked yet" on his own family's page.
- The Kokkad page now opens with Mini, who is "from the Chempakamattom family".
- `ELDEST FIRST` heads a group that no longer holds the eldest.

*Fix to raise (model, outside batch 1; do it before the demo tree and the elder test):* in `generationsFor`, the group that stays on top is the one that holds the page's eldest born-here line head (Ouseph). Ties: most born-here people, then most people. The test: the `beta-12` family without Joy gives Ouseph and Mariakutty under `ELDEST FIRST`, and "Mini, Tony and Tina" as a labelled household under `NOT LINKED YET`. The sheet's words stay as they are, and then match the page exactly.

Spec open point 5 ("no model change in this batch") is right. It should also say the fix is raised, not dropped.
