---
title: "Decision record: remove the household strip and apply the Round 2 usability fixes"
template: decision-record
version: 1.4.0
category: decisions
description: "Supersedes kickoff decisions D3, D4 and D5 and amends D1, D6, D7, D10, D12, D13 and two rulings."
status: accepted
created: "2026-12-06"
updated: "2026-12-06"
---

# Decision record: remove the household strip and apply the Round 2 usability fixes

## Status
Accepted on 6 Dec 2026. Tony (product owner) decided to remove the strip. John (PM) set the rulings J1 to J8. Sally (UX) decided the patterns P1 to P14.

This record supersedes decisions D3, D4 and D5 in `kickoff-meeting.md`. It amends D1, D6, D7, D10, D12 and D13, and two rulings. D8 stands. Each superseded decision keeps its text in the kickoff record, with a pointer here.

## Context
- Tony ruled that the horizontal household strip adds cognitive overload. He said people can tap through to a person to see the family. He said usability is extremely important.
- The usability walkthrough (`usability-walkthrough-round2.md`) found 22 gaps, U1 to U22, in 12 scenarios. Two scenarios failed: S4 and S7. Two gaps were critical: U1 (no Home for a married-in viewer) and U2 (no sign of whose phone it is).
- Removing the strip alone leaves two holes. A card gives no hint of the family behind it (U3). Home counts name people nobody can see (U6).
- The full plan is in `ux-audit-round2.md`. The design contract is `ux-design-specification.md`.

## Decision drivers
1. Tony's ruling: one card layout, nothing sideways.
2. The wedding question (S1) in the fewest taps, with no scroll.
3. An elder on a shared phone must never see another person's labels.
4. Every edit ends with proof that it saved.
5. Keep the change inside patterns the set already contains.

## Options considered
| Option | For | Against |
|---|---|---|
| Keep the strip, fix its layout | No redesign | Ignores Tony's ruling |
| Remove the strip, change nothing else | Smallest change | S1 loses its 2-tap answer. Cards give no scent for the next tap. Home counts name hidden people |
| Remove the strip, add one hint line per card | Same card everywhere. Scent for the next tap. Costs one line on about one card in three | One extra line on some cards |
| Remove the strip, add a chevron on every card | Simple to draw | Every card is tappable, so a chevron says nothing |

## Decision
We will remove the HouseholdStrip, the mini card and the one-level look-ahead everywhere, show every person as a full card, and add one plain hint line on cards that have a family behind them.

The same decision applies these changes.

| Earlier decision | Action | New text |
|---|---|---|
| D3 look-ahead | Superseded | A view shows only its own people. A card for a person with a spouse or children who are not on the view carries one plain line, such as "Her family: husband, 2 sons". The whole card is one target. |
| D4 horizontal scroll in one component | Superseded | Nothing in the product scrolls sideways. |
| D5 strip rules | Superseded | Deleted. The hint-line rules replace it (pattern P2). |
| D1 tap always re-centres | Amended | On the centre block, a tap on the avatar or name opens Details. The button reads "View or edit details". |
| D6 Home order | Amended | Home sections follow one rule for any viewer (P4). A household card is the blood relative, the spouse, and a row "See Achachan's family, 7 people". The viewer's avatar and name sit top right and open "Who is using the app?". |
| D7 trail | Amended | The first crumb is "My family" with a house icon and goes Home. A long trail collapses to "My family > 2 more > current". The trail is real history. |
| D8 no sticky bar | Stands | The test wording becomes T2. |
| D10 married in | Amended | A married-in viewer's Home shows the spouse's family second and their own birth family last (P4). |
| D12 add | Amended | Entry (c) is the "Add her name" button on a placeholder's own view. The duplicate check runs when the user leaves the name field, and each button names its result. |
| D13 edit only in Details | Amended | One shortcut: "Add photo" under an empty avatar on the centre block. Every save ends with a saved line that stays. |
| Ruling, legal name | Amended | Every search result shows "Full name: ..." when one is recorded. It is bold, under the header FULL NAME, when it is what matched. |
| Ruling, Mary vs Sally on the strip | Closed | Closed by Tony, 6 Dec 2026: the strip is removed. |
| Consequences | Amended | The deep path is 3 taps with no scroll. The strip reflow mode is no longer needed. |
| Winston R5 | Note | The look-ahead query is no longer needed. The hint line needs spouse and child counts only. |
| Wireframe inventory | Amended | 38 screens. |
| R13 | Replaced | Elder-test checks T1 to T4. R14 stands. |

## Consequences
- **Easier:** one card layout. The S1 answer shows on A5 after 3 taps with no scroll. The count on Home can be checked on the next screen. The build drops one component and its reflow mode.
- **Harder:** the deep path is one tap longer on the board (A1, A3, A4, A5). The hint line needs a rule that is correct for every person. Eight screens are new.
- **Costs:** a married-in viewer needs a real Home (A10, A11). A shared phone needs a "Who is using the app?" sheet (F1). Three edits need drawn endings (D10, D11, E4).
- **Deferred, not fixed:** the Add button stays last on a view (U11). Malayalam script waits for Tony (U14, TQ1).
- **Follow-up:** Tony answers TQ1 to TQ6. The generator scripts in `design/wireframes/round2/gen/` are stale and must not run.

## Confirmation
First elder usability test, five people over 65. Pass is 4 of 5 unaided for each check.

| ID | Check | If it fails |
|---|---|---|
| T1 | Shown A4, asked for Annu Chechi's sons: do they tap Annu's card unaided? | Revisit the hint line (TQ5) |
| T2 | Three people deep: do they get Home with one tap, unaided? | The sticky bar returns (D8) |
| T3 | Handed a phone set to someone else: do they notice and change it to themselves? | Rework the viewer control |
| T4 | Asked to add a baby to a family: do they find the Add button unaided? | Revisit U11 |

R14 stands: do they understand that the list re-centred?

## Links
- Supersedes in part: `kickoff-meeting.md` (D3, D4, D5, and amendments to D1, D6, D7, D10, D12, D13)
- Plan: `ux-audit-round2.md`
- Contract: `ux-design-specification.md`
- Evidence: `usability-walkthrough-round2.md`, `usability-scenarios.md`, `design-review-round2.md`
