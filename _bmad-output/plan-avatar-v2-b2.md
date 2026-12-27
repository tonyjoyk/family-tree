---
title: 'Avatar figures v2, option B2'
type: feature
ticket: ''
created: '2026-12-27'
status: built
baseline_revision: 'd596b7cb81ad07f5fe6c0c04dc86ff7863a18088'
route: full
route_source: auto
risk: medium
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/planning-artifacts/avatar-v2-spec.md
  - _bmad-output/planning-artifacts/avatar-v2-wireframe-audit.md
  - design/veedu/DESIGN.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Batch 1 avatars used the birth family's tint behind a man or woman figure, so colour and figure said two different things (Tony: "The colours are confusing"). Tony then asked for something quieter so names lead, and chose B2 (`design/wireframes/avatar-v2/png/minimal-options.png`).

**Approach:** Person avatars take their colour from gender (man #5985E8 on #EEF3FF, woman #D6628F on #FFF0F5) with Tony's figures (filled short hair, filled bob); no gender stays slate + letter; family squares keep the family tint + letter. Success signal: on every screen a man is the blue short-hair figure and a woman the pink bob, and one person's avatar is the same on the family page, person page, Search and Dates.

## Boundaries & Constraints

**Always:** figures from `design/wireframes/avatar-v2/svg/figure-man.svg` / `figure-woman.svg` (currentColor, one filled hair path); 32 box with a 2 px stroke in a 48 circle, 48 box with 2.5 px in a 72 circle; order photo (1 px ring) > figure > letter; "Name not added" = dashed `border` ring on white with the figure in the B2 ink, or "?" in `inkMuted` with no gender; in memory never greyed; couple thread teal; avatars hidden from screen readers; the new inks are never used for text.

**Never:** the darker hexes in the spec body, `avatar-b-*` / placeholder SVGs, `avatar-v2.css`, README; production URL, deploys, Vercel; real names (sample names only); the "Rename" link on the family page; the WhatsApp demo tree.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| M1 | Man | gender m | man figure, `manInk` on `manTint` | — |
| M2 | Woman | gender f | woman figure, `womanInk` on `womanTint` | — |
| M3 | No gender | gender null | slate `memoryTint`, first letter in `ink` | — |
| M4 | Name not added, gender | placeholder + m/f | white, dashed ring, figure in man/woman ink | — |
| M5 | Name not added, no gender | placeholder | white, dashed ring, "?" in `inkMuted` | — |
| M6 | Family square | square + tintIndex | family tint + letter, whatever gender | — |
| M7 | Photo | person with photo | photo with 1 px ring, on every screen | load fails → figure on gender tint |
| M8 | In memory | inMemory | same colours as anyone else | — |

</frozen-after-approval>

## Code Map

- `app/src/beta/ui/avatar.ts` -- pure: `FIGURE_PATHS`, `avatarMark`, `figureBox`, `figureSvg`; add `avatarPaint` (ground, figure/letter colour) here so it is unit-tested.
- `app/src/beta/ui/kit.tsx:457` `Avatar` -- uses `familyTint(tintIndex)` for everyone; switch people to `avatarPaint`; `tintIndex` becomes optional (squares only). `SvgImg` (:205) gains `data-figure` on web. `PersonRow` (:527) passes `tintIndex` through; make optional.
- Callers (all pass `gender` and `photo` already): `FamilyScreen.tsx` (rows, placeholder row `tintIndex={-1}`, children sheet, `pageTint`), `PersonScreen.tsx` (heading at 72 passes `gender=null` for placeholders: pass `p.gender` so it matches the row; relative rows; FAMILIES squares keep tint), `SearchDatesScreens.tsx` (search, near, dates), `FindRelativeScreen.tsx`, `JoinScreens.tsx`, `PersonFormScreen.tsx:557`, `HomeScreen.tsx` (FamilyCard, keep).
- Tokens: `design/veedu/tokens.json`, `design/veedu/tokens.ts`, `app/src/theme/veeduTokens.ts` (verbatim copy of tokens.ts); `design/veedu/check-contrast.js` pairs at min 3.
- Tests: `app/src/beta/ui/__tests__/avatar.test.ts`; e2e `09-a11y-phones.test.js:334` (figure count keyed on the old cap path), `13-photos.test.js` (fallback figure, photo everywhere); `scripts/beta-screenshots.js` (figure count check :621; photos only with BASE_URL).
- Docs: `design/veedu/DESIGN.md` (principle 3, Colors table, Family tints paragraph, Person row, Avatar table and bullets), `design/veedu/RULES.md` 7.2, spec decision block, `_bmad-output/backlog.md`.

## Tasks & Acceptance

**Execution:**
- [ ] Rules first: tokens (3 files) + check-contrast; DESIGN.md; RULES 7.2; spec decision block says B2.
- [ ] `avatar.ts` -- new paths from the two SVGs, 32/1.5 and 48/1.25 boxes, `avatarPaint`; drop `faint`.
- [ ] `kit.tsx` -- `Avatar` paints by gender, squares by family tint; `data-figure`; `tintIndex` optional; remove it from person callers.
- [ ] Unit tests for M1–M8 (paint, paths: one filled path each, same shoulders, man has a head circle; box sizes).
- [ ] e2e 09: count figures by `data-figure`; men sit on `manTint`, women on `womanTint`. e2e 13: fallback is the blue man; a photo shows on the family page, the parent's and child's pages, Search and Dates.
- [ ] Screenshot script: with BASE_URL, Ouseph gets his photo before the first person page; new end shots for Search and Dates (man, woman, no-gender letter, photo) and a greyscale family page.
- [ ] Backlog: mark the item and "One tint per person" built.

**Acceptance Criteria:**
- WHEN any person avatar renders, the system shall colour it only by gender and never by family.
- WHEN a person has a photo, the system shall show it on the family page, both relatives' pages, Search and Dates.
- WHEN text is drawn, the system shall never use `manInk`/`womanInk`.

## Implementation Notes

- Implemented directly (no coding subagent available in this session).
- Added at the coordinator's request, each in its own commit: no hint under ELDEST FIRST; the Search field gets the cursor and the keyboard on arrival (`ui/keyboard.ts`, a stand-in field focused inside the tab's tap for iPhone Safari); the family page's top-bar "Edit" with one sheet to rename or remove the family (R2).
- The form now always asks Man or Woman, so the screenshot script adds its no-gender person (Achu) through the API with a real server; in mock runs the letter check is skipped.
- The heading of a "Name not added" person now shows the figure in its ink, like its row (it showed "?").
- Two builds: `dist-av2` without a pinned date for e2e (suite 05 uses the real date), and a pinned-date build for the screenshot script on a second local port.

## Plan Change Log

## Review Triage Log

## Design Notes

`avatarPaint({ gender, placeholder, square, tintIndex })` → `{ ground, mark }`: square → family tint bg + ink; placeholder → `bg` + (figure: gender ink; letter: `inkMuted`); m/f → tint + ink; else → `memoryTint` + `ink`. Keeping the decision pure keeps `Avatar` a thin view and lets vitest cover every row of the matrix.

## Verification

**Commands:**
- `node design/veedu/check-contrast.js` -- all pass
- `cd app && npx vitest run` -- green
- `cd app && npx tsc --noEmit && npx tsc -p api --noEmit` -- clean
- full local e2e against `scripts/dev-server.js --port 8798 --dist dist-av2` -- all pass
- `BASE_URL=http://127.0.0.1:8798 node scripts/beta-screenshots.js` -- all checks pass; look at 375, 320, 200%, greyscale
