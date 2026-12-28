---
title: 'Remove a wrong link without removing the person'
type: feature
ticket: ''
created: '2026-12-28'
status: built
baseline_revision: '0fa1d2a950597dc0a4dd974d3744b9349edd43f9'
route: full
route_source: auto
risk: medium
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - design/wireframes/remove-link/README.md
  - design/wireframes/remove-link/png/remove-link-overview.png
  - _bmad-output/planning-artifacts/remove-link-wireframe-audit.md
  - design/veedu/UX-COPY.md
  - design/veedu/RULES.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A wrong link (a brother linked as a father, a wrong wife) can only be taken back with the status line's Undo, which goes when you leave the page; after that the only way is to remove the person, which deletes them.

**Approach:** Option A (Tony, 28 Dec 2026, kept simple): the person's Edit form gets a "Linked to" section between Save and "Remove … from the tree", one row per stored link with a quiet "Remove link". One shared safe-first sheet; removing a parent removes him or her from every child who has them; one save, one Undo. Copy exactly as the README's "Sheet copy" table.

**Success signal:** Joy, wrongly father of five, is removed from all five from any one of their Edit forms (or his own) in two taps, nobody is deleted, and one Undo puts all five back.

## Boundaries & Constraints

**Always:** README copy wins over the audit's; "No one is deleted." on every sheet; Keep black first, Remove red last; the removal saves at once on its own and never saves typed fields; the form stays open with the status line and Undo; Undo is conditional (undoEdits / undoOp, server rule 13).

**Never:** controls on the person page; a second red button or an "only this child" choice; new server rules; tests against the live site; deploys.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E1 | Father of one | Tony's form, row Joy · Father | "Remove Joy as Tony's father?" → putPerson Tony fatherId null | — |
| E2 | Father of five | Tony's or Joy's form | "Remove Joy as father?" / "He'll be removed from Tony and 4 others. No one is deleted." → one edit per child (main place: clear; second father: unlinkParent) in one apply | — |
| E3 | Wife | Rosamma · Wife | unlinkSpouse; children keep both parents | — |
| E4 | Unnamed father | Varghese's form, row Ouseph · Brother · father's name not added | only Varghese's place cleared; Ouseph keeps the unnamed father | siblings who also share a named parent are not listed |
| E5 | Undo | after E2 | one undo edit puts all five back | someone changed one meanwhile: "Couldn't undo. Tony's family was changed." |
| E6 | Unsaved typing | name typed, then remove, then Save | removal saved alone; typed name kept; Save saves the name and never puts the parent back | — |

</frozen-after-approval>

## Code Map

- `app/src/beta/model/removeLink.ts` -- new: `linkRows(index, person)`, `removeLinkEdits(snapshot, personId, row)`, `removeLinkCopy(...)`; pure.
- `app/src/beta/model/edits.ts` -- reuse `applyEdits`, `strandedByRemoval` logic (generalise to any edits so a wife who loses her only tie to a family page stays as "Not linked yet").
- `app/src/beta/model/undo.ts`, `app/src/beta/linking.ts` -- reuse `undoEdits`/`undoOp`; export the undo runner (`undoLink`) for reuse.
- `app/src/beta/screens/PersonFormScreen.tsx` -- "Linked to" section in `afterDock` above Remove; `Confirm` sheet; status line on the form (`status` from TreeCtx).
- `app/api/_lib/applyEdits.ts` -- unchanged (rules 8, 9, 11, 12, 13 already cover it).
- `design/veedu/RULES.md` -- record the two exceptions (audit S2) and the new status lines (S3).

## Tasks & Acceptance

**Execution:**
- [x] `app/src/beta/model/removeLink.ts` + `__tests__/remove-link.test.ts` -- rows, edits, copy, undo grouping
- [x] `app/src/beta/linking.ts` -- export the undo runner
- [x] `app/src/beta/screens/PersonFormScreen.tsx` -- section, sheet, status line, Undo
- [x] `app/e2e/14-remove-link.test.js` -- each case, Undo, unsaved changes, 320 px / 200%, screenshots
- [x] `design/veedu/RULES.md`, `_bmad-output/backlog.md` -- exceptions, status patterns, mark built

**Acceptance Criteria:**
- WHEN a person has no links, the form shall show no "Linked to" section.
- WHEN a removal is confirmed, the system shall send one batch and show the result line with Undo under the form's top bar, with the form still open.

## Implementation Notes

- Main place cleared with putPerson null (README; rule 9), a second parent with unlinkParent (rule 12). When the main father goes, the server moves a second father up (rule 12 clean-up); Undo puts both back (unit test).
- `strandedBy` (generalised from `strandedByRemoval`) keeps someone who loses their only tie to a family page there as "Not linked yet" (a married-in wife removed as wife). Undo takes that back too.
- Unnamed parent: siblings who also share another parent are left off the row (they would stay brothers and sisters). No deletePlaceholder: with the row shown, someone always still points at the unnamed parent.
- Siblings row with more than one: "Remove Varghese as brother?" / "He'll be removed from Ouseph and 2 others." (the README pattern for several).
- The Edit form now shows the status line (edit mode only), so the Undo line sits under its top bar.
- Suite 09's reading-order test now expects the rows' "Remove link" between Save and Remove.
- Lint could not run (no ESLint config; `@expo/agent-cli lint` needs a host the network blocks).

## Plan Change Log

## Review Triage Log

## Verification

**Commands:**
- `cd app && npx vitest run` -- all pass
- `cd app && npx tsc --noEmit && npx tsc -p api --noEmit` -- clean
- full local e2e on port 8801 from a fresh export dir -- all pass

### Review round 1 (code review + built-screens UX check, 28 Dec 2026)

- Stale view: main places are cleared with `unsetParent { ifParentId }` (refused if someone else is there); through a "Name not added" parent with the new `ifUnnamed` (refused once he has been named; server rule 13, tests in `conditional-undo.test.ts`). Refusal line: "Couldn't remove. Tony's father was changed."
- "Not linked yet" is kept only for someone with no birth family who would be on no family page at all; everyone else drops off (tests for both sides).
- Undo never clears a `joinedFamilyId` (not conditional); one left over is harmless.
- Nothing left to remove: the form says nothing.
- Several brothers and sisters: "He'll no longer be a brother to Ouseph and 2 others. No one is deleted."
- Sheet title gets 12 above and below its words, so the body gap is the same under one line or two (every sheet).
- Added screenshots: the unnamed-father row and after, the children row at 320 px / 200%, the line after Undo, a removal with a typed field unsaved.
