# Many family trees: four directions

Wireframes for `_bmad-output/planning-artifacts/multi-tree-mvp-plan.md` (v2), for Tony to pick one. To rebuild: `node design/wireframes/multi-tree/build.js`.

The decisions in plan section 8 are the same in all four directions:
- The person who starts the tree chooses a 5-number family code, with a tip to make it memorable.
- To join, you pick the family by name, then type its code. Search shows the family name only, after 4 letters.
- Every new tree can be found. Existing trees get no code. The cap is 50 trees.
- "Start a family tree" is the black button.

Everything else is drawn the same way in every direction, so only the differences stand out. The sample is the Kokkad family with code 48291, plus a second "Kokkad family" tree started in Dec 2026.

Overviews: `png/d1-overview.png`, `png/d2-overview.png`, `png/d3-overview.png`, `png/d4-overview.png`. Each screen is also in `png/` at 2x, named like `d1-01-start.png`. A drawn number keypad on a screen means that field takes numbers only.

## The directions

**D1 · Two doors.** This is the plan v2 flow.
- **What it is:** Start has two buttons: black "Start a family tree" and outlined "Join a family tree". Join is a search page, then a separate code page. Create is one form with the family name and the code.
- **Strengths:** each screen does one job. The flow follows the phone-call script "find Kokkad, the code is 48291". It is the smallest build.
- **Weakness for older users:** one more page on the way in. Someone who picks the wrong Kokkad tree has to go back a page.
- **Taps:** joining takes 3 taps and 3 screens. Creating takes 3 taps (Start a family tree, the code field, Start).

**D2 · One join screen.**
- **What it is:** you type the name and tap your family. The code field and "Open the tree" open under that row, on the same page.
- **Strength:** no page change, so it never feels like you were sent somewhere else.
- **Weaknesses for older users:** the page moves when the row opens. The keypad covers the list, so the name field and the other Kokkad tree scroll out of view. A black button in the middle of a list breaks the "main button at the bottom" habit (RULES 1.1), and the focus handling is harder to make work with screen readers.
- **Taps:** joining takes 3 taps and 2 screens. Creating is as D1.

**D3 · Search first.**
- **What it is:** the Start screen leads with a "Find your family" field. The black "Start a family tree" is below it, and there is no Join button. Picking a result opens the code page.
- **Strength:** fastest for people a relative has invited, who will be most new visitors in the beta.
- **Weaknesses for older users:**
  - A text field as the first thing on screen is unclear for someone who came to start a tree: "what do I type?" They may type their own name or a person's name.
  - "Join" is never said in a button.
  - While typing, the keyboard covers the black button.
- **Taps:** joining takes 3 taps (the field, the row, Open the tree) and 2 screens. Creating is as D1.

**D4 · Create in two steps.**
- **What it is:** joining is as D1. Creating takes two steps: 1) the family name, 2) "Choose a family code", with five big boxes and the keypad. Then comes a ready screen where the code is the largest thing, with the link second.
- **Strengths:**
  - The code gets a whole screen, so it is chosen with care and is easy to read out on a call.
  - The weak-code message sits right by the boxes.
- **Weaknesses for older users:**
  - Creating takes one more screen.
  - Boxes must still act as one field: one paste, one delete back.
  - "Next" is the one button that does not say what it does.
- **Taps:** joining is as D1 (3 taps, 3 screens). Creating takes 3 taps (Start a family tree, Next, Start) and 2 screens before the ready screen. The code boxes are ready to type in, so they need no tap.

## Comparison

| | D1 Two doors | D2 One join screen | D3 Search first | D4 Create in two steps |
|---|---|---|---|---|
| Taps to join (plus typing the name and the code) | 3 | 3 | 3 | 3 |
| Screens to join, Start included | 3 | 2 | 2 | 3 |
| Taps to create (plus typing) | 3 | 3 | 3 | 3 |
| Screens to create, before the ready screen | 1 | 1 | 1 | 2 |
| Start screen says both choices in words | Yes | Yes | No: Join is a field | Yes |
| The page stays still while you use it | Yes | No: the row opens and the keypad covers the list | Mostly: the picture goes while typing | Yes |
| Code is easy to read out after creating | Medium: under the link | Medium | Medium | High: the code comes first |
| Fits RULES 1.1 as written | Yes | No: a black button inside the list | Yes | Yes |
| Build size | Smallest | Larger: expand, scroll, focus | Small, plus Start changes | Small, plus one screen |

Copy follows plan v2 and `design/veedu/UX-COPY.md`, and every screen passed its checklist. Lines not in the plan:
- D3: "Find your family", "Type the first 4 letters of the family name.", "Find another family".
- D4: "Step 1 of 2", "Next", "Choose a family code", "Tell your family: find Kokkad and type this code.", "Or send them the link."

## Recommendation

**D4: D1's two doors and two-page join, plus the two-step create and the code-first ready screen.** Each screen does one job, and both choices are said in words on Start. The code gets the care and size that older users need, both when it is chosen and when it is read out. Later visits to Share keep D1's layout, with the code under the link. If Tony expects nearly everyone to arrive as a joiner, D3's search on Start is the one worth testing next.
