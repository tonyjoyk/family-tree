# Architecture

This is the first working version. The core is complete and tested: the data
model, the kinship engine, the store and the trail. Home and the family page
work. The other screens are stubs with a TODO list at the top of each file.

```
 src/app/ (screens)  ──uses──>  src/components/  ──reads──>  src/theme/
        │
        │ useFamily()
        ▼
 src/store/FamilyProvider ──> FamilyRepository (saved on the phone)
        │                       └─ MemoryFamilyRepository + AsyncStorage
        │ graph, relations
        ▼
 src/kinship/ (pure TypeScript) ──> src/kinship/packs/ (words for relatives)
        │
        ▼
 src/model/ (types, graph index, operations, sample family)
```

Rule of thumb: **screens never work anything out.** Every label on a screen
("You call him Achachan", "Dad's eldest brother", "See Achachan's family, 7
people") comes from `src/kinship/`, which has unit tests. Screens lay it out.

## 1. Data model (`src/model/`)

The stored data (`FamilyData` in `types.ts`) holds facts only:

- **Person**: called name (can be empty: "Name not added"), full name,
  gender, birth (date, year, or an age recorded on a date), living or in
  memory, death date, photo, and **houseId**, the family they were born into.
- **ParentOf**: parent to child, with an optional `birthRank` for when birth
  dates are unknown but the order is.
- **Union**: two partners, with `end` = none, divorce or death.
- **House**: a family name (Kokkad, Chempakamattom, Chiramel). User data.
- **FamilyMeta**: only `defaultTermPackId`. There is no "main family".

Nothing relative to a viewer is stored. "Married in", "Dad's side" and the
"You call" word are worked out per viewer, every time.

**Families are data.** A person is born into one house and can join another by
marriage. `kinship/families.ts` works out a viewer's families from their
parents' houses: Tony sees "Dad's side · Kokkad family" and "Mom's side ·
Chempakamattom family"; Mini sees "Dad's side · Chempakamattom family" and
"By marriage · Kokkad family". A
married-in viewer is someone whose spouse is of another house and whose
spouse's birth family has more people recorded than their own (shared children
not counted). No family name appears in code, config or UI strings; a test
checks the screens, components, theme, `app.json` and `package.json`.

`graph.ts` (`FamilyGraph`) indexes one snapshot for fast lookups: parents,
children (eldest first), spouses, siblings, ancestors, descendants, blood, and
seniority (birth dates, then recorded ages, then `birthRank`; overlapping
estimates give "unknown", never a guess).

`operations.ts` holds pure changes: add a relative through a slot (son, wife,
father, ...), edit a person, remove (soft delete), and the duplicate check.

`seed.ts` is the sample family from the wireframes: 35 people, 4 generations,
7 houses. Tony's Dad's side is Kokkad; his mother Mini was born a
Chempakamattom. It is a test and demo fixture only (`/demo`): a fresh install
starts with `emptyFamilyData()` and the first run.

Houses: `findHouseByName` matches family names ignoring case and spaces. A
match is never merged silently; the screen asks "Is this the same family?".
`addRelativeWithFamily` is the add form's write: the default family for the
slot (`defaultHouseFor`: a child takes the father's, a brother, sister or
father the centre person's), or a typed name resolved to a house.

## 2. Kinship engine (`src/kinship/`)

Pure TypeScript, no React. Entry point: `buildRelations(graph, viewerId,
{ today, pack })` returns a `RelationsTable` with one row per person:

| Field | Example (viewer Tony, person Annu) |
| --- | --- |
| `path`, `steps` | Appa → Appachan → Achachan → Annu, canonicalised to Dad, Dad's elder brother, his daughter |
| `kinCode` | `FeBD` |
| `side` | `dad` |
| `category` | `blood` (others: spouse, spouseFamily, marriedIn, inLawFamily, unrelated) |
| `term` | `{ kind: 'word', word: 'Annu Chechi' }` |
| `relationshipLine` | "Your cousin" (`anchorLine`: "Achachan's daughter") |
| `chain` | Details, "How you are related", one row per step |
| `houseTag` | FocusCard and Details only: "Married in, from the Chiramel family" |

Files, in the order data flows:

- `path.ts`: shortest path by (marriage hops, then steps), so blood beats
  marriage. A parent then a child becomes one sibling step, with elder or
  younger. `kinCode()` writes the steps as letters.
- `category.ts`: category, side, house tag.
- `terms.ts`: the "You call" rules, which do not depend on language (see 3).
- `english.ts`: English relationship lines and the Details chain.
- `families.ts`: a viewer's families and the married-in viewer rule.
- `relations.ts`: builds the table. It also builds the spouse's table when
  needed for the rule "Annu calls him Appa".
- `labels.ts`, `cards.ts`: shared wording, so every screen says it the same way.
- `familyView.ts`, `home.ts`: models for the family page and Home.

Speed: a full rebuild takes a few milliseconds for the sample and about 0.2
seconds for 3,000 people on a laptop (a test fails above 5 seconds). The provider rebuilds after every
change and every viewer switch.

## 3. Words for relatives: term packs (`src/kinship/packs/`)

The engine finds the path, kin code, side and elder/younger. A **term pack**
turns a kin code into a word. Two packs ship:

- `ml-christian.ts`: Malayalam as Kerala Christian families use it (Appa,
  Achachan, Annu Chechi). This is the sample family's default.
- `en.ts`: English (Dad, Grandpa (Dad's side), Uncle Josekutty).

Which pack is used: the choice of the person using the phone
(`PhoneSettings.termPackByViewer`, set on the first run's "What do you call
them?" and later from "Family words: ... Change" on Home), else the phone's
default (the first choice made on it), else the family's
`meta.defaultTermPackId`, else English. Words a viewer typed for one person
("Something else") are `ownWordsByViewer`, passed to the engine as
`overrides.byPerson`, and are kept when the pack changes.

Each pack also carries what the choice screen shows: `label`, `wordsLine`,
`languages` (packs in the phone's language are listed first; nothing is
preselected), `preview` (its words for a father and a mother and four more)
and `remembranceDay` (Ormma, Remembrance day).

The rules that stay the same in every pack (`terms.ts`):

1. A per-person override wins ("everyone calls him Valiyappachan").
2. Through your husband or wife, with no word of your own: "Annu calls him
   Appa", using the spouse's word from the same pack.
3. Your children, grandchildren and their spouses: by name.
4. Brothers, sisters, cousins and their spouses: elder ones get the pack's
   elder word ("Annu Chechi"), younger ones by name. If the pack has no elder
   word, everyone by name. If elder or younger matters and is not known, the
   app asks: "Annu Chechi or Annu? Add birth order".
5. Otherwise the pack's table, with family-wide code overrides on top.
6. No word: the called name. **Never a guess.** The English relationship line
   is always on the card too.

### How to add a pack (Tamil, Hindi, ...)

1. Copy `packs/en.ts` to `packs/<id>.ts`, for example `packs/ta.ts`.
2. Set `id`, `name` (shown to users) and `description`.
3. Fill `table`: kin code to word. Codes are built from these letters:
   F M P (father, mother, parent), S D C (son, daughter, child), B Z G
   (brother, sister, sibling), H W E (husband, wife, spouse). A sibling letter
   can carry `e` (elder) or `y` (younger) relative to the person before it.
   - `FeB` Dad's elder brother; `FyB` his younger brother.
   - `FB` both (use it when elder or younger does not change the word).
   - `MBW` Mom's brother's wife; `FF` Dad's father; `MZH` Mom's sister's husband.
   - `{name}` in a word is replaced by the called name: `'{name} Mama'`.
4. Set `elderSuffix` if elder brothers, sisters and cousins are called
   "name + word" (Malayalam: Chettan, Chechi; Tamil: Anna, Akka). Otherwise
   `null`.
5. Set `qualifySide: true` if the same word is used on both sides and needs
   "(Dad's side)" to tell them apart.
6. Add the pack to `TERM_PACKS` in `packs/index.ts`.
7. Add a test like the "English pack, Tony" block in
   `kinship/__tests__/packs.test.ts`: walk the sample family and check each
   word. The registry test checks every code is valid.

Leave out any relation without an agreed word. Have someone from that
community check the table before it ships.

If a language needs a rule a table cannot express (for example, a word that
depends on the speaker's gender), add an optional field to `TermPack` and
handle it in `terms.ts`, so the other packs are not affected.

## 4. Store (`src/store/`)

`repository.ts` defines `FamilyRepository`, the only way screens read or
write family data: `load`, `getData` (a snapshot in memory), `subscribe`,
`addRelative`, `updatePerson`, `removePerson`, `apply`, `resetToSeed`.

v1 is `MemoryFamilyRepository`: the whole family as one JSON document, saved
through AsyncStorage (local storage on the web) under
`family-tree/data/v1`. Writes are saved in order. A fresh install, or
unreadable data, starts empty (nothing is written until the next change).

**Replacing it with PowerSync and SQLite later:** write a
`PowerSyncFamilyRepository` that implements the same interface. Keep
`getData()` synchronous by holding a snapshot in memory (the engine wants the
whole graph in memory anyway; 3,000 people is small). Turn writes into queued
operations that sync when online. Nothing above `src/store/` changes.

`settings.ts` holds per-phone settings (`PhoneSettingsStore`, saved in order
under `family-tree/settings/v1`): who is using the app, who has used this
phone (at most 7), the first-run step, the pack per viewer, the viewer's own
words, and the Home prompts removed with "Not for me" (`viewerId:promptKey`).

## 4b. First run (`src/onboarding/`)

`flow.ts` holds each step as a pure function on `{ data, settings }`:
`saveMe`, `saveParent` (with the same-family question), `skipParent`,
`saveWords`, `skipWords`, `finish`. Back then Next updates the saved person;
it never inserts a second one. `OnboardingController` saves a step's family
data once and then its settings once; a step that is invalid or waiting for an
answer saves nothing. `reconcile` repairs a step whose data was saved but whose
settings were not (the app closed in between). `reveal.ts` is the model for O6.
`kinship/prompts.ts` builds the "add next" prompts on Home (at most three).

`FamilyProvider.tsx` gives screens `useFamily()`: `data`, `graph`,
`viewerId`, `relations`, `termPack`, `setViewer`, `setTermPack`, `repo`,
`today`, the saved line ("Now showing Mini's family."), the first-run step and
controller, the Home prompts removed, and the NEW person.

## 5. Screens and navigation (`src/app/`)

Expo Router; every file under `src/app/` is a route.

```
_layout.tsx                 providers, root stack; the first run until it is done, then the tabs
onboarding/                 O1 index (welcome), O2 you, O3 father, O4 mother, O5 words, O6 started  WORKING
demo.tsx                    "See an example family" (development, or EXPO_PUBLIC_DEMO=1)
who-is-using.tsx            modal: switch viewer, words for relatives
(tabs)/_layout.tsx          tabs with our TabBar: My family, Search, Dates
(tabs)/(family)/_layout.tsx stack inside the My family tab
(tabs)/(family)/index.tsx   Home (A1)                       WORKING
(tabs)/(family)/person/[id] Family page (A3 to A6, C1 to C5) WORKING
(tabs)/(family)/details/[id] Details (A7)                   STUB
(tabs)/(family)/add/[centreId] Add a relative (D1, D2, O8)  PARTLY: rows, name, family, in memory
(tabs)/search.tsx           Search (B1 to B6)               STUB
(tabs)/dates.tsx            Birthdays and Ormma days (E3)   STUB
```

There are three tabs, as in spec 2.1 and the Round 2 wireframes. The build
brief listed a fourth, "Me". Adding it is one more `<Tabs.Screen>` and one
entry in `TabBar.tsx`.

**The trail** (`src/navigation/trail.ts`) lives in navigation state: each
family page gets the people before it as a route param
(`/person/annu?trail=ittoop,josekutty`). Back pops one page. Tapping someone
already in the trail goes back to them. Tapping yourself, the "My family"
crumb or the My family tab goes Home. Search and Dates start a fresh trail
with `openPersonFresh(id, viewerId)`.

### How to add a screen

1. Add the model to `src/kinship/` (or `src/search/` and so on) as a pure
   function with unit tests. Reuse `personCard`, `callLine`, `lineWithAge`,
   `familyTitle`, `houseTagText` so wording matches.
2. Add a file under `src/app/`. Read data with `useFamily()`; write with
   `repo.*` and then `setSavedLine("Saved. ...")`.
3. Build it from `src/components/` (`Screen`, `TopBar`, `Body`, `PersonCard`,
   `FocusCard`, `SectionHeader`, `Button`, `Txt`). Use theme tokens through
   `useTheme()`; no raw colours or sizes.
4. Open people with `useTrailNavigation` (inside My family) or
   `openPersonFresh` (from other tabs).
5. Add the flow to `scripts/screenshot.js` and check the screenshots.

## 6. Theme (`src/theme/`)

`tokens.ts` holds the Round 2 black and white kit as a `ThemeTokens` object
(`bwKit`). Components read roles (`color.text`, `color.focusBackground`),
never raw values. To try a brand route from the mood boards, write another
`ThemeTokens` object and pass it to `<ThemeProvider tokens={...}>` in
`src/app/_layout.tsx`.

## 7. Stubs and suggested owners

| Stub | What is left | Suggested owner |
| --- | --- | --- |
| Details (`details/[id].tsx`) | Section cards, one-fact edit sheets, photo sheet, "Add her name", remove with confirmation, "(by his name)", "Annu calls him" row | Screen builder |
| Add a relative (`add/[centreId].tsx`) | Age or date of birth, photo, "You will call him X. Change", duplicate check, D1 as a bottom sheet | Screen builder |
| Search (`search.tsx`) | Name, word and phrase search, grouped results, "Can't find them? Add a person". Pure matching in `src/search/` with tests; word search must use the current pack | Lead engineer for matching, screen builder for UI |
| Dates (`dates.tsx`) | Next date, months, Birthday and Ormma rows | Screen builder |
| Who is using (`who-is-using.tsx`) | Bottom-sheet look, full page at 200% text, "Someone else" | Screen builder |
| Words for relatives | Move from "Who is using" to a settings screen; per-person and family-wide overrides UI | Product, then screen builder |
| Trail at 200% text (`components/Chrome.tsx`) | Two-line variant | Screen builder |
| Brand theme | A `ThemeTokens` per mood-board route | Designer |
| Sync | PowerSync repository (section 4) | Lead engineer |
