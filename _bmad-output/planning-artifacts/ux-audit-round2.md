---
title: "UX audit: Round 2 wireframes, Kokkad family app"
template: ux-audit
label: "UX Audit"
version: 1.0.0
category: ux-audit
status: draft
created: "2026-12-06"
updated: "2026-12-06"
sources:
  - design/wireframes/round2/png/raw (30 screens, all read) and html/, kit.css
  - usability-walkthrough-round2.md (primary evidence: 12 scenarios, gaps U1 to U22, 5 hotspots)
  - usability-scenarios.md (scenario targets S1 to S12)
  - design-review-round2.md (6 open minors, here M16 to M21)
  - ux-design-specification.md and kickoff-meeting.md (the contract, D1 to D19)
  - Product owner ruling, Tony, 6 Dec 2026 (strip removed; usability first)
  - PM rulings, John (J1 to J8)
---

# UX audit: Round 2 wireframes, Kokkad family app

**Auditor:** Sally (UX). **Reader:** John, and the agents who will run the fix slices. **Stakes:** internal product work, before the first elder usability test.

**Status note.** The plan is complete and wave 1 can start. The file stays `draft` only because six questions wait for Tony ([Open questions](#open-questions-for-tony)). None of them blocks a slice.

**IDs used here**

| Prefix | Means | Defined in |
|---|---|---|
| U1 to U22 | Usability gaps | usability-walkthrough-round2.md, section 3 |
| M16 to M21 | The six open minors, by their issue number in design-review-round2.md | design-review-round2.md |
| S1 to S12 | Scenarios and their targets | usability-scenarios.md |
| D1 to D19, R13, R14 | Kickoff decisions and elder-test checks | kickoff-meeting.md |
| J1 to J8 | PM rulings for this plan | The brief for this audit |
| P1 to P14 | Patterns decided in this audit | [Decided patterns](#decided-patterns) |
| FS-01 to FS-15 | Fix slices | [Fix slices](#fix-slices) |
| T1 to T4 | Elder-test checks that replace R13 | [FS-12](#fs-12-decision-record-and-evidence-docs) |
| TQ1 to TQ6 | Questions for Tony | [Open questions](#open-questions-for-tony) |

## Table of Contents

- [Executive scorecard](#executive-scorecard): verdict, six scores before and after, top three blockers, first slice
- [Audit scope and baseline](#audit-scope-and-baseline): what was inspected, against which contract
- [Usability and task clarity](#usability-and-task-clarity): scenario results, the strip, the hint-line decision
- [Visual hierarchy and craft](#visual-hierarchy-and-craft): focal points, repetition, the smallest text
- [State and edge coverage](#state-and-edge-coverage): state matrix, missing endings
- [Accessibility and keyboard](#accessibility-and-keyboard): the spec's own checklist, 200% text, script
- [Responsive and consistency](#responsive-and-consistency): below-the-fold answers, drift between screens, spec and generator
- [Remediation backlog](#remediation-backlog): decided patterns, gap-to-fix map, 15 fix slices, file ownership, run order
- [Open questions for Tony](#open-questions-for-tony): six questions, each with a recommendation
- [Assumptions](#assumptions)

## Executive scorecard

**Verdict.** The card is right and the strip was wrong. One card layout (name, "You call him X", one plain line) already answers the wedding question. The set fails where it stops being Tony's own phone: a married-in viewer has no Home, a shared phone does not say whose family it shows, search does not say why it matched, and three edits end without proof. All of it is fixable with patterns the set already contains.

| # | Dimension | Before fixes | Expected after | Why (evidence) |
|---|---|---|---|---|
| 1 | Usability and task clarity | **Broken** | **Adequate** | 2 of 12 scenarios fail (S4, S7) and 9 pass with friction. Two critical gaps: U1 and U2. After: 0 fail expected. Not Strong until the elder test is run. |
| 2 | Visual hierarchy and craft | **Friction** | **Strong** | Two card layouts and a box inside a list on A2, A3, A4, C1, C4, E1. One layout after P1. |
| 3 | State and edge coverage | **Friction** | **Adequate** | Honest empty and placeholder states. No drawn ending for photo, date of birth or name (U10). No other viewer drawn. Sign-in and first run stay deferred. |
| 4 | Accessibility | **Friction** | **Adequate** | Targets and text floor were fixed in review. The only 200% screen (A9) puts a cousin's husband under "His children". English letters only for an 82-year-old (U14, Tony's call). |
| 5 | Responsive (large text, small screen) | **Friction** | **Adequate** | The key answer sits below the fold on A4. Dates has no 200% check. One 200% screen in 30. |
| 6 | Consistency (screens, spec, kit) | **Friction** | **Strong** | The spec and D3 to D5 describe a removed component. The generator scripts are stale. Search results and Details drift from the spec. |

**Scenario results**

| | Pass | Pass with friction | Fail |
|---|---|---|---|
| As drawn (walkthrough) | 1 | 9 | 2 |
| Strips removed, nothing else (walkthrough) | 2 | 8 | 2 |
| After all slices (expected, to be re-walked in FS-15) | 9 | 3 | 0 |

**Top three blockers**

1. **No Home for anyone but Tony (U1), and no sign of whose phone it is (U2).** S4 cannot be walked. On a shared phone every label is wrong for Mariakutty.
2. **Search hides why it matched (U7).** Typing the name on a wedding card returns "Annu" with no proof. S7 fails.
3. **After the strip goes, a card gives no hint of the family behind it (U3), and Home's counts name people nobody can see (U6).**

**First slices to build.** [FS-01](#fs-01-kit) (kit), then [FS-02](#fs-02-home-for-tony) (Home) and [FS-04](#fs-04-deep-path) (deep path). They carry Tony's ruling and the priority scenario S1.

## Audit scope and baseline

**Inspected**

| What | Where | Count |
|---|---|---|
| Rendered screens | `design/wireframes/round2/png/raw/` | 30 screens (A1 to A9, B1 to B4, C1 to C5, D1 to D9, E1 to E3) |
| Sources | `design/wireframes/round2/html/`, `kit.css` | 30 screens, 1 kit sheet |
| Contract | [ux-design-specification.md](ux-design-specification.md), [kickoff-meeting.md](kickoff-meeting.md) | D1 to D19 |
| Usability evidence | [usability-walkthrough-round2.md](usability-walkthrough-round2.md), [usability-scenarios.md](usability-scenarios.md) | 12 scenarios, 4 personas, U1 to U22 |
| Visual evidence | [design-review-round2.md](design-review-round2.md) | 21 issues, 6 open |

**Tasks evaluated:** the 12 scenarios. Priority is S1, the wedding question.

**Binding inputs**

- **Tony:** the grouping under a name adds cognitive overload. Remove the HouseholdStrip everywhere. People tap through. Usability is extremely important.
- **John:** J1 to J8. This plan follows all eight.

**Out of scope**

- A formal WCAG audit. Accessibility is scored against the spec's own checklist (spec section 6.2).
- Keyboard-only use. This is a phone app drawn as static wireframes. The audit checks reading order, labels and targets instead.
- Editing any screen or other document. This file is the only output.

## Usability and task clarity

**Score: Broken before, Adequate expected after.**

### Where each scenario stands

| # | Scenario | Target | As drawn | Cause | Expected after | Fixed by |
|---|---|---|---|---|---|---|
| S1 | Wedding question | 4 taps on Tony's route, 2 by the shortest | Friction | Answer in a strip below the fold on A4 | **Pass**: 3 taps, no scroll. Shortest: 2 taps | FS-02, FS-04 |
| S2 | What do I call him? | First card, 0 extra taps | Friction | Home headings use the word she lacks | **Pass** | FS-02, FS-05 |
| S3 | Ormma coming up | 1 tap, no fine print | Friction | An empty box comes first. Nothing says "next" | **Pass with friction** (English letters, TQ1) | FS-10 |
| S4 | Son-in-law learns the family | Never lost, labels understood | **Fail** | No Home for Bibin. Titles in words he does not know | **Pass with friction** (terms wait on TQ2) | FS-03 |
| S5 | Grandmother adds a photo | 3 steps, no typing | Friction | Photo is 2 levels down. No ending | **Pass**: card, Add photo, Take photo | FS-08 |
| S6 | Nickname search | One search, first result | Friction | No "chinnu" screen | **Pass** | FS-05 |
| S7 | Name on the wedding card | Result shows the legal name | **Fail** | Result card never shows a full name | **Pass** | FS-05 |
| S8 | Add a great-grandchild | 3 screens, 1 field | Friction | Add button is last. Duplicate question unclear | **Pass with friction** (Add is still last, see U11) | FS-06 |
| S9 | Fix a wrong age | 3 taps plus typing | Friction | 4 taps. No ending | **Pass**: 3 taps from Chikku's view | FS-07 |
| S10 | Get back home | 1 tap, labelled control | Friction | Home control looks like a status light | **Pass with friction** until the elder test (T2) | FS-04 |
| S11 | Married-in relative's family | 3 taps from Valiyamma | Pass | Birth family under an unrelated strip | **Pass**, one scroll fewer | FS-09 |
| S12 | Unknown person | 1 tap to "Add her name" | Friction | Link inside a card. No sheet, no ending | **Pass** | FS-08 |

### Findings, most harmful first

1. **The app assumes the viewer is Tony.** Every screen is drawn for him. Home's sections (My household, Grandparents, Dad's side, Mom's side) have no place for a wife's family (A1, A2, C5). Nothing on any screen names the viewer (all screens; E3 says "Your father" to whoever holds the phone). *U1, U2, critical.*
2. **The strip is a second card layout inside the list.** On A4 the reader meets a full card, a titled box, then three centred mini cards with a different line order. The S1 answer lives there, below the fold. On A2 both mini cards are a grey "A". On A3 three circles peek under Achachan and read as more of Appachan's children. *U5, major. Removed by ruling.*
3. **Removing the strip leaves two holes.** Annu's card and Appu's card look the same though one has a household of three (A4). "See all (7)" on Home counts people who are no longer shown (A1, A2). *U3, U6, major.*
4. **Search gives a result but not a reason.** B2 shows "Annu, You call her Annu Chechi, Your cousin. Achachan's daughter". None of it contains "Ann Mary Jose". The rule lives only on the kit sheet. *U7, M19, major.*
5. **Navigation labels are kinship words with no gloss.** "Achachan's family" and "Me > Appachan > Achachan" suit Tony. Bibin cannot read them. Ponnu is looking for that very word. *U4, major.*
6. **The way home does not look like a control.** "Me" is two underlined letters. "..." is an icon with no word. The My family tab is lit on every screen (A5, A6, C3). *U8, major.*
7. **Changing anything is a long path with no ending.** Person, "X's family", View details, a 14-point EDIT, a sheet, then nothing drawn. The big grey circle invites a tap and does nothing (A7, D6, D7, D8, E1, E2). *U9, U10, major.*
8. **The duplicate question does not say what "Yes" does** (D3). **Dates opens with an empty box** (E3). **Add is the last item on a long view** (A5, C1, C4). *U12, U13, U11, major.*

### The hint-line decision (J1 leaves this to UX)

**Decision: yes, keep one plain hint line.** It is pattern [P2](#decided-patterns).

| | With the hint line | Without it |
|---|---|---|
| A4, choosing between Annu and Appu | "Her family: husband, 2 sons" tells Tony which card to tap | Two cards that look the same. A guess for anyone who knows the cousins less well |
| Home count "7 people" | Can be checked on arrival: 1 centre + 3 cards + 3 in the hint | A number with no visible source (U6) |
| Reading cost | One 16-point line on the few cards that have a household behind them | None |
| Layout | The same card. No second layout, no box, no sideways scan | The same card |

The cost is one line on about one card in three. The gain is the scent for the next tap, which is the whole of S1 once the strip is gone. No chevron is added: every card is tappable, so a chevron on every card says nothing.

### Deferred, not fixed

- **U11, Add button is last on the view.** A fixed Add bar costs 72dp on every re-centred view and would push Chikku off A5, the S1 answer screen. A "+ ADD" link in each section header puts three to five extra controls on every view. Both raise load on the priority path. The button stays last. Views are about a quarter shorter without strips, and P7 lets the centre block shrink on scroll. Elder-test check T4 decides whether this is enough.

## Visual hierarchy and craft

**Score: Friction before, Strong expected after.**

**What holds**

- The PersonCard hierarchy. The largest thing on the card is the name, and the bold word is the answer (all screens).
- Black and white states survive a photocopy: inverse block, dashed avatar, bordered tag, dot scrim.
- One filled button per screen. The centre block takes 25% of the screen on A3 and 35% on C5, inside the 40% limit.

**Findings**

| # | Finding | Screens | Severity | Fix |
|---|---|---|---|---|
| V1 | Two card layouts in one list: full card and centred mini card. A box inside a list. | A2, A3, A4, C1, C2, C4, E1, kit sections 5 to 8 | Major | P1 |
| V2 | The household card on Home says its name twice once a "See" row exists: a title bar, then the row. | A1, A2 | Minor | P3: no title bar |
| V3 | "View details" is the loudest item on every re-centred view, and its label does not promise editing. | A3 to A6, C1 to C5 | Minor | P7: relabel. It stays a button, for elders |
| V4 | The centre's word appears three times in the top 400px: title, crumb, block. | A3, A5, A6 | Minor | Accepted. The title confirms the last tap and the block answers the question. P7 shrinks the block on scroll |
| V5 | EDIT and + ADD are the smallest text in the app (14 caps), far from their label. | A7, D6, E2 | Minor | P7 adds a labelled photo shortcut. EDIT stays as specified (D13) |
| V6 | Four identical person icons in the relationship sheet carry no meaning. | D1 | Minor | P10: remove the icons |
| V7 | The first content on Dates is a dashed "nothing" box. | E3 | Major | P12 |
| V8 | Tap markers sit in three different positions. | A6, C3, D1, D6, D8 | Minor | P14 (M20) |
| V9 | The remove sheet's title rule sits tight on the text and it has no Close. | D9 | Minor | P14 (M21) |
| V10 | The placeholder card holds a link inside a card, and the link is cut off on Home. | A1, A3 | Minor | P11 |

No generic or decorative defect was found. The set has no gradients, no competing accents and no clipped names.

## State and edge coverage

**Score: Friction before, Adequate expected after.**

Key: **Drawn** on a screen. **Spec** means written in spec section 4 only. **Gap** means neither. **n/a** means the state cannot occur.

| Surface | First open | Empty | Validation error | Stale or partial | Offline | Permission | After a change |
|---|---|---|---|---|---|---|---|
| Home | Gap (U22) | n/a | n/a | Spec (sync line) | Spec | n/a | Gap: after switching viewer |
| Home for another viewer | Gap (U1) | Gap: own family empty | n/a | Spec | Spec | n/a | n/a |
| Re-centred view | n/a (local data) | Drawn (C3, C5) | n/a | Drawn (E1 placeholder) | Spec | n/a | Drawn (D5) |
| Search | Drawn (B1) | Drawn (B4) | n/a | n/a | Spec (works offline) | n/a | n/a |
| Search, why it matched | Gap (U7) | | | | | | |
| Add form | Drawn (D2) | n/a | Drawn (D4) | Drawn (D3 duplicate) | Spec | Waits on Tony (kickoff Q2) | Drawn (D5) |
| Details and one-fact sheets | Drawn (A7, D6) | Drawn (+ ADD rows) | Gap: a future date is refused, not drawn | n/a | Spec (save refused line) | Waits on Tony (kickoff Q2) | **Gap (U10)**: date, photo, name |
| Remove | Drawn (D9) | n/a | n/a | n/a | Spec | Spec: admins only | Gap: not drawn |
| Dates | Drawn (E3) | Drawn, but first (U13) | n/a | n/a | Spec | n/a | n/a |
| Shared phone, who is using | Gap (U2) | | | | | | |

**What leaves a user stuck or misled**

| Gap | Risk | Fix |
|---|---|---|
| Three edits with no ending (U10) | Mariakutty cannot tell if the photo was saved. She will do it twice or give up | FS-07, FS-08: screens D10, D11, E4 |
| No viewer shown (U2) | Wrong kinship word said aloud. Kickoff driver 4 calls this worse than "not sure" | FS-03: screen F1, viewer control on Home and Dates |
| No Home for a married-in viewer (U1) | S4 cannot start | FS-03: screens A10, A11 |
| Cold start, sign-in (U22) | Low. Data is local, so there is no loading state on read paths | Spec text only (FS-11). Sign-in waits on kickoff Q2 and Q3 |
| After Remove | Low. The sheet already says an admin can bring him back | Spec text only: the view shows the saved line "Removed Chikku. An admin can bring him back." Not drawn this round |

## Accessibility and keyboard

**Score: Friction before, Adequate expected after.** Scored against the spec's checklist (section 6.2).

| Check | Result | Evidence |
|---|---|---|
| Targets 56, links 48 | Holds | Fixed in review (issue 7). `kit.css`, "review fixes" block |
| Text floor 16, caps tags 14 | Holds | Fixed in review (issue 6) |
| Contrast | Holds | Black on white. Greys are fills and dividers only (`kit.css` lines 8 to 11) |
| No meaning by colour or icon alone | **Breaks** | The "..." crumb is an icon with no word (A5, A6, C3, C5, D5). U8 |
| Holds at 200% text | **Breaks** | A9 reflows the strip so Bibin, Kunjoottan and Chikku sit under "His children". Only 1 of 30 screens is drawn at 200%. Dates is not checked (U13) |
| Reading order matches visual order | Holds on full cards | Cards are `role="button"` with avatar hidden from readers (A2 source). Strips broke the order; P1 removes them |
| Names never truncate | Holds | All 30 screens |
| Nothing on a timer, no gesture-only action | Holds | No toast, no long-press |
| Nothing essential only in a top corner | Holds today. **At risk** from J3 | P5 adds a second door at the foot of Home |
| Words the user knows | **Breaks for one persona** | English letters only. "Called name", "gallery", "Dates" (U14). Tony's call, TQ1 |
| Link names make sense out of context | **Breaks** | Four links named only "EDIT" on A7, D6, E2 |

**Fixes that are not in the U list**

- **EDIT links:** each gets a hidden full name for screen readers, such as "Edit full name". Visible text is unchanged. In FS-07.
- **Keyboard-only traversal:** not applicable to these static phone wireframes. Carry "focus order equals reading order" into the build tickets.

## Responsive and consistency

**Responsive score: Friction before, Adequate expected after. Consistency score: Friction before, Strong expected after.**

### Small screen and large text

| Finding | Screens | Fix |
|---|---|---|
| The S1 answer is below the fold after tap 2 | A4 | P1, P2: Annu and Appu are full cards, visible on arrival |
| At 200% the only test screen mis-groups people | A9 | P1. A9 becomes Home at 200% for Mariakutty (J2) |
| Add is four or five screens down at 200% | A5, C4 | Deferred, see U11 above and T4 |
| Dates at 200% will show the empty box and no date on the first screen | E3 | P12, with a 200% check in FS-14 |
| The crumb trail is at its width limit | A5, C5 | P6: home, "2 more", current person |

### Drift

| Drift | Where | Fix |
|---|---|---|
| The spec and decisions D3, D4, D5 describe the strip; R13 tests it | Spec 2.3, 2.4, 2.5, 3.1, 5.3, 6.2, 7, 8, 9. Kickoff D3 to D5 | FS-11, FS-12 |
| The generator scripts no longer match the HTML | `design/wireframes/round2/gen/` | FS-13 |
| The spec says Search has no title bar; the screens have one | Spec 3.2, section 7 B1 | FS-11 |
| The spec gives `--fs-tag` to all tags; sentence tags are 16 | Spec 5.1 | FS-11 |
| The spec's Details has separate date rows; the screens have one "Age or birthday" row | Spec 2.2, section 7 D6 | FS-11 |
| The Details header drops the full name and the married-in tag that the spec says it keeps (M16) | A7, D6, E2 | Spec follows the screens (FS-11) |
| The trail shows steps Tony did not take | C1, C2 ("Me > Achachan > Valiyamma" straight from Home) | P6: the trail is real history (U17) |
| "Add to Bibin Chettan's family" is used for two different jobs (M17) | C5 | P10 |
| Counts on Home are not defined | A1, A2 | P3 |

## Remediation backlog

### Decided patterns

These are settled here. Slices apply them and do not reopen them.

**P1. One card layout, no strips (Tony, J1).**
- Delete the HouseholdStrip, the mini card, the household title bar and the "Children" sub-header everywhere.
- A person is always a full PersonCard. A tap re-centres. No exceptions.
- Nothing scrolls sideways anywhere in the product.

**P2. Family hint line (J1, U3).**
- One plain text line, last on the card, 16 regular, no icon, no chevron, not a separate target.
- Wording: "Her family: husband, 2 sons". Build it as: "His family:" or "Her family:", then "wife" or "husband", then the children.
- Children: "2 sons" or "2 daughters" when all are the same; "2 children" when mixed; "1 son" for one. Spouse only: "Her family: husband".
- Show it only on re-centred views and birth-family lists, and only when the person has a spouse or child who is not already on this view.
- Never on Home (P3 does that job), Search, Dates or Details.
- A card is now at most four lines: name, "You call", relationship, hint. At 200% the hint may wrap.
- Screen readers read it as the end of the card's sentence.

**P3. Home household card (J2, U6).**
- No title bar. Rows: the blood relative, then the spouse, as full PersonCard rows.
- Last row, full width, 56 high, link style: "See Achachan's family, 7 people".
- The row re-centres on the blood relative. So does a tap on their own row.
- **Count rule:** the blood relative, their spouse, and everyone descended from them, with spouses. Counts in the sample data: Achachan 7, Ammayi 6, Kochachan 3, Ammachan 2.
- When the viewer has no word for the person, the row uses the called name: "See Josekutty's family, 7 people".
- No children on Home. No hint line on Home.

**P4. Home sections, for any viewer (J4, U1).** Hide a section that has no one in it, except as stated.

| Order | Section | Content | Layout |
|---|---|---|---|
| 1 | My household | Spouse and children. If I have neither: parents, then brothers and sisters | Flat cards |
| 2 | My children's families | One card per child who has a spouse or children | P3 cards |
| 3 | My brothers' and sisters' families | One card per sibling who has a spouse or children | P3 cards |
| 4 | My parents | Only when they are not already in section 1 | One P3 card |
| 5 | Grandparents | Dad's side, then Mom's side | Flat cards |
| 6 | Dad's side, then Mom's side | One card per sibling of that parent | P3 cards |
| 7 | "Annu's family" (my spouse's called name) | Her parents | One P3 card |

- **Married-in viewer:** section 7 moves up to second place. Sections 4 to 6 are then grouped under one heading, "My own family (Puthenpurakkal)". If that family is empty, show the dashed box "No one from your own family has been added." with the button "Add my family".
- This replaces the kickoff line "no in-law birth family ever appears on Home", for the viewer's own spouse and own birth family only.

**P5. Whose app this is (J3, U2).**
- Home and Dates top bar, right side: the viewer's avatar (32) and called name, underlined, 48 high. Screen-reader name: "Using the app as Tony. Change."
- If the name does not fit beside the title, the control moves to its own row under the title. It is never cut and never avatar-only.
- It opens the sheet **F1 "Who is using the app?"** Line: "The app shows the family from this person's side."
- Rows: people who have used this phone, then the current viewer's household. Living, named people only. At most 7.
- Each row: avatar, called name (bold), full name. No "You call" line, because that line belongs to the current viewer. The current viewer's row says "Using the app now" and is bold.
- Last row: "Someone else. Search for your name."
- After a choice: Home, with the saved line (P9) "Now showing Mariakutty's family."
- Second door, at the foot of Home above the sync line: "Using the app as Tony. **Change**".

**P6. Trail and the way home (U8, U17).**
- The first crumb is a labelled home control: house icon and "My family", underlined, 48 high. It replaces "Me".
- With up to two people after it, show all: "My family > Appachan > Achachan".
- With three or more, show: "My family > 2 more > Annu Chechi". "2 more" is words, underlined, and opens A8. The "..." box is gone.
- At large text, collapse as soon as the trail does not fit one line. It never wraps and never scrolls.
- The trail is real history. Reached from Home, Valiyamma's view reads "My family > Valiyamma".
- A8 keeps its title "How you got here" and still starts with "Me, Tony".
- The My family tab still goes Home. D8 stands: the bar returns only if elders fail T2.

**P7. Centre block (U9, U21).**
- Button label: "View or edit details". Still one outlined button.
- A tap on the avatar or the name block also opens Details.
- When the person has no photo, the words "Add photo" (underlined, 16, 48 hit area) sit under the avatar. They open the photo sheet directly.
- On scroll the block shrinks to one line (avatar 32, name, "You call" word). Behaviour note for the build; static frames show the full block.
- The "You call" line stays even when it equals the name. An absent line would read as "not known".

**P8. Search results (J5, U7, U18, M19).**
- Every result row adds one line when a full name is recorded: "Full name: Riya Thomas", 16 regular.
- When the full name is what matched, the row sits under the group header "FULL NAME" and that line is bold.
- This replaces "matched: ...".
- While typing a phrase, plain vertical rows appear under the field: "Dad's brother", "Dad's elder brother". A tap fills the field. No chips.
- B1's hint adds full names: "Try a name, a full name, a word like **Ammayi**, or a phrase like **dad's sister**."

**P9. Saved line (J6, U10).**
- After any save: a ticked, bordered line at the top of the screen the user returns to. It stays until they leave the screen. No toast, no timer.
- The changed row or card shows the new value in place.
- Copy: "Saved. Chikku's birthday is 14 August 2021." / "Photo added to Joymon." / "Saved. Her name is Rosamma." / "Now showing Mariakutty's family."

**P10. Add flow copy (U12, U15, M17).**
- **D1:** remove the four identical icons. Rows keep two lines ("Son", "Her son").
- **D2 label:** "Name the family uses (needed)". Remove the helper line under it.
- **D2 age:** hint "A rough age is fine. For a new baby, type 0." Age 0 shows as "under 1 year".
- **D2, son or daughter:** replace the Alive / In memory toggle with one sentence, "He is with us. **Change**". Other relationships keep the toggle.
- **D3:** ask when the user leaves the name field, not on each letter.
- **D3 copy:** "Already in the family? We found one person with this name." Then the match card. Then: "No, add Chikku as a new person" (filled, when the match is in another household) and "Yes, open Kuttan's son Chikku" (outlined). Line under the buttons: "If it is the same boy, we open him and add nothing."
- When the match is in the same household, the filled and outlined styles swap.
- **C5:** the button inside the empty birth-family box reads "Add his birth family".

**P11. Placeholder person (U20).**
- The card has no link inside it. It is one target and opens the person's view.
- The view's single filled button is "Add her name" (E1, as drawn).
- It opens a one-fact sheet in the D7 pattern: title "What is her name?", one field "Name the family uses", Save. Shown on the kit sheet.

**P12. Dates (U13).**
- Screen title: "Birthdays and Ormma days". The tab label stays "Dates".
- First: section header "Next, in 5 weeks", then the first date row.
- Then months as now. A month with no dates is not shown. The "No more dates this month" box is deleted.
- The viewer control from P5 sits in the top bar.

**P13. Labels when the viewer has no family word (U4).**
- Titles, crumbs and "See" rows use the viewer's word if one exists, else the called name: "Josekutty's family".
- Card lines follow D11: "Annu's father's younger brother".
- Details, "How you are related" card: one more row when the line is anchored on another person: "Annu calls him" / "Kochachan".
- The "You call" word for a spouse's relatives waits on TQ2. Until then the wireframes use the spec's fallback, the called name.

**P14. Sheets and annotations (M20, M21).**
- A confirmation that removes something has no Close. Its two buttons are the only exits, and system Back means "Keep".
- Add 12dp under the D9 title rule.
- Tap markers: the disc sits on the top right corner of the dashed outline, outside the text, on every screen.

### Class contract for parallel work

Screen slices use these class names. FS-01 writes the CSS. A screen slice does not edit `kit.css`.

| Class | Element | Pattern |
|---|---|---|
| `.p-fam` | Hint line inside `.person` | P2 |
| `.house-more` | "See ... family, n people" row inside `.house` | P3 |
| `.viewer` | Viewer control in `.topbar` | P5 |
| `.viewer-line` | "Using the app as Tony. Change" at the foot of Home | P5 |
| `.crumb.home` with `.ico-home` | Home crumb | P6 |
| `.crumb.more` | Now holds words, "2 more" | P6 |
| `.f-photo-add` | "Add photo" under the avatar in `.focus` | P7 |
| `.r-legal`, `.r-legal.is-match` | "Full name:" line in `.result` | P8 |
| `.suggest` | Phrase suggestion row | P8 |
| `.note.saved` | Saved line with tick | P9 |
| `.stated` | Sentence with a "Change" link in a form | P10 |
| `.avatar.has-photo` | Stand-in for a real photo (hatched fill), for D11 only | P9 |

Removed: `.strip`, `.mini` and all `.m-*`, `.house-title`, `.sub-head`, `.strip.reflow`, `.t200 .strip`.

### Gap-to-fix map

Every gap and every open minor, with its outcome.

| ID | Sev. | Gap, in short | Outcome | Pattern | Slice |
|---|---|---|---|---|---|
| U1 | Critical | Married-in viewer has no Home | Fix. New A10, A11; A9 redrawn | P4, P13 | FS-03 |
| U2 | Critical | Shared phone: whose "Me"? | Fix. New F1; viewer control | P5 | FS-02, FS-03, FS-10 |
| U3 | Major | Card gives no hint of the family behind it | Fix | P2 | FS-04, FS-09, FS-08 |
| U4 | Major | Kinship words as labels, no gloss | Fix. "You call" word for in-laws is TQ2 | P3, P13 | FS-02, FS-03, FS-07 |
| U5 | Major | Strips overload the list | Fix. Removed | P1 | FS-01, FS-02, FS-04, FS-08, FS-09 |
| U6 | Major | Home loses children; counts unclear | Fix | P3 | FS-02 |
| U7 | Major | Search does not show why it matched | Fix. New B5, B6 | P8 | FS-05 |
| U8 | Major | Way home is not obviously a control | Fix. Elder test T2 decides the bar | P6 | FS-04 and every view slice |
| U9 | Major | Details two taps away, vague label | Fix | P7 | FS-04, FS-08 |
| U10 | Major | Edits have no drawn ending | Fix. New D10, D11, E4 | P9 | FS-07, FS-08 |
| U11 | Major | Add button last; block pushes content down | **Partly.** Block shrinks on scroll. Button stays last. Reason in "Deferred, not fixed". Test T4 | P7 | FS-11 (spec note) |
| U12 | Major | Duplicate question unclear | Fix | P10 | FS-06 |
| U13 | Major | Dates: nothing first, no "next" | Fix | P12 | FS-10 |
| U14 | Major | English letters only | **Tony's call (J7).** No screens. TQ1 | | |
| U15 | Minor | Newborn's age, "is he alive" | Fix | P10 | FS-06 |
| U16 | Minor | Age sheet opens on the wrong side; month is a number | Fix. Opens on Date of birth. Echo line under the fields: "14 August 2021" | | FS-07 |
| U17 | Minor | Trail shows steps not taken | Fix. Trail is history | P6 | FS-09 |
| U18 | Minor | Phrase search needs long typing | Fix in spec and kit sheet. **No new screen** (budget, J8) | P8 | FS-01, FS-05, FS-11 |
| U19 | Minor | Lookalike avatars and names | Fix where drawn: B5 shows two Chikkus told apart by line 3. "Add photo" (P7) raises photo cover. **No photo prompt added**: it would be one more interruption | P7, P8 | FS-05 |
| U20 | Minor | Link inside placeholder card; sheet not drawn | Fix. Sheet on the kit sheet, ending drawn as E4 | P11 | FS-01, FS-02, FS-04, FS-08 |
| U21 | Minor | Repetition on the centre block | **Partly.** Button relabelled; block shrinks on scroll. "You call" line stays (P7). Title repetition accepted (V4) | P7 | FS-04 |
| U22 | Minor | No launch, sign-in, loading, offline state | **Spec text only.** Opens on the last saved Home; sync line as specified. Sign-in waits on kickoff Q2, Q3. Not drawn | | FS-11 |
| M16 | Minor | Details header drops full name and tag | **Won't fix on screens.** The Names card and the Family card carry both. Spec changed to match | | FS-11 |
| M17 | Minor | C5 button label does two jobs | Fix: "Add his birth family" | P10 | FS-09, FS-01, FS-11 |
| M18 | Minor | "You call him / Bibin Chettan" wraps | **Won't fix.** Wrapping is correct; names never truncate. Spec adds: the word wraps as a unit | | FS-11 |
| M19 | Minor | No screen for the legal-name match | Fix. B6 | P8 | FS-05 |
| M20 | Minor | Tap markers placed three ways | Fix | P14 | FS-01, then each screen slice |
| M21 | Minor | D9 has no Close; tight rule | Fix by rule: no Close on a remove confirmation. Spacing fixed | P14 | FS-07 |

**Scenario and data notes from the walkthrough.** S5 and S8 are already corrected in usability-scenarios.md. FS-12 updates the scenario screen lists to the new IDs.

### Screen inventory after the fixes (38)

| Flow | Screens | Change |
|---|---|---|
| A | A1, A2, A3, A4, A5, A6, A7, A8 | Redrawn |
| A | A9 | **Repurposed:** Home at 200% text, viewer Mariakutty |
| A | **A10**, **A11** | New: Bibin's Home; Josekutty's family as Bibin sees it |
| B | B1 to B4 | Redrawn |
| B | **B5**, **B6** | New: "chinnu"; "ann mary jose" |
| C | C1 to C5 | Redrawn |
| D | D1 to D9 | Redrawn |
| D | **D10**, **D11** | New: date of birth saved; photo saved |
| E | E1, E2, E3 | Redrawn |
| E | **E4** | New: name added to the placeholder |
| F | **F1** | New: "Who is using the app?" |

30 kept (one repurposed) plus 8 new is 38.

### Fix slices

Each slice lists its goal, owner tag, files it owns, exact changes and acceptance checks. A slice edits only the files it owns. Two rules hold for every screen slice:

- Apply P1, P6, P7 and P14 to each owned screen, as well as the changes listed.
- Update the `screen:title` and `screen:caption` meta tags so no caption mentions a strip.

#### FS-01 Kit

- **Goal:** the kit holds every decided pattern and nothing of the strip.
- **Owner:** `UX-critical`
- **Files:** `design/wireframes/round2/kit.css`, `html/00-kit.html`
- **Changes**
  1. Delete the strip rules and classes listed under "Removed" in the class contract.
  2. Add the classes in the class contract. Add `.ico-home`.
  3. `.house`: rows, then `.house-more` as the last row with a top rule.
  4. Tap marker: one position, top right corner of the outline (P14).
  5. Kit sheet: replace sections 5 to 8 (strips) with: PersonCard with hint line; Home household card; viewer control and F1 row; trail (full and "2 more"); centre block with "Add photo"; search result with "Full name:" line, normal and matched; phrase suggestion rows; saved line; one-fact sheet, text variant ("What is her name?"); placeholder card without a link.
  6. Remove the "matched:" example.
- **Acceptance**
  - `grep -c "strip\|mini" kit.css html/00-kit.html` returns 0.
  - Every class in the contract has a rule and a kit-sheet example.
  - `python3 design/check_grayscale.py` passes.
  - No text under 16 except caps tags. Every new link has a 48 hit area.

#### FS-02 Home for Tony

- **Goal:** Home after the strip (J2) and the viewer shown (J3). Serves S1, S2, S12.
- **Owner:** `UX-critical`
- **Files:** `html/A1-home.html`, `html/A2-home-dads-side.html`
- **Changes**
  1. Top bar: "My family", then the viewer control "Tony" (P5).
  2. Ammachi's placeholder card: remove "Add her name" (P11).
  3. Each household card follows P3. Achachan's: Josekutty row, Lissy row, "See Achachan's family, 7 people". Ammayi's: Kunjumol, Thomachan, "See Ammayi's family, 6 people". Kochachan's: "3 people". Ammachan's: "2 people".
  4. Foot of Home: "Using the app as Tony. **Change**", then the sync line.
  5. A1 tap marker stays on Appachan. A2 tap marker moves to "See Achachan's family, 7 people". Caption: "One tap to Achachan's family. Two taps to Annu Chechi's sons."
- **Acceptance**
  - S1 shortest route is 2 taps: A2 "See Achachan's family", then Annu on A4.
  - S2: "You call him **Achachan**" and "Dad's eldest brother" are on the first card of Dad's side. No heading above it uses a kinship word.
  - Each count equals 1 + the cards on that person's view + the numbers in their hint lines. Check Achachan against A4: 1 + 3 + 3 = 7.
  - Each household card is at most 260dp high at default text.
  - No "See all (n)", no "Children" label, no card with a link inside.

#### FS-03 Other viewers

- **Goal:** a real Home for a married-in viewer and an elder (J4), and the "Who is using" sheet (J3). Serves S4, S3, S10.
- **Owner:** `UX-critical`
- **Files:** `html/A9-home-200.html` (new; delete `html/A9-achachan-family-200.html`), `html/A10-home-bibin.html` (new), `html/A11-josekutty-family-bibin.html` (new), `html/F1-who-is-using.html` (new)
- **Changes**
  1. **F1:** sheet over A1, per P5. Rows: Tony ("Using the app now"), Mini (Minimol Antony), Tinu, Mariakutty (as a past user of this phone), then "Someone else. Search for your name." Tap marker on Mariakutty.
  2. **A9:** `body.t200`. Viewer control "Mariakutty". Saved line "Now showing Mariakutty's family." Search button. "My household": Varkeychan, "You call him Varkeychan" (TQ2 covers the right word), "Your husband". "My children's families": cards per P3 for Mini ("Your daughter"; Joymon, "Your son-in-law", In memory; "See Mini's family, 4 people") and Sunny ("Your son"; "See Sunny's family, 2 people"). Render height about 1000.
  3. **A10:** viewer control "Bibin". "My household": Annu ("Your wife"), Kunjoottan ("Your elder son, age 8"), Chikku ("Your younger son, age 5"). "Annu's family": one P3 card: Josekutty ("Annu's father"), Lissy ("Annu's mother"), "See Josekutty's family, 7 people". "My own family (Puthenpurakkal)": dashed box "No one from your own family has been added." with "Add my family". Tap marker on the "See" row.
  4. **A11:** title "Josekutty's family". Trail "My family > Josekutty". Drawn scrolled to "His brothers and sisters", with the foot of the centre block showing. Cards: Joymon ("Annu's father's younger brother", In memory, hint "His family: wife, 2 children"), Kunjumol ("Annu's father's younger sister", with her hint), Kunjumon ("Annu's father's youngest brother", with his hint). "You call" lines use the fallback (P13).
- **Acceptance**
  - S4 can be walked: A10, one tap, A11, one scroll. Four names and how each relates to Annu are readable. No title, crumb or section header on A10 or A11 uses a word Bibin was not shown.
  - A10 never calls Bibin "married in".
  - A9 at 200%: no name cut, nothing sideways, the viewer control is whole, the first household card starts within two screen heights.
  - F1 has at most 7 choices, and no row says "You call".
  - Whoever holds the phone can read who the app thinks they are on Home without a tap.

#### FS-04 Deep path

- **Goal:** S1 in 3 taps with no scroll, in one card layout. Serves S1, S10, S9.
- **Owner:** `UX-critical`
- **Files:** `html/A3-appachan-family.html`, `html/A4-achachan-family.html`, `html/A5-annu-chechi-family.html`, `html/A6-kunjoottan-family.html`, `html/A8-how-you-got-here.html`
- **Changes**
  1. **A3:** "His children" is four full cards. Hints: Josekutty "His family: wife, 2 children"; Joymon "His family: wife, 2 children"; Kunjumol "Her family: husband, 2 children"; Kunjumon "His family: wife, 1 daughter". Placeholder wife card without a link.
  2. **A4:** drawn from the top, not scrolled. Remove `scroll-to`. Wife: Lissy. Children: Annu with "Her family: husband, 2 sons", then Appu with no hint. Title "A4 Achachan's family". Caption "Tap Annu Chechi (tap 3)".
  3. **A5:** trail "My family > 2 more > Annu Chechi". Sons as now. Caption "The answer: both sons, three taps, no scroll."
  4. **A6:** trail "My family > 3 more > Kunjoottan". Tap marker 6 moves to "3 more".
  5. **A8:** unchanged list. Backdrop matches the new A6.
  6. All: button "View or edit details"; "Add photo" under each avatar.
- **Acceptance**
  - S1: A1, A3, A4, A5 is 3 taps and no scroll. On A4 at 375 x 812, Annu's whole card and Appu's name and "You call" line are visible on arrival.
  - A5 shows both sons whole, above the tab bar.
  - S10: one tap on "My family" in the trail returns Home. No crumb is an icon without a word.
  - No hint line on a person whose spouse and children are all on the same view.
  - The centre block is under 40% of the screen height on each screen.

#### FS-05 Search

- **Goal:** results show why they matched (J5). Serves S6, S7, S2, S11.
- **Owner:** `UX-critical`
- **Files:** `html/B1-search-empty.html`, `html/B2-search-annu.html`, `html/B3-search-phrase.html`, `html/B4-search-no-results.html`, `html/B5-search-chinnu.html` (new), `html/B6-search-full-name.html` (new)
- **Changes**
  1. **B1:** hint per P8.
  2. **B2, B3:** add "Full name:" lines where known (Annu: Ann Mary Jose).
  3. **B5:** query "chinnu". "1 person matches chinnu." NAMES: Chinnu / You call her **Chinnu Chechi** / Your cousin. Ammayi's daughter / Full name: Riya Thomas. SIMILAR NAMES: Chikku / Annu Chechi's younger son, age 5 / Full name: Ethan Bibin; then Chikku / Kuttan's son, age 2.
  4. **B6:** query "ann mary jose". "1 person matches ann mary jose." FULL NAME: Annu / You call her **Annu Chechi** / Your cousin. Achachan's daughter / **Full name: Ann Mary Jose**. Tap marker on the row.
  5. **B4:** unchanged apart from the shared rules.
- **Acceptance**
  - S7: on B6 the typed name is on the result, in bold, with no tap.
  - S6: on B5 the first result leads with Chinnu and shows Riya Thomas.
  - The two Chikkus on B5 differ on line 3.
  - No result has more than four lines at default text.
  - "matched:" appears nowhere.

#### FS-06 Add flow

- **Goal:** each choice in the add flow says what it does. Serves S8.
- **Owner:** `UX-critical`
- **Files:** `html/D1-add-relationship-sheet.html`, `html/D2-add-form-filled.html`, `html/D3-duplicate-check.html`, `html/D4-name-missing.html`, `html/D5-saved-new-card.html`
- **Changes:** P10 in full. D5 uses `.note.saved`; its backdrop matches the new A5.
- **Acceptance**
  - S8: 3 screens, 1 typed field, no decision without a stated result.
  - On D3 exactly one button is filled, and each button names the person it acts on.
  - On D2 a son or daughter needs no answer about being alive.
  - D4's message is unchanged.

#### FS-07 Details and one-fact edit

- **Goal:** fix a fact in 3 taps and see it saved (J6). Serves S9.
- **Owner:** `UX-critical`
- **Files:** `html/A7-kunjoottan-details.html`, `html/D6-chikku-details.html`, `html/D7-edit-age-or-birth-sheet.html`, `html/D9-remove-confirmation.html`, `html/D10-date-saved.html` (new), `html/E2-appa-in-memory.html`
- **Changes**
  1. **A7, D6, E2:** row label "Name the family uses". Each EDIT and + ADD link gets a full hidden name. On D6 remove tap marker 7 on Photo (the photo route is now FS-08) and renumber the remaining markers in Flow D.
  2. **D7:** opens on Date of birth. Labels "Day", "Month (1 to 12)", "Year". Under the fields, an echo line: "14 August 2021". Hint unchanged.
  3. **D10:** Chikku's Details after Save. Saved line "Saved. Chikku's birthday is 14 August 2021." Row "Age or birthday": "5 years old. Born 14 August 2021".
  4. **D9:** P14.
  5. **P13 row** is shown on the kit sheet only; no Details screen in this set has an anchored line.
- **Acceptance**
  - S9 from Chikku's view: "View or edit details", EDIT, Save is 3 taps plus typing. Tony never sees a full form.
  - D10 shows the new value in the row and in the saved line.
  - A swapped day and month is visible before Save, because the echo line names the month.

#### FS-08 Photo and placeholder endings

- **Goal:** a photo in 3 steps and a name on the placeholder, each with a drawn ending (J6). Serves S5, S12.
- **Owner:** `UX-critical`
- **Files:** `html/D8-photo-sheet.html`, `html/D11-photo-saved.html` (new), `html/E1-ammachi-placeholder.html`, `html/E4-name-added.html` (new)
- **Changes**
  1. **D8:** now "Photo of Joymon", over Joymon's family view. Opened from "Add photo" under his avatar. Rows as drawn.
  2. **D11:** Joymon's family view (title "Appa's family"). Avatar uses `.avatar.has-photo`. Saved line "Photo added to Joymon." No "Add photo" link.
  3. **E1:** "Her children" as four full cards with hints, as on A3. Button "Add her name" stays the only filled button.
  4. **E4:** Ammachi's view after Save. Name "Rosamma" (sample). Solid avatar "R". Saved line "Saved. Her name is Rosamma." The button is now "View or edit details".
- **Acceptance**
  - S5: Joymon's card, "Add photo", "Take photo" is 3 steps and no typing. The control is visible and has words.
  - S12: one tap from Home or from A3 reaches "Add her name". The card has one target.
  - D11 and E4 each show the changed thing and a saved line.

#### FS-09 Married-in views

- **Goal:** the married-in views in one card layout, with an honest trail. Serves S11.
- **Owner:** `UX-critical`
- **Files:** `html/C1-valiyamma-family.html`, `html/C2-valiyamma-birth-family.html`, `html/C3-shaju-family.html`, `html/C4-amma-family.html`, `html/C5-bibin-chettan-family.html`
- **Changes**
  1. **C1, C2:** trail "My family > Valiyamma". Children: Annu with "Her family: husband, 2 sons", Appu. Lower C1's render height to fit.
  2. **C3:** trail "My family > Valiyamma > Shaju". Add the tag "From the Chiramel family" to his centre block.
  3. **C4:** Sunny as a full card with "His family: 1 son". Tony's card unchanged.
  4. **C5:** trail "My family > 3 more > Bibin Chettan". Empty-box button "Add his birth family".
- **Acceptance**
  - S11: from Valiyamma, Show then Shaju is 2 taps. On C1 the birth-family row needs at most one scroll.
  - The Chiramel family is named on C1, C2 and C3, and never mixed with Kokkad.
  - No screen in the set contains a strip.

#### FS-10 Dates

- **Goal:** the next date is the first thing read. Serves S3.
- **Owner:** `mechanical`
- **Files:** `html/E3-dates.html`
- **Changes:** P12 exactly. Top bar: "Birthdays and Ormma days", viewer control "Tony". Header "Next, in 5 weeks", then "12 January / Ormma: **Joymon** (Appa) / Your father, In memory". Then MARCH, MAY, AUGUST as drawn. Delete the DECEMBER header and the dashed box.
- **Acceptance**
  - S3: one tap from Home. The first row under the intro line is 12 January.
  - Rendered with `body.t200`, the date and "Joymon" are on the first screen.

#### FS-11 Spec update

- **Goal:** the contract matches the decided design.
- **Owner:** `mechanical`
- **Files:** `_bmad-output/planning-artifacts/ux-design-specification.md`
- **Changes:** as listed in [Spec and decision-record updates](#spec-and-decision-record-updates).
- **Acceptance**
  - The words "strip", "mini card" and "look-ahead" appear only in a "superseded" note.
  - Section 7 lists 38 screens with the IDs in the inventory above.
  - The three stale places named in the design review are corrected.

#### FS-12 Decision record and evidence docs

- **Goal:** the decisions are superseded on the record, and the test plan matches.
- **Owner:** `mechanical`
- **Files:** `_bmad-output/planning-artifacts/decision-record-round2-usability.md` (new), `kickoff-meeting.md`, `usability-scenarios.md`, `design-review-round2.md`
- **Changes**
  1. New record with the superseding text below. The kickoff says a changed decision gets a new record.
  2. `kickoff-meeting.md`: a status line under each of D1, D3 to D7, D10, D12, D13 and the two rulings, pointing to the new record. Wireframe inventory: 38. "Confirmation": R13 replaced by T1 to T4.
  3. `usability-scenarios.md`: screen lists use the new IDs (S4: A10, A11; S5: D8, D11; S6: B5; S7: B6; S9: D10; S12: E4; S10: A9).
  4. `design-review-round2.md`: set M16 to M21 to their outcomes from the gap-to-fix map.
- **Acceptance:** no accepted document describes the strip as current. Each superseded decision links to its replacement.

#### FS-13 Generator scripts

- **Goal:** nobody re-runs a stale generator over the fixed HTML.
- **Owner:** `mechanical`
- **Files:** `design/wireframes/round2/gen/*.py`
- **Changes:** add a first-line guard to each script that exits with "Stale since 6 Dec 2026. The HTML files are the source. Do not run." No other edit.
- **Acceptance:** running any script changes no file.

#### FS-14 Render and checks

- **Goal:** the board shows the fixed set, and the mechanical checks pass. Runs after FS-01 to FS-10.
- **Owner:** `mechanical`
- **Files:** `design/wireframes/round2/png/**`
- **Changes:** run `node design/render.js`. Delete the PNGs of `A9-achachan-family-200`. Render E3 once with `body.t200` to a scratch file for the FS-10 check; do not add it to the board.
- **Acceptance**
  - 38 screens and the kit sheet are rendered.
  - `python3 design/check_grayscale.py` passes.
  - `grep -rl "strip\|mini" html/` returns nothing.
  - No caption mentions a strip. Whatever a caption points to is visible in that render.
  - Any class used in a screen but missing from `kit.css` is reported, not patched.

#### FS-15 Re-walk

- **Goal:** prove the expected scenario results. Runs after FS-14.
- **Owner:** `UX-critical`
- **Files:** `_bmad-output/planning-artifacts/usability-walkthrough-round3.md` (new)
- **Changes:** walk S1 to S12 on the new PNGs by the method in usability-scenarios.md.
- **Acceptance:** 0 fail. Any scenario below the "Expected after" column of this audit is reported with its screen.

### File ownership and run order

No file has two owners.

| Wave | Slice | Owner | Files |
|---|---|---|---|
| 1 | FS-01 Kit | UX-critical | `kit.css`, `00-kit.html` |
| 1 | FS-02 Home for Tony | UX-critical | A1, A2 |
| 1 | FS-03 Other viewers | UX-critical | A9 (new file, old one deleted), A10, A11, F1 |
| 1 | FS-04 Deep path | UX-critical | A3, A4, A5, A6, A8 |
| 1 | FS-05 Search | UX-critical | B1 to B6 |
| 1 | FS-06 Add flow | UX-critical | D1 to D5 |
| 1 | FS-07 Details and edit | UX-critical | A7, D6, D7, D9, D10, E2 |
| 1 | FS-08 Photo and placeholder | UX-critical | D8, D11, E1, E4 |
| 1 | FS-09 Married-in views | UX-critical | C1 to C5 |
| 1 | FS-10 Dates | mechanical | E3 |
| 1 | FS-11 Spec | mechanical | `ux-design-specification.md` |
| 1 | FS-12 Decision record | mechanical | new decision record, `kickoff-meeting.md`, `usability-scenarios.md`, `design-review-round2.md` |
| 1 | FS-13 Generator | mechanical | `gen/*.py` |
| 2 | FS-14 Render and checks | mechanical | `png/**` |
| 3 | FS-15 Re-walk | UX-critical | new walkthrough file |

```mermaid
flowchart LR
  subgraph W1[Wave 1, in parallel]
    FS01[FS-01 Kit]
    SCR[FS-02 to FS-10 Screens]
    DOC[FS-11 to FS-13 Docs and scripts]
  end
  W1 --> FS14[FS-14 Render and checks] --> FS15[FS-15 Re-walk]
```
*Run order. Wave 1 slices share no file.*

- Wave 1 runs in parallel because the class contract is fixed. If only some slices can start at once, start FS-01 first.
- Screen slices do not write to `png/`. They preview by opening the HTML.
- Backdrops: a sheet drawn over another screen copies that screen's markup. D1 and D5 copy A5 as specified in FS-04; F1 copies A1 as specified in FS-02. Each slice builds its backdrop from this audit, not from the other slice's file.

### Spec and decision-record updates

**Decisions in `kickoff-meeting.md` (FS-12)**

| Decision | Action | Replacement text |
|---|---|---|
| D3 look-ahead | Superseded | "A view shows only its own people. A card for a person with a spouse or children who are not on the view carries one plain line, such as 'Her family: husband, 2 sons'. The whole card is one target." |
| D4 horizontal scroll in one component | Superseded | "Nothing in the product scrolls sideways." |
| D5 strip rules | Superseded | Deleted. Replaced by the hint-line rules (P2). |
| D1 tap always re-centres | Amended | Add: "On the centre block, a tap on the avatar or name opens Details. The button reads 'View or edit details'." |
| D6 Home order | Amended | "Home sections follow one rule for any viewer (P4). A household card is the blood relative, the spouse, and a row 'See Achachan's family, 7 people'. The viewer's avatar and name sit top right and open 'Who is using the app?'." |
| D7 trail | Amended | "The first crumb is 'My family' with a house icon and goes Home. A long trail collapses to 'My family > 2 more > current'. The trail is real history." |
| D8 no sticky bar | Stands | Test wording becomes T2. |
| D10 married in | Amended | Replace "It never appears on Home" with: "A married-in viewer's Home shows the spouse's family second and their own birth family last (P4)." |
| D12 add | Amended | Entry (c) becomes: "the 'Add her name' button on a placeholder's own view". Add: "The duplicate check runs when the user leaves the name field, and each button names its result." |
| D13 edit only in Details | Amended | Add: "One shortcut: 'Add photo' under an empty avatar on the centre block. Every save ends with a saved line that stays." |
| Ruling, legal name | Amended | "Every search result shows 'Full name: ...' when one is recorded. It is bold, under the header FULL NAME, when it is what matched." |
| Ruling, Mary vs Sally on the strip | Closed | "Closed by Tony, 6 Dec 2026: the strip is removed." |
| Consequences | Amended | "The deep path is 3 taps with no scroll" replaces "The deep path is 2 taps". Delete "The strip needs a reflow mode." |
| Winston R5 | Note | The look-ahead query is no longer needed. The hint line needs spouse and child counts only. |
| Inventory | Amended | 38 screens, as in this audit. |
| R13 | Replaced | T1 to T4 below. R14 stands. |

**Elder-test checks that replace R13**

| ID | Check | Pass |
|---|---|---|
| T1 | Shown A4, asked for Annu Chechi's sons: do they tap Annu's card unaided? | 4 of 5 |
| T2 | Three people deep: do they get Home with one tap, unaided? (was "D8") | 4 of 5, else the bar returns |
| T3 | Handed a phone set to someone else: do they notice, and change it to themselves? | 4 of 5 |
| T4 | Asked to add a baby to a family: do they find the Add button unaided? | 4 of 5, else revisit U11 |

**Sections in `ux-design-specification.md` (FS-11)**

| Section | Action |
|---|---|
| Contents, item 2 | "strip" becomes "hint line" |
| 2.1 | Add the viewer control and the F flow |
| 2.2 PersonCard | Add the hint-line row (P2). Delete the placeholder-link exception (P11). "Four lines at most" stays true |
| 2.2 FocusCard | Item 7: "View or edit details". Add the avatar and name tap, "Add photo", shrink on scroll (P7) |
| 2.2 Details | Header is name, "You call", relationship and In memory only (M16). Dates card: one "Age or birthday" row. Add the "Annu calls him" row (P13). Row label "Name the family uses" |
| 2.3 Navigation | Replace the Breadcrumb, Overflow and Home rows with P6. Delete the look-ahead paragraph. Tap rule: delete "or a strip" |
| 2.4 Grouping | Replace the Home table with P4 and the household card with P3, including the count rule. Re-centred view items 3 and 5: "a full PersonCard, with a hint line when P2 applies". Thresholds: delete "strip 6". Add: hide Further family when empty |
| 2.5 HouseholdStrip rules | Replace the whole section with "2.5 Family hint line", the P2 rules. Keep one line: "Never horizontal: everything." |
| 2.6 Married-in | Replace the Home bullet per D10 above. Add P13 |
| 3.1 Deep traversal | Rewrite: A1 tap Appachan; A3 tap Achachan; A4 tap Annu Chechi, whose card says "Her family: husband, 2 sons"; A5 shows both sons. "The answer, after 3 taps and no scroll." Shortcut: A2 "See Achachan's family", then Annu: 2 taps |
| 3.2 Search | Title bar with Back. Step 4 becomes the P8 rule. Add phrase suggestions |
| 3.3 Add | Entry (c), duplicate copy and form labels per P10, P11 |
| 3.4 Edit | Add the photo shortcut, the Date of birth default with echo line, and the saved line (P9) |
| 4 States | "200% text": delete "Strips reflow". "Placeholder person": no link on the card. Add rows: viewer changed; first open (last saved Home, no loading); after remove |
| 5.1 Tokens | `--fs-tag`: caps tags only; sentence tags use `--fs-sec` |
| 5.3 Components | Replace with the class contract. Delete the HouseholdStrip row |
| 6.1 Copy | "See all (7)" becomes "See Achachan's family, 7 people". Add "View or edit details", "Name the family uses" |
| 6.2 Checklist | "Horizontal scroll only in a HouseholdStrip" becomes "Nothing scrolls sideways". Delete "Strips are lists with a count". "Nothing essential only in a top corner": note the second door for the viewer control |
| 7 Per-screen spec | Rewrite A2, A3, A4, A9, B1, C1, C2, C4, D3, D6, D7, D8, E1, E3. Add A10, A11, B5, B6, D10, D11, E4, F1 |
| 8 System impact | Delete "New pattern: the HouseholdStrip". Deferred: first run now reuses F1's list as a full screen |
| 9 Open questions | Delete Q3. Q5 becomes T2. Add TQ1 to TQ6 |

## Open questions for Tony

| # | Question | Recommendation | Blocks | Revisit |
|---|---|---|---|---|
| TQ1 | **Malayalam script (U14, J7).** Mariakutty reads Malayalam. The app is in English letters only. In v1 or later? | A middle step in v1: a per-phone setting, "Show family words in Malayalam". It covers the "You call" word, the three tab labels and the Home section headings. Full translation later. This helps most where reading cost is highest, at a small build cost. | Nothing in this round. No screens until you rule | Before the elder test |
| TQ2 | **What does a married-in person call the spouse's relatives?** For example what Bibin calls Annu's father and her uncles, or what Mariakutty calls her husband. | Default to what the spouse calls them, for the spouse's elders. A family elder signs off the list. Until then A9, A10 and A11 show the called name. | The "You call" words on A9, A10, A11. Not the layouts | With the term table (kickoff Q5) |
| TQ3 | **Switching "who is using the app" on a shared phone:** is it only a change of view, or also a change of who is recorded as making edits? Does it need a PIN? | View only, no PIN, in v1. Edits are recorded against the account signed in on the phone, and the history notes "while viewing as Mariakutty". | F1 copy. Admin history | With kickoff Q2 and Q3 |
| TQ4 | **Home counts.** "See Achachan's family, 7 people" counts the whole branch. Is that the number you want to see? | Keep the branch count. The hint lines let people check it on the next screen. | Nothing | After FS-15 |
| TQ5 | **The hint line** ("Her family: husband, 2 sons"). It is one extra line on about one card in three. Keep it? | Keep. Without it Annu's and Appu's cards look the same on A4. Elder-test check T1 confirms it. | Nothing. Removing it later is a one-line change | After the elder test |
| TQ6 | **Add button stays at the end of a view (U11).** A fixed Add bar would cost space on the screen that answers the wedding question. Accept this until the elder test? | Accept. Check T4 decides. | Nothing | After the elder test |

## Assumptions

- **Ammachan's family is 2 people** (Sunny and Unni), as drawn on A1 and C4. Affects FS-02 and FS-03.
- **Kuttan's wife exists and is unnamed**, which makes Ammayi's family 6, as the design review fixed it. Affects FS-02.
- **"Rosamma" is a sample name** for Ammachi on E4. Tony supplies the real one in the data, not in the wireframes. Affects FS-08.
- **Mariakutty has used the shared phone before**, so she is listed on F1. A first-time user goes through "Someone else". Affects FS-03.
- **"In 5 weeks"** is 6 December to 12 January, 37 days, rounded down. Affects FS-10.
- **The expected scores and scenario results are forecasts.** FS-15 confirms or corrects them.
- **Card heights on A4** are estimated from A5's measurements. The FS-04 acceptance check is the proof.
- **Called names for Tony's aunt and uncle** (Kunjumol, Kunjumon) are read from the A3 source. Affects FS-02, FS-03, FS-04.
