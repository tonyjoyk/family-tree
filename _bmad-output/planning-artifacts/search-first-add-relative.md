# Search first when adding a relative

**Status:** plan drafted; Tony answered the open questions on 27 Dec 2026 (section 8). Wireframes in progress. Nothing here is built.
**Date:** 27 Dec 2026
**By:** John (product) and Sally (UX), from Tony's feedback of 27 Dec 2026
**Reads with:** `design/veedu/RULES.md`, `design/veedu/DESIGN.md`, `beta-shared-tree.md` (duplicate warning), `beta-married-in-flow.md` (the "How is Mini part of the Kokkad family?" and "Who is Mini's husband?" screens), `_bmad-output/plan-relations-slots-and-thread-lines.md` (add rows, thread lines, sibling-link fix), `design/wireframes/relations/CONCEPTS.md`, backlog ideas B, C and H.

All people and ages in this file are the fictional sample family used across the repo.

---

## 0. The north star

Tony's words: *"A big part of using the application is so that it is intuitive to make connections between family members. That is the core purpose of the app, adding people and the connections. So we should be solving for that."*

So this is not a tidy-up of the add form. **Connecting two people is the app's main job**, and every screen in this plan is judged by two questions:

1. **How few taps does it take to connect two people who are both already in the tree?**
2. **How hard is it to make a duplicate by mistake?**

And one limit, also Tony's: the app stays minimal. The family page is a calm list you read. We add the least that makes connecting obvious, from both the person page and the family page.

---

## 1. The problem, in plain words

Tony, please check this is what you meant.

**When you add a relative today, the app assumes the person is new. As the tree fills up, that is more and more often wrong.** Joy's brother, or Thomas's father, is usually already in the tree: someone added him from the family page, or from another relative's page. What you want to do is *connect* two people who are both there, not type one of them a second time.

Today the app makes that hard:

- An add row ("Add a brother or sister") opens an empty form. Nothing on it says "he may already be here".
- The check for an existing person runs only after you type the whole name and leave the field. It shows a yellow "Already in the tree?" panel, and matches only a name that is the same or one letter off. Type "Jojy Antony" for someone saved as "Jojy" and it finds nothing, so a second Jojy is made.
- Search is a separate tab. It finds people but cannot connect them.
- When a link is made, the app does not say what else it changed. Add Ouseph as Joy's father and he also becomes the father of Joy's brothers and sisters who had no father. That is right, but nobody was told.
- **The family page, where you see the whole family, has no way to add a relative at all.** It has one button, "Add someone to this family", which opens the same empty form with no relation. To add Joy's child or Ouseph's father you must know to open that person first.

**What you asked for:**

1. Tapping an add row should open a **search** screen, not a form. The cursor is in the search field and the keyboard is open.
2. Before you type anything, the screen already **recommends** the people most likely to be the one you mean, best guess first. One tap connects them.
3. If the guess is not there, **type** to search the whole tree.
4. If the person really is new, **"create new"** is always in reach, right above the keyboard.
5. Once two people are connected, the app should **work out the rest of the family** from it, so you do not link each brother and sister by hand.
6. All four directions (parents above, husband or wife beside, children below, brothers and sisters beside) can be added **from the family page as well as from the person's page**, without making either page busy.

**Why it matters more over time.** With 10 people, most relatives are new. With 150, most are already there. Every missed match makes a duplicate, and a duplicate in a shared tree with no logins is slow to spot and hard to clean up. Two Jojys means two birthdays, two sets of children, and a family page nobody trusts.

**Who struggles today.** Elders, who type slowly and spell names differently each time (Jojy, Joji; Ouseph, Ousep). Anyone at 200% text, where the yellow panel pushes the form off the screen. And Tony, who does most of the connecting and has to remember who is already in.

### Three scenarios

**A. Joy's brother is already in the tree.** Jojy was added last week from the Kokkad family page and sits under `NOT LINKED YET`. Tony opens Joy's page and taps "Add a brother or sister".
- Today: an empty form. Tony types "Jojy", moves to the next field, and the yellow panel offers Jojy. If he types "Jojy Antony" he may make a second Jojy. 3 taps and a typed name at best.
- Wanted: the screen opens with Jojy as the first row: "Kokkad family · not linked yet". Tony taps him, reads "Jojy will be Joy's brother.", and confirms. 3 taps, no typing.

**B. Thomas's father is already in the tree.** Ouseph is in the Kokkad family as the father of Joy and Jojy. Thomas was added later with no parents. Tony opens Thomas's page and taps "Add Thomas's father or mother".
- Today: Tony must know to type "Ouseph" exactly, then answer the yellow panel. Nothing says Thomas will become Joy's and Jojy's brother.
- Wanted: Ouseph is the first row: "Kokkad family · about 88 · father of Joy and Jojy". Tony taps him and reads: "Ouseph will be Thomas's father. Thomas will be the brother of Joy and Jojy." One link joins the whole family, in words, before Save.

**C. Tony's mother is in another family.** Mini is from the Chempakamattom family and is Joy's wife. Tony (Joy's son) has no mother added. He taps "Add Tony's mother".
- Today: an empty form with "Her family: Not sure yet". Typing "Mini" finds her only if the spelling is close.
- Wanted: Mini is the first row, "Joy's wife · from the Chempakamattom family", even though she was born in a different family. She is suggested because of how she is linked to Joy, not because of a family name.

---

## 2. Goals, non-goals, measures

### Goals

1. **Connecting is the default path.** Adding a relative means "look first, then add". An existing person is two taps away when the app can guess them, and a few letters away when it cannot.
2. **A duplicate is hard to make by mistake.** Nobody is added twice because the app did not show they were there.
3. **Every link says what it will do before it is saved**, including changes to other people.
4. **Both pages lead to the same flow.** From the family page or the person page, the same search, ranking, confirmation and automatic connections.
5. **Adding someone new costs one extra tap at most**, and the name typed in search is carried into the form.
6. **The pages stay calm.** No new buttons, no new colours; the family page stays a list you read.
7. Works **offline**, at **200% text**, with a **screen reader**, on a small phone in a mobile browser.

### Non-goals

- Guessing relations nobody asked about ("we think Jojy is Joy's brother" appearing on a page by itself). That is backlog idea H, a later step that would reuse the ranking built here.
- Joining two people who were both added by mistake. This plan prevents new duplicates; cleaning old ones is separate.
- Changing who can be linked. The rules stay: a real father or mother is never replaced, no loops.
- A drawn tree or a map.
- Native keyboard accessory bars. They come with the native apps (phase 3).

### Success measures

There is no tracking in the app, so these are checked by tests and by watching people. If Tony wants live numbers later, the server could count kinds of change (a new person, a link) with no names; that is his call (open question 7).

| Measure (the north star first) | Today | Target |
|---|---|---|
| **Taps to connect two people already in the tree** (scenario A, from the person page) | 3 taps and a full name typed | 3 taps, no typing (2 if links without other effects skip the confirmation, open question 2) |
| **The same, starting on the family page** (add a child who is already in the tree to Ouseph) | cannot be done from the page | 3 taps, no typing |
| **Share of relative-adds that connect an existing person rather than make a new one**, in a usability round where half the relatives are already in the tree | to be counted in the round | every one of the "already in" cases ends as a link |
| **Duplicates made** in that round (5 people, 6 adds each) | to be counted | 0 |
| Scripted cases on the sample tree where the right person is in the first three suggestions | none (no suggestions) | 9 of 10 |
| Scripted cases where a wrong person is the first suggestion | n/a | 0 of 10 |
| Extra taps to add a truly new person | 0 | 1 at most |
| Elders who find "Add a new person" without help | n/a | 5 of 5 |
| Links refused by the server that came from a suggestion row | n/a | 0 |
| Rows added to the sample Kokkad family page (about 25 rows today) | n/a | 6 at most, and none at all on a page with one person |

---

## 3. Proposed flow

### The steps

1. **Tap an add row.** On a person page: "Add a brother or sister", "Add Thomas's father or mother", "Add Joy's wife", "Add a son or daughter", and the rows inside "Add a relative". On the family page: the add rows proposed in section 6.
2. **The find screen opens.** Overline "Add to Joy's family", title "Joy's brother or sister". Under it the search field, with the cursor in it and the keyboard open. Placeholder: "Type a name".
3. **Before typing:** under the header `IS IT ONE OF THESE?`, up to three people the app thinks most likely, best first. Each is a normal person row (avatar, name, one second line saying why, chevron).
4. **Typing** replaces the suggestions with matches from the whole tree under `IN THE TREE`. People who fit the place come first. People who cannot be linked here are still listed, lower down, with the reason on their second line, so nobody adds a duplicate because the person "wasn't there".
5. **"Add a new person"** is an add row (plus avatar), always the last row and always in view: it stays just above the keyboard. Once a name is typed it reads **Add "Jojy" as a new person**.
6. **Tap a person:** the keyboard closes and a sheet says what will happen, in sentences. One black button makes the link. Nothing is saved before that.
7. **Tap "Add a new person":** today's add form opens with the name already filled in and the same kind of sentence under the title ("Jojy will be Joy's brother. You can add their father's name later.").
8. **After either:** back on the page you started from (the person page or the family page), the status line says it back ("Linked Jojy as Joy's brother.").

No black button on the find screen: it is a picker, and tapping a row chooses (RULES 1.1).

### The find screen, top to bottom

```
‹ Back
ADD TO JOY'S FAMILY
Joy's brother or sister
[ search field, focused:  Type a name                ]

IS IT ONE OF THESE?
(J) Jojy                                            ›
    Kokkad family · not linked yet
(T) Thomas                                          ›
    Kokkad family · age 59
─────────────────────────────────── held above the keyboard
(+) Add a new person
[ keyboard ]
```

After typing "tho" (Joy himself is never listed):

```
IN THE TREE
(T) Thomas                                          ›
    Kokkad family · age 59
(T) Thomas                                          ›
    Chempakamattom family · has a different father
───────────────────────────────────
(+) Add "Tho" as a new person
```

### The confirmation sheet

Title: the question in plain words. Body: one sentence per change. Black button: the link, naming both people (RULES 2.5). Outlined: "Choose someone else". A visible Close (8.4).

| Case | Title | Sentences | Black button |
|---|---|---|---|
| A, brother | Is Jojy Joy's brother? | "Jojy will be Joy's brother." "Their father's name isn't added yet." | Yes, Jojy is Joy's brother |
| A2, brother, Joy has a father | Is Jojy Joy's brother? | "Jojy will be Joy's brother." "Ouseph, Joy's father, will be Jojy's father too." | Yes, Jojy is Joy's brother |
| B, father | Is Ouseph Thomas's father? | "Ouseph will be Thomas's father." "Thomas will be the brother of Joy and Jojy." | Yes, Ouseph is Thomas's father |
| C, mother | Is Mini Tony's mother? | "Mini will be Tony's mother." | Yes, Mini is Tony's mother |

If the link cannot be made (it would replace a real father or mother, or make a loop), the sheet has no black button. It says why in today's words ("Thomas and Joy have different fathers in the tree, so they can't be linked as brothers.") and offers "Open Thomas's page" and "Choose someone else". Nothing changes.

### Each relation

| Add row | Screen title | Who can be picked | Man or woman |
|---|---|---|---|
| Add Joy's father or mother / father / mother | "Joy's father or mother" (or the one open place) | Someone who can take an open parent place | Decided by the person picked. If they have no "Man or Woman" set, the sheet asks "Father" or "Mother" as two rows. |
| Add Joy's wife / Mini's husband | "Joy's wife" | Someone not already Joy's wife, and not his parent, child, brother or sister | As the row says |
| Add a son or daughter | "Joy's son or daughter" | Someone whose father place (mother place, from a woman's page) is open | Decided by the person picked |
| Add a brother or sister | "Joy's brother or sister" | Someone who does not have a different real father or mother | Decided by the person picked |
| Add a relative | Today's choice sheet first, then the find screen for the row chosen | as above | as above |

### Nobody to suggest, and the empty tree

- **No one in the tree could fill the place** (the first person in a new tree, or everyone else is ruled out): skip the find screen and open the form, as the married-in flow already does when a family is empty. A search with nothing to find is a wasted step.
- **People exist but none is a good guess:** no `IS IT ONE OF THESE?` header and no weak guesses. One hint line instead: "Type a name to see if they are already in the tree." Then the "Add a new person" row.
- **Typed name finds no one:** "No one called "Jojy" yet." and the row **Add "Jojy" as a new person**. If a name one letter away exists, it is listed under "Did you mean:", as Search does today.

---

## 4. Recommendation ranking

### Principles

1. **A suggestion must have a reason the user can read.** The second line says it. If we cannot say why in a few words, we do not suggest.
2. **How people are already linked beats everything.** "Joy's wife" is a far better reason than a shared family name.
3. **A family name alone is weak; a name is nothing.** Two people in the Kokkad family may be cousins. Two people called Thomas are just two people called Thomas. Family narrows the list; a name never creates a suggestion before typing.
4. **Age only rules out or breaks ties.** Many people have no age added. A missing age never hides someone; a known age that makes the relation impossible does.
5. **No guess is better than a bad guess.** At most 3 before typing (what fits above the keyboard), at most 5 if the keyboard is closed. None when nothing passes the bar.
6. **Never suggest what cannot be linked.** Every suggestion has passed the same checks as the link itself.

### Never suggested, for every relation

The person themself; "Name not added" placeholders; anyone already in that relation to them; their own parents, grandparents, children and grandchildren (a loop); their husband or wife (except for that place); anyone the link would refuse because it replaces a real father or mother.

These people still appear when searched by name, with the reason on the second line, so the user sees they exist.

### The rules for each relation

Tiers are tried in order. Within a tier: closest age first when both ages are known, then eldest first, then by name.

**Brother or sister of Joy**

| Tier | Who | Second line says |
|---|---|---|
| 1 | A child of Joy's father's wife or mother's husband, whose other parent place is open | "Mariakutty's daughter · age 66" |
| 2 | Born in Joy's family, on the family page as "Not linked yet", no father or mother added | "Kokkad family · not linked yet" |
| 3 | Born in Joy's family, no father or mother added, age within 20 years of Joy's | "Kokkad family · age 59" |
| 4 | Born in Joy's family, no father or mother added, no age | "Kokkad family" |
| Left out | Another family with no link to Joy's parents; a known age gap over 25 years; anyone with two real parents who are not Joy's | |

**Father of Thomas** (mother: the same, with "wife" and "mother" swapped)

| Tier | Who | Second line says |
|---|---|---|
| 1 | The husband of Thomas's mother | "Mariakutty's husband · about 88" |
| 2 | The father of someone who shares Thomas's mother | "Father of Joy and Jojy" |
| 3 | A man born in Thomas's family, 16 to 60 years older, who already has children | "Kokkad family · about 88 · father of Joy and Jojy" |
| 4 | A man born in Thomas's family, 16 to 60 years older, or with no age and "Not linked yet" | "Kokkad family · about 88" |
| Left out | Women (for the father place); anyone younger than Thomas or less than 16 years older, when both ages are known; Thomas's brothers and sisters | |

For a mother, tiers 3 and 4 use women who are in Thomas's family by marriage (the wife of a man born there), since a mother is usually from another family: "Ouseph's wife · from the Chempakamattom family".

**Wife of Joy** (husband: the same, swapped)

| Tier | Who | Second line says |
|---|---|---|
| 1 | The mother of Joy's children, when she is not linked to Joy | "Tony's mother" |
| 2 | A woman shown as "Not linked yet" on Joy's family page, from another family, with no husband added | "Not linked yet in the Kokkad family · from the Chempakamattom family" |
| Left out | Anyone with a husband added (still linkable through search: a second marriage); Joy's sisters; a known age under 18; anyone born in Joy's own family with no other signal | |

Only two tiers, on purpose. "A woman of about the right age" is not a reason to suggest a wife.

**Son or daughter of Joy**

| Tier | Who | Second line says |
|---|---|---|
| 1 | A child of Joy's wife with no father added | "Mini's son · age 36" |
| 2 | Born in Joy's family (from a woman's page: her husband's family), "Not linked yet", no father added, 16 to 60 years younger or no age | "Kokkad family · not linked yet · age 33" |
| 3 | Born in that family, no father added, 16 to 60 years younger | "Kokkad family · age 33" |
| Left out | Anyone older than Joy or less than 16 years younger when both ages are known; Joy's brothers and sisters | |

### How the second line is written

Strongest reason first, then at most one more fact, joined with " · ". The same parts in the same order every time: the link ("Mini's son"), else the family ("Kokkad family"), then "not linked yet", then the age. Ages use today's words ("age 59", "about 88"). At 200% text the line wraps; it is never cut.

### How this avoids wrong suggestions

- Tier 1 and 2 reasons are facts already in the tree, not guesses.
- The lower tiers need two things to agree (same family and an open parent place), and a known age can only remove someone.
- Three rows at most, so a weak fourth guess is never shown.
- A suggestion is never linked by the tap alone: the sheet says what will happen first.
- The header is a question ("Is it one of these?"), not a statement.
- Tests hold the ranking to the sample tree: ten scripted cases, the right person in the first three for nine, no wrong first row.

### Search while typing

- Matches called names, full names and family names, as Search does today, plus names one letter away in the same list (today those appear only when nothing else matches).
- Order: people who fit the place before people who do not; among those, a suggested person first, then names that start with what was typed, then names that contain it.
- Phase 2 adds the spellings elders vary: "y" and "i" (Jojy, Joji), "ph" and "f" or "p" (Ouseph, Ousep), doubled letters (Lissy, Lisy), "th" and "t".

---

## 5. Automatic connections

Tony asked: once a connection is made, connect everybody in the family. Our answer: **yes for what the link itself means, shown before saving; ask for what is only likely; never for what could be wrong and hard to undo.**

The recent review fix (a sibling link no longer spreads parents to other brothers and sisters) stays. This plan adds the missing half: the app says what it will change, and asks about the rest in one tap.

### Why not connect everyone silently

- Families have half-brothers, second marriages, and children raised by an uncle. "Joy's brother" does not always mean "the same father and mother as all of Joy's other brothers and sisters".
- The tree is shared and has no undo. A wrong link on one person is fixed in a minute. A wrong link spread to eight people may not be noticed for weeks.
- People edit on two phones, sometimes offline. A change that touches many records is the kind most likely to clash.

### Three levels

**Level 1: done with the link, and always shown in the sentence.** These follow from what the relation means. Most already happen in the code today; what is new is that the sheet and the form say them.

| When you make this link | This also happens | The sentence |
|---|---|---|
| Jojy is Joy's brother; Joy has a father, Jojy has none | Jojy gets Joy's father (and mother, if she is there and Jojy has none) | "Ouseph, Joy's father, will be Jojy's father too." |
| Jojy is Joy's brother; neither has a parent | One "Name not added" father is made for both | "Their father's name isn't added yet." |
| Jojy is Joy's brother; Jojy has a "Name not added" father shared with Thomas | That unnamed father becomes Joy's father; his children come along because he is one unknown man | "Thomas, Jojy's brother, will be Joy's brother too." |
| Ouseph is Thomas's father; Ouseph has children | Thomas is their brother. Nothing extra is stored: brothers and sisters are the people who share a parent | "Thomas will be the brother of Joy and Jojy." |
| Ouseph is Joy's father; Joy had a "Name not added" father shared with Jojy | Ouseph takes that place for both | "Ouseph will be Jojy's father too." |
| Ouseph is Joy's father; Joy's mother Mariakutty has other children with no father | They get Ouseph too, and Ouseph and Mariakutty are shown as husband and wife if neither has one (today's behaviour, today unannounced) | "Ouseph will also be the father of Lissy." "Ouseph and Mariakutty will be shown as husband and wife." |
| Tony is Joy's son; Joy has a wife and Tony has no mother | Tony gets Mini as mother (today's behaviour) | "Tony will be Joy's son, and Mini's son." |

If the list of people is long, name the first three and count the rest ("…and 4 others"), with a "Show all" link in the sheet.

**Level 2: likely, so ask. One question, after the link.** Never done silently.

| After this link | The question | Why not automatic |
|---|---|---|
| Jojy is Joy's brother. Joy got Jojy's father Ouseph. Joy's sister Lissy (same mother) has no father | "Is Ouseph also Lissy's father?" | Lissy may have a different father |
| Ouseph is Thomas's father. Ouseph has one wife, Mariakutty; Thomas has no mother | "Is Mariakutty Thomas's mother?" | A second marriage |
| Mini is Joy's wife. Joy's children Tony and Tina have no mother | "Is Mini the mother of Tony and Tina?" | A first wife may be their mother |

Each is a small sheet: the question, a row per answer ("Yes, Ouseph is Lissy's father", "No", "Not sure"), and nothing changes unless "Yes". "Not sure" and Close leave it for later; the person then shows as the first suggestion on the open place, with the reason ("Father of Joy and Jojy").

Phase 1 does not build the question sheets. It gets the same result through ranking: after Joy and Jojy are linked, "Add Lissy's father" offers Ouseph first. Phase 2 adds the question so the user is led to it.

**Level 3: never worked out by the app.**

- Replacing a real father or mother. Refused, with the reason, as today.
- Making two people husband and wife because of a brother or sister link.
- Treating two people as related because they share a family name, a name, or an age.
- Joining two people who have different real fathers as full brothers.
- Changing anyone's name, birthday or birth family as a side effect of a link.
- Joining two named people into one.

### One thing to notice

Adding a father already passes to the mother's other children (row 6 above), while linking a brother does not spread. Both are defensible, but today neither is announced. This plan keeps both and makes both visible. If Tony prefers one rule ("always ask before changing a third person"), row 6 moves to level 2 (open question 3).

---

## 6. Adding from the family page

Tony: *"I still don't see the option in the main family page to easily add more children to Joy, or if I want to add Joy's parents… We need to keep the app minimal while still making it intuitive… this can either be done from the main family page or within the profile page, and we need to support both of these flows."*

### Today

The family page is a list with thread lines: each parent, their wife or husband under them, their children one step in on a grey line. At the foot is one black button, "Add someone to this family", which opens the empty form with no relation. Nothing on the page adds a relative. To add Joy's child you tap Joy, then "Add a son or daughter": two taps, but only if you know to go there.

So the distance is short. **What is missing is that the page does not show where a relative can be added.**

### Five ideas

The sample Kokkad page has about 25 rows: Ouseph and Mariakutty, eight children, some with a wife or husband and children.

**Idea 1. Add rows on the lines, where the next person would sit.**
A small add row closes each parent's line: "Add a son or daughter of Joy" after Tina, at her step; "Add a son or daughter of Ouseph" after his last child. Above each head of the family, one ghost row: "Add Ouseph's father or mother". These are the "line add rows" drawn in Concept 4 (48 high, a small plus, one line of text; smaller than a person row on purpose). Only where a line already exists: a person with no children on the page gets none.
- *Minimal?* Adds about 5 or 6 rows to the 25. Each sits exactly where the result will appear, so there is nothing to work out. No new control, no new rule beyond 5.4.
- *Elders:* strongest. The row says in words what it does and where. Nothing hidden.
- *200% text:* the steps and lines go at large text, so the rows sit in one flat list. They still read correctly because each names the person. They wrap to two or three lines; the page gets longer.
- *Gap:* no place for a wife or husband, or for a first child of someone with none. Those stay on the person's page and the foot row.

**Idea 2. Edges only.**
Only two kinds of row: "Add Ouseph's father or mother" above each head, and one "Add a son or daughter of Ouseph" at the foot of each top line. Nothing inside. One hint under the header: "Tap a person to add their relatives."
- *Minimal?* The calmest: 2 or 3 rows.
- *Elders:* clear for what it offers. But "add a child to Joy" is still not on the page; Tony's own example is not answered.
- *200% text:* no problem.

**Idea 3. An "Add relatives" mode.**
The page stays as today. One link under the title, "Add relatives". Tapping it shows every open place as a ghost row in position (parents above heads, a wife or husband place under each person without one, a child row on every line), with a line at the top: "Tap a place to add someone. Done". "Done" returns to the calm page.
- *Minimal?* The normal page gains one link. The mode itself is the busiest screen in the app: one or two extra rows per person, 25 rows become 50.
- *Elders:* a mode is a thing to learn and to forget you are in. Someone who taps "Add relatives" by accident sees a different page and may not find the way back. "Add Thomas's wife" under every unmarried adult is also a little rude, and wrong for a priest or a nun.
- *200% text:* very long; without lines the ghost rows lose their place and lean wholly on their words.

**Idea 4. A small sheet from the row.**
Tapping a person's avatar (or a long press, or a swipe) opens a sheet: "Add to Joy's family: father or mother, wife, brother or sister, son or daughter", with the small pictures from Concept 3.
- *Minimal?* The page is unchanged, which is the appeal.
- *Elders:* it fails our rules. A long press or swipe is a hidden gesture (8.4). An avatar that does something different from its row is a target inside a target (8.2) and nobody will find it. Making the whole row open the sheet takes away the one thing a row does today: open the person.
- *200% text:* the sheet is fine; the trigger is the problem.
- Not recommended. The sheet itself is good and is already what "Add a relative" opens on the person page.

**Idea 5. One row at the foot, person first.**
The black button becomes a plain add row at the end of the page: "Add someone to this family". It opens the find screen with no relation yet: find the person or add a new one. Then the app asks "How is Mini part of the Kokkad family?" (the screen built for the married-in flow), with one more answer, "She is someone's sister". Then "Whose wife?" picks the person on the page, most likely first.
- *Minimal?* Takes a button away and adds nothing. Works for all four directions.
- *Elders:* each step is one plain question. But it is the long way round: 4 or 5 steps, where idea 1 is 2 or 3.
- *200% text:* fine; all rows.

(A drawn map of the family, Concept 2, stays dropped: its 80-wide chips cannot hold names at 200% text, and it says everything twice.)

### Recommendation: ideas 1 and 5 together

- **In place, where a line already shows the gap (idea 1):** "Add Ouseph's father or mother" above each head, and "Add a son or daughter of …" closing each parent's line. This answers both of Tony's examples on the page itself: more children for Joy, and parents for the eldest person.
- **One row at the foot for everything else (idea 5):** "Add someone to this family", person first, then "how are they part of this family?". This covers a wife or husband, a first child, a brother or sister with no parent added, and someone you cannot place yet.
- **No mode, no gestures, no avatar taps.**

**The black button question is settled by this.** "Add someone to this family" becomes an add row, the last row on the page (RULES 5.4). The family page then has no black button, like every other page you read (1.1). An empty family keeps its black "Add the first person": with nothing to read, that page is a job.

**The honest cost.** The page grows by about 5 rows in 25, and they are add rows, not people. We keep them quiet in three ways: they are smaller than person rows; they appear only where a line exists; a family of one or two people shows none except the foot row. If the wireframes look busy to Tony, the fallback is idea 2 (edges only) with the hint line; the flow behind the rows is the same either way, so that choice can be changed late.

Why not a wife or husband row in place: an empty "Add Thomas's wife" under every unmarried adult is noise and a nudge nobody asked for. A missing child or parent is a gap in the tree; a missing wife may just be the truth.

### The four directions, from each page

| Direction | From the person's page | From the family page |
|---|---|---|
| **Parents, above** | "Add Joy's father or mother" in `PARENTS` | The ghost row above a head: "Add Ouseph's father or mother". This is how the tree grows upward: after saving, the new father heads the line and Ouseph steps in under him. A person who is not a head already has their parent on the page. |
| **Husband or wife, beside** | "Add Joy's wife" under his name group; a second one from "Add a relative" | Foot row: "Add someone to this family", find or add Mini, "She is someone's wife", "Who is Mini's husband?" with Joy listed first. Or tap Joy and use his page. |
| **Children, below** | "Add a son or daughter" in `CHILDREN` | The add row closing that parent's line: "Add a son or daughter of Joy". For someone with no children yet: tap them, or the foot row and "He is someone's son". |
| **Brothers and sisters, beside** | "Add a brother or sister" in `BROTHERS AND SISTERS` | On this page a brother is the next child on the same line: "Add a son or daughter of Ouseph" adds Joy's brother, and the confirmation says so ("Jojy will be Ouseph's son, and the brother of Joy and Thomas."). When no parent is added: the foot row and "He is someone's brother", or Joy's page. |

### One flow behind both pages

Every add row, on either page, opens the same find screen with the same three facts:

| Carried | What it is | From the person page | From the family page |
|---|---|---|---|
| **Who** (the anchor) | The person the relative is added to | The person whose page it is | The person named in the row: the parent whose line it closes, or the head it sits above |
| **Which place** | father or mother, wife or husband, son or daughter, brother or sister | The row tapped | The row tapped (a line row is always "son or daughter"; a ghost row is always "father or mother") |
| **Where from** | The page to return to | The person's page | The family page, scrolled to where the new row appears |

From there nothing differs: the same title ("Ouseph's son or daughter"), the same suggestions and ranking for that person and place, the same sheet and sentences, the same automatic connections, and the status line on the page you came from. One screen and one set of rules, so the two pages cannot drift apart.

When a line is headed by a couple, the row names the one born in the family ("Add a son or daughter of Joy"), and the sentence names both ("Tony will be Joy's son, and Mini's son."), as today.

The foot row is the one case with no anchor at the start. It opens the find screen with only the family ("Add to the Kokkad family"): search or add a new person first, then "How is Mini part of the Kokkad family?", then the picker for the other person, which now uses this plan's ranking (most likely first, not just eldest first). It ends in the same confirmation sheet.

### Other places that should offer "connect"

| Place | Today | Proposal |
|---|---|---|
| Family page | One black button, no relations | The rows above |
| A person with no relatives yet | One likely add row and "Add a relative" | Unchanged on the page, but these now open the find screen, where suggestions matter most: a new, unlinked person is exactly who needs connecting |
| `NOT LINKED YET` on a family page | Tap the person, then the grey "Link Mini to the Kokkad family" panel | Unchanged path; its picker uses the new ranking and the confirmation sheet (phase 2) |
| Search tab | A row opens the person; "Can't find them? Add a person" | No action on result rows (5.2). The person's page is one tap away and has every add row. "Add a person" carries the typed name into the form (phase 2) |
| After adding a new person with no relation | Their page | Unchanged; the likely add row is the first thing under their name |

---

## 7. Design decisions

### Where "Add a new person" goes

Tony asked for a button at the top of the keyboard. **In a mobile browser a web page cannot put anything on the keyboard itself.** That is possible only in the native apps (an "input accessory" bar), which come later. The closest thing that works in a browser:

| Option | What it is | For | Against |
|---|---|---|---|
| **A. Held above the keyboard (recommended)** | The add row is the last row of the list and is pinned to the bottom of the visible screen, which is the top edge of the keyboard. The page reads the visible height from the browser and moves the row with it. | What Tony described, as near as a browser allows. Always in view, always in the same place. Still "last in its list" (RULES 5.4). Search already has a foot row ("Can't find them? Add a person"). | Needs care on iPhone Safari, where the keyboard does not resize the page. Takes 64 px of a small screen. |
| B. First row, above the suggestions | "Add a new person" directly under the search field | Simple, no keyboard tricks | Puts "make a new one" before "look first", the opposite of the north star. Breaks 5.4. People will tap it out of habit and duplicates return. |
| C. Last row, not pinned | After the last result, scrolls with the list | Simplest, follows 5.4 | Hidden under the keyboard as soon as there are three results. An elder who cannot find it is stuck. |

**Recommendation: A, falling back to C by itself when pinning is not safe.** The row is pinned only when the browser reports the visible height and there is room. It goes back into the list, as the plain last row, when text is at 150% or more, when the visible area is under about 420 px tall, or when the browser gives no keyboard height. It is the same row in both cases, so nothing is shown twice and screen-reader order does not change. When the native apps come, the same row moves onto the keyboard bar.

**Wording.** We recommend **"Add a new person"**, not "Create new family member". In Veedu "family" means a house name (the Kokkad family), and a wife comes from another family, so "new family member" can be read as "new member of the Kokkad family". "Add" and "person" are the words already on every screen. After typing: **Add "Jojy" as a new person**. Screen readers hear the place too: "Add a new person as Joy's brother or sister".

### Keyboard open on arrival

The search field is focused when the screen opens, and the keyboard follows where the browser allows. iPhone Safari sometimes refuses to open the keyboard without a direct tap on the field. Then the field shows the focus ring and the cursor, the suggestions are in full view, and one tap opens the keyboard. That is an acceptable fallback, not a bug to chase.

The trade-off: the keyboard covers about half the screen. Three suggestions fit above it at normal text on a 390-wide phone; one or two at 200%. The rest scroll.

### Accessibility and elders

- **Reading order** is the order on screen: title, search field, header, people, add row (4.5).
- **Screen reader:** the title is a heading. Rows say name, reason and result: "Jojy, Kokkad family, not linked yet. Choose Jojy as Joy's brother." The list is announced when it settles, not on every letter: "3 people. Jojy first." The sheet's sentences are read in order before the buttons. The status line is announced after the link. Family-page add rows name the person: "Add a son or daughter of Joy".
- **200% text:** one column, rows wrap, the add row is in the list (not pinned), the sheet scrolls and its buttons stack (2.6). No sideways scroll at 320 px.
- **Targets:** every row 48 or taller, the field 56, nothing inside anything else (8.1, 8.2).
- **No hidden gestures:** the sheet has a visible Close; the keyboard's Search key only closes the keyboard, it never picks a row or saves.
- **Colour:** white ground, no new colours, no new panel. Suggestions are plain rows under a header, not a yellow box.
- **Words:** "Is it one of these?", "In the tree", "Add a new person", "Choose someone else". Not "match", "suggestion", "duplicate" or "search results".

### Offline and two phones

Suggestions, search and the sentences are worked out on the phone from the tree it already holds, so the whole flow works offline. The link is queued like any other change. If another phone changed something meanwhile and the server refuses the link (a real parent was added, a loop), nothing is changed and the status line says why, as today. The sentences are built from the same code that makes the changes, so the sheet cannot promise something the save does not do.

### What happens to the yellow "Already in the tree?" panel

It stops being the main way to find an existing person and becomes a safety net.

- **Phase 1:** when the form is opened from the find screen with the searched name unchanged, the panel does not show: the user has just looked at those people and chose "new". It still shows if the name is changed on the form to one that matches someone, and on forms not reached through the find screen (Search's "Add a person", and the family page's foot row until phase 2).
- **Phase 2:** the foot row goes through the find screen too. The panel then remains only as a last check on Save.
- When it is next touched, fix its open rule deviation (two black buttons; RULES "Open deviations").

### Rule changes this needs (Tony's sign-off, RULES 9.4)

1. **1.1 table.** New row "Find or add a relative": no black button, tapping a row chooses. New row for the "Is Jojy Joy's brother?" sheet: the black button is the link, naming both people. (Today's rule for confirmation sheets, "the choice that loses nothing", was written for removing; here neither choice loses anything, and the forward step should be the clear one.) Family page: no black button except "Add the first person" on an empty family; the open question in 1.1 is closed.
2. **5.4.** An add row may be held at the foot of the screen above the keyboard; it is still the last row of its list. On a family page, a line may end with a line add row, and a head may have one ghost row above.
3. **5.5.** The family page's line add rows and ghost parent row (today 5.5 has none).
4. **4.3.** New headers `IS IT ONE OF THESE?`, `IN THE TREE`.

---

## 8. Open questions for Tony

1. **Wording.** "Add a new person" (our pick) or "Create new family member"?
2. **Confirm every link?** We propose the sheet every time, because a wrong link between two real people is hard to undo. The faster choice: link at once when only those two people change, and show the sheet only when others are affected. Which do you want?
3. **Spreading to others.** Agree with "do what the link means and say it; ask one question for what is only likely; never silently"? And should adding a father keep passing to the mother's other children without asking (today), or become a question too?
4. **Keyboard open at once.** It hides half the screen, so only two or three suggestions show. Keep it open on arrival (your ask), or open it only when there are no suggestions?
5. **Family page.** Ideas 1 and 5 together (add rows on the lines, plus a foot row in place of the black button), or the calmer idea 2 (edges only)? You will see both drawn, with the mode (idea 3) for comparison.
6. **Mother from the father's wife.** When Ouseph becomes Thomas's father and has one wife, do we ask "Is Mariakutty Thomas's mother?" (our pick) or assume it and say so?
7. **Counting.** May the server count kinds of change (new person, link) with no names, so we can see the share of adds that connect an existing person?

### Tony's answers (27 Dec 2026)

1. **Wording:** "Add a new person".
2. **No confirmation sheet when a suggested or found person is tapped:** the link is made at once. The status line says what happened, including the knock-on links. *Our proposal, for Tony to see in the drawings:* an "Undo" on that status line, because there is no sheet to catch a wrong tap.
3. **Agreed:** do what the link means and say it, ask for what is only likely, and never act silently. Adding a father **keeps passing to the mother's other children without asking**.
4. **Keyboard open on arrival.** It closes as soon as the person starts scrolling the suggestions or results.
5. **Family page:** Tony decides once he sees the options drawn. Whatever is chosen, in-place adding must be minimal and stay out of the way, but be contextual and obvious when wanted. Today it is not clear how to, for example, add a brother.
6. **Mother from the father's wife:** assume it and make the links automatically. When a father with one wife is linked, his children get her as their mother. More wives or children can be added later.
7. **Counting:** yes. The server may count kinds of change (new person, link), with no names.

9. **Short copy (later the same day).** The status line after a link names only the two people and how they are related, for example "Linked Jojy and Joy as brothers." It does not list the links that came with it, or what is still missing. The links still happen; only the sentence is simpler. Family-page rows read "Add a child of Joy", naming one person. Everything fits on one line at normal text. See RULES.md 6.7–6.11. This replaces "say it" in point 3.
8. **No limits on connections (added later the same day).** The family page stays simple. Its in-place rows cover only the usual places: a father or mother while one is missing, children, and brothers and sisters. It never offers a second wife or husband, or a second father or mother. On the person page, "Add a relative" always offers every relation. If someone picks Mother when a mother is already added, the app lets them add one, with no warning or message. The same goes for every relation: the user is free to add more connections, and the app should not limit them.
   - **What this means for the build:** today each person stores one father and one mother, and the "never replace a real parent" rule protects them. Adding another mother must therefore **add** her alongside the first, never replace her. That needs a data change: a person can have more than one father or mother, for example a stepmother or a second marriage. The server, the merge rules, ranking, labels, the person page's Parents group and the thread lines all need to handle this. Size it as its own story in phase 1, or phase 2 if phase 1 gets too big. The suggestions still rank as before; when a mother is already added, they simply no longer prefer "the father's wife".

These answers replace our picks above where they differ. Sections 3, 5 and 9 follow them when built: no confirmation sheet in phase 1; the mother is assumed in the "Mother from the father's wife" rule; the keyboard closes on scroll.

---

## 9. Implementation outline

Sizes: S about a day, M two to three days, L about a week. Model code is plain functions with unit tests, as the rest of `app/src/beta/model`.

### Phase 1: find first, from both pages (ships first)

**Story 1. Who could it be: suggestions for a place (M)**
As someone adding a relative, I see the people most likely to be that relative, so I can pick instead of typing.
- New `app/src/beta/model/suggest.ts`: `suggestRelatives(index, anchorId, target, today)` returns ranked people, each with a tier and the parts of its reason line; `canLink(index, anchorId, target, personId)` returns the relation it would be and, if it cannot be linked, why (reusing `siblingLinkProblem`, `linkWouldReplaceParent`, the loop check).
- Acceptance:
  - Given the sample tree with Jojy "Not linked yet" in the Kokkad family, when suggestions are asked for Joy's brother or sister, then Jojy is first and his line is "Kokkad family · not linked yet".
  - Given Thomas with no parents and Ouseph the father of Joy and Jojy, then Ouseph is first for Thomas's father with "father of Joy and Jojy" in his line.
  - Given Tony with father Joy and no mother, then Mini is first for Tony's mother with "Joy's wife".
  - No suggestion is ever the person, a placeholder, an ancestor, a descendant, or someone `canLink` refuses.
  - A person with no age is not removed by an age rule; a person with an impossible known age is.
  - At most 5 are returned; none when no tier matches.
  - The ten scripted cases pass: right person in the first three for nine, no wrong first row.

**Story 2. What will happen: the sentences for a link (M)**
As someone about to link two people, I read every change before it is saved.
- New `linkPreview(snapshot, anchorId, relation, personId | 'new')` in `app/src/beta/model/edits.ts` (or its own file): runs the same batch as `linkExisting` / `addPersonEdits`, compares before and after, and returns the sentences and the people touched, or the refusal.
- Acceptance:
  - Each row of the level 1 table in section 5 produces its sentence.
  - The people named are exactly the people whose records the edits change, plus those who become brothers and sisters by it. A test compares the two for every case.
  - A refused link returns the reason and no edits.
  - More than three people: three names and a count.

**Story 3. The find screen (L)**
As someone who tapped an add row, I land on a search with likely people listed and "Add a new person" in reach.
- New `app/src/beta/screens/FindRelativeScreen.tsx`, route `app/src/app/t/[key]/find/[id].tsx`, `findHref(key, { anchor, target, from, family })` in `app/src/beta/nav.ts`. `PersonScreen.tsx`: `openSlot` and the "Add a relative" sheet go to `findHref`, or straight to `addHref` when nobody can fill the place.
- `app/src/beta/model/search.ts`: one-letter-off names in the same list; ordering by fit.
- `app/src/beta/ui/chrome.tsx`: `Screen` gets a foot row that follows the visible height (a small hook over `visualViewport`), with the fall-back to an in-list row.
- Acceptance:
  - Tapping "Add a brother or sister" on Joy's page opens "Joy's brother or sister" with the field focused.
  - With suggestions: header `IS IT ONE OF THESE?` and at most three rows while the keyboard is open.
  - Typing shows `IN THE TREE`; people who cannot be linked are listed after the others with the reason on their line.
  - "Add a new person" is the last row; with a name typed it reads `Add "Jojy" as a new person`.
  - On Android Chrome and iPhone Safari the row sits on top of the keyboard. At 150% text or more, or under 420 px of visible height, it is in the list.
  - No one who could fill the place: the form opens directly.
  - No black button; every target 48 or more; no sideways scroll at 320 px or 200% text; reading order matches the screen.
  - Works with the network off.

**Story 4. Confirm the link (M)**
As someone who tapped a person, I see what will happen and confirm it.
- Sheet in `FindRelativeScreen.tsx` using `Sheet` from `app/src/beta/ui/overlay.tsx` and `linkPreview`. Saves with `linkExisting` and `clearJoinIfShownEdits` as the form's `sameAs` does today; that code moves to one shared helper so the form and the sheet cannot drift.
- Acceptance:
  - Title, sentences and button as in the table in section 3.
  - The keyboard closes when the sheet opens; focus moves to the sheet title; Close and "Choose someone else" return to the list with the typed text kept.
  - The black button links, returns to the page the flow started from, and the status line says "Linked Jojy as Joy's brother."
  - A link that cannot be made shows the reason, no black button, and changes nothing.
  - A picked person with no Man or Woman, for a parent place, is asked "Father" or "Mother".

**Story 5. New person, with the name carried over (S)**
As someone whose relative is not in the tree, I add them without retyping.
- `addHref` takes `name`. `PersonFormScreen.tsx`: starts with that name, shows the sentence from `linkPreview(…, 'new')` under the title and updates it as the name and Man or Woman change (the form sentence from `CONCEPTS.md`, not yet built). The yellow panel is skipped while the name is the one searched.
- Acceptance:
  - `Add "Jojy" as a new person` opens the form with "Jojy" in the name field and "Jojy will be Joy's brother. You can add their father's name later." under the title.
  - Changing the name to one that matches someone shows the panel as today.

**Story 6. Add rows on the family page (M)**
As someone reading a family page, I can add a child on a parent's line and a parent above the head, and I land in the same find screen.
- `app/src/beta/model/familyPage.ts`: the page model gains line add rows (one closing each parent's line that has children on the page) and a ghost parent row above each head with an open parent place. `FamilyScreen.tsx` draws them (the `.ladd` row from Concept 4) and opens `findHref` with the parent or head as anchor and `from: 'family'`. "Add someone to this family" becomes an add row, last on the page; in this phase it still opens today's form.
- Acceptance (only after Tony picks idea 1 or idea 2 from the wireframes):
  - On the Kokkad page, "Add a son or daughter of Joy" is the last row on Joy's line and opens "Joy's son or daughter" with the same suggestions as from Joy's page.
  - "Add Ouseph's father or mother" sits above Ouseph; after saving, the new father heads the line and the status line is on the family page.
  - A person with no children on the page has no add row. `NOT LINKED YET` has none.
  - The page has no black button unless the family is empty.
  - At 150% text and above the rows sit in the flat list after the people they belong to and still name the person.
  - Screen readers hear "Add a son or daughter of Joy"; lines stay hidden from them.
  - Target sizes, 320 px and 200% checks pass; the Kokkad sample page gains no more than 6 rows.

**Story 7. Rules, design file, screenshots (S)**
- `design/veedu/RULES.md` (the changes in section 7, after Tony agrees), `design/veedu/DESIGN.md` (the find screen, the link sheet, the line add row), README, screenshot script.

### Phase 2: finish the job

- **Story 8. The foot row, person first (M).** "Add someone to this family" opens the find screen with no anchor, then "How is Mini part of the Kokkad family?" (with "She is someone's sister" added, backlog idea C), then the picker. `JoinScreens.tsx` and `joinCandidates` use the ranking and the confirmation sheet, so there is one way to pick a person. The yellow panel becomes a Save-time check only.
- **Story 9. One more question (M).** The level 2 sheets after a link. `linkFollowUps(snapshot, edits)` in the model.
- **Story 10. Spellings elders vary (S).** A name normaliser in `duplicates.ts` used by search and the panel.
- **Story 11. Search tab (S).** "Add a person" carries the typed name.

### Phase 3: later

- Native keyboard bar for "Add a new person" in the iOS and Android apps.
- Suggestions offered on a page without being asked ("Is Jojy Joy's brother?"), backlog ideas B and H, reusing `suggest.ts`.
- A way to join two people added twice.

### Files likely touched

| File | Change |
|---|---|
| `app/src/beta/model/suggest.ts` (new) | Ranking, `canLink`, reason lines |
| `app/src/beta/model/edits.ts` | `linkPreview`; shared link helper |
| `app/src/beta/model/search.ts`, `duplicates.ts` | Near names in one list; later, spelling variants |
| `app/src/beta/model/labels.ts` | Reason line wording |
| `app/src/beta/model/familyPage.ts` | Line add rows and ghost parent rows in the page model |
| `app/src/beta/screens/FindRelativeScreen.tsx` (new), `app/src/app/t/[key]/find/[id].tsx` (new) | The screen and its route |
| `app/src/beta/nav.ts` | `findHref`, `name` on `addHref` |
| `app/src/beta/screens/PersonScreen.tsx` | Add rows open the find screen |
| `app/src/beta/screens/FamilyScreen.tsx` | Line add rows, ghost row, foot add row in place of the black button |
| `app/src/beta/screens/PersonFormScreen.tsx` | Name carried in, sentence under the title, panel as a safety net |
| `app/src/beta/ui/chrome.tsx`, `overlay.tsx`, `kit.tsx` | Foot row above the keyboard; sheet; line add row |
| `app/src/beta/screens/JoinScreens.tsx` | Phase 2 |
| `design/veedu/RULES.md`, `DESIGN.md` | After sign-off |

The server needs no change: every link uses edits it already accepts and checks (rules 6 and 9).

### Test plan

- **Unit, `app/src/beta/model/__tests__/suggest.test.ts`:** each tier of each relation; every "never suggested" case; missing ages; the ten scripted cases on the sample tree; a check that every suggestion links without a refusal.
- **Unit, `linkPreview`:** every row of the level 1 table; sentences name exactly the people changed; refusals.
- **Unit, family page model:** which lines get an add row, which heads get a ghost row, none under `NOT LINKED YET`, the row count on the sample page.
- **End to end, new `app/e2e/12-find-first.test.js`:** scenarios A, B and C from the person page; a child and a parent added from the family page, returning there; the same suggestions from both pages for the same person and place; a new person with the name carried over; a tree with one person goes straight to the form; a refused link; the whole flow with the network off, then back on.
- **End to end, changed:** `02-people` (add rows open the find screen), `03-family-order` (line add rows do not break the lines or the order), `04-duplicates` (the panel as a safety net), `09-a11y-phones` (320 px, 200% text, target sizes, reading order, focus on arrival and on the sheet), `11-married-in` in phase 2.
- **By hand, on real phones:** iPhone Safari and Android Chrome: does the keyboard open, does the add row sit on it, does it survive turning the phone and switching keyboards; VoiceOver and TalkBack once through scenario A.
- **With people:** five family members, at least two elders, six adds each (three already in the tree), half started from the family page. Count taps to connect, links against new people, duplicates made, and who needed help.

### Risks

| Risk | What we do |
|---|---|
| A wrong first suggestion is tapped by habit | The sheet says the result first; suggestions need a readable reason; three at most |
| The family page gets busy | Rows only where a line exists, smaller than person rows, a cap checked in tests; idea 2 as the fallback; Tony chooses from drawings before any build |
| The pinned row misbehaves on some phone | It falls back to a plain last row; tested on the two main browsers |
| One more tap for new people slows the early days of a tree | The find screen is skipped when nobody could fill the place; the name is carried over |
| The sentences and the save disagree | Both come from the same batch; a test compares them |
| Ranking takes too long on a big tree | It is one pass over the people; measure with 2,000 sample people, budget 50 ms |

---

## 10. Wireframe brief

For the illustrator. Use the kit in `design/wireframes/relations/` (`build.js`, `relations.css`; it already has the thread lines `.tl` and the line add row `.ladd`, and frame `4a-family-page-threads` is the family page to start from) and `design/wireframes/beta-married-in/` (`build.js`, `wire.css`; frame 07 "Who is Mini's husband?" is the closest existing picker). New folder `design/wireframes/find-first/`. Phone frame 390 wide at 2x. Mark the next tap with the blue ring. One caption per frame. The build must check sideways scroll, clipped text and targets under 48, as the other kits do. Sample people as in `CONCEPTS.md`: Kokkad family mint, Chempakamattom blue; Joy 62, Mini, Tony 36, Tina 33, Jojy, Thomas 59, Lissy 66, Ouseph about 88, Mariakutty in memory; the eight-child family from frame 4a for the family page.

### The find flow

| # | Frame | Shows |
|---|---|---|
| 01 | Joy's page | The approved page; blue ring on "Add a brother or sister" |
| 02 | Find screen, before typing | "Joy's brother or sister", field focused, `IS IT ONE OF THESE?` with Jojy and Thomas, "Add a new person" held above a drawn keyboard |
| 03 | Find screen, typing "tho" | `IN THE TREE`, Thomas first, a second Thomas who cannot be linked with the reason on his line, `Add "Tho" as a new person` |
| 04 | Sheet, simple | "Is Jojy Joy's brother?", "Jojy will be Joy's brother." "Their father's name isn't added yet.", black "Yes, Jojy is Joy's brother", outlined "Choose someone else", Close |
| 05 | Sheet, others affected | Scenario B: "Is Ouseph Thomas's father?", "Thomas will be the brother of Joy and Jojy." |
| 06 | Sheet, cannot be linked | Different fathers: the reason, no black button, "Open Thomas's page", "Choose someone else" |
| 07 | Joy's page after | Status line "Linked Jojy as Joy's brother.", Jojy under `BROTHERS AND SISTERS` |
| 08 | Find screen, no good guess | No header, the hint "Type a name to see if they are already in the tree.", the add row |
| 09 | Find screen, name not found | "No one called "Jojy" yet.", `Add "Jojy" as a new person` |
| 10 | Form from the find screen | Name filled in, the sentence under the title, Save |
| 11 | Mother from another family | Scenario C: "Tony's mother", Mini first with "Joy's wife · from the Chempakamattom family" |
| 12 | Find screen at 200% text | Rows wrapped, the add row in the list (not pinned), one suggestion above the keyboard |
| 13 | Sheet at 200% text | Sentences wrap, buttons stacked, the sheet scrolls |
| 14 | Placement compare | Options A, B and C for "Add a new person" side by side |
| 15 | Phase 2: one more question | "Is Ouseph also Lissy's father?" with "Yes, Ouseph is Lissy's father", "No", "Not sure" |

### The family page: three options for Tony to choose from

Each option is the same Kokkad page (frame 4a's family), so they can be compared row for row.

| # | Frame | Shows |
|---|---|---|
| F0 | Family page today | Thread lines, the black "Add someone to this family". The "before". |
| F1a | Option 1, add rows on the lines (recommended) | Ghost row "Add Ouseph's father or mother" above Ouseph; "Add a son or daughter of Joy" closing Joy's line after Tina; the same on each line that has children; "Add a son or daughter of Ouseph" closing the top line; last row "Add someone to this family" as an add row; no black button. Caption gives the row count before and after. |
| F1b | Option 1 at 200% text | Flat list, no lines; the add rows after the people they belong to, wrapped |
| F1c | Option 1, small family | Joy and Mini only: no line add rows, only the ghost parent row and the foot row |
| F2a | Option 2, edges only | Ghost row above Ouseph, one add row closing the top line, the hint "Tap a person to add their relatives.", foot add row |
| F3a | Option 3, the mode, normal | Today's page with the link "Add relatives" under the title |
| F3b | Option 3, the mode, on | Every open place as a ghost row, the line "Tap a place to add someone." and "Done". Shown so the cost is visible. |
| F4 | From the family page into the flow | F1a with the blue ring on "Add a son or daughter of Joy", then the find screen "Joy's son or daughter" with its suggestions, then the sheet, then the family page with the new row on Joy's line and the status line |
| F5 | Growing upward | Tap "Add Ouseph's father or mother", the find screen, a new person saved, then the family page with the new father heading the line and Ouseph one step in |
| F6 | The foot row, person first (phase 2) | "Add someone to this family", the find screen titled "Add to the Kokkad family", "How is Mini part of the Kokkad family?" with "She is someone's sister" added, "Who is Mini's husband?" with Joy first |
| F7 | Family options overview | F0, F1a, F2a and F3b side by side with a short table: rows added, taps to add Joy's child, what is hidden |
| F8 | Flow overview | The linking path from each page in one strip: 01, 02, 04, 07 and F1a, find, sheet, family page after |
