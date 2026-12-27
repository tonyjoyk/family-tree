---
title: 'Veedu beta: add slots on the person page, thread lines on the family page, sibling-link fix'
type: feature
ticket: ''
created: '2026-12-27'
status: built
baseline_revision: '52af747763dbda04d62a0c67edd097c6d0cfb0e2'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [self-quick]
review_loop_iteration: 0
context:
  - design/wireframes/relations/CONCEPTS.md
  - design/wireframes/relations/README.md
  - design/veedu/RULES.md
  - design/veedu/DESIGN.md
  - _bmad-output/backlog.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Linking an existing person as a brother or sister can overwrite their real parents. On the person page the only way to add is one "Add a relative" row and a sheet, so the relation is a question. On the family page generation bands and a "By seniority / By age" switch do not show who is whose child.

**Approach:** Tony approved (27 Dec 2026) the wireframe recommendation in `design/wireframes/relations/CONCEPTS.md`: Concept 1 "slots in place" on the person page, Concept 4 "thread lines" on the family page only, replacing the sort switch with one fixed order. First, its own commit: the sibling-link fix. Success signal: on Joy's page "Add Joy's wife" sits under WIFE and opens "Joy's wife"; the Kokkad page shows Mathew with a grey line down to his children and no switch; linking Jojy (with a real father) as Joy's brother when Joy's father is someone else is refused with a status line.

## Boundaries & Constraints

**Always:** a real father or mother is never replaced, on the client or the server; one fixed order (eldest generation at the top, eldest first under each parent and in each generation, no age last); lines are decorative (hidden from screen readers) and every row says the relation in words; 48px targets; reading order matches the screen; no sideways scroll at 320px or at 200% text; only tokens already in the theme; sample names only (public repo).

**Never:** thread lines on the person page (waits for an elders test); Concept 2 or 3; deploy, call production, change Vercel; read `/home/user/veedu-family-data`; change the family page's black "Add someone to this family" (open question in RULES 1.1); add a "Show more" row or line add rows on the family page.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| S1 | Link existing sibling, anchor has parents, target none | Joy (Mathew), Jojy (none) | Jojy gets Mathew (and mother) | — |
| S2 | Link existing sibling, anchor none, target has real father | Joy (none), Jojy (Ouseph) | Joy gets Ouseph; no "Name not added" made | — |
| S3 | Different real fathers | Joy (Mathew), Jojy (Ouseph) | nothing changes | status line "Jojy was not linked: Jojy's father is already in the tree, and is not Joy's father." |
| S4 | Placeholder vs real | Joy ("Name not added"), Jojy (Ouseph) | Ouseph replaces the placeholder for every child of it | — |
| S5 | Two placeholders | Joy (ph1), Jojy (ph2) | one placeholder left, both children on it | — |
| S6 | Neither has parents | Joy, Jojy | one "Name not added" father shared | — |
| S7 | Target is the anchor's parent or child | Mathew as Joy's brother | refused | status line says so |
| S8 | Server gets a parent change over a real parent | putPerson fatherId X while fatherId is a real person | rejected, reason "fatherId: would replace a real father or mother" | client names it in the status line |
| F1 | Family page order | grandfather, sons (one no age), grandson | grandfather top; sons eldest first, no age last; grandson under his father | — |
| F2 | Married-in wife | Mini, Joy's wife | under Joy with the teal thread, children on Joy's line | — |
| F3 | Brothers via a "Name not added" father | Joy, Jojy share placeholder | a "Name not added" row heads their line, "Father of Jojy and Joy" | not counted |
| F4 | Not linked yet | household outside the main group | own thread under NOT LINKED YET | — |
| F5 | 150% text and up | any | no indent, no lines, same order, dividers | — |
| P1 | Person page, no relatives | Joy alone | RELATIVES: one likely slot row + "Add a relative" | — |
| P2 | Person page with relatives | Joy with Tina | PARENTS, WIFE, CHILDREN, BROTHERS AND SISTERS, each with its add row when open | — |

</frozen-after-approval>

## Code Map

- `app/src/beta/model/edits.ts` -- `linkRelative` brother/sister case (bug), `slotOpen`, `setParent` (replaces a placeholder for all its children, links father and mother), `linkWouldReplaceParent` (UI pre-check), `relationsFor`.
- `app/api/_lib/applyEdits.ts` -- server merge; add rule 9: refuse a parent change over a real (not placeholder) parent. `app/src/remote/RemoteTreeStore.ts` `rejectedMessage` -- name it. Mock server reuses the real merge.
- `app/src/beta/screens/PersonFormScreen.tsx` -- `sameAs` refusal message; generic `child`/`parent` forms (add `sibling`); `defaultFamilyFor`.
- `app/src/beta/model/familyPage.ts` -- `pagePeople` (who is on the page, under rows, Children rows); replace `seniorityView`/`ageView` with one `threadView`; `generationsFor` keeps the main group / not linked split.
- `app/src/beta/screens/FamilyScreen.tsx` -- drop `useSort`/`Segmented`; render thread rows with indent and line segments.
- `app/src/beta/ui/kit.tsx` -- `PersonRow` gets `indent`; `Segmented` removed (only the switch used it).
- `app/src/beta/screens/PersonScreen.tsx` -- groups with slot add rows; empty page rows.
- `app/src/beta/model/labels.ts` -- `familyCardLine` byAge param goes; slot row words.
- Tests: `app/src/beta/model/__tests__/{model,married-in}.test.ts`, `app/api/__tests__/applyEdits.test.ts`, `app/src/remote/__tests__/store.test.ts`, `app/e2e/03-seniority.test.js`, `09-a11y-phones`, `11-married-in`, `02-people`; scripts `beta-screenshots.js`, `record-flows.js` flow 06.
- Docs: `design/veedu/RULES.md`, `DESIGN.md`, `_bmad-output/planning-artifacts/{beta-shared-tree,beta-married-in-flow,ux-design-specification}.md`, backlog.

## Tasks & Acceptance

**Execution:**
- [x] `edits.ts`, `applyEdits.ts`, `RemoteTreeStore.ts`, `PersonFormScreen.tsx` + tests -- sibling-link fix (own commit).
- [x] `familyPage.ts`, `FamilyScreen.tsx`, `kit.tsx`, `labels.ts` -- thread view, fixed order, switch removed.
- [x] `PersonScreen.tsx`, `PersonFormScreen.tsx`, `edits.ts`/`labels.ts` -- slot rows, generic brother-or-sister form.
- [x] RULES.md, DESIGN.md, planning artifacts, backlog -- rule numbers for slots, lines, removed switch.
- [x] vitest, e2e (03 rewritten, others updated), record-flows 06.
- [x] Screenshots refreshed and checked, including the family page at 200% text and 320px.

**Acceptance Criteria:**
- WHEN a family page is shown, the system shall show no sort switch and one fixed eldest-first order.
- WHEN text is 150% or larger, the family page shall show no lines or indent and keep the order.
- WHEN a person page has relatives, each open place shall show its add row as the last row of its group.
- WHEN a server batch would replace a real parent, the server shall reject that field and the client shall say so.

## Implementation Notes

- Built in one session with no subagents available, so step 3 ran in place and the step 4 Quick lens ran as a self-review by inspection (`self-quick`), not a context-free reviewer. An independent review is still worth doing.
- **Sibling link:** `linkSibling` / `siblingLinkProblem` in `app/src/beta/model/edits.ts`; the form checks first and says why in the status line ("Jojy was not linked: Jojy's father is already in the tree, and is not Joy's father."). Server rule 9 in `app/api/_lib/applyEdits.ts` refuses a `fatherId`/`motherId` that would replace a real parent; the client turns the rejection into "Couldn't change Jojy's father: Jojy's father is already in the tree."
- **200% text:** at 150% text and larger the family page drops steps and lines (one list, same order, dividers), because a 32px step plus a 48px avatar leaves too little room for names at 320px. Under 360px wide the step is 24 and the line sits 16 in, still 8 left of the child's avatar. Checked in e2e 03 and in the screenshot script at 320px.
- **Person page:** a placeholder parent is drawn as its open place ("Add Joy's father", "Name not added yet. Also the father of Jojy."), which replaces the old "Father · Name not added" row and its "Add his name" link. The add form for a generic slot asks Man or Woman and sets the family from it.
- **Not built:** add rows and "Show more" rows on the family page; the form sentence ("Tony will be Joy's son"); the family page's black button (open question in RULES.md 1.1). Pre-existing: at 200% text the teal couple thread stub floats beside the avatar.
- **Tests:** vitest 535 pass; tsc clean; local e2e 111/111 pass (BUG-6 passes locally); `beta-screenshots.js` "All checks passed"; `record-flows.js --only 06,09` ok against the local server.

## Plan Change Log

## Review Triage Log

| # | Finding (self-review) | Verdict | Route / evidence |
|---|---|---|---|
| 1 | `openRelative` (e2e helper) checked for "Add a relative" before the person page had rendered, so on a page with no relatives it fell through to the slot path and timed out (seen in the full e2e run). | medium | patch: wait for any of the person's add rows first; `02-people` 17/17 pass. |
| 2 | Screenshot flow added "Jojy" from the family page; the duplicate panel matched Joy (one letter different) and Save did not add. | low | patch: the slots shots use Kuttan. |
| 3 | `linkSibling` could leave a half-applied batch if `setParent` refused midway. | false | `siblingProblemOf` refuses every case where `setParent` would refuse (real parent in either slot differs, ancestor, descendant) before any write. |
| 4 | Thread lines might be read by screen readers. | false | Lines are drawn inside `aria-hidden` views; e2e 03 and the screenshot script assert every line has an `aria-hidden` ancestor. |

## Design Notes

- **Sibling link:** for each parent slot, the shared parent is the real one of the two (refuse if both real and different), else either placeholder; set it on both with `setParent` so a placeholder is replaced for all its children. Neither has a parent: one "Name not added" father as today. Refused when the target is the anchor's own parent or child.
- **Thread view:** heads (born in, a lone mother or father, linked by join) hang under the page parent they have (father first, a married-in parent maps to the head they sit under); a "Name not added" parent with 2+ page children heads their line. Roots: generation, then elder. Cycles fall back to roots. Depth: up to three steps in; deeper children go in the head's "Children" row (5.3). Indent 32 (24 under 360px wide); line x = parent avatar centre (or 16 in at 24).
- **Person page empty:** one likely slot (adult or no age: wife/husband; under 18: father or mother) plus "Add a relative". Why: one place already named saves a step for the commonest next add, without four empty groups.

## Verification

**Commands:**
- `cd app && npx vitest run` -- all pass
- `cd app && npx tsc --noEmit` -- clean
- `cd app && BASE_URL=http://127.0.0.1:8798 npm run test:e2e` -- all pass except BUG-6 (live only)
- `cd app && node scripts/beta-screenshots.js` -- "All checks passed"
