# Kokkad family tree

A relationship-centred family tree app for the Kokkad family. It is built for people aged 10 to 80+, so usability comes first.

- **Design board (Miro):** https://miro.com/app/board/uXjVEGfATO4=/
  - Round 1 holds the concepts, journeys, scenarios and requirements.
  - Round 2 starts at the "Round 2" title. It holds the kickoff, the information hierarchy, the flows and the kit.
- **Chosen direction:** Concept A, "Circles of closeness". Tap a person and the view re-centres on their family. Everything scrolls vertically, and there are no carousels.

## Where things are

| What | Where |
|---|---|
| Product kickoff (BMAD: PM, UX, architect) | `_bmad-output/planning-artifacts/kickoff-meeting.md`, `kickoff-brief.md`, the two `kickoff-position-*.md` files |
| UX design specification (the hierarchy, rules and screen inventory) | `_bmad-output/planning-artifacts/ux-design-specification.md` |
| Usability scenarios S1 to S12 and personas | `_bmad-output/planning-artifacts/usability-scenarios.md` |
| Walkthroughs, audit and decision record | `usability-walkthrough-round2.md`, `ux-audit-round2.md`, `decision-record-round2-usability.md`, `usability-walkthrough-round3.md` |
| Black and white wireframes (HTML source) | `design/wireframes/round2/html/` |
| Rendered screens (framed for Miro, and raw 375 px at 2x) | `design/wireframes/round2/png/`, `design/wireframes/round2/png/raw/` |
| Component kit (CSS, and notes for designers) | `design/wireframes/round2/kit.css`, `design/wireframes/round2/KIT-NOTES.md`, `html/00-kit.html` |
| Miro hand-off (what is on the board, what is left) | `design/miro-manifest.md` |

## Screen flows

| Flow | Screens |
|---|---|
| A. Deep path: "What is my cousin's son called?" | A1 to A8 |
| Other viewers (grandmother at 200%, married-in son-in-law) | A9 to A11, F1 |
| B. Search | B1 to B6 |
| C. People who marry in | C1 to C5 |
| D. Add and edit | D1 to D11 |
| E. States (name not added, in memory, dates) | E1 to E4 |
| G. Large text (200%) | G1 to G4 |

## Working on the wireframes

Render the screens and check they are black and white:

```bash
node design/render.js
```

```bash
python3 design/check_grayscale.py
```

`node design/render.js A5` renders only the screens whose name contains "A5". Each screen sets its title, caption and height in `<meta>` tags. See the header of `design/render.js`.

BMAD Method v7 is installed. Its agents live under `.claude/skills/` (Sally for UX, John for product, Winston for architecture), and its outputs go to `_bmad-output/`.
