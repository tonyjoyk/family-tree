---
title: 'Real given name on the second line (option 3) and the compact person header (H1)'
type: feature
ticket: ''
created: '2026-12-28'
status: in-review
baseline_revision: 'c60cdaf0bcdb54ffed9b0fee5aab19f1ea6313c9'
route: full
route_source: auto
risk: medium
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/planning-artifacts/real-names-header-audit.md
  - design/veedu/UX-COPY.md
  - design/veedu/RULES.md
  - design/veedu/DESIGN.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Rows show only the pet name ("Peramachi"), so a relative who knows her as Monamma can't tell who she is. The person header breaks name → relation with the "In memory" chip, says "add a photo" twice (badge and link) and spreads the dates out.

**Approach:** Tony chose option 3 (real given name as the first phrase of a row's second line, quiet grey like the rest of it) and H1 (compact header). Follow the audit `_bmad-output/planning-artifacts/real-names-header-audit.md` except F2: no extra weight on the real name.

**Success signal:** "Peramachi / Monamma · Achachen's wife · age 80" on the family page, person page relation rows, Search and the find screen, not on Dates; the H1 header for in-memory and with-photo people at 375, 320 and 200%.

## Boundaries & Constraints

**Always:** given name = first word of `legalName` with two or more letters, skipping leading initials ("C T Varkey", "C. T. Varkey", "C.T. Varkey" → "Varkey"); hidden when it equals any word of the pet name (case and accents ignored), with no full name, or for "Name not added". Never truncated. Goes through `phraseRuns`/`lineBreaks` as an ordinary phrase. Row labels: "Peramachi, Monamma. Achachen's wife, age 80." (one stop). Local only (WAYS "Free plan budget").

**Never:** Dates rows, the header relation line, "Linked to", household labels, status lines, sheet titles, the trail. No new tokens; no bold real name. No deploy, no live tests.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| RN-1 | differs | Peramachi, "Monamma Varkey" | "Monamma" first phrase | none |
| RN-2 | same | Tony, "Tony Joseph Kokkad" | nothing | none |
| RN-3 | missing | no legalName / blank / placeholder | nothing | none |
| RN-4 | initials | "C T Varkey", "C. T. Varkey", "C.T. Varkey" | "Varkey" | none |
| RN-5 | long | "Kunjoonjamma …" pet "Kunju" | whole word, breaks like any phrase | none |
| RN-6 | matches a later pet-name word / accents | pet "Kunju Mol", legal "Mol Thomas"; "Jóse" vs "Jose" | nothing | none |
| H-1 | in memory, no photo | header | chip + "Ormma 1 October 2001" on one facts line, no badge, avatar tap opens photo sheet | none |
| H-2 | with photo | header | "Edit photo" link in text column, avatar tap enlarges | none |

</frozen-after-approval>

## Code Map

- `app/src/beta/model/labels.ts` -- add `realName(p)`; `join`, `phraseRuns`, `lineBreaks` unchanged.
- `app/src/beta/ui/avatar.ts` -- `rowLabel` (add `realName`; speak " · " as ", "; ", in memory" after the name; end with "."), `findRowLabel` (add `realName`). `dateRowLabel` unchanged.
- `app/src/beta/ui/kit.tsx` `PersonRow` -- new `realName` prop: shown line = `join(realName, line)`; label via `rowLabel`.
- `app/src/beta/screens/FamilyScreen.tsx` (member rows), `PersonScreen.tsx` (relation rows), `SearchDatesScreens.tsx` (Search results and "Did you mean"), `FindRelativeScreen.tsx` (find rows) -- pass `realName={realName(p)}`.
- `app/src/beta/screens/PersonScreen.tsx` header -- H1: avatar top-aligned; name; `Phrases lead={relation} line={family}`; photo link in text column; badge removed from `HeadingAvatar`; facts block: Full name, Birthday/Age, Ormma line with the chip (aria-hidden), "Add family"; heading label adds ", in memory".
- Tests: `app/src/beta/model/__tests__/` (realName, second line, wraps), `app/src/beta/ui/__tests__/avatar.test.ts` (labels); e2e label strings in 02, 03, 05, 09, 13 (badge), screenshots.
- Docs: `design/veedu/DESIGN.md` "Person row", "Person heading", Avatar paragraph (badge); `design/veedu/RULES.md` 8.6; `design/wireframes/real-names/README.md` "For the build".

## Tasks & Acceptance

**Execution:**
- [ ] labels.ts realName + unit tests (matrix RN-1..6, wrap cases from the audit at 375/320/200%)
- [ ] avatar.ts labels + tests; kit PersonRow prop
- [ ] four screens opt in
- [ ] PersonScreen H1 header
- [ ] e2e updates + new screenshot test; docs

**Acceptance Criteria:**
- WHEN a person has a legal given name that differs from every word of the pet name, the family page, person page relation rows, Search and find rows shall start line 2 with it.
- WHEN a Dates row is shown, the system shall not show the real name.
- WHEN the person page opens, the header shall show name, "<relation> · <family>", the photo link, then one facts line each, with no camera badge.

## Implementation Notes

- `labels.realName` picks the given name; `PersonRow` takes `realName` and shows `join(realName, line)`, so wrapping is the ordinary phrase rule. Screens opt in: family page, person page relation rows, Search (results and "Did you mean"), find screen. Dates untouched.
- Row labels changed for every row (audit F6; DESIGN.md already wrote "Thomas. Ouseph's son, age 59."): dots heard as commas, ", in memory" after the name, a closing full stop. Many e2e strings updated; the row helper (`helpers.personRow`) and the name-from-label splits now allow any comma part before the first full stop.
- Header H1: avatar top-aligned; relation line as `Phrases lead={relation} line={family}`; facts block Full name, Birthday/Age, then the In memory tag (hidden from screen readers; the heading says "…, in memory") with "Ormma <date>".
- Change from Tony during the build: keep the camera badge, drop the "Add photo"/"Edit photo" link. The badge (`CameraBadge`) is its own 48 target centred on the drawn 28 circle, placed after the text column in the DOM so it is heard after the heading, and stays on a photo ("Edit Joy's photo"); the photo itself still enlarges. No badge when photos are off, read-only, or "Name not added".
- No subagents were available here, so the review lenses were not run in this session; the independent code review and built-screens audit are run by the coordinator.

## Verification

**Commands:**
- `cd app && npx vitest run` -- all pass
- `cd app && npx tsc --noEmit && npx tsc -p api --noEmit` -- clean
- full local e2e on port 8802 with a fresh export dir -- all pass
