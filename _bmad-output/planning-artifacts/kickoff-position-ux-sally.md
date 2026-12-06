# Kickoff position paper: UX (Sally)

**For:** Tony, John, Mary, Winston. **Round:** 2 kickoff. **Date:** 6 Dec 2026.
**Scope:** my positions on Concept A before I draw wireframes. Each position has a one-line reason. Section 10 lists where I disagree with Round 1.

**My test for every screen:** an 80-year-old at a noisy wedding, phone in one hand, text at 200%, no signal. Can they read the child's name within two taps and without reading instructions?

---

## 1. Information hierarchy

The wedding question has two answers: **the name** and **what I call them**. Those two are primary everywhere. Everything else helps you recognise the person or is reference detail.

### 1.1 PersonCard (list row)

```
+--------------------------------------------------+
| [photo]  Josekutty                 (22 bold)     |
|  56dp    You call him Achachan     (18, term bold)|
|          Dad's eldest brother      (16 regular)  |
|          [In memory]               (tag, if any) |
+--------------------------------------------------+
```

| Rank | Field | Treatment | Why |
|---|---|---|---|
| Primary | Photo | 56dp, left | Faces are recognised faster than any text (Google Contacts, WhatsApp). |
| Primary | Called name | 22 bold, first line | It is the answer to "what's their name". |
| Primary | "You call him X" | 18, the term in bold, second line | It is the answer to "what do I call them". Always shown, even when it equals the name, so absence never reads as "unknown". |
| Secondary | Relationship to me, in plain words | 16 regular, third line | Confirms you have the right person. The section header already carries most of this. |
| Secondary | "In memory" tag | Bordered text tag | Stops an awkward "how is he?" question. Must be visible in the list. |
| Tertiary | Age, children only | Appended: "Annu Chechi's elder son, age 8" | Tells two brothers apart at a wedding. Adults do not need it here. |
| Not on card | Legal name, birthday, Ormma date | Details only | Nobody at a wedding needs "Ann Mary Jose". It costs a line on every row. |

- **Change from Round 1:** relationship role moves from first line to third. Legal name leaves the card.
- **Reason:** Round 1 led with the thing you already know (the section told you) and buried the thing you came for.
- **Relationship line is always relative to me**, phrased through the nearest person I have a word for: "Annu Chechi's elder son", not "first cousin once removed".
- **Whole card is one tap target.** No chevrons, no secondary buttons inside a row (Fitts, and Simple does the same).

### 1.2 FocusCard (top of a re-centred view)

Inverse block (white on black), modelled on Simple's dark identity header.

1. Photo, 96dp. *Primary.*
2. Called name, 28 bold. *Primary.*
3. "You call her Annu Chechi", 20. *Primary.*
4. Relationship to me: "Your cousin. Achachan's daughter", 18. *Secondary.*
5. Tags: "In memory" or "Married in, from the Chiramel family". *Secondary.*
6. Legal name, 16. *Tertiary.*
7. One outlined button: **View details**. *The only action in the card.*

- No dates in the FocusCard except the in-memory tag. Dates live in Details.
- The FocusCard must not exceed about 40% of the first screen at default text size, so the spouse and first child are visible without scrolling.

### 1.3 Details screen

Simple's summary screen: identity header, then a vertical stack of section cards.

| Order | Section card | Rows | Rank |
|---|---|---|---|
| Header | Identity | Photo, called name, "You call her", relationship to me | Primary |
| 1 | Names | Called name, full (legal) name, what you call her | Secondary |
| 2 | How you are related | The chain in words, each step tappable: Your father > his father > his eldest son > his daughter | Secondary |
| 3 | Dates | Birthday or age. Or "In memory" with Ormma date | Tertiary |
| 4 | Family | Born into (family name), married into, spouse, children count | Tertiary |

- Sticky bottom button: **Show her family** (re-centres). One primary action.
- EDIT links sit on each row (section 6).

---

## 2. Navigation model for deep traversal

### 2.1 Where am I, how did I get here

| Element | Position | Reason |
|---|---|---|
| Page title | "Annu Chechi's family". Home reads "My family". | A possessive title says both who is in focus and that you are looking at a group. |
| Breadcrumb | One sticky line under the title: **Me > Appachan > Achachan > Annu Chechi** | Tony asked to see how he got there. |
| Breadcrumb words | **What you call them**, not names. Fallback to called name when there is no term (children, younger cousins). | Rule of thumb: the word you would say out loud to that person. That is how Tony thinks of the path. |
| Breadcrumb overflow | Never scrolls sideways. Shows first + last two: "Me > ... > Achachan > Annu Chechi". Tapping "..." opens a bottom sheet "How you got here" as a vertical list. | Collapsing beats a hidden horizontal scroller (Material 3, Google Drive, Files). |
| Current crumb | Bold, not underlined, not tappable. Earlier crumbs are underlined links, 48dp tall. | State without colour. |
| Back | TopBar Back and system Back both go **one step back** in the trail. | Standard platform behaviour (HIG, Material). Never reinterpret Back. |
| Back to me | The first crumb "Me", plus the bottom-nav tab **My family**, which always returns Home. | Two routes are enough. See 10.4 on the sticky bar. |
| Loops | Tapping someone already in the trail cuts the trail back to them. | Prevents "Me > Achachan > Annu > Achachan > Annu". |
| Arriving from Search or Dates | Trail starts fresh: "Me > Annu Chechi". The FocusCard relationship line explains the link. | The trail is honest about how you got here. |

**Caveat I want noted:** classic guidance (Nielsen) says breadcrumbs show location, not history. A family is a graph with no single location, so I am choosing history on purpose. The "How you are related" card in Details covers location.

### 2.2 Keeping the tap count low

Tony's literal path is 4 re-centres. My target is **2 taps on his path, 1 tap on the shortest path.**

- **Rule: every view shows one level beyond itself.** A re-centred view shows the focus person's household as full cards, and under each married child or sibling a preview strip of *their* household.
- So on **Achachan's** view, under Annu Chechi's card, a strip shows Bibin Chettan, Kunjoottan, Chikku. Tony reads the name there.

| Route | Taps | What happens |
|---|---|---|
| Tony's literal route | 2 | Home > Appachan > Achachan. Sons are named in the strip under Annu Chechi. A third tap on Annu gives full cards. |
| Shortest route | 1 | Home, scroll to "Achachan's family", tap Annu Chechi. Her sons are full cards at the top. |
| Search route | 2 + typing | Search "Annu" > tap result. |

- **Should a family card jump straight to a grandchild? Yes, one level only.** The strip under a child shows that child's spouse and children, and each is tappable. No strip inside a strip.
- **Always re-centre on tap, even for a 5-year-old with no household.** Same tap, same result, every time (consistency). His view shows parents and siblings.

---

## 3. Vertical vs. horizontal

**Confirmed: vertical-first.** Every person is reachable by vertical scrolling and tapping alone.

### 3.1 Where the horizontal strip earns its place

One component, **HouseholdStrip**, used in exactly two places:

| Candidate | Verdict | Reason |
|---|---|---|
| Children row inside a family card on Home | **Yes** | Couple as two full rows, children as a strip. Shows the unit at a glance and halves Home's length. |
| Household of each married child or sibling on a re-centred view (this covers grandchildren of the focus) | **Yes** | This is what cuts Tony's path from 4 taps to 2. |
| The focus person's own spouse and children | **No. Vertical full cards.** | These are the answer to the question. They need 22pt names, not mini cards. |

### 3.2 Strip rules

1. **One household only.** A strip never mixes units.
2. **Mini card:** minimum 104dp wide by 136dp tall. Photo 64dp, called name 18 bold (wraps to 2 lines), one short line ("son, age 8"). Whole card is the target.
3. **Mostly it does not scroll.** Three mini cards fit a 360dp screen. Scrolling only starts at 4 or more.
4. **Peek:** when it does scroll, the next card shows 30 to 40% of its width. No dots, no arrows, no auto-scroll, no snapping carousel.
5. **Cap at 6 cards.** The last position is a "See all (n)" card. A text link "See all (n)" also sits in the strip header, so the escape is visible without scrolling.
6. **"See all" opens the vertical list**, which is simply that household head's re-centred view. No new screen type.
7. **Never the only way.** Everyone in a strip is also reachable by tapping the household head, and by search.
8. **Large text:** at 150% font scale and above, the strip reflows into a vertical list of compact rows. No horizontal scrolling at 200% (WCAG 1.4.10 Reflow).
9. **Screen-reader order:** household header > couple rows > "Children, list, 3 items" > each child in birth order ("Annu, you call her Annu Chechi, Achachan's daughter, 1 of 3") > "See all". It is a plain list, not a custom carousel role.
10. **No vertical-scroll hijack.** A diagonal swipe scrolls the page, not the strip.

### 3.3 Where horizontal must NOT be used

- Top-level sections on Home.
- The focus person's own household.
- Search results, Dates, Details, forms.
- The breadcrumb (it collapses instead).
- Filter or jump chips (see 10.2).
- Any group over 8 people, any mixed group, any strip inside a strip.

Simple has no horizontal scrolling at all, so every strip is a debt we must justify in testing.

---

## 4. Grouping and sort order

### 4.1 Home (me-centred)

| # | Section | Layout | Collapsed by default? |
|---|---|---|---|
| 1 | My household: parents, siblings (spouse and children first, if the viewer has them) | Flat list, full cards | Never |
| 2 | Grandparents: Dad's side, then Mom's side | Flat list, full cards | Never |
| 3 | Dad's side: one household card per sibling of Dad | Household cards | Shows first 4 households, then "See all (n)" |
| 4 | Mom's side: same | Household cards | Same |
| 5 | Further family | Flat list | Collapsed, shows count |

- **Change from Round 1:** the separate "Aunts & uncles" and "Cousins" rings merge into household cards.
- **Reason:** "Children of Ammayi" in a different ring from Ammayi splits a unit people think of as one. Google Contacts and WhatsApp group by the unit you recognise.

**Household card on Home:**

```
Achachan's family                         See all (7)
+--------------------------------------------------+
| [photo] Josekutty / You call him Achachan / ...  |
| [photo] Lissy / You call her Valiyamma / ...     |
| Children                                         |
| [Annu Chechi] [Appu Chettan]                     |
+--------------------------------------------------+
```

- The card title uses what I call the head: "Achachan's family".
- "See all (7)" counts everyone in the wider household, including Bibin and the two boys, and re-centres on Achachan.
- Cousins' spouses and children are **not** drawn on Home. The count is the scent.

### 4.2 Re-centred view

1. FocusCard.
2. Spouse (full card).
3. Children, birth order, full cards. Under each child who has a household: their HouseholdStrip.
4. Parents.
5. Brothers and sisters, birth order. Under each: their HouseholdStrip.
6. Grandparents (collapsed).
7. Birth family, only for a person who married in (collapsed, section 5).

### 4.3 Sort rules

- **Sides:** Dad's side before Mom's side. Fixed, never re-sorted by usage. Stable positions build spatial memory.
- **Households:** by the birth order of the linking sibling. Achachan (1954), Ammayi (1961), Kochachan (1964).
- **Inside a household:** the blood relative first, then the spouse, then children eldest first.
- **Unknown birth order:** goes last, alphabetical by called name.
- **In-memory people keep their place.** They are never pushed to the bottom.

### 4.4 When to group, when to stay flat

| Use a household card | Use a flat list |
|---|---|
| A couple with at least one child, or any unit of 3 or more | My own household, grandparents |
| Dad's and Mom's siblings on Home | Search results, Dates |
| Children and siblings on a re-centred view who have their own household | "See all" lists, Further family, birth family of a married-in person |

### 4.5 Collapse thresholds

- Flat section: show 6, then "See all (n)".
- Household section: show 4 households, then "See all (n)".
- Strip: show 6, then "See all (n)".
- Sections 1 and 2 on Home and the focus person's spouse and children: never collapsed.
- A collapsed section always shows a count and the word "Show", never a bare chevron.

---

## 5. People who marry in

| Question | Position | Reason |
|---|---|---|
| How does a spouse appear in the household? | A normal full card directly under their spouse. Same size, same weight. Relationship line: "Achachan's wife". | A married-in person is family. No second-class card. |
| Where does "Married in" show? | As a tag on the FocusCard and in Details: "Married in, from the Chiramel family". Not on list rows. | It is context, not identity. On a row, "Achachan's wife" already says it. |
| How do I reach the birth family? | On her re-centred view, a last, collapsed section: **"Her birth family (Chiramel), 2 people. Show"**. Expands to a flat list: Ouseph Chiramel (In memory), Shaju Chiramel. | Collapsed keeps focus on the household you came for. One tap reveals it. |
| Can I re-centre on Shaju? | Yes. His view shows whatever has been entered, and ends with a plain line: "No more family added here" plus "Add to Shaju's family". | No dead ends, no blocked taps. |
| How does Home avoid a flood of in-laws? | **Home rule:** blood relatives up to cousins, plus the spouses of my aunts and uncles. A married-in person's birth family never appears on Home. It is reachable only from that person's view or by search. | Home stays the same length whoever marries whom. |
| Tony's mother | **"Married in" is relative to the viewer, not a fixed property.** Tony reaches Amma by a parent link, so she is never tagged "Married in" for him. Her relatives are "Mom's side", a first-class section on Home. Her FocusCard may say "From the Vadakkel family". When Achachan views her, she is tagged "Married in". | Calling your own mother "married in" is wrong and a little insulting. |
| Labels for in-laws | Possessive chain through the nearest person I have a word for: "Annu Chechi's husband", "Valiyamma's brother". Two links at most. Beyond that: "From Valiyamma's family (Chiramel)". | Recognition over recall. Nobody knows "co-brother-in-law". |
| What do I call an in-law? | Shown if the family has a term ("Bibin Chettan"). Otherwise "You call him Bibin". | Same line on every card. |
| Search results for in-laws | Row shows the family tag: "Shaju. Valiyamma's brother. Chiramel family". | Tells you instantly why a stranger is in your app. |

---

## 6. Add / edit person

**Target: three screens to add, one bottom sheet to edit a fact.**

### 6.1 Entry points

1. **Search footer:** "Can't find? **Add a person**" (Simple's pattern, word for word in spirit).
2. **End of any re-centred list:** outlined button "Add to Annu Chechi's family".
3. **Placeholder rows:** inline "Add her name" on "Name not added".

There is no floating "+" button and no Add in the bottom nav. Adding is rare and should not be hit by accident.

### 6.2 Add flow

| Step | Screen | Content |
|---|---|---|
| 0 | Search (only from entry 1) | User has already searched, so duplicates are less likely. They then pick the anchor: "Whose family are they in?" using the same search list. |
| 1 | **Bottom sheet, anchored to a person** | Title: "Add to Annu Chechi's family". Big 56dp rows with icon and label: Son, Daughter, Husband, Father, Mother, Brother, Sister. Only valid options appear (no "Husband" if she has one). |
| 2 | **One form screen** | Title: "Annu Chechi's son". Fields in order: Photo (optional, big circle, "Add photo"), **Called name** (required), Full name (optional), **Age OR Date of birth** toggle, **Alive / In memory** (two-option toggle; In memory reveals an optional Ormma date), "You will call him: Kunjoottan" (computed preview with a **Change** link). Sticky 56dp **Save**. |
| 3 | Back on the anchor's view | The new card is scrolled into view with a "New" tag. A persistent inline line says "Added Chikku to Annu Chechi's family". No timed toast. |

- **No gender field.** "Son" or "Daughter" already says it.
- **Only one required field:** called name. A grandmother can add a great-grandchild with a name and nothing else.
- **Age OR Date of birth** is lifted from Simple because elders often do not know exact dates.
- **Photo:** a bottom sheet with two rows, "Take photo" and "Choose from gallery". No cropping tool beyond the system one.

### 6.3 Where Edit lives

- **Only on the Details screen.** Never on list cards, never by long-press.
- Simple-style section cards. Each row has a right-aligned **EDIT** link. Empty rows show **+ ADD**.
- EDIT opens a **bottom sheet for that single fact** with a large input and Save. One fact, one sheet.
- "Remove this person" is a plain text link at the very bottom of Details, behind a confirmation dialog that names the person. This is the one place an Undo is justified.

### 6.4 Validation and duplicates

- Errors are plain sentences under the field: "Please enter the name the family uses." No red-only signalling (use an icon and bold text).
- Dates cannot be in the future. A child older than a parent gives a warning, not a block: "This makes Chikku older than his mother. Save anyway?"
- **Duplicate check while typing the called name:** a panel "Already in the family?" lists matches with photo and relationship. Two buttons: "Yes, this is him" (opens that person) and "No, add a new person".
- Save is always enabled. Tapping it with a missing name scrolls to the field and explains. A disabled button gives an elder no clue what is wrong.

---

## 7. Screen inventory for the wireframes

### A. Deep traversal (priority)
1. **A1 Home, top:** search button, My household, Grandparents.
2. **A2 Home, scrolled:** Dad's side household cards with children strips.
3. **A3 Re-centred on Appachan:** FocusCard (In memory), children with household strips.
4. **A4 Re-centred on Achachan:** Annu Chechi's card with the strip naming Kunjoottan and Chikku. The 2-tap answer.
5. **A5 Re-centred on Annu Chechi:** husband and sons as full cards. The full answer.
6. **A6 Re-centred on Kunjoottan:** a leaf person, to prove the consistent tap rule.
7. **A7 Details: Kunjoottan:** section cards, "How you are related".
8. **A8 Breadcrumb overflow sheet:** "How you got here" vertical list.
9. **A9 A4 at 200% text:** strip reflowed to a vertical list.
10. **A10 Shortcut annotation:** Home > Annu Chechi in one tap.

### B. Search
11. **B1 Search, empty:** keyboard up, recent people, example hints ("Try: Ammayi, or dad's sister").
12. **B2 Results for "annu":** grouped under small headers (Names, What you call them).
13. **B3 Results for a phrase:** "dad's brother's daughter".
14. **B4 No results:** pinned footer "Can't find? Add a person".

### C. Married in
15. **C1 Re-centred on Valiyamma (Lissy):** Married-in tag, birth family collapsed.
16. **C2 Same, birth family expanded:** Ouseph (In memory), Shaju.
17. **C3 Re-centred on Shaju:** edge of the known family, "No more family added here".
18. **C4 Re-centred on Amma:** no Married-in tag for Tony, Mom's side shown.
19. **C5 Re-centred on Bibin Chettan:** "Annu Chechi's husband", birth family (Puthenpurakkal) empty state.

### D. Add / edit
20. **D1 Relationship picker sheet:** "Add to Annu Chechi's family".
21. **D2 Add person form:** empty.
22. **D3 Add person form:** filled, Age chosen, computed "You will call him".
23. **D4 Duplicate warning:** "Already in the family?".
24. **D5 Validation error:** missing called name.
25. **D6 Success:** new card with "New" tag on the anchor's view.
26. **D7 Details with EDIT and + ADD links.**
27. **D8 Edit one fact sheet:** Age or Date of birth.
28. **D9 Photo sheet:** Take photo / Choose from gallery.
29. **D10 Remove person confirmation.**

### E. States
30. **E1 Placeholder person:** Ammachi, "Name not added", silhouette, "Add her name".
31. **E2 In memory:** Appa's FocusCard and Details with Ormma date.
32. **E3 Empty household:** "No children added" plus Add button.
33. **E4 First run:** "Who are you?" pick yourself from the list.
34. **E5 Offline:** quiet persistent line, everything still works.
35. **E6 Dates tab:** birthdays and Ormma days, flat list by date.

---

## 8. Black & white kit rules

### 8.1 Showing state without colour

| State | Treatment |
|---|---|
| Tappable card | White fill, 1dp solid black border, 4dp radius |
| Focus person | Inverse block: black fill, white text |
| Pressed or keyboard focus | 3dp border |
| "New" or just changed | 3dp border plus a "New" text tag |
| Primary button | Filled black, white label, 56dp |
| Secondary button | 2dp outline, black label, 56dp |
| Text button or link | Bold and underlined. One-word actions may be caps (EDIT, ADD) as in Simple |
| Current breadcrumb, current tab | Bold, no underline. Tab adds a filled icon and a 3dp top bar |
| In memory | Bordered text tag "In memory". Photo is never greyed or faded |
| Married in | Bordered text tag with the family name |
| Placeholder person | Dashed-border avatar with silhouette, "Name not added" in regular weight |
| Collapsed section | Chevron **and** the word "Show (n)". Expanded: "Hide" |
| Error | Warning icon, bold sentence under the field, 2dp field underline |
| Unavailable | Avoid. If unavoidable: dashed outline plus a sentence saying why |

- **Every icon has a visible text label.** No icon-only buttons except Back, which is universal and still carries an accessibility label.
- **Grey is not a state.** Two greys at most, both for dividers and photo placeholders, never for text that must be read.
- If a wireframe still works when photocopied badly, the state design is right.

### 8.2 Type scale (Simple, moved up one step)

| Role | Simple | Ours | Used for |
|---|---|---|---|
| Display | 24 | **28 bold** | Called name on FocusCard and Details |
| Name | 20 | **22 bold** | Called name on PersonCard, page title |
| Body large | 18 | **20** | "You call her X" on FocusCard, button labels |
| Body | 16 | **18** | "You call her X" on cards, form inputs, mini-card names (bold) |
| Secondary | 14 | **16** | Relationship line, legal name, helper text |
| Tag | 14 caps | **14 bold caps, one or two words only** | EDIT, ADD, NEW |

- **Nothing below 16** except the short caps tags.
- Section headers are 18 bold in sentence case, not all caps. Long all-caps strings are slower to read, more so for older eyes.
- One typeface, two weights (regular, bold). No italics, no light weight.
- Line height at least 1.4. Names may wrap to two lines. **Never truncate a name with "..."**.

### 8.3 Sizes and spacing

- 8dp grid. 16dp screen and card padding. 8dp between cards. 24dp between sections.
- Touch targets 56dp minimum, 8dp apart. Rows at least 88dp tall.
- Avatars: 56 in rows, 64 in strips, 96 in the FocusCard.
- Bottom nav: 3 items, always labelled, 64dp tall.

---

## 9. UI principles checklist

I will mark every wireframe against this list before it goes to the board.

**Nielsen**
- [ ] Visibility of status: title and breadcrumb always say whose family this is.
- [ ] Match to the real world: family words ("Achachan's wife"), never genealogy terms.
- [ ] User control: Back always goes one step back. "Me" is always one tap away.
- [ ] Consistency: a tap on a person always re-centres. Edit is always in Details.
- [ ] Error prevention: search before add, duplicate check, confirmation on remove.
- [ ] Recognition over recall: faces, called names and section labels on screen. Nothing to memorise.
- [ ] Minimalist: PersonCard holds four lines at most.
- [ ] Recover from errors: plain sentences, placed under the field.

**Motor and layout**
- [ ] Fitts: targets 56dp, whole card tappable, primary action in the bottom third.
- [ ] One primary action per screen (one filled button).
- [ ] One-handed reach: nothing essential only in the top corners.
- [ ] Hick: no more than 7 choices in any sheet.
- [ ] No gesture-only actions: no long-press, no swipe-to-reveal, no double tap.

**Accessibility**
- [ ] Contrast 7:1 for text (AAA), 3:1 for borders and icons.
- [ ] Layout holds at 200% text. No truncated names, no horizontal scroll, no overlap.
- [ ] No meaning by colour, position or icon alone.
- [ ] No time limits: nothing disappears on a timer (WCAG 2.2.1).
- [ ] Screen-reader order matches visual order. Each card reads as one sentence.
- [ ] Sections are headings. Strips are lists with a count.
- [ ] Target size meets WCAG 2.5.5 (AAA, 44px) with room to spare.
- [ ] Respects system font scale, bold text and reduced motion.

**Content**
- [ ] Sentences a 10-year-old can read. Verbs on buttons ("Show her family").
- [ ] Empty, missing, in-memory and offline states drawn for every screen type.
- [ ] Works offline. No spinner blocks reading.

---

## 10. Where I disagree with Round 1, and what I need ruled on

### Disagreements (my recommendation in bold)

| # | Round 1 | My position | Reason |
|---|---|---|---|
| 10.1 | "Speak" mic in the TopBar on every screen | **Remove from the TopBar. Put one labelled mic inside the Search field only.** | Search is where voice belongs (Google app, WhatsApp, Gboard). A permanent mic is noise on every other screen. Also see risk R1. |
| 10.2 | Jump chips at the top of Home | **Drop them.** | They are a horizontal scroller, which breaks our own rule. With household grouping Home is about four screens long. Revisit only if a real family's Home passes six screens. |
| 10.3 | UNDO toast after every re-centre | **Drop it.** Keep Undo only for Remove person. | It duplicates Back. Toasts time out before a slow reader finishes (WCAG 2.2.1) and are easily missed by screen readers. Re-centring destroys nothing. |
| 10.4 | Sticky "Back to me" bar above the bottom nav | **Drop it. Use the "My family" tab plus the "Me" crumb.** | It costs 56dp on every screen and is a third route to the same place. Tapping the tab to go home is standard (HIG, Material 3). If elders miss it in testing, I will bring the bar back. |
| 10.5 | PersonCard leads with relationship role | **Lead with called name, then "You call".** | Section 1. |
| 10.6 | Legal name on every PersonCard | **Move to FocusCard and Details.** | Section 1. |
| 10.7 | Separate rings for Aunts & uncles and Cousins | **Merge into household cards per side.** | Section 4. |
| 10.8 | Breadcrumb "You > Antony Ittoop" (names) | **"Me > Appachan" (what you call them).** | Section 2. |

### Risks and open questions

**For Winston (architecture)**
- **R1 Voice search.** Can we recognise Malayalam names and kinship words offline? If not, voice will fail exactly where we need it (a wedding hall). I would rather ship no mic than a mic that fails.
- **R2 Viewer-relative labels.** "Married in", "Mom's side", "You call her" and the possessive relationship line must all be computed per viewer, offline, instantly. Please confirm this is feasible with ParentOf and SpouseOf only.
- **R3 "Nearest person I have a word for".** The relationship line needs a rule for choosing the anchor ("Annu Chechi's son", not "Achachan's grandson"). I propose the shortest path, anchored on the last person with a kinship term. Please confirm.
- **R4 Birth order gaps.** Sort and kinship terms both depend on it. What do we show when it is unknown?
- **R5 One-level look-ahead.** Each view needs the households of children and siblings preloaded for the strips.

**For John (product)**
- **R6 Who am I?** The whole app is viewer-relative. First run needs "pick yourself". Is there a login, or a claim on a shared family file?
- **R7 Who can edit and remove?** Everyone, or family editors only? With open editing an 80-year-old can break a branch by accident.
- **R8 Out of scope for now?** Second marriages, adoption, step-family, a person who appears on both sides. I want these named as deferred so the wireframes stay clean.
- **R9 Children's data.** We show minors' photos and ages. Do we need a rule?
- **R10 Search in two places.** I want the big Simple-style search button on Home and the Search tab. That is deliberate redundancy for the most common task. Object now if you disagree.
- **R11 Phone number and Call.** Simple's header has a Call action. Not in the brief. In or out?
- **R12 Is "Dates" a top-level tab?** It is the least used of the three. I will keep it unless you want the slot.

**For Mary (research)**
- **R13 Test the strip with elders first.** If people over 65 do not find the fourth child in a strip, I will cut horizontal entirely and go fully vertical, as Simple does.
- **R14 Test "re-centre on tap".** It is the one unfamiliar idea in the product. Most apps open a profile. Watch whether people understand that the list changed.
- **R15 Test the breadcrumb words** with someone who uses different terms from Tony (for example a married-in spouse).

---

**My bottom line:** name and "what you call them" first, households as the unit, one level of look-ahead so the answer arrives in two taps, and nothing on screen that needs a timer, a colour or a gesture to understand.
