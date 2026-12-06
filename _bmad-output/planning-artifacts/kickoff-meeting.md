---
title: "Kickoff meeting: Kokkad family app, Round 2"
template: decision-record
status: accepted (pending Tony's review)
created: "2026-12-06"
updated: "2026-12-06"
---

# Kickoff meeting: Kokkad family app, Round 2

**Attendees:**
- 📋 John (PM, chair)
- 📊 Mary (Analyst)
- 🎨 Sally (UX Designer)
- 🏗️ Winston (Architect)
- Tony (product owner), deciding asynchronously.

**Inputs:**
- `kickoff-brief.md`
- `kickoff-position-ux-sally.md`
- `kickoff-position-architect-winston.md`

**Outcome:** We confirm Concept A, with eight changes. We lock the information hierarchy, the navigation model and the married-in rules. We cut a 30-screen wireframe set and list nine questions only Tony can answer.

## Status
Accepted by the team on 6 Dec 2026, pending Tony's review on the Miro board. A changed decision gets a new record.

**Update, 6 Dec 2026.** Tony removed the HouseholdStrip. Decisions D3, D4 and D5 are superseded, and others are amended. The status list under the decisions table points to [decision-record-round2-usability.md](decision-record-round2-usability.md). The original text stays below as history.

## Context
- Tony chose Concept A ("Circles of closeness") in Round 1.
- He asked for six things:
  - vertical-first browsing;
  - horizontal side-scroll only where a family unit benefits;
  - patterns borrowed from Simple;
  - black-and-white wireframes;
  - add and edit flows;
  - married-in people handled properly.
- His priority flow is deep traversal:

  > Me > grandfather (Appachan) > his son (Achachan) > his daughter (Annu Chechi) > her sons. Read the son's name.
- Users range from about 10 to over 80. The main setting is a noisy wedding hall with poor signal.

## Decision drivers
1. **Name and "what I call them" in the fewest taps.** That is the wedding question.
2. **Elders never get lost.** Use familiar patterns only, with no timers or gestures.
3. **Reuse recognised patterns** from Simple and from platform conventions.
4. **Offline and correct.** A wrong kinship term said aloud is worse than "not sure".
5. **Buildable.** One kinship engine, with a bounded scope for v1.

## Decisions

| # | We will ... | Why | Owner |
|---|---|---|---|
| D1 | *[Amended 6 Dec 2026, see decision-record-round2-usability.md.]* **Keep Concept A.** Tapping a person always re-centres the list on them. Details sit one tap further, behind "View details". | Same tap, same result, every time. Tony chose it. | John |
| D2 | **Order every PersonCard: photo, called name, "You call him X", relationship to me.** Legal name and dates move to the FocusCard and Details. | The card leads with the answer, not with what the section header already says. (Sally 1.1) | Sally |
| D3 | *[Superseded 6 Dec 2026, see decision-record-round2-usability.md.]* **Show one level beyond every view.** Under each married child or sibling, a HouseholdStrip shows their spouse and children. | Tony's literal 4-step path still works, but the son's name is readable after 2 taps (Me > Appachan > Achachan). | Sally, Winston |
| D4 | *[Superseded 6 Dec 2026, see decision-record-round2-usability.md.]* **Use horizontal scroll in one component only: the HouseholdStrip.** It appears in exactly two places: (a) the children row inside a household card on Home, and (b) the household under a married child or sibling on a re-centred view. | Tony asked for side-scroll only where you want to see one family unit at a glance. Everything else stays vertical. | Sally |
| D5 | *[Superseded 6 Dec 2026, see decision-record-round2-usability.md.]* **Strip rules:** one household per strip; mini cards at least 104dp wide; peek of the next card; cap of 6, then "See all (n)", which opens the head's vertical view. At 150% text and above the strip reflows to a vertical list. Screen readers read it as a plain list. | Discoverable, has a vertical escape, passes WCAG 1.4.10 Reflow. Winston confirms it is cheap if the strip is short and non-virtualised. | Sally, Winston |
| D6 | *[Amended 6 Dec 2026, see decision-record-round2-usability.md.]* **Order Home: Search button, My household, Grandparents, Dad's side (household cards), Mom's side (household cards), Further family.** The "Aunts & uncles" and "Cousins" rings merge into household cards. | People think in households ("Achachan's family"). Splitting Ammayi from her children was a Round 1 flaw. | Sally |
| D7 | *[Amended 6 Dec 2026, see decision-record-round2-usability.md.]* **Make the breadcrumb a history trail, using what you call people:** "Me > Appachan > Achachan > Annu Chechi". Never scroll it sideways. Collapse the middle into a "How you got here" sheet. Back steps one back. The "Me" crumb and the "My family" tab both go home. | Tony asked to see how he got there. Kinship words match how he thinks. | Sally |
| D8 | *[Stands, test is now T2 6 Dec 2026, see decision-record-round2-usability.md.]* **Drop the jump chips, the UNDO toast and the sticky "Back to me" bar.** | Chips are a horizontal scroller. The toast duplicates Back and is timed (WCAG 2.2.1). The bar is a third route home that costs 56dp on every screen. **Mary's condition:** the first elder test checks that people find their way home. If they don't, the bar comes back. | John, Mary |
| D9 | **Put the microphone only inside the Search field**, labelled "Speak". v1 uses the phone's own dictation. Malayalam voice comes later. | Voice belongs in search (Google, WhatsApp). Offline Malayalam recognition is unproven (Winston, R1). | Winston |
| D10 | *[Amended 6 Dec 2026, see decision-record-round2-usability.md.]* **Treat "married in" as relative to the viewer, worked out at runtime, never stored.** A married-in spouse gets a normal full card ("Achachan's wife"). The tag "Married in, from the Chiramel family" shows on their FocusCard and Details only. Their birth family is a collapsed last section on their own view. It never appears on Home. Tony's mother is never tagged for Tony. | A married-in person is family, not a second-class card. Home length stays stable. Winston's model stores a House (family name) per person. | Sally, Winston |
| D11 | **Name in-laws with a possessive chain through the nearest person I have a word for**, at most two links: "Annu Chechi's husband", "Valiyamma's brother". Beyond that: "From Valiyamma's family (Chiramel)". | Recognition over recall. Nobody says "co-brother-in-law". | Sally, Winston |
| D12 | *[Amended 6 Dec 2026, see decision-record-round2-usability.md.]* **Add starts from a slot or from search.** Entry points: (a) the "Add to Annu Chechi's family" button at the end of a re-centred view; (b) "Can't find? Add a person" at the foot of Search; (c) inline "Add her name" on a placeholder. The flow: relationship bottom sheet, then one form, then back to the list with a "New" tag. Only the called name is required. Use "Age or Date of birth" (from Simple). Check for duplicates while typing. | Simple's search-before-create prevents duplicates. Adding from a slot keeps the graph connected (Winston). Three steps suit an 80-year-old. | Sally |
| D13 | *[Amended 6 Dec 2026, see decision-record-round2-usability.md.]* **Edit lives only in Details**, as Simple-style section cards with EDIT and + ADD links. Each opens a one-fact bottom sheet. Remove is a text link at the bottom with a confirmation that names the person. | One place to change things. No long-press, no hidden edit. | Sally |
| D14 | **Drop the gender field when the relationship implies it** (Son, Daughter, Husband). | One less question. Gender is still stored. | Sally, Winston |
| D15 | **Show "not sure" rather than guess.** When birth order is unknown, the term line reads "Achachan or Kochachan? Add birth order". | A wrong term said out loud costs trust (Winston, risk 3). | Winston |
| D16 | **Data model:** Person, ParentOf (with birth rank), Union (spouses, with dates for divorce and remarriage), House (family name). Everything else is computed per viewer and cached as an offline search index. | Single source of truth. 3,000 people fit in memory. | Winston |
| D17 | **Search:** fuzzy name search that tolerates Malayalam spelt in English letters; kinship-term lookup; a fixed grammar for phrases ("dad's sister's daughter"). AI only translates messy phrases into a path and never sees the family data. The Search button on Home and the Search tab both open the same screen. | Works offline in the wedding hall. AI stays off the critical path. | Winston |
| D18 | **Proposed stack:** React Native + Expo + TypeScript, SQLite + PowerSync on the phone, Supabase Postgres on the server, one TypeScript kinship engine everywhere. Flutter is the equal alternative if the team writes Dart. | Native accessibility semantics. One kinship engine. Depends on Tony's answer to Q1. | Winston |
| D19 | **Keep the wireframes strictly black and white.** State is shown by weight, border, inverse fill, underline and labelled icons. Use Simple's type scale one step larger: 28 / 22 / 20 / 18 / 16, nothing below 16 except caps tags. Targets are at least 56dp. Never truncate a name. | Tony asked for B&W. If it works photocopied, the state design is right. | Sally |

### Status of decisions after the 6 Dec 2026 ruling
The table above keeps its original text. This list gives the current status of each decision that changed. See [decision-record-round2-usability.md](decision-record-round2-usability.md) for the replacement text.

- **D1:** amended. On the centre block, a tap on the avatar or name opens Details. The button reads "View or edit details".
- **D3:** superseded. A view shows only its own people. A card with a family behind it carries one hint line, such as "Her family: husband, 2 sons".
- **D4:** superseded. Nothing in the product scrolls sideways.
- **D5:** superseded. Deleted. The hint-line rules replace it.
- **D6:** amended. Home follows one rule for any viewer. A household card is the blood relative, the spouse, and a row "See Achachan's family, 7 people". The viewer control opens "Who is using the app?".
- **D7:** amended. The first crumb is "My family" with a house icon. A long trail reads "My family > 2 more > current". The trail is real history.
- **D8:** stands. The test wording becomes T2.
- **D10:** amended. A married-in viewer's Home shows the spouse's family second and their own birth family last.
- **D12:** amended. Entry (c) is the "Add her name" button on a placeholder's own view. The duplicate check runs when the user leaves the name field.
- **D13:** amended. One shortcut: "Add photo" under an empty avatar. Every save ends with a saved line that stays.
- **Ruling, legal name:** amended. Every result shows "Full name: ..." when one is recorded. It is bold under FULL NAME when it matched.
- **Ruling, Mary vs. Sally on the strip:** closed by Tony on 6 Dec 2026. The strip is removed.

### Where the room did not agree
- **John vs. Sally on legal name.**
  - John: guest lists and invitations use legal names, so the name must be findable.
  - Ruling: legal name stays off list cards. When a search matches on legal name, the result shows it, e.g. "matched: Ann Mary Jose". *(Amended 6 Dec 2026: every result shows "Full name: ..." when one is recorded, bold under FULL NAME when it matched.)*
- **Mary vs. Sally on the horizontal strip.** *(Closed by Tony, 6 Dec 2026: the strip is removed. See the status list above.)*
  - Mary is sceptical. Simple has no horizontal scroll at all.
  - Ruling: the strip ships in wireframes, flagged for the first elder test (R13). If over-65s miss the fourth child, it becomes vertical.
- **Winston vs. Sally on relationship lines.**
  - Winston asked whether a card shows its relation to the centre or to the viewer.
  - Ruling: section headers relate to the centre ("Her children"). Card lines relate to the viewer ("Annu Chechi's elder son"). One line per card, never two (Winston 7).

## Options considered (short)
- **Keep the Round 1 sticky "Back to me" bar.** Rejected for now; it comes back if testing shows the need (D8).
- **Fully vertical, like Simple.** This was the fallback if the strip failed testing (D4). Tony chose it on 6 Dec 2026 without waiting for the test.
- **A zoomable tree canvas.** Rejected: high accessibility and layout cost (Winston 7).
- **AI-first search.** Rejected: it fails offline and can be confidently wrong (D17).

## MVP scope
- **In v1:**
  - Home, re-centre, Details, Search (text plus phone dictation), Dates tab.
  - Add, edit and remove a person; photos.
  - Married-in display; placeholders; in-memory people.
  - Offline read and offline edit with sync.
  - Admin and member roles; change history.
  - CSV import for the first load.
- **Deferred:** Malayalam voice, Malayalam script UI, Call/phone numbers, step and adoptive relations in the UI (the model supports them), merge-duplicates UI, multi-family tenancy.

## Wireframe inventory (30 screens at kickoff; 38 after 6 Dec 2026)
The list below is the kickoff set. The current set has 38 screens: A9 is now Home at 200% text, and A10, A11, B5, B6, D10, D11, E4 and F1 are new. See [decision-record-round2-usability.md](decision-record-round2-usability.md) and `ux-design-specification.md` section 7.
- **Flow A, deep traversal (priority):**
  - A1 Home top
  - A2 Home scrolled to Dad's side
  - A3 Appachan's family
  - A4 Achachan's family (2-tap answer in the strip)
  - A5 Annu Chechi's family (full answer)
  - A6 Kunjoottan's family (leaf person)
  - A7 Kunjoottan details
  - A8 "How you got here" sheet
  - A9 A4 at 200% text, strip reflowed
- **Flow B, search:**
  - B1 Search empty with recent people
  - B2 Results for "annu"
  - B3 Phrase "dad's brother's daughter"
  - B4 No results with "Add a person"
- **Flow C, married in:**
  - C1 Valiyamma's family with birth family collapsed
  - C2 Birth family expanded
  - C3 Shaju (edge of the known family)
  - C4 Amma (no tag for Tony; Mom's side)
  - C5 Bibin Chettan with an empty birth family
- **Flow D, add and edit:**
  - D1 Relationship sheet
  - D2 Add form, filled
  - D3 Duplicate check
  - D4 Validation error
  - D5 Saved, "New" card in the list
  - D6 Details with EDIT and + ADD links
  - D7 Edit one fact (Age or Date of birth)
  - D8 Photo sheet
  - D9 Remove confirmation
- **Flow E, states:**
  - E1 Placeholder (Ammachi, "Name not added")
  - E2 In memory (Appa, with Ormma date)
  - E3 Dates tab

## Consequences
- **Easier:**
  - The deep path is 2 taps. *(Superseded: it is now 3 taps with no scroll.)*
  - Home stays short.
  - The married-in display is consistent.
  - There is one edit location and one search screen.
- **Harder:**
  - Every label is viewer-relative and computed.
  - The engine must be fast and correct offline.
  - The strip needs a reflow mode. *(Superseded: the strip is removed.)*
  - Dropping the "Back to me" bar is a bet that elders find the tab.
- **Follow-up work:**
  - Kinship term table (about 60 codes) plus overrides.
  - CSV import.
  - Admin and governance rules.
  - Elder usability test.

## Confirmation
First elder usability test, with five people over 65 on a printed or clickable prototype.

*Updated 6 Dec 2026: R13 is replaced by T1 to T4. R14 stands.*
- **T1:** Shown A4, asked for Annu Chechi's sons: do they tap Annu's card unaided?
- **T2:** Three people deep: do they get Home with one tap, unaided? (was the D8 check)
- **T3:** Handed a phone set to someone else: do they notice, and change it to themselves?
- **T4:** Asked to add a baby to a family: do they find the Add button unaided?
- **R14:** Do they understand that the list re-centred?

*Original, kept as history:* R13 (find the fourth child in a strip) and the D8 check.

Pass means 4 of 5 succeed unaided.

## Open questions for Tony
1. **Team skills:** TypeScript or Dart? This settles D18.
2. **Who can edit?** Everyone, or admins plus branch editors? Who can remove people?
3. **Children around 10:** do they get their own accounts, or use a parent's device?
4. **How deep do in-law birth families go:** parents and siblings only (recommended), or deeper?
5. **Kinship terms:** whose terms are the default? Is there a family elder who can sign off the term table?
6. **Malayalam script:** in v1, or later?
7. **AI:** is cloud AI acceptable for phrase search, given that family names appear in queries?
8. **Hosting:** budget and India data residency?
9. **Scope:** one family only, or could other families sign up later?

## Links
- Round 1 board: https://miro.com/app/board/uXjVEGfATO4=/
- Simple Android: https://github.com/simpledotorg/simple-android

## Response: Winston (Architect)
- **I accept D1 to D19 as written.** D16 to D18 match my paper. D3, D5, D10, D11 and D15 are buildable offline with the model as stated. D18 still waits on Q1 (team skills), and I will verify current Expo, PowerSync and Supabase versions before we commit; my figures were from memory.
- **D10 needs one more clause, or a married-in viewer sees it backwards.** "No common ancestor with the viewer" works for Tony. For Lissy as viewer, though, it would tag her own husband Josekutty as "married in, from the Kokkad family". The rule I will build: tag a person as married in only if they are **not a blood relative of the viewer and not a blood relative of the viewer's spouse**. Tony's mother is still never tagged for Tony, and Bibin is still tagged for everyone except Annu's own household.
- **D12 and D14 need small changes.**
  - D12: "only the called name is required" must also mean **the relationship slot is required** (apart from the very first person). A person with no link is an orphan node that the engine cannot label.
  - D14: ask for gender whenever the slot does not imply it, including "Can't find? Add a person" and "Add a sibling". "Not sure" is an allowed answer; the term then falls back to the D15 "not sure" line.
- **CSV import makes a v1 merge necessary, even with the merge-duplicates screen deferred.** The first import will create duplicates. I will provide an admin-only merge operation in v1 (a script or a hidden admin action) and keep the user-facing merge screen deferred.
- **D9 caveat: the phone's own dictation is not reliably offline.** It works offline on Android only when the offline language pack is downloaded, and on iOS only on newer devices. The mic must fail quietly back to the keyboard. R1 stands: no offline Malayalam recognition in v1.
- **R2 (viewer-relative labels offline): confirmed.** One note: SpouseOf is now Union.
  - After every sync or edit, the engine rebuilds one table of the viewer's relations into SQLite: path, kin code, side, "You call" term, relationship line, married-in flag. That takes tens of milliseconds for 3,000 people.
  - Every label is then a local lookup, so it is instant and needs no signal.
  - "Mom's side" is simply the first step of the path.
  - A person related two ways gets one primary path, chosen blood first and then shortest; the second path appears only in Details.
- **R3 (anchor rule): confirmed, with tie-breaks so two builders cannot implement it differently.**
  - Take the viewer's primary path (blood first, then shortest).
  - Walk back from the target. The anchor is the **nearest person on that path whose relation to the viewer has an unambiguous term in the table**.
  - Render the remaining steps as possessives, at most two of them (D11). Beyond that, show "From X's family (House)".
  - Because blood paths win, a child anchors on the blood parent ("Annu Chechi's son"), never on the married-in parent ("Bibin Chettan's son").
  - If the nearest term is ambiguous (D15), anchor on the called name instead ("Josekutty's son").
- **R5 (one-level look-ahead): confirmed as cheap for data, with a caveat on photos.** *(Note, 6 Dec 2026: the look-ahead query is no longer needed. The hint line needs spouse and child counts only.)*
  - The households of the centre's children and siblings are a two-hop in-memory lookup inside the same function that builds the re-centred view. No extra query and no network.
  - The real cost is photo thumbnails. They must already be on the device, so we pre-download thumbnails for the whole family at sync time.
  - A missing thumbnail shows the silhouette and never delays the layout.
  - The cap of 6 in D5, with no virtualisation inside strips, keeps work per view bounded.
- **R4, for the record:** where birth order is unknown, people sort after those with a known order, and then by called name. No position number is shown, and the "Add birth order" prompt from D15 appears.

## Response: Sally (UX)
- **I accept D1 to D19 as written**, including the three rulings where the room did not agree. No open objection blocks the wireframes.
- **Legal name:** accepted. It stays off list cards. Search rows gain one extra line, "matched: Ann Mary Jose", only when the legal name is what matched. *(Amended 6 Dec 2026: rows show "Full name: ..." whenever one is recorded.)*
- **Relationship lines:** accepted, one line per card. Section headers speak about the centre ("His wife", "Her children"). Card lines speak about me ("Your cousin", "Annu Chechi's elder son").
- **Refinement, mini cards in a strip:** a mini card shows the called name, then what I call them if that differs, then a short role ("husband", "son, age 8") only when the strip mixes a spouse and children. The strip label names the household, so the role can drop the possessive. Built sizes differ slightly from D5: mini cards are 112 wide (so "Kunjoottan" fits on one line at 18 bold), cards sit 8 from the screen edge as in Simple, the FocusCard photo is 88, and a strip of 4 or more widens its cards to 136 so the third is visibly cut as the peek.
- **Refinement, the strip sits inside a household card.** The head's row and the strip share one border, on Home and on re-centred views. That makes the strip read as "this person's family", not as a loose carousel.
- **Honest note on D3:** the 2-tap answer on Achachan's view sits below his FocusCard and wife, so on a small phone it needs one short scroll. Two taps and a scroll still beats four taps.
- **Note for Mary on R13:** no household in the sample data puts four people in a strip, so Flow A never shows a peek. The test prototype needs a fixture family with four or more children. The kit sheet shows that state.
- **D15 "not sure" state:** it replaces the "You call him" line on the card ("Achachan or Kochachan? Add birth order"). It is in the kit and the spec. It has no screen of its own in the 30.
- **Winston's birth-order ask:** I will not add a step. The add form shows one "Born after" row only when neither age nor date of birth is given. Dates settle the order in every other case.
- **Winston's sync-state ask:** one quiet line at the foot of Home ("Updated 2 days ago. 3 changes waiting to send"). It is never in the top bar and never a blocking banner.
- **Large text:** content text scales to 200%. The top bar, breadcrumb and bottom nav cap at about 130%, as the platforms do for bars. A9 shows this.
- **Cut screens I still owe later:** first run ("Who are you?"), offline, and the empty household. They wait on Tony's answers to Q2 and Q3 and do not block this round.
