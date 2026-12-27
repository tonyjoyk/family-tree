---
title: 'Veedu beta: people who married in (approved flow)'
type: feature
ticket: ''
created: '2026-12-27'
status: done
baseline_revision: '03b3925'
route: full
route_source: auto
risk: high
review: thorough
review_source: auto
lenses_ran: [self-review: blind, edge-case, verification-gap, intent]
review_loop_iteration: 0
context:
  - _bmad-output/planning-artifacts/beta-married-in-flow.md
  - design/wireframes/beta-married-in/README.md
  - design/veedu/RULES.md
  - design/veedu/DESIGN.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A person added from a family page whose birth family is another family (Tony's mom Mini, born Chempakamattom, added from the empty Kokkad page) vanishes from that page. Mothers with no husband link and children of daughters who married out are also missing.

**Approach:** One optional field `joinedFamilyId` on Person, four placement rules on the family page and card count, a "Children" row under a born-in parent, the S4b question and S4c picker after Save, the S5 keep sheet, the not-linked panel on the person page, and the approved Remove/Discard sheet fix. Approved by Tony through wireframes 02 to 12 (`design/wireframes/beta-married-in/`). Success signal: Tony's case (empty Kokkad, add Mini of Chempakamattom, "wife", add Joy) ends with Kokkad showing Joy and Mini and the home card saying 2 people.

## Boundaries & Constraints

**Always:** old data without the field works with no migration; `null` clears the field like every other; birth family never changes because of placement; every screen passes `design/veedu/RULES.md`; "No family yet" is the wording for an unknown birth family; at most one black button per screen.

**Never:** deploy or call production; change the duplicate panel buttons, the status line clearing, or the family-link tap size (list them as open deviations instead); add a form field for `joinedFamilyId`; count Children-row names in a family total.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| P1 | Born in | familyId = F | on F's page, counted | — |
| P2 | Husband or wife | spouse born in F | under the partner, "Joy's wife · from the X family", counted | — |
| P3 | Mother of a child born here, no partner link | motherId of a child born in F | own row one generation above, "Tony's mother · from the X family", counted | — |
| P4 | Joined, not linked | joinedFamilyId = F, rules 1–3 false | under "Not linked yet", "from the X family" / "No family yet", counted | joinedFamilyId of a missing family is ignored |
| P5 | Children row | born-in parent with children of another existing birth family | one row "Children: A, B" / "X family" under the couple, not counted, hidden By age | — |
| S1 | Server field | putPerson joinedFamilyId = id / null / bad | stored / cleared / rejected | unknown family cleared and reported like familyId |
| E1 | Link from S4b/S4c | link made | joinedFamilyId cleared | — |
| E2 | Remove partner | removal leaves someone with no tie to F | joinedFamilyId set to F, warning names it | — |

</frozen-after-approval>

## Code Map

- `app/api/_lib/validate.ts` `PERSON_FIELDS` -- add `joinedFamilyId: 'id|null'`. `app/api/_lib/types.ts` Person -- optional field. `app/api/_lib/applyEdits.ts` -- pending family check like `familyId`; `deleteFamily` clears the field on people.
- `app/src/beta/model/types.ts` -- `joinedFamilyId?: Id | null`.
- `app/src/beta/model/familyPage.ts` -- `pagePeople` (rules 1–4, `under` map, standalone parents, joined), `familiesOf` (person's other families, same rules), `seniorityView` rows incl. Children rows, `ageView`, `memberLine`, `pageCandidates` for S4c.
- `app/src/beta/model/labels.ts` -- `searchLine` ("from the", "also in"), "No family yet".
- `app/src/beta/model/search.ts` -- family-name match includes other families.
- `app/src/beta/model/edits.ts` -- `setJoinedFamilyEdits`, `linkExistingEdits` reuse, `removePersonEdits` + `strandedByRemoval`, `PersonFields.joinedFamilyId` for new people.
- `app/src/beta/screens/PersonFormScreen.tsx` -- S4 note, redirect to S4b, link-mode add (`link`, `from`, generic `child`/`parent`), duplicate "Yes" from a family page, S5 keep sheet, Discard sheet fix.
- `app/src/beta/screens/JoinScreens.tsx` (new) -- S4b `HowScreen`, S4c `ChooseScreen`; routes `app/src/app/t/[key]/how/[id].tsx`, `choose/[id].tsx`; `nav.ts` hrefs and `returnTo`.
- `app/src/beta/screens/FamilyScreen.tsx` -- new rows, Children row and sheet, "Not linked yet" header count and note.
- `app/src/beta/screens/PersonScreen.tsx` -- "Also in" links, grey panel, Relatives header, remove warning.
- `app/src/beta/ui/overlay.tsx` `Confirm` -- black safe choice first, red link last, visible Close. `ui/kit.tsx` -- `ChildrenRow`, plus avatar on `PersonRow`, `link`/`next` icons in `ui/svgs.ts`.
- `design/veedu/RULES.md` -- rule-text fixes 4.1/5.1/5.3, open deviations list.

## Tasks & Acceptance

**Execution:**
- [ ] server field + tests (`app/api/__tests__/applyEdits.test.ts`)
- [ ] model rules + edits + vitest (`app/src/beta/model/__tests__/married-in.test.ts`)
- [ ] screens S4/S4b/S4c/S5/S2/S3, Remove/Discard fix
- [ ] e2e `app/e2e/11-married-in.test.js`; update 02/03/04/05 and `scripts/beta-screenshots.js`
- [ ] RULES.md edits; screenshots refresh

**Acceptance Criteria:**
- WHEN Mini (birth Chempakamattom) is saved from the Kokkad page, the system shall open "How is Mini part of the Kokkad family?" with "Added Mini.".
- WHEN "Not now" is chosen, the system shall show Mini under "Not linked yet" on Kokkad and count her.
- WHEN the Remove or Discard sheet opens, the safe choice shall be the black button and the destructive one a red link placed last, with a visible Close.

## Verification

**Commands:**
- `cd app && npx vitest run` -- all pass
- `cd app && npx tsc --noEmit && npx tsc -p api --noEmit` -- clean
- `cd app && npx expo export --platform web` -- builds
- `BASE_URL=http://127.0.0.1:8795 node --test --test-concurrency=1 e2e/` against `node scripts/dev-server.js --port 8795 --data <tmp>` -- 0 failures

## Implementation Notes

Implemented directly by the developer agent (no further delegation).

Review (self-review against the code-review lenses; no reviewer subagents were available):
- Fixed: the Remove sheet rebuilt the tree on every render of a person page to find who stays "not linked"; now only while the sheet is open.
- Fixed: the Children sheet read the child's family from the raw field; now the same birth-family rule as the row.
- Fixed: e2e 03 expected no Children row under Mini on the Chiramel page; the new row is intended (wireframe 05b).
- Kept: a stale joinedFamilyId pointing at a deleted family is ignored on the client (every read checks the family exists); the server clears it on deleteFamily.

Deviations from the wireframes:
- Wireframe 06 draws the Chempakamattom card as "1 person"; it shows 2, because Joy counts there as Mini's husband (rule 2, live behaviour).
- Wireframe 09 leaves out the facts block; the live page keeps it (Birthday "Not added yet") between the grey panel and Edit.
- At 375 px "Link Mini to the Kokkad family" wraps to two lines inside the outlined button.

Verification: vitest 489 passed (16 files); tsc app and api clean; web export ok; full local e2e 99 passed, 0 failed; screenshots refreshed (beta-31 to beta-37 new).
