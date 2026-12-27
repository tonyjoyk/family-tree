---
title: 'Search first when adding a relative: phase 1 and the agreed extras'
type: feature
ticket: ''
created: '2026-12-27'
status: done
baseline_revision: 'ed54dc5928aa079fc08e5f6f7abd29b92483928b'
route: full
route_source: auto
risk: high
review: 'self-review'
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/planning-artifacts/search-first-add-relative.md
  - _bmad-output/planning-artifacts/search-first-wireframe-audit.md
  - _bmad-output/planning-artifacts/family-page-add-expert-opinion.md
  - _bmad-output/planning-artifacts/search-first-wireframe-audit-round2.md
  - design/wireframes/search-first/README.md
  - design/veedu/RULES.md
  - design/veedu/DESIGN.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Adding a relative assumes the person is new, so people already in the tree are typed again and duplicates are made; the family page has no way to add a relative in place.

**Approach:** Every add row opens one find screen with ranked guesses and a whole-tree search (close spellings count). Tapping a person links at once and lands back on the page with a fixed status line that carries Undo. A person can have more than one father or mother. Quiet add rows everywhere; the family page gets the round-2 "A only" rows.

**Success signal:** linking someone already in the tree takes 2 taps and no typing from either page, Undo restores the tree exactly, and old snapshots load unchanged.

Approval: the coordinator's brief (27 Dec 2026) is the approved scope; round-2 audit decisions override the frames.

## Boundaries & Constraints

**Always:** RULES 1.1, 5.4–5.6, 6.3, 6.7–6.10 as updated first in this change; one quiet add row component; nothing refused but a loop; a real parent is never replaced (a second one is added beside it); a second parent is never passed to brothers and sisters; old snapshots and queued edits keep working with no migration; screen-reader names say "links"/"adds"; 48px targets; no sideways scroll at 320px or 200%; sample names only.

**Never:** a confirmation sheet before a link; a black button on the family page (except "Add the first person"); family-page rows for a head's brother or sister, a second spouse or a second parent; names in server counts; production URL, deploys or Vercel settings; phase 2 work (person-first foot row, the "one more question" sheets, Search tab carrying the name).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| F1 | Link a guessed brother | Joy's page, "Add a brother or sister", tap Jojy | Back on Joy's page, Jojy in view, "Linked Jojy as Joy's brother." with Undo | — |
| F2 | Close spelling | type "Joji" | Jojy listed under IN THE TREE | — |
| F3 | Nobody found | type "Appachan" (absent) | "No one called "Appachan" yet." + outlined "Add Appachan as a new person" | — |
| F4 | Second mother | Tony has Mini; link Kunjamma as mother | Both under PARENTS; Tina unchanged | — |
| F5 | Undo | after F1 or F4 | Tree equals the tree before; "Undone. …" | Changed meanwhile: "Couldn't undo. Jojy's family was changed." |
| F6 | Offline link | network off, link, Undo | Result line with Undo, offline line under it; Undo drops the queued change | — |
| F7 | Loop | Joy's grandson in results for Joy's brother | Reason line, no chevron, tap explains | Nothing changes |
| F8 | Old snapshot | people with only fatherId/motherId | Loads and merges as before | — |

</frozen-after-approval>

## Code Map

- `app/api/_lib/types.ts`, `validate.ts`, `applyEdits.ts` -- server person fields, edit ops and merge; rule 9 and mergePlaceholder protect primary parents.
- `app/api/_lib/service.ts`, `app/api/tree.ts` -- edits endpoint and per-month stats; admin token check lives in `keys.ts`.
- `app/src/beta/model/edits.ts` -- `Batch`, `setParent`, `linkSibling`, `linkRelative`, `linkExisting`, `addSlots`, `relationsFor`; client merge runs the server's `applyEdits` via `applyEditsResult`.
- `app/src/beta/model/graph.ts`, `labels.ts`, `familyPage.ts`, `search.ts`, `duplicates.ts`, `dates.ts` -- reads (parents, siblings, role lines, page rows, matching, age text).
- `app/src/remote/RemoteTreeStore.ts`, `api.ts`, `mockServer.ts` -- queue, flash, flush; `takeBatches`.
- `app/src/beta/ui/chrome.tsx` (`StatusLine`, `Screen`), `kit.tsx` (`PersonRow`), `overlay.tsx` (`Sheet`, `SheetRow`).
- `app/src/beta/screens/PersonScreen.tsx`, `FamilyScreen.tsx`, `PersonFormScreen.tsx`; `app/src/beta/nav.ts`; routes in `app/src/app/t/[key]/`.
- `app/e2e/helpers.js` `openRelative`, `app/scripts/beta-screenshots.js` `openRelative`, `app/scripts/record-flows.js` -- add-row driven flows to update.

## Tasks & Acceptance

**Execution:**
- [x] `design/veedu/RULES.md`, `DESIGN.md` -- rules first (9.4).
- [x] Multi-parent data: `extraFatherIds`/`extraMotherIds` + `linkParent`/`unlinkParent` ops; server, client merge, graph, labels; compat tests.
- [x] `app/src/beta/model/suggest.ts`, `names.ts` -- ranking tiers, reasons, `canLink`, spelling fold; automatic connections in `edits.ts` (father's one wife becomes mother; extra parents instead of refusals).
- [x] `app/src/beta/model/undo.ts` -- inverse batch from before/after; refusal when changed.
- [x] Find screen, route, nav; form name carry-over and sentence.
- [x] Quiet add row; person page order; family page rows from one function.
- [x] Status line with Undo, fixed, offline stacked; reveal the new row.
- [x] Server counts per tree per month, admin read.
- [x] Copy fixes; e2e, screenshots, flows.

**Acceptance Criteria:**
- WHEN a person row on the find screen is tapped, the system shall link without a sheet and return to the page it came from with the row in view.
- WHEN Undo is tapped and the touched people are unchanged, the system shall restore every record the link changed in one batch.
- WHEN a snapshot without the new fields loads, the system shall read it exactly as before.

## Implementation Notes

- Multi-parent: `extraFatherIds`/`extraMotherIds` are optional lists; only `linkParent`/`unlinkParent` change them. Old snapshots read unchanged (test in `api/__tests__/applyEdits.test.ts`). A link never replaces a real parent: a son or daughter whose place is taken, or a brother with a different father, gets the other parent as an extra. Only loops are refused.
- Spelling: `names.ts` folds names (lowercase, letters only, ph→f, th→t, ck→k, ee→i, oo→u, c/q→k, y→i, w→v, z→s, doubles collapsed); a match is start, contains, or close (same fold, or one letter apart on the fold).
- Ranking: `suggestRelatives` tiers per place (plan section 4), within a tier closest age, then eldest, then name; at most three; never the person, placeholders, people already in that place, loops, or the husband or wife (except for that place).
- Undo: only for links to existing people (not for new people). Not yet sent (offline): the batch is withdrawn. Sent: `undoEdits(before, after, now)` builds the inverse; if any touched record changed since, "Couldn't undo. Jojy's family was changed." The line clears on leaving the page, on the next change, or on Undo.
- `canGoBack` is read at the tap, not while the find screen first renders (the router may not know it was pushed yet; the Undo line was lost otherwise).
- A result made while a warning shows ("Undone. …" offline) sits above the warning instead of being hidden by it.
- Sheets whose row opens another page close with no fade (`Sheet instant`), so the sheet no longer flashes when the page shows again.
- Not built here: the family page's foot row still opens the form (find-first from a family page with no anchor is phase 2); a withdrawn offline save is not counted on the server; "peek" of the next row under the held add row is not guaranteed on every phone; no real-phone check.

## Plan Change Log

## Review Triage Log

## Design Notes

- Extra parents are additive optional lists beside the primary ids, changed only by `linkParent`/`unlinkParent` ops (like `linkSpouse`), so concurrent phones both keep theirs and old clients never touch them.
- The family page places a child under the primary parent only; `index.parents()` includes extras for the person page and siblings.

## Verification

**Commands:**
- `cd app && npx vitest run` -- all pass
- `cd app && npx tsc --noEmit && npx tsc -p api --noEmit` -- no errors
- `cd app && BASE_URL=http://127.0.0.1:8796 npm run test:e2e` -- all pass
- `cd app && node scripts/beta-screenshots.js` -- "All checks passed"
