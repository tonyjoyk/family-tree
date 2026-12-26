---
title: "First run and first family: onboarding strategy"
template: ux-epic
status: draft, for Tony's review
created: "2026-12-26"
owner: Sally (UX)
sources:
  - kickoff-meeting.md (D1 to D19)
  - ux-design-specification.md (sections 2.4, 3.3, 4)
  - design/wireframes/round2/KIT-NOTES.md
  - usability-scenarios.md (S1 to S12)
---

# First run and first family

**Scope.** From the first open of the app to "My family" (A1) with both parents' sides started.
**Audience.** Opus builders of the wireframes (O1 to O10) and of the app.
**Worked example.** Tony Joy. Dad is Joy, of the Kokkad family. Mom is Mini, born into the Chempakamattom family. The design must work for any family.

**What changes from Round 2.** The app is now general purpose. No family, house or word list is hard-coded. The Kokkad data becomes a test fixture, and a fresh install starts empty.

---

## 1. Principles

| # | Principle | What it means here |
|---|---|---|
| P1 | **A real family on screen in under 2 minutes** | Three names, two family names, one tap for words. Nothing else is asked. |
| P2 | **One person per screen** | Each screen is about one person. One typed field is needed; the rest are optional and say so. |
| P3 | **Start from me** | The app is me-centred, so the first person is the user. Every later label needs a "me". |
| P4 | **Every step can be skipped, and no step asks why** | "Skip, add him later" is always there. The app never asks why a parent is missing. |
| P5 | **Never a blank page** | The first Home already shows two or three people, and each empty place says what goes there. |
| P6 | **Ask, never guess** | The app does not guess a family name, a word, or whether two families are the same. It asks once, in plain words. |
| P7 | **Saved as you go** | Each "Next" saves. Closing the app mid-way loses nothing, and the app reopens at the next step. |
| P8 | **Same parts as the rest of the app** | The steps reuse the add form (D2), the stated line, the toggle and the sheet rows. Nothing new to learn later. |

---

## 2. The flow

### 2.1 Decisions

| Question | Decision | Why |
|---|---|---|
| Does the user add themselves first? | **Yes.** O2 asks one thing: the name the family uses. | Labels are viewer-relative (D10). The viewer control needs a name. It is the easiest question to answer. |
| How are parents added? | **One screen each, father then mother**, as a short version of the add form D2. Each can be skipped. | It matches the fixed order "Dad's side before Mom's side". The user learns the add form on the two people they know best. |
| When is the family name asked? | **On the parent's own screen, as the second, optional field.** "His family name", then "Her family name before she married". | The question only makes sense next to the person. It gives the two sides their names before Home appears. |
| When is the word pack chosen? | **After the parents (O5)**, by asking "What do you call them?" with the user's own parents as the preview. | "Appa and Amma" or "Dad and Mom" is a question a 10-year-old can answer. "Choose a kinship tradition" is not. |
| Is the pack inferred from the device language? | **No.** The device language only sets the order of the choices. Nothing is preselected. Skip means English. | A Malayalam phone does not tell us the family is Christian. Most Malayali users keep the phone in English. |
| How is the pack changed later? | A line at the foot of Home: "Family words: Malayalam, Kerala Christian. **Change**". One word for one person is changed in Details, Names card, "You call him", EDIT. | One visible door. No settings screen in v1. |
| How far does the first run go? | **Me, father, mother, words. Then stop.** Grandparents, siblings and spouse come from prompts on Home. | Four steps fit in 2 minutes at 200% text. A longer wizard loses elders and children. |
| How do two sides become two families? | A reveal screen (O6), then Home. Both show the headers "Dad's side · Kokkad family" and "Mom's side · Chempakamattom family". | The user sees their own typing turn into the structure of the app. |

### 2.2 Rules for every onboarding screen

- **Top bar:** Back (kit `.ico-back`, with the word "Back") and the step as words: "Step 2 of 4". No progress bar. No tab bar until Home.
- **One filled button** at the foot: **Next**. One text link under it for skip.
- **Back** returns to the step before with its values filled. Changing a value updates the saved record. It never makes a second person.
- **Next with an empty name** shows the D4 error under the field: "Type his name, or tap Skip." Nothing is lost.
- **App closed mid-way:** it reopens at the first unfinished step.
- **200% text:** fields stack one per row, the toggle stacks, the button stays at the foot (kit `body.t200`).
- **No account, no email, no permissions prompt.** The photo is not asked for in the first run.

### 2.3 Step by step

#### O1. Welcome
| | |
|---|---|
| **Purpose** | Say what the app is and that it is private. Start. |
| **Title** | Your family, by name |
| **Helper** | See who everyone is to you, and what you call them. Start with yourself and your parents. It takes about two minutes. |
| **Quiet line** | Everything stays on this phone. No account is needed. |
| **Button** | **Start my family** |
| **Inputs** | None |
| **Skip / Back** | No skip. System Back leaves the app. |
| **Shown when** | The phone holds no family data. Otherwise the app opens on Home, or on F1 for a shared phone. |

#### O2. You (Step 1 of 4)
| | |
|---|---|
| **Purpose** | Create "me", the centre of the app. |
| **Title** | First, you |
| **Field 1** | **Name the family uses** (needed). Helper: "What people at home call you. A pet name is fine." |
| **Toggle** | **Are you a son or a daughter?** (if you want). Options: **Son** / **Daughter**. Helper: "This sets words like brother and sister." Neither selected is allowed. |
| **Quiet line** | Setting this up for someone else? Type their name. The app shows the family from their side. |
| **Button** | **Next** |
| **Skip / Back** | No skip: a "me" is required (Winston, D12). Back goes to O1. |
| **Example** | Tony, Son |

Full name, birthday and photo are not asked here. A prompt on Home asks for them later.

#### O3. Your father (Step 2 of 4)
| | |
|---|---|
| **Purpose** | Add the father and name Dad's side. |
| **Title** | Your father |
| **Field 1** | **Name the family uses** (needed). Helper: "What most people call him." |
| **Field 2** | **His family name** (if you know it). Helper: "The family or house he was born into. A surname or a house name." |
| **Stated line** | "He is with us. **Change**" (kit `.stated`). Change flips it to "He is in our memory. **Change**" and shows one more optional field: **The day he passed away** (if you know it), using the D7 date input. |
| **Button** | **Next** |
| **Text link** | **Skip, add him later** |
| **On skip** | Nothing is written. No placeholder person is made. Go to O4. |
| **Back** | To O2, values kept. |
| **Example** | Joy, Kokkad, with us |

#### O4. Your mother (Step 3 of 4)
| | |
|---|---|
| **Purpose** | Add the mother and name Mom's side by her birth family. |
| **Title** | Your mother |
| **Field 1** | **Name the family uses** (needed). Helper: "What most people call her." |
| **Field 2** | **Her family name before she married** (if you know it). Helper: "The family she was born into. It may be different from your father's." |
| **Stated line** | "She is with us. **Change**", as O3. |
| **Button** | **Next** |
| **Text link** | **Skip, add her later** |
| **On skip** | Nothing is written. Go to O5. |
| **Example** | Mini, Chempakamattom, with us |

#### O4b. Same family name (sheet, only when needed)
| | |
|---|---|
| **Shown when** | The mother's family name matches the father's, ignoring case and spaces. |
| **Title** | Is this the same family? |
| **Helper** | Your father's family is also called Kokkad. |
| **Rows** (`.sheet-row`) | **Yes, the same family.** "They are relatives from one family." / **No, two families with the same name.** "They only share the name." |
| **Skip / Close** | Close keeps the user on O4 with the field filled. There is no default answer. |

#### O5. Family words (Step 4 of 4)
| | |
|---|---|
| **Purpose** | Choose the kinship word pack, using the user's own parents as the preview. |
| **Title** | What do you call them? |
| **Helper** | Pick the words your family uses. You can change this later. |
| **Rows** (`.sheet-row`, one line and one sub-line each, selected row is `.is-current` with a tick) | **Appa and Amma.** "Malayalam words, Kerala Christian. Also Appachan, Ammachi, Chettan, Chechi." / **Dad and Mom.** "English words. Also Grandpa, Grandma, Uncle, Aunt." / **Something else.** "Type your own words for them." |
| **Preview** (under the rows, after a choice) | Two small person rows: "Joy. You call him **Appa**" and "Mini. You call her **Amma**". |
| **"Something else"** | Opens two one-line fields: "You call Joy" and "You call Mini". The pack is set to English. The two words are saved as the user's own words for those two people. |
| **Button** | **Next** (off until a row is chosen) |
| **Text link** | **Skip, use English words** |
| **Back** | To O4. |
| **Order of rows** | Packs whose language matches the device language come first. "Something else" is always last. Row text comes from each pack (its words for father, mother and four more), so a new pack adds a row with no screen change. |
| **No parents added** | The preview is hidden. The rows still work. |

Where a pack has no word for a relative, the app shows the English description and the person's name. It never borrows a word from another pack and never guesses (D15).

#### O6. Your family has started (reveal)
| | |
|---|---|
| **Purpose** | The reward. Show the two sides as two families before Home. |
| **Title** | Your family has started |
| **Content** | A row for me: avatar, "Tony", "This is you". Then two groups, each a group header and one PersonCard. **DAD'S SIDE · KOKKAD FAMILY**: Joy, "You call him **Appa**", "Your father". **MOM'S SIDE · CHEMPAKAMATTOM FAMILY**: Mini, "You call her **Amma**", "Your mother". |
| **Helper** | Two sides, two families. Everyone you add next goes to the right side. |
| **Button** | **See my family** |
| **Back** | To O5. |
| **Variants** | No family name: the header is "Dad's side" alone. One parent skipped: that side shows a dashed `.empty` box, "Not added yet." Same family on both sides: both headers say Kokkad, and the helper reads "Both sides are the Kokkad family." Both parents skipped: title "You are in. Now add your family", and the button is the same. |

The button opens Home (O7, the day-one state of A1). The first run is over and never shows again on this phone.

### 2.4 Time budget

Five typed words and eight taps. About 2 minutes for an elder at 200% text: O1 10 s, O2 20 s, O3 30 s, O4 30 s, O5 15 s, O6 10 s.

---

## 3. Variations

| Case | What happens |
|---|---|
| **One parent unknown or not in the user's life** | "Skip" on that screen. Nothing is written and no reason is asked. Home shows one quiet prompt for that parent with the link "Not for me", which removes it for good. |
| **Adopted or step-parents** | The copy says "your father" and "your mother" and lets the user decide who that is. v1 stores one father and one mother. The model already holds adopted and step links; the screens to mark them, and to add a second father or mother, come later (see Q5). |
| **Same family name on both sides** | Sheet O4b asks once. "Yes" links both parents to one family. "No" makes two families with the same name. Headers then read "Dad's side · Kokkad family" and "Mom's side · Kokkad family". |
| **Married-in user who wants to start from the spouse's family** | Skip O3 and O4 (two taps). On Home, the first prompt in My household is "Add your husband or wife". Then open the spouse and use "Add to Annu's family". Home orders itself by data: a side with people shows before an empty one, so the spouse's family leads and "My own family" is a dashed box at the end. |
| **A grandchild sets it up for a grandparent** | The "me" is whoever will hold the phone. On the grandparent's phone, type the grandparent's name on O2 (the quiet line says so). On the grandchild's own phone, be yourself, add up to the grandparent, and switch with "Using as Tony · Change" (F1) when handing the phone over. |
| **A child of 10** | Plain words, no email, no birthday, no account. "Son or daughter" replaces a gender question. A child can finish with three names. The husband-or-wife prompt has "Not for me". |
| **A parent who has died** | "He is with us. Change" flips to "He is in our memory" and offers the date. The date is optional. The card shows the "In memory" tag at once, and the day appears on the Dates tab under the pack's own word (Ormma in the Malayalam pack). |
| **A culture with no family names** | The field is optional and says "if you know it". Left empty, no family is made and the header is "Dad's side" alone. A name can be added later in Details, Family card, "Born into". |
| **Starting from an elder** | v1 starts from me. The short route: add father, then his father from the Home prompt, and so on. Three adds reach a great-grandparent. A person who insists can type the elder on O2, add down to themselves, then switch viewer in F1. No extra screen is built for this. |

---

## 4. After the first run

### 4.1 Home on day one (O7, a state of A1)

Order follows spec 2.4. Sections that are empty stay hidden, except where a prompt below says otherwise.

| Place | Content for Tony after the first run |
|---|---|
| Top bar | "My family". Viewer control: "Using as **Tony** · **Change**" |
| Search button | As A1 |
| Saved line (`.note.saved`) | "Your family has started. Add people when you are ready." It stays until the first add. |
| **My household** | Cards for Joy and Mini. Then one prompt. |
| **Grandparents** | Two prompts, one per side. |
| **Dad's side · Kokkad family** | Hidden until Joy has a parent or a sibling. |
| **Mom's side · Chempakamattom family** | Hidden until Mini has a parent or a sibling. |
| Foot | "Family words: Malayalam, Kerala Christian. **Change**". Then "Saved on this phone only." |

### 4.2 "Add next" prompts

A prompt is the kit's **empty box with a button** (`.empty` with `.btn.secondary.small`), placed where the new people will appear. It has one sentence, one button and one text link, "Not for me".

| Rule | Detail |
|---|---|
| **At most three on Home** | One in My household, one for Dad's side, one for Mom's side. |
| **Fixed order, no timers** | A prompt leaves when the person is added or when the user taps "Not for me". Nothing reappears by itself. |
| **Every button opens the existing add flow** | D1 (relationship sheet, with the slot already chosen) then D2, then back to Home with the "New" tag (D5). |

| Place | Order of prompts | Sentence | Button |
|---|---|---|---|
| My household | 1. A skipped parent | "Your father is not added yet." | Add your father |
| | 2. Siblings | "Do you have brothers or sisters?" | Add a brother or sister |
| | 3. Spouse | "Are you married?" | Add your husband or wife |
| | 4. My own details | "Add your photo and birthday." | Open my details |
| Dad's side | 1. His parents (drawn in Grandparents) | "Joy's parents, the Kokkad family, are not added yet." | Add Joy's parents |
| | 2. His siblings | "Does Joy have brothers or sisters?" | Add Joy's brother or sister |
| Mom's side | The same two, for Mini | "Mini's parents, the Chempakamattom family, are not added yet." | Add Mini's parents |

"Add Joy's parents" opens D1 on Joy with two rows only: Father, Mother.

### 4.3 How the tree grows

- **Every add starts from a person** (D12). The family name follows the person:
  - A child, brother or sister, or a father added to someone, takes the family already known. The add form shows it as a stated line: "Family: Kokkad. **Change**".
  - A wife, husband or mother gets an optional field: "Her family name before she married". This is how a third and fourth family appear (Dad's mother's family, Mom's mother's family).
- **The saved line names the family:** "Ittoop added to the Kokkad family."
- **Section headers carry the family name** wherever the linking parent has one: "Dad's side · Kokkad family".
- **A second person on the phone** uses F1, "Someone else", search, then "Add a person". No second first run.
- **No scores, streaks or progress bars.** The reward is the family on the screen.

### 4.4 For later, not v1

| Later | Note |
|---|---|
| Sharing and invites | Send the tree to a cousin. Needs accounts and sync. |
| Merging | Two phones started the same family. The model and an admin merge exist; the screen does not. |
| Import | CSV or GEDCOM. Was a v1 item for the single-family app. For the general app it follows sharing. |
| Backup | See open question 3. |
| An example family on O1 | "See an example first", with made-up people. Needs fictional data, not Tony's family. |
| More packs, and a screen to edit a pack | Each pack needs an elder's sign-off (kickoff Q5). |
| More than one father or mother; adopted and step labels | The model supports them. |
| Start from an elder as a first-class path | Only if testing shows the need. |

---

## 5. Screen inventory for the wireframes

Black and white, existing kit, 375 x 812. Do not edit `kit.css`. Tap markers and NEXT captions as in Round 2.

### New screens

| ID | Title | One-line content | Kit parts |
|---|---|---|---|
| **O1** | Welcome | Title, two helper lines, "Everything stays on this phone", button "Start my family". No tabs. | `.btn.primary` |
| **O2** | First, you | "Step 1 of 4". Field "Name the family uses" = Tony. Toggle Son / Daughter, Son on. Quiet line. Next. Keyboard up. | `.topbar` with Back, `.field`, `.toggle`, `.kbd`, `.btn.primary` |
| **O3** | Your father | "Step 2 of 4". Fields: Joy, Kokkad. "He is with us. Change". Next. "Skip, add him later". | `.field`, `.stated`, `.btn.primary`, `.btn.text` |
| **O3b** | Your father, in memory | The same screen after Change: "He is in our memory. Change" and the optional date field. | `.stated`, `.field` |
| **O4** | Your mother | "Step 3 of 4". Fields: Mini, Chempakamattom. "She is with us. Change". Next. Skip link. | As O3 |
| **O4b** | Same family name | Sheet over O4 with both fields reading Kokkad. Two rows: same family / two families. | `.sheet`, `.sheet-head`, `.sheet-row` with `.s-sub` |
| **O5** | What do you call them? | "Step 4 of 4". Three rows, "Appa and Amma" selected. Preview rows for Joy and Mini. Next. "Skip, use English words". | `.sheet-row.is-current`, `.ico-check`, `.person` (compact), `.btn.primary` |
| **O6** | Your family has started | Me row, then two group headers with one PersonCard each. Helper line. "See my family". | `.group-head`, `.person`, `.avatar`, `.btn.primary` |
| **O7** | Home, day one | A1 with: saved line, Joy and Mini, sibling prompt, two grandparent prompts, foot line "Family words ... Change". | `.viewer.own-row`, `.note.saved`, `.person`, `.empty` with `.btn.secondary.small`, tab bar |
| **O8** | Add Joy's father | D2 opened from the Dad's side prompt. Title "Joy's father". Name field. Stated line "Family: Kokkad. Change". Save. | D2 parts, `.stated` |
| **O9** | Family words, change | The O5 rows as a sheet over Home, opened from the foot line. Current pack is `.is-current`. Close. | `.sheet`, `.sheet-row.is-current` |
| **O10** | Your father at 200% | O3 with `body.t200`: fields stacked, helper wraps, Next at the foot, skip link below it. | `body.t200` |

### Changed existing screens

| ID | Change |
|---|---|
| **A1, A2, A9, A10** | Side headers gain the family name: "Dad's side · Kokkad family", "Mom's side · Chempakamattom family". A new foot line: "Family words: ... **Change**". |
| **D2, D4, G4** | One more row. For a child, sibling or father: stated line "Family: Kokkad. **Change**". For a wife, husband or mother: optional field "Her family name before she married". |
| **D5, D10, D11** | The saved line may name the family: "Chikku added to the Puthenpurakkal family." |
| **D6 (Details)** | Family card row "Born into" has EDIT and opens a one-fact sheet with the family name. |
| **E3, E2** | "Ormma" comes from the pack. With the English pack the word is "Remembrance day". |
| **F1** | No layout change. Note in the caption: on a new phone it lists only the people who have used the app, starting with the first-run user. |
| **Spec section 4, "First open"** | Replace with: a phone with no data opens O1; a phone with data opens Home, or F1 if shared. |

---

## 6. App build notes

### 6.1 Model and settings changes

| Item | Change |
|---|---|
| **Fresh install** | Starts with empty `FamilyData`. `seed.ts` becomes a dev and test fixture only. `SEED_VIEWER_ID` is no longer a default. |
| **`FamilyMeta.familyHouseId`** | Becomes optional and is not written by the first run. `kinship/home.ts` line 170 stops using it. "Married-in viewer" is decided by data: the viewer's own-family sections are empty and the spouse's are not. |
| **A person's families** | Derived, not stored: the distinct houses of the father and the mother. `Person.houseId` stays as "born into". |
| **`PhoneSettings`** | Add `onboarding: { step: 'me' \| 'father' \| 'mother' \| 'words' \| 'reveal' \| 'done' }`, `termPackByViewer: Record<PersonId, PackId>`, `defaultTermPack: PackId`, `dismissedPrompts: string[]` (keyed `viewerId:promptKey`). |
| **Kinship pack** | Each pack exports `id`, `label`, `languages`, a `preview` list (father, mother and four more words) and the word for the remembrance day. The engine takes the pack as an argument. Missing word means the English description, never another pack's word. |
| **Own words** | The O5 "Something else" words are per-person overrides scoped to the viewer (the first step of the existing precedence in `terms.ts`). |
| **House lookup** | New `findHouseByName(name)` using `normaliseName`. A match never merges silently: the UI asks (O4b). |
| **Add form** | `NewPersonInput.houseId` is already there. The form adds the house name input and resolves it to an id before `addRelative`. |

### 6.2 Writes, in order

| Step | On "Next" | On skip |
|---|---|---|
| **O1** | Nothing. | n/a |
| **O2** | 1. Create empty `FamilyData` if none. 2. Insert Person *me* (`calledName`, `gender` from the toggle or `unknown`, `lifeStatus: 'living'`). 3. Settings: `viewerId = me`, `recentViewerIds = [me]`, `onboarding.step = 'father'`. | n/a |
| **O3** | 1. If a family name was typed: insert House *H1*. 2. `addRelative(me, 'father', { calledName, houseId: H1, lifeStatus, death })`, which writes Person *dad* and ParentOf(dad, me, birth). 3. Set `me.houseId = H1` (see Q1). 4. `onboarding.step = 'mother'`. | Only step 4. |
| **O4** | 1. Resolve the family name: no match, insert House *H2*; match and "same family", reuse *H1*; match and "two families", insert *H2* with the same name. 2. `addRelative(me, 'mother', { calledName, houseId: H2, ... })`, which writes Person *mom*, ParentOf(mom, me, birth) and, when a father exists, Union(dad, mom). 3. `onboarding.step = 'words'`. | Only step 3. |
| **O5** | 1. `termPackByViewer[me] = packId`, and `defaultTermPack = packId` if unset. 2. For "Something else": pack `en`, plus two overrides. 3. `onboarding.step = 'reveal'`. | Pack `en`, then step 3. |
| **O6** | `onboarding.step = 'done'`. Route to Home with the saved line. | n/a |

- Each row is one repository save, so a crash never leaves half a step.
- **Back then Next on a finished step** calls `updatePerson`, never a second insert. A changed family name renames the House when only that person uses it; otherwise it makes a new House.
- **Clearing a parent on Back** is not offered. Remove lives in Details (D13).
- The Union between the parents is the existing `addRelative` behaviour. It is what lets Mom show "Married in, from the Chempakamattom family" for other viewers.

### 6.3 Acceptance tests

| # | Given | When | Then |
|---|---|---|---|
| T1 | A phone with no family data | The app opens | O1 shows. There is no tab bar and no sample family. |
| T2 | O2 with an empty name | I tap Next | An error shows under the field. No person is saved. |
| T3 | O2 with "Tony" and Son | I tap Next | One person exists, male, and the viewer is Tony. O3 shows "Step 2 of 4". |
| T4 | O3 with "Joy" and "Kokkad" | I tap Next | Joy is Tony's father. A house named Kokkad exists and Joy belongs to it. |
| T5 | O3 | I tap "Skip, add him later" | No person and no house are written. O4 shows. |
| T6 | O3 set to "He is in our memory" with a date | I tap Next, finish, and open Dates | Joy's card has the "In memory" tag, and his day is on the Dates tab. |
| T7 | Father's family is Kokkad | I type "kokkad " for the mother and tap Next | O4b asks. "Yes" leaves one house. "No" leaves two houses with the same name. |
| T8 | O5 with "Appa and Amma" chosen | I finish the first run | Home shows "You call him **Appa**" for Joy and "You call her **Amma**" for Mini. |
| T9 | O5 | I tap "Skip, use English words" | Home shows "You call him **Dad**". No Malayalam word appears anywhere. |
| T10 | Any pack, and a relative the pack has no word for | I view that person | The line shows the English description and the name. No word is guessed. |
| T11 | Tony, Joy (Kokkad) and Mini (Chempakamattom) saved | Home opens | My household lists Joy then Mini. The Grandparents prompts name "the Kokkad family" and "the Chempakamattom family". At most three prompts show. |
| T12 | Home, day one | I tap "Add Joy's parents", choose Father, type "Ittoop" and Save | Ittoop is under Grandparents with the "New" tag. The form showed "Family: Kokkad". The Dad's side prompt now asks about Joy's brothers and sisters. |
| T13 | A prompt on Home | I tap "Not for me" | The prompt goes and does not return after a restart. |
| T14 | The app is closed on O4 | I open it again | O4 shows. Tony and Joy are still saved. |
| T15 | The first run is done | I close and reopen the app | Home opens. O1 never shows again. |
| T16 | O3 after going Back from O4 | I change "Joy" to "Joymon" and tap Next | There is still one father, now called Joymon. |
| T17 | Phone text at 200% | I go from O1 to O6 | Nothing is cut or scrolls sideways. Next is reachable on every step without hiding a field. |
| T18 | Both parents skipped | I reach Home | Home shows the viewer control, search, and the prompt "Add your father". It is not blank. |
| T19 | Home | I tap "Family words ... Change" and pick English | Every "You call" line updates. Words I typed myself are kept. |

**Usability check to add to the elder test:** five first-time users, two over 65 and one aged 10 to 12, start from O1 with their own family. Pass means four of five reach Home with both parents in under 3 minutes, unaided, and can say which side is which.

---

## 7. Open questions for Tony

1. **Which family is a child "born into" by default?** The code gives a child the father's family (Tony is Kokkad). That suits Kerala Christian families but not every culture. Options: keep the father's as the default and let people change it (recommended), or ask each time.
2. **Are the words per person or per phone?** I chose per person using the phone, so Bibin can use English while Tony uses Malayalam on the same phone. Per phone is simpler. Is per person right?
3. **Backup.** The tree lives on one phone. A lost phone is a lost family. Should v1 include "Save a copy" to a file, before any sharing work?
4. **Who can be a parent in v1?** One father and one mother only, or also two mothers, two fathers, and "raised by" for step and adoptive parents? The model allows all of it; the screens do not yet.
5. **An example family on the welcome screen?** It helps people who want to look before typing. It needs a made-up family, since the sample data today is close to yours.
