# Avatar figures v2: wireframe audit

Sally (UX), 27 Dec 2026. Audits `design/wireframes/avatar-v2/` against `avatar-v2-spec.md` (decision at its top: option B, lighter pair), RULES 7.1 and 7.2, and Tony's sample. Only option B is judged.

## Verdict: PASS WITH FIXES

No redraw. The figures, the one-meaning rule and every state hold. Seven fixes, all small enough for code. Fix 1 and fix 2 must be in the first build; the built-screens audit re-checks them.

## What passes

| Check | Result |
|---|---|
| Matches Tony's sample | Yes. Man: outlined head, solid swept hair. Woman: solid bob with fringe, sides to the jaw. Same short shoulder arc with a gap. One colour each. |
| Answers Tony's feedback | Yes. Every man is blue with the short-hair figure, every woman pink with the bob, on the family page, person page and states. No woman on blue, no person circle in a family tint. |
| Greyscale, 48, true size | Passes. The bob is 20.6 grid units wide against the man's 13.7, and solid against his open ring. All 11 avatars on the grey family page sort correctly. |
| Greyscale and blurred | Passes, but narrowly in B: the 28 px figure is small in the 48 circle. See fix 1. |
| No gender | Slate circle and letter. Cannot be read as a man: letter, not figure. |
| "Name not added" | Dashed ring, white ground, muted name, full-colour figure or "?". Not mistaken for a named person. |
| In memory | Same pink as anyone; tag and lamp carry it. Not greyed. |
| Photo | Covers the tint, hairline edge kept. |
| Family squares | Keep tint and letter. The blue C square (#E8EFFF) and a man's circle (#DCE7FF) are almost one colour (1.08:1), but square with letter against circle with figure is clear. Accepted as the spec says; re-check on the built person page. |
| Married-in rows | Mini, Saji, Jaya lose the other family's tint. "Joy's wife", the teal thread and "from the Chempakamattom family" carry it. No third line needed. |
| Couple thread | Joins circle to circle, clear between blue and pink. |
| 320 px | Avatars stay 48, steps and threads hold, nothing clipped. |
| 200% text | Avatars stay 48 and 72, heading avatar above the name, no new wraps. |

## The lighter pair, judged from the numbers

Checked: #1F5AE0 on #DCE7FF is 4.70:1; #C2185B on #FFDDE8 is 4.69:1; on white 5.84:1 and 5.87:1. All pass 3:1 for non-text. In grey the figures are 88 and 82 and the tints 230 and 232, so the pair still looks the same in grey and the hair shape still does the work. RULES 7.2 holds.

What changes:

- Figure-to-tint contrast drops by about a third (6.66 to 4.70, 5.78 to 4.69). The sharp frames are unaffected. The blurred frame gets weaker, which is why fix 1 is required and not optional.
- The man's blue is no longer the `link` blue (#1746B0). That is better: a figure should not look like a link.
- #C2185B is a rose, well apart from `danger` #931C17 and `coral` #FF6B5E. No clash.

## Findings and fixes

1. **Figure too small on the tint (blurred, 70+ users).** In B the figure is 28 px in a 48 circle; under the 1.2 px blur the man's hair and the woman's face opening close up, and the lighter pair makes it worse.
   **Fix:** in option B and in "Name not added", use a **32 box at 48** (`stroke-width` 1.5 on the grid, 2 px) and a **48 box at 72** (`stroke-width` 1.25, 2.5 px). The bob then sits 10 px clear of the circle edge at 48 (the spec asks for 8). Placeholders use the same box so a figure is one size everywhere.

2. **One person, two avatars.** Ouseph has a photo on the family page (`b-family`) and a blue figure in `PARENTS` on Joy's page (`b-person`). This breaks acceptance 10.
   **Fix:** no code change beyond the rule already in the spec (photo first, everywhere). In the screenshot seed, give Ouseph his photo on every screen. Add one e2e check in `13-photos`: a person with a photo shows it on the family page, their parents' and children's rows, Search and Dates.

3. **Search and Dates were not drawn** (spec frame 4).
   **Fix:** no redraw. They use the same row. The builder's screenshots must include Search results and Dates, each with a man, a woman, a no-gender letter and a photo, and the built-screens audit checks them.

4. **The spec body contradicts the decision.** Acceptance 2 and the unit test say the man has "no cap and no fill"; the correction gives him filled hair.
   **Fix:** follow the correction. The unit test becomes: each figure has exactly one filled path (hair) and the same shoulder path; the man has a head circle, the woman none. The e2e figure count keys on a `data-figure="man|woman"` attribute, not on a path.

5. **Hex values in the handoff files are the darker pair.** `svg/avatar-b-*.svg`, `svg/avatar-placeholder-*.svg`, `avatar-v2.css` and the README table all carry #1746B0 and #A8174F.
   **Fix:** build from `svg/figure-man.svg` and `svg/figure-woman.svg` only (they use `currentColor`). Tokens: `manInk` #1F5AE0 (same value as `blue`), `womanInk` #C2185B, `manTint` #DCE7FF, `womanTint` #FFDDE8. `check-contrast.js` gets the four pairs at min 3, with the expected values 4.70, 4.69, 5.84, 5.87.

6. **Figure colour could leak into text.** At 4.70:1 the new inks fail our 7:1 text rule (RULES 7.3).
   **Fix:** use `manInk` and `womanInk` only as the SVG `color` inside `Avatar`. Add a line to DESIGN.md's Avatar section: "Never set text in `manInk` or `womanInk`, or on the person tints."

7. **Docs must say shape, not colour.**
   **Fix:** as the spec lists, plus RULES 7.2 "Do" gains: "man and woman differ by hair shape; blue and pink only repeat it." Keep the batch 1 label rule: the row's label says "man" or "woman" when line 2 names no relation.

## For the built-screens audit

- Fix 1 at true size on a phone, at arm's length, in greyscale mode.
- The person page: blue C square beside blue circles.
- Four brothers on one page (the open release gate): identical avatars, names do the work.
- Ouseph on all four screens (fix 2), and Search and Dates (fix 3).

## Not in scope, noted

- In greyscale the teal couple thread and the grey thread lines look alike. That is from batch 1 and position still tells them apart. No change asked here.
