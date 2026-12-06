---
title: "UX design specification: Kokkad family app, Round 2"
template: ux-epic
status: draft
created: "2026-12-06"
updated: "2026-12-06"
sources:
  - kickoff-brief.md
  - kickoff-meeting.md (decisions D1 to D19)
  - kickoff-position-ux-sally.md
  - kickoff-position-architect-winston.md
---

# UX design specification: Kokkad family app, Round 2

**Owner:** Sally (UX). **This is the contract the wireframes follow.** Where a wireframe and this document disagree, this document wins. Decision numbers (D1 to D19) refer to `kickoff-meeting.md`.

## Table of Contents
1. Context and inherited system
2. Screens and IA (hierarchy, navigation, grouping, strip, married-in)
3. Flows and journeys (deep traversal, search, add, edit)
4. States and edge cases
5. Component and visual deltas (B&W kit tokens)
6. Microcopy and accessibility (UI principles checklist)
7. Mockups and visual references (per-screen spec, 30 screens)
8. System impact and deferred
9. Open questions

---

## 1. Context and inherited system

- **Product:** one family, one question: "Who is this person to me, what's their name, and what do I call them?"
- **Users:** age 10 to over 80. **Setting:** a noisy wedding hall, one hand, poor signal.
- **Concept:** A, "Circles of closeness" (D1). Tap a person and the list re-centres on them.
- **Inherited patterns:** Simple (search button, search-before-create, section cards with EDIT, bottom sheets, Age or Date of birth), plus platform conventions for Back, bottom nav and breadcrumbs.
- **No parent design system exists.** The tokens in section 5 and `design/wireframes/round2/kit.css` are the system for this round. Black and white only (D19).
- **Viewer in all examples:** Tony. Today is 6 Dec 2026.

---

## 2. Screens and IA

### 2.1 Top-level structure

| Tab | Opens | Notes |
|---|---|---|
| **My family** | Home, centred on me | Tapping the tab always returns to Home (D7) |
| **Search** | Search screen, keyboard up | Same screen as the Home search button (D17) |
| **Dates** | Birthdays and Ormma days | Flat list by date |

Three screen types sit under My family: **Home**, **re-centred view** ("Annu Chechi's family") and **Details**.

### 2.2 Information hierarchy

**PersonCard (D2).** Order is fixed. Four lines at most.

| Rank | Element | Style | Rule |
|---|---|---|---|
| Primary | Photo | 56 circle, left | Never greyed |
| Primary | Called name | 22 bold | Wraps, never truncates |
| Primary | "You call him **Achachan**" | 18, term bold | Always shown, even if it equals the name |
| Secondary | Relationship to me | 16 regular | One line, viewer-relative: "Dad's eldest brother", "Annu Chechi's elder son, age 8" |
| Secondary | In memory tag | Bordered tag on the relationship line | Only when true |
| Not on card | Legal name, dates, Married-in tag | | FocusCard and Details only |

- The whole card is one target. A tap re-centres. No chevrons, no second action.
- Exception: a placeholder card carries one inline link ("Add her name").
- Age shows for under-18s only, at the end of the relationship line.

**FocusCard.** Inverse block at the top of a re-centred view.

1. Photo 88. *Primary.*
2. Called name, 28 bold. *Primary.*
3. "You call her **Annu Chechi**", 20. *Primary.*
4. Relationship to me, 18, with the In memory tag inline. *Secondary.*
5. "Full name: Ann Mary Jose", 16. *Tertiary.*
6. Married-in tag, own row: "Married in, from the Chiramel family". *Secondary.*
7. One outlined button: **View details**.

The FocusCard takes no more than 40% of the screen height at default text size.

**Details.** Identity header (FocusCard without the button), then section cards in this order.

| # | Card | Rows |
|---|---|---|
| 1 | Names | Called name, Full name, You call him, Photo |
| 2 | How you are related | Numbered chain, each person a link: "Your father, Appa" then "his eldest brother, Achachan" |
| 3 | Dates | Age or Birthday. For In memory: Ormma date |
| 4 | Family | Born into (House), Married into, Parents |
| | Text link | Remove this person |

Sticky primary button: **Show his family**.

**Section headers** speak about the centre ("His wife", "Her children"). **Card lines** speak about me. One relationship line per card, never two (ruling, Winston vs. Sally).

### 2.3 Navigation model (D7, D8)

| Element | Rule |
|---|---|
| Page title | "Annu Chechi's family". Home: "My family". Details: the called name |
| Breadcrumb | History trail, in what I call people: Me > Appachan > Achachan > Annu Chechi. Fallback to called name |
| Overflow | Never scrolls sideways. More than 3 crumbs: first, "...", last two. "..." opens the "How you got here" sheet |
| Current crumb | Bold, no underline, not a link |
| Back | Top bar and system Back go one step back in the trail |
| Home | The "Me" crumb and the My family tab |
| Loops | Tapping someone already in the trail cuts the trail back to them |
| From Search or Dates | New trail: Me > Annu Chechi |
| Details | Pushed above the current view. No breadcrumb. Back returns to the view |

**No jump chips, no UNDO toast, no sticky "Back to me" bar** (D8). The bar returns only if the elder test fails.

**Look-ahead (D3):** every view shows one level beyond itself. Under each child or sibling who has a household, a HouseholdStrip shows their spouse and children.

**Tap rule (D1):** a tap on any person, in a card or a strip, re-centres on them. Always. Details open only from "View details".

### 2.4 Grouping and sort rules (D6)

**Home**

| # | Section | Layout | Collapsed? |
|---|---|---|---|
| 0 | Search button | | |
| 1 | My household (spouse and children first if I have them, then parents, siblings) | Flat, full cards | Never |
| 2 | Grandparents (Dad's side, then Mom's side) | Flat, full cards | Never |
| 3 | Dad's side | One household card per sibling of Dad | First 4, then "See all (n)" |
| 4 | Mom's side | Same | Same |
| 5 | Further family | Flat | Collapsed with a count |
| 6 | Sync line | "Updated today. All changes sent." | |

**Household card on Home:** title ("Achachan's family") with "See all (n)", the couple as full rows, then a strip labelled "Children". "See all" re-centres on the head. The count covers the whole household, including grandchildren.

**Re-centred view**

1. FocusCard
2. His wife / Her husband: full card
3. His children: birth order. A child with a household gets a household card (row plus strip). A child without one gets a plain PersonCard
4. His parents
5. His brothers and sisters: same rule as children
6. His grandparents: collapsed
7. Her birth family: only for a married-in person, collapsed, last
8. Button: "Add to Annu Chechi's family"

**Sort**
- Dad's side before Mom's side. Fixed order, never re-sorted by use.
- Households: by birth order of the linking sibling.
- In a household: blood relative, spouse, children eldest first.
- Unknown birth order goes last, by called name.
- In-memory people keep their place.

**Thresholds:** flat section 6, household section 4, strip 6. Then "See all (n)". My household, Grandparents and the centre's spouse and children never collapse. A collapsed section always shows a count and the word "Show".

**Group or flat?** A household card for any person shown with a spouse or children. A flat list for my household, grandparents, search results, Dates, birth families and Further family.

### 2.5 HouseholdStrip rules (D4, D5)

1. It is the only horizontal scroller in the product.
2. It lives inside a household card, under the head row. Two uses: "Children" on Home, and "X's family" (spouse plus children) on a re-centred view.
3. One household per strip. No strip inside a strip.
4. **Mini card:** 112 wide (minimum 104), at least 136 tall. Photo 64. Called name 18 bold. Then what I call them, if different. Then a short role ("husband", "son, age 8") only when the strip mixes a spouse and children.
5. **Up to 3 people:** all fit, nothing scrolls.
6. **4 or more:** cards widen to 136, so the third card is cut at about 45%. That cut is the peek. No dots, arrows, snapping or auto-scroll.
7. **Cap of 6.** Then a dashed "See all (n)" card. The strip label repeats "See all (n)" on the right.
8. "See all" re-centres on the head, which is the vertical list.
9. Everyone in a strip is also reachable through the head and through search.
10. **Reflow:** at 150% text and above the strip becomes a vertical list of rows (photo 56, name, term, role).
11. **Screen reader:** a plain list. "Annu Chechi's family, list, 3 items", then each item as one sentence, in the same order.
12. A diagonal swipe scrolls the page, not the strip.

**Never horizontal:** Home sections, the centre's own spouse and children, search results, Dates, Details, forms, the breadcrumb, chips of any kind.

### 2.6 Married-in rules (D10, D11)

- **"Married in" is computed for the viewer at runtime.** A person is married in for me when we share no ancestor and my path to them crosses a marriage.
- **In a household:** a normal full card under the spouse. Line: "Achachan's wife". No tag on the card.
- **Tag:** "Married in, from the Chiramel family" on the FocusCard and in Details only.
- **Birth family:** last section on their own view, collapsed: "Her birth family (Chiramel), 2 people. Show". Expanded, it is a flat list with lines such as "Valiyamma's father".
- **Depth:** an in-law's parents and siblings. You can re-centre on them. Their view ends with "No more family has been added here" and an Add button.
- **Home:** blood relatives to cousins, plus spouses of my aunts and uncles. No in-law birth family ever appears on Home.
- **Tony's mother:** never tagged for Tony. Her FocusCard says "From the Vadakkel family". Her relatives are "Mom's side" on Home.
- **In-law lines:** a possessive chain through the nearest person I have a word for, two links at most: "Annu Chechi's husband", "Valiyamma's brother". Beyond that: "From Valiyamma's family (Chiramel)".
- **What I call an in-law:** the family term if one exists ("Bibin Chettan"). Otherwise the called name.
- **Search rows for in-laws** add the House: "Valiyamma's brother. Chiramel family".

---

## 3. Flows and journeys

### 3.1 Deep traversal (priority)

Tony is at a wedding. He cannot remember the name of Annu Chechi's son.

1. **A1 Home.** He taps Appachan under Grandparents. (Tap 1)
2. **A3 Appachan's family.** He taps Achachan under "His children". (Tap 2)
3. **A4 Achachan's family.** He scrolls to "His children". Under Annu Chechi, the strip reads Bibin, **Kunjoottan** (son, age 8), **Chikku** (son, age 5). **This is the answer, after 2 taps.**
4. He taps Annu Chechi. (Tap 3) **A5** shows the sons as full cards.
5. Optional: tap Kunjoottan (A6), View details (A7), or "..." to see the trail (A8).

- **Shortcut:** A2, Home scrolled to Dad's side. Tap Annu Chechi in the "Achachan's family" card. One tap to A5.
- **Recovery:** Back steps back. "Me" or the My family tab goes home.

### 3.2 Search (D9, D17)

1. Tap the Search button on Home or the Search tab. The keyboard opens (B1).
2. Type a name, a term ("Ammayi") or a phrase ("dad's brother's daughter"). Results are instant and offline.
3. Results are grouped under small caps headers: NAMES, WHAT YOU CALL THEM, RELATIONSHIP.
4. A legal-name match adds a line: "matched: Ann Mary Jose".
5. Tap a result to re-centre. The trail starts fresh.
6. Pinned footer, always visible: "Can't find them? **Add a person**".
7. The "Speak" button sits inside the search field and uses the phone's own dictation.

### 3.3 Add a person (D12, D14)

Three steps. One required field.

| Step | Screen | Content |
|---|---|---|
| Entry | a) "Add to Annu Chechi's family" at the end of a view. b) "Add a person" at the foot of Search, then pick whose family. c) "Add her name" on a placeholder (opens the form with the slot known) | |
| 1 | **Relationship sheet (D1)** | "Add to Annu Chechi's family". Rows: Son, Daughter, Husband, Father, Mother, Brother, Sister. Invalid options are left out |
| 2 | **Form (D2)** | Title "Annu Chechi's son". Photo, **Called name** (required), Full name, **Age or Date of birth**, **Alive or In memory** (In memory reveals an optional Ormma date), "You will call him" with Change. Sticky **Save** |
| 3 | **Back on the view (D5)** | Persistent line "Added Chikku to Annu Chechi's family." New card has a 3px border and a NEW tag |

- No gender field when the relationship implies it.
- "Born after" row appears only when neither age nor date of birth is given.
- **Duplicate check (D3):** while typing the called name, a panel "Already in the family?" lists matches. Buttons: "Yes, this is him" and "No, add a new person".
- **Validation (D4):** Save is always enabled. A missing name scrolls to the field and shows "Please enter the name the family uses." Future dates are refused. A child older than a parent is a warning with "Save anyway".

### 3.4 Edit and remove (D13)

1. Open a person's view. Tap **View details**.
2. Each row has **EDIT**. An empty row has **+ ADD**.
3. EDIT opens a one-fact bottom sheet (D7) with one input and Save.
4. Photo row opens the photo sheet (D8): Take photo, Choose from gallery, Remove photo.
5. **Remove this person** is a text link at the bottom. It opens a confirmation that names the person and says what else changes (D9).

---

## 4. States and edge cases

| State | Behaviour |
|---|---|
| **Placeholder person** | "Name not added" in regular weight, dashed silhouette, real "You call her" line, link "Add her name" |
| **In memory** | Bordered "In memory" tag. Photo unchanged. Dates show "Ormma 12 Jan" in place of a birthday |
| **Term not sure (D15)** | "Achachan or Kochachan? **Add birth order**" replaces the You call line. The relationship line drops the rank: "Dad's brother" |
| **No term exists** | "You call him Thomachan" (the called name) |
| **No photo** | Initial on grey. Placeholder people get the dashed silhouette |
| **Empty section** | Dashed box, one sentence, one Add button: "No one from his birth family has been added." |
| **Edge of the family** | "No more family has been added here." plus Add button. Never a dead end |
| **Leaf person** | Still re-centres. Shows parents, siblings, grandparents |
| **Offline** | Everything reads and saves locally. Sync line on Home: "Updated 2 days ago. 3 changes waiting to send." No blocking banner |
| **Save refused by server** | Persistent line on the person's Details: "Your change to Lissy could not be saved: she already has a father recorded." |
| **Loading** | None on read paths. Data is local |
| **Search, no result** | "No one matches 'shaji'." plus two suggestions and the Add footer |
| **200% text** | Content scales. Strips reflow. Bars cap at about 130% |
| **Permission (member vs. admin)** | Waits on Tony (Q2). Until ruled, EDIT shows for all signed-in members; Remove shows for admins only |

---

## 5. Component and visual deltas: the B&W kit

File: `design/wireframes/round2/kit.css`. Sheet: `html/00-kit.html`.

### 5.1 Tokens

| Token | Value | Use |
|---|---|---|
| `--ink` | #000 | Text, borders, fills |
| `--paper` | #fff | Background |
| `--grey-fill` | #e4e4e4 | Photo placeholders only |
| `--grey-line` | #9a9a9a | Dividers only. Never text |
| `--fs-display` | 28 bold | Name on FocusCard and Details |
| `--fs-name` | 22 bold | Name on cards, page title |
| `--fs-lg` | 20 | "You call" on FocusCard, buttons, inputs |
| `--fs-body` | 18 | "You call" on cards, section headers (bold), mini names (bold) |
| `--fs-sec` | 16 | Relationship line, legal name, hints, links |
| `--fs-tag` | 14 bold | Tags, and caps for EDIT, + ADD, NEW, search group headers |
| `--edge` | 8 | Card margin from the screen edge (Simple) |
| `--pad` | 16 | Bar and card padding |
| `--gap` | 8 | Between cards |
| `--radius` | 4 | Cards, buttons, tags |
| `--target` | 56 | Cards, buttons, sheet rows, toggles |
| `--target-sm` | 48 | Inline links, crumbs |

Font: Noto Sans, weights 400 and 700 only. Line height 1.4. No italics. Frame: 375 x 812.

### 5.2 State without colour

| State | Treatment |
|---|---|
| Tappable card | White, 1px black border |
| Centre person | Inverse block |
| New | 3px border and inverse NEW tag |
| Primary button | Filled black. One per screen |
| Secondary button | 2px outline |
| Link | Bold and underlined |
| Current crumb, current tab | Bold, no underline. Tab adds an inverse pill and a top bar |
| Toggle, selected | Inverse fill, bold, tick icon |
| In memory, Married in | Bordered text tag |
| Placeholder | Dashed avatar, regular-weight name |
| Collapsed section | Bordered row, count, the word "Show" and a chevron |
| Error | Warning icon, bold sentence, 3px field underline |
| Focused field | 3px underline and caret |
| Scrim | Dot pattern over a white wash |
| Annotation | Numbered black disc and 3px dashed outline. Never used as UI |

### 5.3 Components and class names

| Component | Class | Notes |
|---|---|---|
| Frame | `body.screen`, `.statusbar`, `.topbar`, `.crumbs`, `.body`, `.foot`, `.nav` | All direct children of body, in that order |
| PersonCard | `.person` (`.is-placeholder`, `.is-new`) | `.p-name`, `.p-call`, `.p-rel`, `.p-action` |
| FocusCard | `.focus` | `.f-name`, `.f-call`, `.f-rel`, `.f-legal`, `.f-tags` |
| Breadcrumb | `.crumbs` | `.crumb`, `.crumb.current`, `.crumb.more`, `.sep` |
| Section header | `.sec-head` (`.is-collapsed`) | `h2` plus `.link` |
| Household card | `.house` | `.house-title`, rows, `.sub-head`, `.strip` |
| HouseholdStrip | `.strip` (`.scrolls`, `.reflow`) | `.mini`, `.m-name`, `.m-call`, `.m-rel`, `.mini.see-all` |
| Search | `.search-btn`, `.search-field`, `.speak`, `.group-head`, `.result`, `.cant-find` | |
| Section card | `.sect-card` | `.sect-title`, `.row`, `.r-label`, `.r-value`, `.act`, `.steps` |
| Sheet | `.scrim`, `.sheet` | `.sheet-head`, `.sheet-row`, `.close` |
| Form | `.field`, `.input` (`.is-empty`, `.is-focus`), `.hint`, `.error`, `.toggle`, `.opt-btn.on`, `.photo-add` | |
| Buttons | `.btn.primary`, `.btn.secondary`, `.btn.text`, `.danger-link` | |
| Tags | `.tag`, `.tag.new` | |
| Avatar | `.avatar` (`.md`, `.lg`, `.placeholder`) | Initials or silhouette. No images |
| Lines | `.note`, `.empty`, `.sync-line` | |
| Tap marker | `.tapped` plus `<span class="tap">n</span>` | Annotation |
| 200% text | `body.t200` | |

---

## 6. Microcopy and accessibility

### 6.1 Copy rules

| Do | Don't |
|---|---|
| "You call her Annu Chechi" | "Kinship term: Chechi" |
| "Annu Chechi's husband" | "Cousin-in-law" |
| "Dad's side", "Mom's side" | "Paternal", "Maternal" |
| "Her birth family (Chiramel)" | "In-laws", "Affinal relatives" |
| "In memory" | "Deceased", "Late" |
| "Name not added" | "Unknown" |
| "Show (2)", "See all (7)" | A bare chevron |
| Verbs on buttons: "Show his family", "Save" | "OK", "Submit" |
| "Please enter the name the family uses." | "Required field" |

Sentences a 10-year-old can read. Sentence case. Caps only for EDIT, + ADD, NEW and search group headers.

### 6.2 UI principles checklist

Every wireframe is checked against this list before it goes on the board.

**Nielsen**
- [ ] Status: title and breadcrumb say whose family this is.
- [ ] Real-world words: family words only.
- [ ] Control: Back is one step. Home is one tap.
- [ ] Consistency: a tap on a person re-centres. Edit is only in Details.
- [ ] Error prevention: search before add, duplicate check, confirm on remove.
- [ ] Recognition over recall: face, name and term are on screen.
- [ ] Minimal: four lines per card, one relationship line.
- [ ] Recovery: plain sentence under the field.

**Motor and layout**
- [ ] Fitts: targets 56, links 48, whole card tappable.
- [ ] One primary (filled) button per screen.
- [ ] Nothing essential only in a top corner.
- [ ] Hick: at most 7 choices in a sheet.
- [ ] No gesture-only action: no long-press, swipe-to-reveal or double tap.
- [ ] Horizontal scroll only in a HouseholdStrip.

**Accessibility**
- [ ] Text contrast 7:1. Borders and icons 3:1.
- [ ] Holds at 200% text: no cut names, no sideways scroll, no overlap.
- [ ] No meaning by colour, position or icon alone. Every icon has a label.
- [ ] Nothing on a timer.
- [ ] Reading order matches visual order. A card reads as one sentence.
- [ ] Section titles are headings. Strips are lists with a count.
- [ ] Respects font scale, bold text and reduced motion.
- [ ] Names never truncate.

**Content and states**
- [ ] Placeholder, in-memory, empty and not-sure states are handled.
- [ ] Works offline. No spinner blocks reading.

---

## 7. Mockups and visual references: per-screen spec

Files: `design/wireframes/round2/html/<ID>-<slug>.html`, rendered to `png/`. Each block lists purpose, content top to bottom, and the onward action.

### Flow A: deep traversal

**A1 Home, top.** `A1-home.html`
- Purpose: start. Nearest family first.
- Content: title "My family". Search button. My household: Joymon (Appa, In memory), Mini (Amma), Tinu. Grandparents: Ittoop (Appachan, In memory), Ammachi placeholder.
- Onward: tap Appachan (tap 1).

**A2 Home, at Dad's side.** `A2-home-dads-side.html`
- Purpose: show household cards and the 1-tap shortcut.
- Content: "Dad's side". Card "Achachan's family, See all (7)": Josekutty, Lissy, Children strip (Annu, Appu). Then Ammayi's family, Kochachan's family. "Mom's side": Ammachan's family.
- Onward: tap Annu Chechi in the strip, go to A5.

**A3 Appachan's family.** `A3-appachan-family.html`
- Purpose: first re-centre.
- Content: crumbs Me > Appachan. FocusCard Ittoop (In memory, Full name: Antony Ittoop). His wife: Ammachi placeholder. His children: four household cards in birth order (Achachan, Appa, Ammayi, Kochachan), each with a strip.
- Onward: tap Achachan (tap 2).

**A4 Achachan's family.** `A4-achachan-family.html`
- Purpose: **the 2-tap answer.**
- Content: crumbs Me > Appachan > Achachan. FocusCard Josekutty. His wife: Lissy. His children: Annu's household card with strip Bibin (husband), Kunjoottan (son, age 8), Chikku (son, age 5). Then Appu. His parents. His brothers and sisters.
- Shown scrolled to "His children".
- Onward: tap Annu Chechi (tap 3).

**A5 Annu Chechi's family.** `A5-annu-chechi-family.html`
- Purpose: **the full answer.** Both sons as full cards, no scroll.
- Content: crumbs Me > ... > Achachan > Annu Chechi. FocusCard Annu. Her husband: Bibin. Her children: Kunjoottan, Chikku. Her parents. Her brothers and sisters. Add button.
- Onward: tap Kunjoottan (tap 4).

**A6 Kunjoottan's family.** `A6-kunjoottan-family.html`
- Purpose: prove a child with no household still re-centres.
- Content: crumbs Me > ... > Annu Chechi > Kunjoottan. FocusCard. His parents. His brothers and sisters. His grandparents (collapsed).
- Onward: View details (tap 5) or "..." (tap 6).

**A7 Kunjoottan, details.** `A7-kunjoottan-details.html`
- Purpose: reference facts and the only place to edit.
- Content: identity header. Cards: Names, How you are related (4 steps), Dates, Family. Remove link. Sticky "Show his family".

**A8 How you got here.** `A8-how-you-got-here.html`
- Purpose: the collapsed trail in full.
- Content: sheet over A6. Rows: Me, Appachan, Achachan, Annu Chechi, Kunjoottan ("You are here", bold).
- Onward: tap a row to jump back, or Close.

**A9 Achachan at 200% text.** `A9-achachan-family-200.html`
- Purpose: prove reflow.
- Content: A4 with `body.t200`. Strip is a vertical list. Bars capped.

### Flow B: search

**B1 Search, empty.**
- Content: `.topbar.has-search` with the field (focused, empty, hint "Name or relation") and Speak. No Back: Search is a tab. Group "RECENT": 3 result rows. Line: "Try a name, a word like Ammayi, or a phrase like dad's sister." Pinned `.foot`: "Can't find them? Add a person". The keyboard is a plain grey block (`.kbd`) in place of the nav.

**B2 Results for "annu".**
- Content: echo line "1 person matches annu." Group NAMES: Annu (You call her Annu Chechi, Your cousin. Achachan's daughter). No "matched" line because the called name matched. Group SIMILAR NAMES: Appu, Unni.
- The legal-name "matched:" line has no natural case in these four queries. It is drawn on the kit sheet (section 9).
- Onward: tap Annu, go to A5 with trail Me > Annu Chechi.

**B3 Phrase "dad's brother's daughter".**
- Content: echo line "Dad's brother's daughter: 2 people". Group RELATIONSHIP: Annu (Achachan's daughter), Ponnu (Kochachan's daughter). Each row keeps the fixed order.

**B4 No results.**
- Content: query "shaji". Sentence "No one matches 'shaji'." Group DID YOU MEAN: Shaju (Valiyamma's brother. Chiramel family). Foot: "Can't find them? **Add a person**", marked as the onward tap.

### Flow C: married in

**C1 Valiyamma's family, birth family collapsed.**
- Content: crumbs Me > Achachan > Valiyamma. FocusCard Lissy, You call her Valiyamma, Achachan's wife, Full name: Lissy Jose, tag "Married in, from the Chiramel family". Her husband: Josekutty. Her children: Annu (household card with strip), Appu. Last: collapsed "Her birth family (Chiramel), 2 people. Show".
- Onward: tap Show.

**C2 Birth family expanded.**
- Content: same, scrolled. Header reads Hide. Flat list: Ouseph (You call him Ouseph, Valiyamma's father, In memory), Shaju (Valiyamma's brother).
- Onward: tap Shaju.

**C3 Shaju, edge of the known family.**
- Content: crumbs Me > ... > Valiyamma > Shaju. FocusCard: Shaju, You call him Shaju, Valiyamma's brother, Full name: Shaju Chiramel. No Married-in tag (he did not marry in). His parents: Ouseph. His brothers and sisters: Lissy. `.empty`: "No more family has been added here." with "Add to Shaju's family".

**C4 Amma.**
- Content: crumbs Me > Amma. FocusCard Mini, You call her Amma, Your mother, Full name: Minimol Antony, tag "From the Vadakkel family". **No Married-in tag.** Her husband: Joymon (Appa, In memory). Her children: Tony (You), Tinu. Her parents: Varkeychan, Mariakutty. Her brothers and sisters: Sunny's household card with strip (Unni).

**C5 Bibin Chettan, empty birth family.**
- Content: crumbs Me > ... > Annu Chechi > Bibin Chettan. FocusCard Bibin, You call him Bibin Chettan, Annu Chechi's husband, tag "Married in, from the Puthenpurakkal family". His wife: Annu. His children: Kunjoottan, Chikku. "His birth family (Puthenpurakkal)" open, with `.empty`: "No one from his birth family has been added." and "Add to Bibin Chettan's family".

### Flow D: add and edit

**D1 Relationship sheet.**
- Content: A5 behind a scrim. Sheet "Add to Annu Chechi's family". Rows with person icon: Son, Daughter, Father, Mother, Brother, Sister. No Husband row (she has one).
- Onward: tap Son.

**D2 Add form, filled.**
- Content: top bar Back, title "Annu Chechi's son". Photo add. Called name "Chikku". Full name "Ethan Bibin". Toggle Age (on) / Date of birth, value 5. Toggle Alive (on) / In memory. "You will call him Chikku. Change". Foot: Save (primary). No bottom nav change.

**D3 Duplicate check.**
- Content: D2 with the called name focused. Under it a bordered panel "Already in the family?" with one result row and two buttons: "Yes, this is him" (secondary), "No, add a new person" (secondary). Save stays in the foot.

**D4 Validation error.**
- Content: D2 with the called name empty, `.field.has-error`, message "Please enter the name the family uses." Screen scrolled to that field.

**D5 Saved.**
- Content: A5 with `.note` under the FocusCard: "Added Chikku to Annu Chechi's family." Chikku's card is `.is-new` with the NEW tag.

**D6 Details with EDIT and + ADD.**
- Content: as A7, for Chikku, marking an EDIT link as the onward tap. Birthday row empty with + ADD.

**D7 Edit one fact.**
- Content: D6 behind a scrim. Sheet "How old is Chikku?" Toggle Age / Date of birth (Date of birth on). Three inputs Day, Month, Year. Hint "If you don't know the date, choose Age." Save (primary).

**D8 Photo sheet.**
- Content: sheet "Photo of Chikku". Rows: Take photo (camera icon), Choose from gallery (gallery icon). Close.

**D9 Remove confirmation.**
- Content: sheet "Remove Chikku from the family?" Sentence: "He will no longer show in Annu Chechi's family. An admin can bring him back." Buttons: "Keep Chikku" (primary), "Remove Chikku" (secondary).

### Flow E: states

**E1 Placeholder.**
- Content: Ammachi's own view, crumbs Me > Ammachi. FocusCard with dashed silhouette, "Name not added", You call her Ammachi, Dad's mother, In memory. Button on the FocusCard reads "Add her name" (the one action). Her husband: Ittoop. Her children: four household cards.

**E2 In memory.**
- Content: Appa's Details. Identity header with In memory tag. For an in-memory person the Dates card comes first: "In memory since 12 January 2019", "Ormma (day we remember him) 12 January", "Born 1958". Then Names (Full name Joy Antony), How you are related, Family. No "age" row.

**E3 Dates tab.**
- Content: title "Dates". Dates tab current. Groups by month in caps: DECEMBER (empty line "No dates this month."), JANUARY: "12 Jan. Ormma. Joymon (Appa)". MARCH: "3 Mar. Ormma. Ittoop (Appachan)". MAY: "9 May. Birthday. Mini (Amma)". SEPTEMBER: "21 Sep. Birthday. Tinu". Rows use `.result` with the date in the name position. Tapping a row re-centres.

---

## 8. System impact and deferred

- **New pattern:** the HouseholdStrip is not in Simple. It is on trial until the elder test (R13).
- **Deferred screens:** first run ("Who are you?"), offline detail, sync conflict, birth-order editor, merge duplicates, admin history.
- **Deferred features (per MVP scope):** Malayalam voice and script, Call, step and adoptive relations in the UI.
- **Kit debt:** no colour or brand layer yet. Tokens are named so a colour pass can map onto them.

## 9. Open questions

| # | Question | Who decides | Blocks |
|---|---|---|---|
| 1 | Who can edit and remove (Q2)? | Tony | D6, D9 copy |
| 2 | Do children have accounts (Q3)? | Tony | First-run screen |
| 3 | Do people over 65 find the fourth child in a strip (R13)? | Mary | Strip survives or goes vertical |
| 4 | Do they understand re-centring (R14)? | Mary | D1 |
| 5 | Do they get home without the bar (D8)? | Mary | Sticky bar |
| 6 | What do I call an aunt's or uncle's spouse when the table has no term? The wireframes fall back to the called name. | Tony, with a family elder (Q5) | Term table |
| 7 | Is "by his name" the right wording for people I call by name? | Tony | Details copy |
