# Kickoff brief: Kokkad family app, Round 2

**Audience:** everyone attending the kickoff (John, Mary, Sally, Winston).
**Owner:** Tony (product owner).
**Board:** https://miro.com/app/board/uXjVEGfATO4=/

## 1. The product in one line
A mobile app (Android and iOS) for one extended family. It answers one question: "Who is this person to me, what's their name, and what do I call them?" The family's ages run from about 10 to over 80, so usability comes before everything else.

## 2. What Tony decided after Round 1
- **Direction: Concept A, "Circles of closeness."** The home screen is one scrolling list, nearest relatives first, grouped into named sections.
  - Tapping a person *re-centres* the list on that person's closest relatives, instead of opening a profile.
  - Details sit one more tap away.
- **Vertical scroll is the primary way to browse.** People know how to scroll, and it is the fastest way to skim faces.
- **Horizontal side-scroll is allowed only where it clearly helps.** Example: a family or household group, where you want to see everyone in one unit at a glance (a couple and their kids). Up/down remains the default.
- **Reuse recognised patterns rather than inventing new ones.** Reference app: **Simple** (simpledotorg/simple-android), a clinical app used by low-literacy users at scale. The inventory is in section 5.
- **Black and white wireframes for now.** No colour carries meaning.
- **The most important flow is deep traversal**, in Tony's words:
  > "If I am at a wedding and I can't remember the name of my cousin's son, I should be able to go from my profile to my grandfather's profile (my dad's dad), to his son's profile, then to his daughter's profile, and from there look at her sons to find out the name quickly."
- **Must also design:**
  - Add a person and edit a person.
  - People who **marry into** the family: how they are shown, labelled and grouped, and how you reach *their* birth family.
  - An explicit **information hierarchy**.
  - Sound UI principles throughout.

## 3. Data (sample family, viewer = Tony, today = 6 Dec 2026)

| Person (legal) | Called name | Relation to Tony | Tony calls them | Notes |
|---|---|---|---|---|
| Tony Joy | Tony | Me | - | b. 1999 |
| Joy Antony | Joymon | Father | Appa | In memory. d. 12 Jan 2019. Ormma 12 Jan |
| Minimol Antony | Mini | Mother | Amma | Married in, from the Vadakkel family. Birthday 9 May |
| Tina Joy | Tinu | Younger sister | Tinu | Birthday 21 Sep |
| Antony Ittoop | Ittoop | Dad's father | Appachan | In memory. Ormma 3 Mar |
| (Name not added) | - | Dad's mother | Ammachi | In memory. No photo, no dates |
| C T Varkey | Varkeychan | Mom's father | Valiyappachan | |
| Mariakutty | Mariakutty | Mom's mother | Valiyammachi | Age 82 |
| Jose Antony Kokkad | Josekutty | Dad's eldest brother | Achachan | b. 1954 |
| Lissy Jose | Lissy | Achachan's wife | Valiyamma | **Married in, from the Chiramel family.** Her father Ouseph Chiramel (in memory), her brother Shaju Chiramel |
| Ann Mary Jose | Annu | Cousin, Achachan's daughter | Annu Chechi | b. 1990, older than Tony |
| Bibin George | Bibin | Annu's husband | Bibin Chettan | **Married in, from the Puthenpurakkal family** |
| Aaron Bibin | Kunjoottan | Annu's elder son, age 8 | Kunjoottan (by name) | **The wedding target** |
| Ethan Bibin | Chikku | Annu's younger son, age 5 | Chikku (by name) | |
| Arun Jose | Appu | Cousin, Achachan's son | Appu Chettan | |
| Mary Thomas | Kunjumol | Dad's younger sister | Ammayi | Husband Thomas Mathew "Thomachan" (married in) |
| Riya Thomas | Chinnu | Cousin, Ammayi's daughter | Chinnu Chechi | |
| Rohan Thomas | Kuttan | Cousin, Ammayi's son | Kuttan | |
| Paul Antony | Kunjumon | Dad's youngest brother | Kochachan | Wife Sheeba (married in) |
| Neha Paul | Ponnu | Cousin, Kochachan's daughter | Ponnu | |
| Sunny Varkey | Sunny | Mom's brother | Ammachan | Son Alan "Unni" |

Dad's siblings in birth order: Jose (1954), Joy (1958), Mary (1961), Paul (1964).

**Tony's deep path in this data:**
1. Me
2. Appachan (Antony Ittoop)
3. Achachan (Josekutty)
4. Annu Chechi
5. Her sons Kunjoottan and Chikku → read the name

## 4. Round 1 Concept A, as approved
- **PersonCard** shows, in order:
  - relationship role
  - called name (big)
  - legal name
  - "You call her X"
  - an in-memory/date line
- **Rings on Home**, in this order:
  - Parents, Siblings, Grandparents, Aunts & uncles, Cousins, Further family.
  - Grandparents, aunts/uncles and cousins are split into "Dad's side" and "Mom's side".
  - Cousins are sub-grouped under their parent ("Children of Ammayi").
  - Jump chips at the top.
- **Re-centring on a person** rebuilds the list around them: Spouse > Children > Parents > Siblings > Grandparents, with a FocusCard on top.
- **Navigation:**
  - Breadcrumb ("You > Antony Ittoop").
  - TopBar Back.
  - A sticky "Back to me" bar above the bottom nav.
  - An UNDO toast after every re-centre.
- **Bottom nav:** Family | Search | Dates.
- **Deceased people:** never greyed. They get an "In memory" label and an "Ormma <date>" line instead of a birthday.
- **Missing data:** "Name not added", a silhouette, and an inline "Add her name" action.
- **Accessibility:**
  - Body text 18 minimum, names 22.
  - Targets 56dp.
  - Contrast 7:1.
  - Labelled icons.
  - Layout holds at 200% text size.
  - A "Speak" mic for voice search.

## 5. Simple Android: patterns to reuse
Source: simpledotorg/simple-android, read from code.

- **Navigation:** 3 fixed bottom-level destinations, no hamburger menu.
- **Search is a big outlined "button"** on the home screen (56dp, magnifier + "Search by name or phone").
  - Tapping it opens a dedicated search screen with the field in the toolbar and the keyboard up. Results are instant.
  - Results are grouped under small ALL-CAPS headers.
  - A pinned footer reads "Can't find? **Register new patient**", so creating a record always starts with a search. That prevents duplicates.
- **Lists:**
  - Cards with 8dp margins, 8dp between cards, 16dp padding, 2dp radius.
  - Card anatomy: avatar/icon, a "Name, age" line at 18sp, then label/value rows with a bold label.
  - Sections are collapsible, with a count and "See all / See less".
  - No horizontal scrolling anywhere in Simple.
- **Detail/summary screen:**
  - A dark identity header (name, age, ID) with quick actions (Call, Edit).
  - Then a vertical stack of section cards. Each card has a title, a right-aligned "+ ADD" or "SEE ALL" text button, and an "EDIT" link on each row.
  - A sticky 56dp primary button at the bottom ("Save" / "Done").
- **Data entry:**
  - Single facts are entered in **bottom sheets** with big inputs.
  - Forms use underlined text fields with labels.
  - Age entry is "Age **or** Date of birth" (a toggle), because many people don't know exact dates.
  - Errors are plain-language inline text under the field.
  - Each set value has a "Change" link.
- **Type scale:** H5 24, H6 20, Body0 18, Body1 16, Body2 14, Tag 14 all-caps.
- **Spacing:** 4/8dp grid.
- **Buttons:** 48dp default, 56dp primary. Filled primary, outlined secondary, inline ALL-CAPS text buttons.

## 6. Known constraints
- Offline-first: wedding halls have poor signal.
- Search accepts called name, legal name, kinship term ("Ammayi") and relationship phrases ("dad's sister's daughter").
- Malayalam kinship terms are shown in English letters. Optional Malayalam script.
- Data model idea from Round 1:
  - Person, plus two edge types: ParentOf (with birth order) and SpouseOf.
  - Everything else is computed.
  - "What you call them" = path + gender + elder/younger + family overrides.
