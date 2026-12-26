---
title: "UX design specification: Kokkad family app, Round 2"
template: ux-epic
status: draft
created: "2026-12-06"
updated: "2026-12-26"
supersedes_in_part: decision-record-round2-usability.md
sources:
  - kickoff-brief.md
  - kickoff-meeting.md (decisions D1 to D19)
  - kickoff-position-ux-sally.md
  - kickoff-position-architect-winston.md
  - ux-audit-round2.md (patterns P1 to P14, the fix plan)
  - decision-record-round2-usability.md
---

# UX design specification: Kokkad family app, Round 2

**Owner:** Sally (UX). **This is the contract the wireframes follow.** Where a wireframe and this document disagree, this document wins. Decision numbers (D1 to D19) refer to `kickoff-meeting.md`. Patterns P1 to P14 refer to `ux-audit-round2.md`. Where a kickoff decision changed, `decision-record-round2-usability.md` says how.

**Superseded (6 Dec 2026).** The product owner removed the horizontal household component (the "strip" and its "mini card") and the one-level "look-ahead" (kickoff D3 to D5). A person is now always a full card. A card for a person with a family behind them carries one plain hint line. This document describes the new design only.

## Table of Contents
1. Context and inherited system
2. Screens and IA (hierarchy, navigation, grouping, hint line, married-in)
3. Flows and journeys (deep traversal, search, add, edit)
4. States and edge cases
5. Component and visual deltas (B&W kit tokens)
6. Microcopy and accessibility (UI principles checklist)
7. Mockups and visual references (per-screen spec, 54 screens plus the kit sheet)
8. System impact and deferred
9. Open questions

---

## 1. Context and inherited system

- **Product:** one family, one question: "Who is this person to me, what's their name, and what do I call them?"
- **Users:** age 10 to over 80. **Setting:** a noisy wedding hall, one hand, poor signal.
- **Concept:** A, "Circles of closeness" (D1). Tap a person and the list re-centres on them.
- **Inherited patterns:** Simple (search button, search-before-create, section cards with EDIT, bottom sheets, Age or Date of birth), plus platform conventions for Back, bottom nav and breadcrumbs.
- **No parent design system exists.** The tokens in section 5 and `design/wireframes/round2/kit.css` are the system for this round. Black and white only (D19).
- **Viewer in all examples:** Tony, unless a screen says otherwise. Today is 6 Dec 2026.

---

## 2. Screens and IA

### 2.1 Top-level structure

| Tab | Opens | Notes |
|---|---|---|
| **My family** | Home, centred on me | Tapping the tab always returns to Home (D7) |
| **Search** | Search screen, keyboard up | Same screen as the Home search button (D17) |
| **Dates** | Birthdays and Ormma days | Flat list by date |

Three screen types sit under My family: **Home**, **re-centred view** ("Annu Chechi's family") and **Details**.

**Viewer control (P5).** Home and Dates carry the viewer's avatar (32) and called name, underlined, on the right of the top bar. It reads "Using the app as Tony. Change." to a screen reader. If the name does not fit beside the title, the control moves to its own row under the title. It is never cut and never avatar-only. It opens flow F, the sheet "Who is using the app?" (F1).

**Shared phone and viewer control (FS-16, fixes U2).** On a shared phone the app opens on 'Who is using the app?' (F1). The viewer control under the title reads 'Using as Tony · Change'. The line at the foot of Home is removed; the control under the title is the one door.

### 2.2 Information hierarchy

**PersonCard (D2).** Order is fixed. Four lines at most: name, "You call", relationship, hint.

| Rank | Element | Style | Rule |
|---|---|---|---|
| Primary | Photo | 56 circle, left | Never greyed |
| Primary | Called name | 22 bold | Wraps, never truncates |
| Primary | "You call him **Achachan**" | 18, term bold | Always shown, even if it equals the name |
| Secondary | Relationship to me | 16 regular | One line, viewer-relative: "Dad's eldest brother", "Annu Chechi's elder son, age 8" |
| Secondary | In memory tag | Bordered tag on the relationship line | Only when true |
| Secondary | Family hint line | 16 regular, last on the card, no icon, no chevron | Only when 2.5 says so. "Her family: husband, 2 sons" |
| Not on card | Legal name, dates, Married-in tag | | FocusCard and Details only |

- The whole card is one target. A tap re-centres. No chevrons, no second action.
- A placeholder card has no link inside it. It is one target and opens the person's view. The "Add her name" button is on that view (P11).
- Age shows for under-18s only, at the end of the relationship line.
- A screen reader reads the hint line as the end of the card's sentence. At 200% text the hint may wrap.

**FocusCard.** Inverse block at the top of a re-centred view.

1. Photo 88. *Primary.*
2. Called name, 28 bold. *Primary.*
3. "You call her **Annu Chechi**", 20. *Primary.*
4. Relationship to me, 18, with the In memory tag inline. *Secondary.*
5. "Full name: Ann Mary Jose", 16. *Tertiary.*
6. Married-in tag, own row: "Married in, from the Chiramel family". *Secondary.*
7. One outlined button: **View or edit details**. A tap on the avatar or the name block also opens Details.
8. When the person has no photo, the words "Add photo" (underlined, 16, 48 hit area) sit under the avatar. They open the photo sheet directly.
9. On scroll the block shrinks to one line: avatar 32, name, and the "You call" word. Static frames show the full block.

The "You call" line stays even when it equals the name. An absent line would read as "not known".

**In-law labels (FS-16, fixes N1).** For a viewer who married in, a relative of their spouse with no confirmed word for the viewer is labelled with what the spouse calls them: 'Annu calls him Appa'. Never show a guessed first name as the word to use. Spouse and children keep 'You call'. The word list needs an elder's sign-off (TQ2).

**Scroll rule (FS-16, fixes N2).** Scrolled views follow one rule (Material 3 collapsing top app bar): the title bar and trail stay, the centre block scrolls away. No pinned name line.

The FocusCard takes no more than 40% of the screen height at default text size.

**Details.** Identity header (FocusCard without the button), then section cards in this order.

| # | Card | Rows |
|---|---|---|
| 1 | Names | Name the family uses, Full name, You call him, Photo |
| 2 | How you are related | Numbered chain, each person a link: "Your father, Appa" then "his eldest brother, Achachan". When the line is anchored on another person, one more row: "Annu calls him" / "Kochachan" (P13) |
| 3 | Dates | One row, "Age or birthday". For In memory: Ormma date |
| 4 | Family | Born into (House), Married into, Parents |
| | Text link | Remove this person |

The header is the called name, "You call", the relationship line and the In memory tag only. The full name and the married-in tag live in the Names card and the Family card (M16).

Sticky primary button: **Show his family**.

**Section headers** speak about the centre ("His wife", "Her children"). **Card lines** speak about me. One relationship line per card, never two (ruling, Winston vs. Sally).

### 2.3 Navigation model (D7, D8)

| Element | Rule |
|---|---|
| Page title | "Annu Chechi's family". Home: "My family". Details: the called name |
| Trail (P6) | The first crumb is "My family" with a house icon, underlined, 48 high. It goes Home. Up to two people after it show in full: "My family > Appachan > Achachan". Three or more collapse to "My family > 2 more > Annu Chechi" |
| "2 more" | Words, underlined. It opens "How you got here" (A8). At large text the trail collapses as soon as it does not fit one line. It never wraps at normal text size; see the P6 amendment for large text, and it never scrolls |
| Current crumb | Bold, no underline, not a link |
| History | The trail is real history. Reached from Home, Valiyamma's view reads "My family > Valiyamma" |
| Back | Top bar and system Back go one step back in the trail |
| Home | The "My family" crumb and the My family tab |
| Loops | Tapping someone already in the trail cuts the trail back to them |
| From Search or Dates | New trail: My family > Annu Chechi |
| Details | Pushed above the current view. No trail. Back returns to the view |

**P6 amendment: trail and chrome at large text (FS-17, fixes N3).** This replaces "it never wraps" for large text only. When the phone's text size is large (drawn at 200%), the chrome scales with the content and is never the smallest text on the screen: trail, Back and the viewer control at 1.75x (16 to 28), the page title at 1.6x (22 to 36), tab labels at 1.5x (16 to 24, the largest size at which three tabs fit side by side), buttons and inputs at 2x. Every target stays 48 or taller. The trail collapses to two crumbs on two lines: line 1 is the home crumb (house icon and "My family", underlined, goes Home); line 2 is the current name, bold, which wraps if it is long. Middle crumbs and "2 more" are not shown at large text; Back walks those steps. Nothing in the trail is ever clipped. Back sits on its own row above the title. The viewer control reads "Using as Mariakutty" with "Change" underlined on the line below. Bottom sheets open as a full page that scrolls, with Close at the top left. Form rows stack one thing per row. Drawn on A9 and G1 to G4; the rules are in the "200% text" block of kit.css. At 200% text the title bar and trail scroll away with the page; the bottom tab bar stays fixed as the way home. Back walks one step at a time; the collapsed '2 more' crumb is not shown at large text.
| Sideways | Nothing in the product scrolls sideways |

**No jump chips, no UNDO toast, no sticky "Back to me" bar** (D8). The bar returns only if elder-test check T2 fails.

**Tap rule (D1):** a tap on any person re-centres on them. Always. On the centre block, a tap on the avatar or the name opens Details, and so does the button "View or edit details".

### 2.4 Grouping and sort rules (D6)

**Home (P4).** Home follows one rule for any viewer. A section with no one in it is hidden, except as stated under "Married-in viewer".

| # | Section | Content | Layout |
|---|---|---|---|
| 0 | Search button, viewer control | | |
| 1 | My household | Spouse and children. If I have neither: parents, then brothers and sisters | Flat cards |
| 2 | My children's families | One card per child who has a spouse or children | Household cards |
| 3 | My brothers' and sisters' families | One card per sibling who has a spouse or children | Household cards |
| 4 | My parents | Only when they are not already in section 1 | One household card |
| 5 | Grandparents | Dad's side, then Mom's side | Flat cards |
| 6 | Dad's side, then Mom's side | One card per sibling of that parent | Household cards |
| 7 | "Annu's family" (my spouse's called name) | Her parents | One household card |
| 8 | Further family | | Collapsed with a count |
| 9 | Viewer line and sync line | "Using the app as Tony. **Change**", then "Updated today. All changes sent." | |

**Household card on Home (P3).** No title bar. Rows: the blood relative, then the spouse, as full PersonCard rows. The last row is full width, 56 high, link style: "See Achachan's family, 7 people". It re-centres on the blood relative, and so does a tap on their own row. No children on Home. No hint line on Home. When the viewer has no word for the person, the row uses the called name: "See Josekutty's family, 7 people". A household card is at most 260dp high at default text.

**Count rule:** the blood relative, their spouse, and everyone descended from them, with spouses. Each count equals 1, plus the cards on that person's view, plus the numbers in their hint lines. Sample data: Achachan 7, Ammayi 6, Kochachan 3, Ammachan 2.

**Re-centred view**

1. FocusCard
2. His wife / Her husband: full card
3. His children: birth order. Each is a full PersonCard, with a hint line when 2.5 applies
4. His parents
5. His brothers and sisters: same rule as children
6. His grandparents: collapsed
7. Her birth family: only for a married-in person, collapsed, last. Hidden when empty
8. Button: "Add to Annu Chechi's family"

**Sort**
- Dad's side before Mom's side. Fixed order, never re-sorted by use.
- Households: by birth order of the linking sibling.
- In a household: blood relative, spouse, children eldest first.
- Unknown birth order goes last, by called name.
- In-memory people keep their place.

**Thresholds:** flat section 6, household section 4. Then "Show (n)". My household, Grandparents and the centre's spouse and children never collapse. A collapsed section always shows a count and the word "Show". A Further family section with no one in it is hidden.

**Group or flat?** A household card on Home for each sibling of a parent, each child and each sibling of mine who has a spouse or children. A flat list for my household, grandparents, search results, Dates, birth families and Further family. On a re-centred view every person is a full card.

### 2.5 Family hint line (P2)

The hint line tells the reader which card has a family behind it. It replaces the household component that this document used to describe.

1. One plain text line, last on the card. 16 regular. No icon, no chevron, not a separate target.
2. Wording: "His family:" or "Her family:", then "wife" or "husband", then the children.
3. Children: "2 sons" or "2 daughters" when all are the same. "2 children" when mixed. "1 son" for one. Spouse only: "Her family: husband".
4. Show it only on re-centred views and on birth-family lists. Show it only when the person has a spouse or child who is not already on this view.
5. Never on Home, Search, Dates or Details. Home uses the "See ... family" row instead.
6. Screen readers read it as the end of the card's sentence. At 200% text it may wrap.

Examples: on Achachan's view, Annu shows "Her family: husband, 2 sons" and Appu shows no hint. On Appachan's view, Kunjumon shows "His family: wife, 1 daughter".

**Never horizontal: everything.**

### 2.6 Married-in rules (D10, D11)

- **"Married in" is computed for the viewer at runtime.** A person is married in for me when we share no ancestor and my path to them crosses a marriage.
- **On a view:** a normal full card. Line: "Achachan's wife". No tag on the card.
- **Tag:** "Married in, from the Chiramel family" on the FocusCard and in Details only.
- **Birth family:** last section on their own view, collapsed: "Her birth family (Chiramel), 2 people. Show". Expanded, it is a flat list with lines such as "Valiyamma's father".
- **Depth:** an in-law's parents and siblings. You can re-centre on them. Their view ends with "No more family has been added here" and an Add button.
- **Home, for a viewer who was born into the family:** blood relatives to cousins, plus spouses of my aunts and uncles. Their in-law birth families do not appear on Home.
- **Home, for a married-in viewer (D10, P4):** the spouse's family comes second, under the heading "Annu's family". The viewer's own birth family comes last, grouped under "My own family (Puthenpurakkal)". If that family is empty, a dashed box says "No one from your own family has been added." with the button "Add my family". The app never calls the viewer "married in".
- **Tony's mother:** never tagged for Tony. Her FocusCard says "From the Chempakamattom family". Her relatives are "Mom's side" on Home.
- **In-law lines:** a possessive chain through the nearest person I have a word for, two links at most: "Annu Chechi's husband", "Valiyamma's brother". Beyond that: "From Valiyamma's family (Chiramel)".
- **What I call an in-law:** the family term if one exists ("Bibin Chettan"). Otherwise the called name.
- **When the viewer has no family word (P13):** titles, trails and "See" rows use the called name: "Josekutty's family". Card lines follow D11: "Annu's father's younger brother". The "You call" word for a spouse's relatives waits on Tony (question TQ2). Until then the wireframes use the called name.
- **Search rows for in-laws** add the House: "Valiyamma's brother. Chiramel family".

---

## 3. Flows and journeys

### 3.1 Deep traversal (priority)

Tony is at a wedding. He cannot remember the name of Annu Chechi's son.

1. **A1 Home.** He taps Appachan under Grandparents. (Tap 1)
2. **A3 Appachan's family.** He taps Achachan under "His children". (Tap 2)
3. **A4 Achachan's family.** Annu Chechi's card says "Her family: husband, 2 sons". He taps her. (Tap 3)
4. **A5 Annu Chechi's family.** Both sons show as full cards: Kunjoottan (son, age 8) and Chikku (son, age 5). **This is the answer, after 3 taps and no scroll.**
5. Optional: tap Kunjoottan (A6), "View or edit details" (A7), or "2 more" or "3 more" in the trail (A8).

- **Shortcut:** A2, Home scrolled to Dad's side. Tap "See Achachan's family, 7 people". Then tap Annu on A4. That is 2 taps.
- **Recovery:** Back steps back. "My family" in the trail or the My family tab goes home.

### 3.2 Search (D9, D17)

1. Tap the Search button on Home or the Search tab. The keyboard opens. Search has a title bar with Back (B1).
2. Type a name, a term ("Ammayi") or a phrase ("dad's brother's daughter"). Results are instant and offline.
3. Results are grouped under small caps headers: NAMES, WHAT YOU CALL THEM, RELATIONSHIP, FULL NAME.
4. Every result row adds one line when a full name is recorded: "Full name: Riya Thomas", 16 regular (P8). When the full name is what matched, the row sits under the header FULL NAME and that line is bold.
5. While the user types a phrase, plain vertical rows appear under the field, such as "Dad's brother" and "Dad's elder brother". A tap fills the field. No chips.
6. Tap a result to re-centre. The trail starts fresh.
7. Pinned footer, always visible: "Can't find them? **Add a person**".
8. The "Speak" button sits inside the search field and uses the phone's own dictation.

### 3.3 Add a person (D12, D14)

Three steps. One required field.

| Step | Screen | Content |
|---|---|---|
| Entry | a) "Add to Annu Chechi's family" at the end of a view. b) "Add a person" at the foot of Search, then pick whose family. c) the "Add her name" button on a placeholder's own view (opens a one-fact sheet, "What is her name?", P11) | |
| 1 | **Relationship sheet (D1)** | "Add to Annu Chechi's family". Rows: Son, Daughter, Husband, Father, Mother, Brother, Sister. Invalid options are left out |
| 2 | **Form (D2)** | Title "Annu Chechi's son". Photo, **Name the family uses** (needed), Full name, **Age or Date of birth** (hint "A rough age is fine. For a new baby, type 0."; age 0 shows as "under 1 year"), "You will call him" with Change. For a son or daughter the Alive or In memory toggle becomes one sentence, "He is with us. **Change**". Other relationships keep the toggle (In memory reveals an optional Ormma date). Sticky **Save** |
| 3 | **Back on the view (D5)** | Saved line "Added Chikku to Annu Chechi's family." New card has a 3px border and a NEW tag |

- No gender field when the relationship implies it.
- "Born after" row appears only when neither age nor date of birth is given.
- **Duplicate check (D3, P10):** it runs when the user leaves the name field, not on each letter. The panel says "Already in the family? We found one person with this name." Then the match card. Then two buttons that each name their result: "No, add Chikku as a new person" (filled, when the match is in another household) and "Yes, open Kuttan's son Chikku" (outlined). When the match is in the same household the two styles swap. Line under the buttons: "If it is the same boy, we open him and add nothing."
- **Validation (D4):** Save is always enabled. A missing name scrolls to the field and shows "Please enter the name the family uses." Future dates are refused. A child older than a parent is a warning with "Save anyway".

### 3.4 Edit and remove (D13)

1. Open a person's view. Tap **View or edit details**, or tap the avatar or the name block.
2. Each row has **EDIT**. An empty row has **+ ADD**. Each link has a full hidden name for screen readers, such as "Edit full name".
3. EDIT opens a one-fact bottom sheet (D7) with one input and Save. The age sheet opens on Date of birth. Fields are Day, Month (1 to 12) and Year. An echo line under them names the month: "14 August 2021".
4. **Photo shortcut:** a person with no photo shows "Add photo" under the avatar on the centre block. It opens the photo sheet (D8): Take photo, Choose from gallery, Remove photo.
5. **Saved line (P9):** after any save, a ticked, bordered line sits at the top of the screen the user returns to. It stays until they leave the screen. No toast, no timer. The changed row or card shows the new value in place. Copy: "Saved. Chikku's birthday is 14 August 2021." and "Photo added to Joymon."
6. **Remove this person** is a text link at the bottom of Details. It opens a confirmation that names the person and says what else changes (D9). A remove confirmation has no Close. Its two buttons are the only exits, and system Back means "Keep".

---

## 4. States and edge cases

| State | Behaviour |
|---|---|
| **Placeholder person** | "Name not added" in regular weight, dashed silhouette, real "You call her" line. No link on the card. The card opens the person's view, whose one filled button is "Add her name" |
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
| **200% text** | Content scales. Bars cap at about 130%. Nothing scrolls sideways. A9 shows Home at 200% |
| **Viewer changed** | Home reloads for the new viewer with the saved line "Now showing Mariakutty's family." |
| **First open** | A phone with no family data opens O1 (first run). A phone with data opens Home, or F1 if the phone is shared. No loading state. See "First run (O1 to O10)" in section 7 |
| **After remove** | The view shows the saved line "Removed Chikku. An admin can bring him back." Not drawn this round |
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
| `--fs-body` | 18 | "You call" on cards, section headers (bold) |
| `--fs-sec` | 16 | Relationship line, legal name, hints, links |
| `--fs-tag` | 14 bold | Caps tags only: EDIT, + ADD, NEW, search group headers. Sentence tags such as "In memory" use `--fs-sec` |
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
| Hint line | `.p-fam` | Inside `.person` (P2) |
| FocusCard | `.focus` | `.f-name`, `.f-call`, `.f-rel`, `.f-legal`, `.f-tags`, `.f-photo-add` |
| Trail | `.crumbs` | `.crumb`, `.crumb.current`, `.crumb.home` with `.ico-home`, `.crumb.more` (words, "2 more"), `.sep` |
| Section header | `.sec-head` (`.is-collapsed`) | `h2` plus `.link` |
| Household card | `.house` | Rows, then `.house-more` as the last row |
| Viewer control | `.viewer.own-row` (`.viewer-line` is deprecated) | Under the title: "Using as Tony · Change" (P5) |
| Search | `.search-btn`, `.search-field`, `.speak`, `.group-head`, `.result`, `.cant-find` | `.r-legal`, `.r-legal.is-match`, `.suggest` |
| Section card | `.sect-card` | `.sect-title`, `.row`, `.r-label`, `.r-value`, `.act`, `.steps` |
| Sheet | `.scrim`, `.sheet` | `.sheet-head`, `.sheet-row`, `.close` |
| Form | `.field`, `.input` (`.is-empty`, `.is-focus`), `.hint`, `.error`, `.toggle`, `.opt-btn.on`, `.photo-add`, `.stated` | `.stated` is a sentence with a "Change" link |
| Buttons | `.btn.primary`, `.btn.secondary`, `.btn.text`, `.danger-link` | |
| Tags | `.tag`, `.tag.new` | |
| Avatar | `.avatar` (`.md`, `.lg`, `.placeholder`, `.has-photo`) | Initials or silhouette. `.has-photo` is a hatched stand-in for a real photo |
| Lines | `.note`, `.note.saved`, `.empty`, `.sync-line` | `.note.saved` is the saved line with a tick |
| Tap marker | `.tapped` plus `<span class="tap">n</span>` | Annotation. The disc sits on the top right corner of the dashed outline |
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
| "Show (2)", "See Achachan's family, 7 people" | A bare chevron, "See all (7)" |
| Verbs on buttons: "Show his family", "View or edit details", "Save" | "OK", "Submit" |
| "Name the family uses" | "Called name" |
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
- [ ] Nothing essential only in a top corner. The viewer control under the title reads "Using as Tony · Change" and opens F1.
- [ ] Hick: at most 7 choices in a sheet.
- [ ] No gesture-only action: no long-press, swipe-to-reveal or double tap.
- [ ] Nothing scrolls sideways.

**Accessibility**
- [ ] Text contrast 7:1. Borders and icons 3:1.
- [ ] Holds at 200% text: no cut names, no sideways scroll, no overlap.
- [ ] No meaning by colour, position or icon alone. Every icon has a label.
- [ ] Nothing on a timer.
- [ ] Reading order matches visual order. A card reads as one sentence.
- [ ] Section titles are headings.
- [ ] Respects font scale, bold text and reduced motion.
- [ ] Names never truncate.

**Content and states**
- [ ] Placeholder, in-memory, empty and not-sure states are handled.
- [ ] Works offline. No spinner blocks reading.

---

## 7. Mockups and visual references: per-screen spec

Files: `design/wireframes/round2/html/<ID>-<slug>.html`, rendered to `png/`. 54 screens plus the kit sheet (42 from Round 2, 12 first-run screens O1 to O10 from Round 3). Each block lists purpose, content top to bottom, and the onward action. Every re-centred view uses the button "View or edit details" and shows "Add photo" under an avatar with no photo.

### Flow A: deep traversal

**A1 Home, top.** `A1-home.html`
- Purpose: start. Nearest family first.
- Content: title "My family", viewer control "Tony". Search button. My household: Joymon (Appa, In memory), Mini (Amma), Tinu. Grandparents: Ittoop (Appachan, In memory), Ammachi placeholder (no link on the card).
- Onward: tap Appachan (tap 1).

**A2 Home, at Dad's side.** `A2-home-dads-side.html`
- Purpose: show household cards and the 2-tap shortcut.
- Content: "Dad's side". Achachan's card: Josekutty, Lissy, "See Achachan's family, 7 people". Ammayi's card: Kunjumol, Thomachan, "See Ammayi's family, 6 people". Kochachan's card, "3 people". "Mom's side": Ammachan's card, "2 people". Foot: "Using the app as Tony. **Change**", then the sync line.
- Onward: tap "See Achachan's family, 7 people". Then Annu on A4.

**A3 Appachan's family.** `A3-appachan-family.html`
- Purpose: first re-centre.
- Content: trail My family > Appachan. FocusCard Ittoop (In memory, Full name: Antony Ittoop). His wife: Ammachi placeholder, no link. His children: four full cards in birth order with hints. Josekutty "His family: wife, 2 children". Joymon "His family: wife, 2 children". Kunjumol "Her family: husband, 2 children". Kunjumon "His family: wife, 1 daughter".
- Onward: tap Achachan (tap 2).

**A4 Achachan's family.** `A4-achachan-family.html`
- Purpose: **the answer screen for the choice.** Drawn from the top, not scrolled.
- Content: trail My family > Appachan > Achachan. FocusCard Josekutty. His wife: Lissy. His children: Annu with "Her family: husband, 2 sons", then Appu with no hint. His parents. His brothers and sisters.
- Onward: tap Annu Chechi (tap 3).

**A5 Annu Chechi's family.** `A5-annu-chechi-family.html`
- Purpose: **the full answer.** Both sons as full cards, no scroll, above the tab bar.
- Content: trail My family > 2 more > Annu Chechi. FocusCard Annu. Her husband: Bibin. Her children: Kunjoottan, Chikku. Her parents. Her brothers and sisters. Add button.
- Onward: tap Kunjoottan (tap 4).

**A6 Kunjoottan's family.** `A6-kunjoottan-family.html`
- Purpose: prove a child with no family behind him still re-centres.
- Content: trail My family > 3 more > Kunjoottan. FocusCard. His parents. His brothers and sisters. His grandparents (collapsed).
- Onward: "View or edit details" (tap 5) or "3 more" (tap 6).

**A7 Kunjoottan, details.** `A7-kunjoottan-details.html`
- Purpose: reference facts and the place to edit.
- Content: identity header (called name, You call, relationship). Cards: Names (row "Name the family uses"), How you are related (4 steps), Dates ("Age or birthday"), Family. Remove link. Sticky "Show his family".

**A8 How you got here.** `A8-how-you-got-here.html`
- Purpose: the collapsed trail in full.
- Content: sheet over A6. Title "How you got here". Rows: Me, Tony; Appachan; Achachan; Annu Chechi; Kunjoottan ("You are here", bold).
- Onward: tap a row to jump back, or Close.

**A9 Home at 200% text, viewer Mariakutty.** `A9-home-200.html`
- Purpose: prove large text and show an elder's Home.
- Content: `body.t200`. Viewer control "Mariakutty", whole. Saved line "Now showing Mariakutty's family." My household: Varkeychan ("Your husband"). My children's families: Mini ("Your daughter"; Joymon, "Your son-in-law", In memory; "See Mini's family, 4 people") and Sunny ("Your son"; "See Sunny's family, 2 people"). No name cut, nothing sideways.

**A10 Home, viewer Bibin.** `A10-home-bibin.html`
- Purpose: a married-in viewer has a real Home.
- Content: viewer control "Bibin". My household: Annu ("Your wife"), Kunjoottan ("Your elder son, age 8"), Chikku ("Your younger son, age 5"). "Annu's family": Josekutty ("Annu's father"), Lissy ("Annu's mother"), "See Josekutty's family, 7 people". "My own family (Puthenpurakkal)": dashed box "No one from your own family has been added." with "Add my family".
- Onward: tap the "See" row.

**A11 Josekutty's family, as Bibin sees it.** `A11-josekutty-family-bibin.html`
- Purpose: S4. Four names and how each relates to Annu are readable.
- Content: title "Josekutty's family". Trail My family > Josekutty. Drawn scrolled to "His brothers and sisters". Joymon ("Annu's father's younger brother", In memory, "His family: wife, 2 children"), Kunjumol ("Annu's father's younger sister", with her hint), Kunjumon ("Annu's father's youngest brother", with his hint). "You call" lines use the called name until TQ2 is ruled.

### Flow B: search

**B1 Search, empty.** `B1-search-empty.html`
- Content: top bar with Back and title, then the field (focused, empty, hint "Name or relation") and Speak. Group "RECENT": 3 result rows. Line: "Try a name, a full name, a word like **Ammayi**, or a phrase like **dad's sister**." Pinned `.foot`: "Can't find them? Add a person". The keyboard is a plain grey block (`.kbd`) in place of the nav.

**B2 Results for "annu".**
- Content: echo line "1 person matches annu." Group NAMES: Annu (You call her Annu Chechi, Your cousin. Achachan's daughter, Full name: Ann Mary Jose). Group SIMILAR NAMES: Appu, Unni.
- Onward: tap Annu, go to A5 with trail My family > Annu Chechi.

**B3 Phrase "dad's brother's daughter".**
- Content: echo line "Dad's brother's daughter: 2 people". Group RELATIONSHIP: Annu (Achachan's daughter), Ponnu (Kochachan's daughter), each with a "Full name:" line where known. Phrase suggestion rows appear while typing.

**B4 No results.**
- Content: query "shaji". Sentence "No one matches 'shaji'." Group DID YOU MEAN: Shaju (Valiyamma's brother. Chiramel family). Foot: "Can't find them? **Add a person**", marked as the onward tap.

**B5 Search "chinnu".** `B5-search-chinnu.html`
- Content: "1 person matches chinnu." NAMES: Chinnu / You call her **Chinnu Chechi** / Your cousin. Ammayi's daughter / Full name: Riya Thomas. SIMILAR NAMES: Chikku / Annu Chechi's younger son, age 5 / Full name: Ethan Bibin; then Chikku / Kuttan's son, age 2. The two Chikkus differ on line 3.

**B6 Search by full name.** `B6-search-full-name.html`
- Content: query "ann mary jose". "1 person matches ann mary jose." Header FULL NAME: Annu / You call her **Annu Chechi** / Your cousin. Achachan's daughter / **Full name: Ann Mary Jose** (bold). Tap marker on the row.

### Flow C: married in

**C1 Valiyamma's family, birth family collapsed.**
- Content: trail My family > Valiyamma. FocusCard Lissy, You call her Valiyamma, Achachan's wife, Full name: Lissy Jose, tag "Married in, from the Chiramel family". Her husband: Josekutty. Her children: Annu ("Her family: husband, 2 sons"), Appu. Last: collapsed "Her birth family (Chiramel), 2 people. Show".
- Onward: tap Show.

**C2 Birth family expanded.**
- Content: same, scrolled. Header reads Hide. Flat list: Ouseph (You call him Ouseph, Valiyamma's father, In memory), Shaju (Valiyamma's brother).
- Onward: tap Shaju.

**C3 Shaju, edge of the known family.**
- Content: trail My family > Valiyamma > Shaju. FocusCard: Shaju, You call him Shaju, Valiyamma's brother, Full name: Shaju Chiramel, tag "From the Chiramel family". No Married-in tag (he did not marry in). His parents: Ouseph. His brothers and sisters: Lissy. `.empty`: "No more family has been added here." with "Add to Shaju's family".

**C4 Amma.**
- Content: trail My family > Amma. FocusCard Mini, You call her Amma, Your mother, Full name: Minimol Antony, tag "From the Chempakamattom family". **No Married-in tag.** Her husband: Joymon (Appa, In memory). Her children: Tony (You), Tinu. Her parents: Varkeychan, Mariakutty. Her brothers and sisters: Sunny as a full card with "His family: 1 son".

**C5 Bibin Chettan, empty birth family.**
- Content: trail My family > 3 more > Bibin Chettan. FocusCard Bibin, You call him Bibin Chettan, Annu Chechi's husband, tag "Married in, from the Puthenpurakkal family". His wife: Annu. His children: Kunjoottan, Chikku. "His birth family (Puthenpurakkal)" open, with `.empty`: "No one from his birth family has been added." and the button "Add his birth family".

### Flow D: add and edit

**D1 Relationship sheet.**
- Content: A5 behind a scrim. Sheet "Add to Annu Chechi's family". Rows with two lines and no icons: Son ("Her son"), Daughter, Father, Mother, Brother, Sister. No Husband row (she has one).
- Onward: tap Son.

**D2 Add form, filled.**
- Content: top bar Back, title "Annu Chechi's son". Photo add. "Name the family uses (needed)": "Chikku". Full name "Ethan Bibin". Toggle Age (on) / Date of birth, value 5, hint "A rough age is fine. For a new baby, type 0." "He is with us. **Change**". "You will call him Chikku. Change". Foot: Save (primary).

**D3 Duplicate check.**
- Content: D2 after the user leaves the name field. Panel "Already in the family? We found one person with this name." Match card. Buttons: "No, add Chikku as a new person" (filled) and "Yes, open Kuttan's son Chikku" (outlined). Line: "If it is the same boy, we open him and add nothing." Exactly one button is filled.

**D4 Validation error.**
- Content: D2 with the name empty, `.field.has-error`, message "Please enter the name the family uses." Screen scrolled to that field.

**D5 Saved.**
- Content: A5 with `.note.saved` under the FocusCard: "Added Chikku to Annu Chechi's family." Chikku's card is `.is-new` with the NEW tag.

**D6 Details with EDIT and + ADD.**
- Content: as A7, for Chikku, marking an EDIT link as the onward tap. Birthday row empty with + ADD. The photo route is the shortcut on the centre block (D8).

**D7 Edit one fact.**
- Content: D6 behind a scrim. Sheet "How old is Chikku?" Opens on Date of birth. Fields Day, Month (1 to 12), Year. Echo line "14 August 2021". Hint "If you don't know the date, choose Age." Save (primary).

**D8 Photo sheet.**
- Content: Joymon's family view behind a scrim, opened from "Add photo" under his avatar. Sheet "Photo of Joymon". Rows: Take photo (camera icon), Choose from gallery (gallery icon). Close.

**D9 Remove confirmation.**
- Content: sheet "Remove Chikku from the family?" Sentence: "He will no longer show in Annu Chechi's family. An admin can bring him back." Buttons: "Keep Chikku" (primary), "Remove Chikku" (secondary). No Close. 12dp under the title rule.

**D10 Date saved.** `D10-date-saved.html`
- Content: Chikku's Details after Save. Saved line "Saved. Chikku's birthday is 14 August 2021." Row "Age or birthday": "5 years old. Born 14 August 2021".

**D11 Photo saved.** `D11-photo-saved.html`
- Content: Joymon's family view, title "Appa's family". Avatar uses `.avatar.has-photo`. Saved line "Photo added to Joymon." No "Add photo" link.

### Flow E: states

**E1 Placeholder.**
- Content: Ammachi's own view, trail My family > Ammachi. FocusCard with dashed silhouette, "Name not added", You call her Ammachi, Dad's mother, In memory. The one filled button is "Add her name". It opens a one-fact sheet in the D7 pattern: title "What is her name?", one field "Name the family uses", Save. Her husband: Ittoop. Her children: four full cards with hints, as on A3.

**E2 In memory.**
- Content: Appa's Details. Identity header with In memory tag. For an in-memory person the Dates card comes first: "In memory since 12 January 2019", "Ormma (day we remember him) 12 January", "Born 1958". Then Names (Full name Joy Antony), How you are related, Family. No "age" row.

**E3 Dates tab.**
- Content: title "Birthdays and Ormma days". The tab label stays "Dates". Viewer control "Tony". Header "Next, in 5 weeks", then "12 January / Ormma: **Joymon** (Appa) / Your father, In memory". Then MARCH: Ormma, Ittoop (Appachan). MAY: Birthday, Mini (Amma). AUGUST: Birthday, Chikku. SEPTEMBER: Birthday, Tinu. A month with no dates is not shown. Rows use `.result` with the date in the name position. Tapping a row re-centres.

**E4 Name added.** `E4-name-added.html`
- Content: Ammachi's view after Save. Name "Rosamma" (sample, set in the data, not in the wireframes). Solid avatar "R". Saved line "Saved. Her name is Rosamma." The button is now "View or edit details".

### Flow F: who is using the app

**F1 Who is using the app?** `F1-who-is-using.html`
- Content: sheet over A1. Title "Who is using the app?" Line: "The app shows the family from this person's side." Rows (at most 7): Tony ("Using the app now", bold), Mini (Minimol Antony), Tinu, Mariakutty (a past user of this phone). Each row has an avatar, the called name (bold) and the full name. No "You call" line. Last row: "Someone else. Search for your name." Tap marker on Mariakutty.
- Onward: after a choice, Home with the saved line "Now showing Mariakutty's family."

### Flow G: large text (200%)

**G1 Annu Chechi's family at 200%.** `G1-annu-chechi-family-200.html`
- Purpose: show the two-line trail and scaled chrome on a re-centred view.
- Content: `body.t200`. Trail on two lines: "My family", then "Annu Chechi". Tap "My family" to go home.

**G2 Dates at 200%.** `G2-dates-200.html`
- Purpose: show the next date on its row at large text.
- Content: first row "12 January, in 5 weeks", Joymon. No fine print.

**G3 Who is using the app at 200%.** `G3-who-is-using-200.html`
- Purpose: the shared-phone question at large text.
- Content: full-page sheet, Close at the top left. Rows Tony, Mini, Tinu (Tina Joy), Mariakutty. Tap Mariakutty; Home opens from her side (A9).

**G4 Add form at 200%.** `G4-add-form-200.html`
- Purpose: a form at large text.
- Content: one thing per row. One field is needed: the name the family uses. Then Save.


### First run (O1 to O10)

The approved strategy is `_bmad-output/planning-artifacts/onboarding-first-family.md`. It holds the copy, the flow, the variations, the app build notes and the acceptance tests. Where this section and the strategy differ, the strategy wins.

- **Flow:** O1 Welcome, O2 First, you (Step 1 of 4), O3 Your father (Step 2), O4 Your mother (Step 3), O5 What do you call them? (Step 4), O6 Your family has started, then Home on day one (O7).
- **Variants:** O3b (father in memory, with the optional date), O4b (same family name sheet), O10 (O3 at 200% text).
- **After the first run:** O7 Home with three "add next" prompts and the foot line "Family words: Malayalam, Kerala Christian. Change"; O8 the add form from a prompt, with "Family: Kokkad. Change"; O9 the family-words sheet over Home.
- **Changed Round 2 screens:** side headers name the family ("Dad's side · Kokkad family") on A1, A2 and A10; the family-words foot line on A1, A2, A9 and A10; the "Family" stated line on the add form (D2, D4, G4). Captions on D6, E2, E3 and F1 note the Born into edit, the pack word for the remembrance day, and the first-run viewer list.
- **Sample data:** Tony, son of Joy (Kokkad family) and Mini (born into the Chempakamattom family). The Round 2 screens keep their names (Joymon).
- **Kit:** the patterns added for these screens are in the "First run" block at the end of `kit.css` and in `KIT-NOTES.md`.

---

## 8. System impact and deferred

- **Deferred screens:** offline detail, sync conflict, birth-order editor, merge duplicates, admin history.
- **Deferred features (per MVP scope):** Malayalam voice and script, Call, step and adoptive relations in the UI.
- **Kit debt:** no colour or brand layer yet. Tokens are named so a colour pass can map onto them.

## 9. Open questions

| # | Question | Who decides | Blocks |
|---|---|---|---|
| 1 | Who can edit and remove (Q2)? | Tony | D6, D9 copy |
| 2 | Do children have accounts (Q3)? | Tony | First-run screen |
| 3 | Do they understand re-centring (R14)? | Mary | D1 |
| 4 | Do they get home without the bar (T2, was D8)? | Mary | Sticky bar |
| 5 | What do I call an aunt's or uncle's spouse when the table has no term? The wireframes fall back to the called name. | Tony, with a family elder (Q5) | Term table |
| 6 | Is "by his name" the right wording for people I call by name? | Tony | Details copy |
| 7 | TQ1: Malayalam script. In v1 or later? | Tony | Nothing this round |
| 8 | TQ2: What does a married-in person call the spouse's relatives? | Tony, with a family elder | "You call" words on A9, A10, A11 |
| 9 | TQ3: Does switching the viewer also change who is recorded as editing? Is a PIN needed? | Tony | F1 copy, admin history |
| 10 | TQ4: Is the branch count in "See Achachan's family, 7 people" the number to show? | Tony | Nothing |
| 11 | TQ5: Keep the hint line? Elder-test check T1 confirms it | Tony | Nothing. Removal is one line |
| 12 | TQ6: Add stays at the end of a view. Accept until check T4? | Tony | Nothing |

**Elder-test checks (replace R13; R14 stands).** T1: shown A4, do they tap Annu Chechi's card unaided? T2: three people deep, do they reach Home with one tap? T3: handed a phone set to someone else, do they notice and change it? T4: asked to add a baby, do they find the Add button unaided? Pass is 4 of 5 for each.
