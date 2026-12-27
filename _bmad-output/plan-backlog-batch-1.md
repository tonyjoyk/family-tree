---
title: 'Backlog batch 1: Remove sheet copy, household label, same-family couples, avatar figures, split fix'
type: feature
ticket: ''
created: '2026-12-27'
status: built
baseline_revision: 'dbd07ba2e3dad7dd3be9e7fe488c98c0a0988df3'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [inline]
review_loop_iteration: 0
context:
  - _bmad-output/planning-artifacts/backlog-batch-1-spec.md
  - _bmad-output/planning-artifacts/backlog-batch-1-wireframe-audit.md
  - design/wireframes/backlog-batch-1/README.md
  - design/veedu/RULES.md
  - design/veedu/DESIGN.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Four agreed backlog items (spec sections 1–4, updated after audit) and one model fix are not built: the Remove sheet says the same thing twice; a household under "Not linked yet" has no label; a couple both born in one family shows no couple link; avatars show only a letter; removing a middle person (Joy) puts the family's eldest under "Not linked yet".

**Approach:** Rules first (DESIGN.md avatar entry with the Health Icons CC0 credit, group header household label; RULES.md 5.2 hint and 5.5 same-family couples), then build in the spec's order 3, 2, 4, 1, plus the `generationsFor` split fix, each with model/unit tests, e2e and screenshots. Open points take the spec's defaults (two figures, placeholder option A, label in ink, case B words only with the age kept) except open point 5, which the caller overrode: the split fix is built now.

**Success signal:** vitest, both tsc checks and local e2e pass; the re-shot screens show the figures, the household label, case A/B couples and the new Remove sheet bodies.

## Boundaries & Constraints

**Always:** Sample names and made-up dates only. No new colour token; tints unchanged. Row height 76. Avatars hidden from screen readers. Straight apostrophes. Every page person shows once; counts unchanged. Spacing 4/16/24 only for the label. Local server only (port 8794, export dir `dist-b1`), never production, never deploy.

**Never:** No fold of a person's line (spec 5), no "So X is Tony's uncle" (spec 6). No letter badge on figures. No photo support (next batch). No change to family squares, add rows or the "In memory" tag. No one-tint-per-person fix.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| R3-1 | Remove, nobody stays | no spouse/children | "This removes Joy for everyone and can't be undone." | — |
| R3-2 | ≤3 stay, page whole | wife + children, page does not split | "Mini, Tony and Tina stay in the tree. Removing Joy can't be undone." | — |
| R3-3 | ≤3 stay, page splits | beta-12 family, remove Joy | "…stay in the tree, not linked to the rest of the family. Removing Joy can't be undone." | — |
| R3-4 | >3 stay | wife + 4 children | "Joy's wife and 4 children stay in the tree. …" | — |
| R3-5 | stranded wife / parent / both kinds / no name | per spec table | bodies exactly as spec section 3 table | — |
| R2-1 | households | 1, 2, 3, 5 people; household then lone | label on first row of households ≥2: "A and B", "A, B and C", "A, B and 3 more"; none for a lone person; start marked | — |
| R4-A | same family, one has no parent | Annie no parents, Thomas has / neither has / only Annie has | the one with no parent sits under the other ("Thomas's wife" / "Annie's husband"); neither: wife under husband | — |
| R4-B | both have parents | Thomas (Ouseph's son), Annie (Mathew's daughter) | both stay in their lines; extra line "Annie's husband"/"Thomas's wife"; children under the father only | — |
| R1-1 | avatar mark | gender m / f / none; placeholder with/without gender; square | man figure / woman figure / letter; faint figure / "?"; letter | — |
| R1-2 | row label | line from a gendered relation vs. not | "Tony. Joy's son · age 36" unchanged; "Ouseph, man. Kokkad family · …"; no gender: nothing added | — |
| B1 | phrase line | "Jojy's son · age 34" | words in a phrase joined by U+00A0, plain space after "·" | — |
| S5 | split fix | beta-12 without Joy | Ouseph, Mariakutty under ELDEST FIRST; Mini, Tony, Tina a labelled household under NOT LINKED YET | ties: most born-here, then most people |

</frozen-after-approval>

## Code Map

- `app/src/beta/model/generations.ts` -- `generationsFor(index, pageIds)`: step 2 picks the group. Add optional born-here ids; top group = holds eldest born-here line head (born here, no real parent); ties most born-here, then most people, then today's oldest-person rule.
- `app/src/beta/model/familyPage.ts` -- `pagePeople` (skips born-here spouses today), `memberLine`, `threadView` (loose section built by `flatten(forest(true), 0)`; households = node walks, `start`), `ThreadRow`. Add household label/sentence on the first row of each loose household ≥2; new hint; case A under-partner placement; case B `coupleLine`; relation flag for screen readers.
- `app/src/beta/model/labels.ts` -- `familyCardLine` (partner branch only for married-in today), `join`. Add phrase-keeping display helper.
- `app/src/beta/model/edits.ts` -- `removalImpact`, `strandedByRemoval`, `removePersonEdits` (reuse; do not change).
- New `app/src/beta/model/removeSheet.ts` -- `removeSheetText(snapshot, id)` (imports edits and familyPage; avoids an import cycle).
- `app/src/beta/screens/PersonFormScreen.tsx` ~419–441 -- replace inline body with `removeSheetText`.
- `app/src/beta/screens/FamilyScreen.tsx` -- loose section rendering: household groups (role group, aria-label sentence), label (meta 16/22, 500, ink, aria-hidden), full-width hairline between households, inset inside; count on its own line at ≥150%; case B extra line.
- `app/src/beta/ui/kit.tsx` -- `Avatar` (letter today), `PersonRow` (label, line), `GroupHeader`. Icons are SVG strings drawn as data-URI `<img>` (`SvgImg`); reuse that for figures.
- New `app/src/beta/ui/avatar.ts` -- pure: figure SVGs from `design/wireframes/backlog-batch-1/svg/`, `avatarMark`, `figureSvg`, `rowLabel`; unit-testable without React Native.
- `app/src/beta/screens/PersonScreen.tsx`, `SearchDatesScreens.tsx`, `JoinScreens.tsx`, `FindRelativeScreen.tsx`, `PersonFormScreen.tsx` -- pass gender (and relation flag) to rows; heading avatar 72 with figure, "Joy, man" on the name.
- Tests: `app/src/beta/model/__tests__/{model,married-in}.test.ts` (hint strings), new tests; e2e `02-people`, `03-family-order`, `09-a11y-phones`, `11-married-in`; `app/scripts/beta-screenshots.js` strings and new shots.

## Tasks & Acceptance

**Execution:**
- [x] `design/veedu/DESIGN.md`, `design/veedu/RULES.md` -- rules first: avatar entry (figures, letter, sizes, strokes, one fill, placeholder, CC0 credit with source URL and date), household label and hairlines in Group header; RULES 5.2 hint example, 5.5 both same-family cases and the 5.3 extra line.
- [x] `removeSheet.ts` + `PersonFormScreen.tsx` + tests + e2e strings -- item 3.
- [x] `familyPage.ts`, `FamilyScreen.tsx`, `kit.tsx` GroupHeader + tests + e2e -- item 2.
- [x] `familyPage.ts`, `labels.ts`, `FamilyScreen.tsx`, `kit.tsx` PersonRow extra line + tests + e2e -- item 4.
- [x] `avatar.ts`, `kit.tsx`, screens + tests + e2e a11y -- item 1, with the B1 phrase rule and B3 cap fill.
- [x] `generations.ts` + tests -- split fix; check the Remove sheet sentence still holds.
- [x] `scripts/beta-screenshots.js`, `_bmad-output/backlog.md` -- re-shoot, add shots; mark items built.

**Acceptance Criteria:**
- WHEN the family page shows a household of two or more under NOT LINKED YET, the system shall show its label in ink above its rows, a full-width hairline above it when it follows another household, and expose the household as a group named by the full sentence.
- WHEN a row's line is built from a gendered relation, the system shall not add "man" or "woman" to the row's label; otherwise it shall add it after the name when gender is set.
- WHEN a case B row is shown at any text size, the system shall keep a 4 px gap above the extra line.

## Implementation Notes

- Built in order 3, 2, 4, 1, split fix. Rules first (DESIGN.md, RULES.md 5.2/5.3/5.5).
- Phrase rule on the web: a no-break space alone made a phrase longer than the line break mid-word ("Ouseph's wif / e" at 200% on 320). Rows now draw each phrase as an inline block that ends with its dot (`Phrases` in kit.tsx), so a phrase wraps as a whole or at its own spaces, never cut. `keepPhrases` stays for other platforms and is unit-tested. DESIGN.md says both.
- Screen-reader labels add ", man" / ", woman" only when line 2 names no gendered relation. "Name not added" headings stay plain.
- Gender is required in the add form, so "no gender" (the letter) only comes from older data. The screenshot household uses a son, and the letter is covered by unit tests and e2e on seeded data.
- The independent review lens needs a subagent, and this run has none. The review was done inline: the diff was read, and vitest, both tsc checks, local e2e and the screenshot checks were run. No findings were deferred.

## Plan Change Log

## Review Triage Log

## Design Notes

- Phrase rule (B1) is applied at display: on the web each " · " phrase is an inline block ending with its dot (`Phrases`); elsewhere `keepPhrases(line)` joins words inside a phrase with U+00A0. Labels keep the plain text.
- Case A "has a parent" = a real (not placeholder) father or mother; by placement rule 3 every real parent of a born-here person is on the page.
- Figures are drawn with `color` set on the SVG root so the cap's `fill="currentColor"` and the strokes resolve to `ink` (placeholder: `border`).

## Verification

**Commands:**
- `cd app && npx vitest run` -- expected: all pass
- `cd app && npx tsc --noEmit && npx tsc -p api --noEmit` -- expected: no errors
- `cd app && npx expo export --platform web --output-dir dist-b1 && node scripts/dev-server.js --port 8794 --dist dist-b1 --data <tmp>` then `BASE_URL=http://127.0.0.1:8794 npm run test:e2e` -- expected: all pass
- `cd app && EXPO_PUBLIC_MOCK_API=1 EXPO_PUBLIC_TODAY=2026-12-26 npx expo export --platform web && node scripts/beta-screenshots.js` -- expected: all checks pass
