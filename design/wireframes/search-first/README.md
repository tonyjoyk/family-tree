# Search first when adding a relative: review wireframes

Draws section 10 of `_bmad-output/planning-artifacts/search-first-add-relative.md`, updated with Tony's answers (section 8). Nothing here is built and no rule has changed. Fictional sample family.

What Tony's answers changed from the brief:
- There is no confirmation sheet. Tapping a suggested or found person links them at once. You go back to the page you started from, and the status line says the link and anything that came with it. **"Undo" on that status line is our proposal.**
- Adding a father also makes him the father of the mother's other children, and his one wife becomes the mother, without asking. The status line says so (frame 06).
- The keyboard is open when the screen opens and closes as soon as you scroll (frame 03).
- The family page offers only the usual places: a father or mother while one is missing, a son or daughter, a brother or sister. It never offers a second wife, husband, father or mother. "Add a relative" on a person's page offers every relation, and nothing is blocked. The only refusal drawn is a loop (frame 07).

## Files

| File | What it shows |
|---|---|
| `png/overview.png` | Start here. Key frames from each part with one-line captions, in two columns so it reads on a phone. |
| `png/find-flow.png` | The find flow: frames 01 to 16, and the notes on choices made while drawing. |
| `png/family-options.png` | The family page: today, then options 1, 2 and 3 on the same 15-person family, a comparison table, then option 1 at 200% text and in a small family. |
| `png/family-flows.png` | From the family page into the flow: a child already in the tree (F4), growing upward (F5), the foot row in phase 2 (F6). |
| `png/<frame>.png` | One PNG per frame, with its caption. Frames 14 and F1b are shown full length here and cropped on the sheets. |

### The find flow

| # | Frame |
|---|---|
| 01 | Joy's page; ring on "Add a brother or sister" |
| 02 | Find screen before typing: `IS IT ONE OF THESE?` (Jojy, Thomas), keyboard up, "Add a new person" held just above it |
| 03 | Scrolled: keyboard gone, five guesses, "Add a new person" as the last row |
| 04 | Typing "tho": `IN THE TREE`, Thomas first, a second Thomas who can't be linked ("Joy's grandson, so not his brother"), `Add "Tho" as a new person` |
| 05 | Back on Joy's page, linked: "Linked Jojy as Joy's brother. Their father's name isn't added yet." with Undo (our proposal) |
| 06 | Knock-on links on Thomas's page: "Linked Ouseph as Thomas's father. Mariakutty is his mother; Joy and Jojy are his brothers." with Undo |
| 07 | The one sheet left: a tap that would make a loop. No black button; "Open Thomas's page", "Choose someone else" |
| 08 | No good guess (Tina's husband): the hint "Type a name to see if they are already in the tree." |
| 09 | Name not found: "No one called "Jojy" yet.", `Add "Jojy" as a new person` |
| 10 | The form with the name carried over and the sentence under the title |
| 11 | Empty tree: the find screen is skipped and the form opens |
| 12 | Scenario C: "Tony's mother", Mini first ("Joy's wife · from the Chempakamattom family") |
| 13 | Find screen at 200% text: one guess above the keyboard, the add row in the list |
| 14 | The status line with Undo at 200% text |
| 15a–c | Where "Add a new person" goes: A held above the keyboard (the pick), B first, C last and not pinned |
| 16 | Phase 2: "Is Ouseph also Lissy's father?" with Yes, No, Not sure |

### The family page

| # | Frame |
|---|---|
| F0 | Today: thread lines, the black "Add someone to this family" |
| F1a | Option 1 (recommended): five quiet rows in place. "Add Ouseph's father or mother" above the head, "Add a son or daughter of …" closing each parent's line, "Add a brother or sister of Ouseph" under the head. The black button becomes the last add row |
| F1b | Option 1 at 200% text: flat list, add rows after the people they belong to |
| F1c | Option 1, a small family (Joy and Mini): the parent row and the foot row only |
| F2a | Option 2, edges only: a parent row above Ouseph, one row closing the top line, the hint "Tap a person to add their relatives." |
| F3a, F3b | Option 3, a mode: the "Add relatives" link, then every usual open place as a row (15 rows become 29) with "Tap a place to add someone." and "Done" |
| F4a–c | Family page to find screen to family page: Tina linked as Joy's daughter in 3 taps, Mini as her mother, Undo |
| F5a–d | Growing upward: "Add Ouseph's father or mother", a new person (Appachan), the form, the new father at the head of the line |
| F6a–d | Phase 2: the foot row, find with no relation, "How is Mini part of the Kokkad family?" with "She is someone's sister", "Who is Mini's husband?" with Joy first |

## Rebuild

`node design/wireframes/search-first/build.js`

The script takes its helpers from `../beta-married-in/build.js` and `../profile-page/build.js`, and its styles from `veedu.css`, `wire.css`, `profile.css`, `relations.css` and `search-first.css`. Frames are 375 × 812 at 2x. Page HTML goes to a temporary folder (set `KEEP=1` to keep it). It checks every frame for sideways scroll, clipped text, text that overlaps, targets under 48 px (buttons under 56), thread lines under avatars, and the keyboard covering "Add a new person". Frames 13 and 15c show the add row under the keyboard on purpose.

## Choices made while drawing

1. **375 × 812 phone.** Two guesses fit above the keyboard. The plan counted three on a 390 × 844 phone.
2. **The keyboard is a drawing.** A web page cannot put a button on the keyboard, so "Add a new person" is held just above it (placement A).
3. **Thread lines in `border`**, as the live app and RULES 5.5. The relations kit drew them lighter.
4. **Quiet line rows:** 48 high, 32 plus circle, text in `inkMuted`, so names lead. The row closing Ouseph's line has a second line, "A brother or sister of Joy, Jojy and the others". This is our wording, added so that adding a brother is obvious on this page.
5. **Our wording, not the plan's:** frame 07's title and sentence ("Thomas can't be linked as Joy's brother", "Thomas is Joy's grandson, so he can't also be his brother."), the reason line "Joy's grandson, so not his brother", the status lines in 05, 06, F4c and 16, and "Father of Tony and Tina" as Joy's reason in F6d.
6. **The unlinkable example is a loop (a grandson), not "has a different father"**, because Tony said nothing else should be blocked.
7. **F4 starts with Tina under `NOT LINKED YET`** rather than on Joy's line, so there is someone to link.
8. **Appachan** is the new father in F5. The name comes from the repo's QA walkthrough.
9. **Brief conflict:** the brief draws F1c with a parent row above Joy, while section 6 says a family of one or two shows only the foot row. F1c follows the brief.
