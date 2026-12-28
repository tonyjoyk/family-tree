# Many family trees: audit of the four directions

28 Dec 2026. Strategy-tier UX audit of `design/wireframes/multi-tree/` (D1 to D4) against `RULES.md`, `DESIGN.md`, `UX-COPY.md`, the brand playbook (p.4-7, 19-21) and plan v2. Tony is away and asked us to pick; he can change it later. Audited from the drawn 375 px screens only: nothing here was tested at 320 px or 200% text.

## 1. Verdict

1. **Build a mix: D1's Start and two-page join, D4's two-step create, D1's ready and Share screen with a larger code.**
2. D1's two doors say both choices in words, and each screen does one job. It is also the smallest build.
3. D4's two-step create gives the code its own screen, so the form has one question at a time and the error sits by the field it is about.
4. From D4 we drop three things: the five code boxes (a new component), the "Next" button, and the code-first ready screen (a second layout for Share).
5. D2 and D3 are rejected: D2 moves the page and puts a black button inside a list; D3 opens on a field that does not say what to type.

## 2. The four directions

Scores are 1 (poor) to 5 (good). For build cost, 5 is cheapest.

| | D1 | D2 | D3 | D4 | Chosen mix |
|---|---|---|---|---|---|
| Clarity for a first-time older user | 4 | 2 | 2 | 4 | 5 |
| Joining effort | 4 | 4 | 5 | 4 | 4 |
| Creating effort | 3 | 3 | 3 | 4 | 4 |
| Error recovery | 3 | 2 | 3 | 4 | 4 |
| Consistency with today's app | 5 | 2 | 3 | 3 | 5 |
| Build cost | 5 | 2 | 4 | 3 | 4 |

### D1 · Two doors
Works:
1. Start names both choices in buttons, one black and one outlined, full width and stacked (RULES 1.1, 2.1, 2.6).
2. The join search is a picker with no black button, and the code page is a form with one (1.1). Both patterns exist today.
3. The page never moves under the finger.
4. The ready screen keeps the illustration (DESIGN "One flourish") and the Share layout people will see later.

Doesn't work:
1. The create form carries two fields, four hint lines, an error and a truth line. This is the long-copy mistake (UX-COPY principle 2), and the keyboard changes from letters to numbers halfway down.
2. On the create form the keyboard covers "Start", and at 200% text the code field is likely to fall below the fold (8.3).
3. A person who picks the wrong Kokkad tree gets "That code doesn't match" and no hint that the family may be the wrong one. Five tries later they wait 15 minutes.
4. No-match offers an outlined "Start a family tree" to someone who probably misspelled a name. That is a wrong suggestion, and it leads to duplicate trees against a cap of 50.
5. The returning Start screen has no Back, though it is reached from inside a tree.
6. The code on Share is small for something read aloud on a call.

### D2 · One join screen
Works:
1. One screen fewer.
2. The chosen family stays in view above the code.

Doesn't work:
1. A black button sits in the middle of a list (1.1: pickers have none; 5.2: no buttons on rows).
2. The page jumps when the row opens, and the keypad pushes the name field and the other Kokkad row out of view.
3. Recovery from a wrong pick is worst here: the other row is off screen.
4. The open row is a target with targets inside it (8.2). Focus order and screen-reader state (8.6) are new work.
5. It is the largest build, for a saving of one page change.

### D3 · Search first
Works:
1. Fastest for someone invited by a relative.
2. One black button on Start, and no-match needs no extra button.

Doesn't work:
1. "Join" is never said. Start opens on a field, and a person who came to start a tree may type their own name.
2. The Start screen changes shape while typing (the picture goes, results appear), and the keyboard covers the black button.
3. Start becomes three screen types at once: welcome, search and list (1.1).
4. The returning screen stacks a list, a second heading, a field and a button.
5. People who arrive by WhatsApp link never see Start, so the speed gain reaches few of them.

### D4 · Create in two steps
Works:
1. One question per screen. The weak-code message sits by the code.
2. The truth line uses the name just typed: "Anyone who finds Kokkad and types this code…" (UX-COPY principle 5; playbook p.7, say what is true).
3. The join flow is D1's, unchanged.

Doesn't work:
1. "Next" does not say what it does (UX-COPY principle 6).
2. Five boxes are a new component (7.4, and 9.3 needs Tony's sign-off). They must act as one field for paste, delete and screen readers. The join page uses one plain field for the same code, so the two screens disagree.
3. On the ready screen the code sits in five grey boxes that look like fields you can type in.
4. The ready screen makes the code the hero, but the black button copies the link. The eye and the main action disagree.
5. The ready screen and later visits to Share have different layouts for the same screen type (1.1), and the illustration is gone.
6. "They type it to join." repeats what the truth line says two lines below.

## 3. The chosen spec

Seven screens. Copy is final unless marked. Buttons are full width, stacked, 8 apart (2.6). Every field is the standard Text field (DESIGN.md).

**1. Start, new visitor** (D1-01, unchanged)
- Hero, "Veedu", "One family tree that your whole family builds together."
- "One link for everyone" / "The whole family sees the same tree."
- "Nothing to sign up for" / "Open the link, or find your family and type its code."
- Black **Start a family tree**. Outlined **Join a family tree**.
- Fix: the two buttons stay in the dock and the content scrolls above them, so both are reachable at 200% text.

**2. Start, with trees on this phone** (D1-02)
- Title "Your family trees". One row per tree: family avatar, "Kokkad family", chevron. Most recent first. No hero.
- Black **Start a family tree**. Outlined **Join a family tree**.
- Fix: show Back in the top bar when the person came from "Other family trees" inside a tree.

**3. Start your family tree, step 1** (D4-02)
- Overline "Step 1 of 2", 16 px or larger (7.3). Title "Start your family tree".
- Field "What is your family called?", hint "For example, Kokkad. You can add more families later." (today's words).
- Black **Choose a code**. This replaces "Next".
- Empty name: keep today's message.
- Fix: check "create switched off" and the 50-tree cap when this button is tapped, not after the code is chosen.
  - Switched off: "New family trees are switched off for now. Ask your family for the link."
  - Cap reached: "Veedu can't take new family trees right now. Try again later."

**4. Choose a family code, step 2** (D4-03, redrawn with one field)
- Overline "Step 2 of 2". Title "Choose a family code".
- One Text field, label "Family code", hint "5 numbers your family will remember." Number keypad, 5 numbers at most, large spaced numerals, focused on arrival, empty.
- Line under the field: "Anyone who finds Kokkad and types this code can open and change the tree."
- Black **Start the tree**, above the keypad. This replaces "Start", which no longer sits under a title that says what starts.
- Fewer than 5 numbers: "Type all 5 numbers."
- All one number or a straight run: "Pick numbers that are harder to guess." Nothing else is refused.
- Errors use the red border plus the icon and message (7.2). Back keeps the name.

**5. Your family tree is ready, and Share** (D1-07, one layout for both)
- Illustration, then "Your family tree is ready" (on later visits, today's Share title).
- Body: "Send the link to your family. Or tell them to find Kokkad and type the code."
- Link box, then label "Family code" and `48291` as plain numerals, 32 px or larger, not in boxes. Screen readers hear one number at a time.
- Dock: "Anyone with the link, or the name and code, can change this tree."
- Black **Copy link**. Outlined **Share on WhatsApp**. Text **Open the tree**.
- WhatsApp message adds: "Or open veeduapp.vercel.app, tap Join a family tree, find Kokkad and type the code 48291."
- A tree made before this release: no code block, and the body is today's.

**6. Join a family tree** (D1-03)
- Field "Family name", hint "Type the first 4 letters." Focused on arrival.
- Rows: "Kokkad family", chevron. No black button; tapping a row chooses.
- Two with the same name: each gets a second line, "Started Oct 2026".
- More than 5 matches: "Type more of the name."
- Under 4 letters: the hint only.
- No match: "No family tree found with this name." / "Check the spelling, or ask your family for the link."
- Fix: no "Start a family tree" button on no-match. Back leads to it.

**7. Join the Kokkad family tree** (D1-05)
- Title "Join the Kokkad family tree". "Started Oct 2026" under it only when the row showed it.
- Field "Family code", hint "5 numbers. Ask someone in the family." Number keypad, focused on arrival.
- Black **Open the tree**, above the keypad.
- Fewer than 5 numbers: "Type all 5 numbers."
- Wrong code: "That code doesn't match. Check the numbers and try again."
- Fix: after a wrong code, when the search showed more than one family, add an underlined link **Pick another family** under the message (2.3). It goes back to the list with the typed name kept.
- Too many tries: "Too many tries. Wait 15 minutes and try again."
- Tree paused: "Joining by code is paused for an hour. Ask your family for the link."
- Offline: "Couldn't reach Veedu. Check your connection and try again."
- Success: Home, with the status line "You're in the Kokkad family tree."

**RULES 1.1 rows to add before building** (9.4: the rule first)

| Screen type | The black button |
|---|---|
| Start | Start a family tree. "Join a family tree" is outlined |
| Start your family tree, step 1 | Choose a code |
| Choose a family code | Start the tree |
| Join a family tree | None. Tapping a row chooses |
| Join the Kokkad family tree | Open the tree |

**Open point for the server.** Search matches from the start of the name, and rows add "family". A person who types "The Kokkad family" as the name would get "The Kokkad family family", and "Kokk" would not find it. Either strip a leading "The" and a trailing "family" when the tree is made, or change the step 1 hint. This needs one decision before the screens are built.

## 4. What the builder must not do

1. Do not build five code boxes. Use one Text field on both the create and the join page.
2. Do not suggest or prefill a code, and do not give examples such as a birth year. A wrong suggestion is worse than none.
3. Do not refuse codes beyond the two patterns in the plan.
4. Do not add a second black button anywhere, and do not make "Join a family tree" black.
5. Do not use "Next", "Continue", "OK" or "Confirm" on any button.
6. Do not expand a row in place or put the code field on the search page (D2).
7. Do not put a search field on Start (D3).
8. Do not show a family in search before 4 letters, and do not show anything but the family name and, for same names, the month it started.
9. Do not put the code or the family name in a link, a link preview or page metadata (playbook p.21).
10. Do not write "secure", "private" or "protected" anywhere. The code is not a password (playbook p.7).
11. Do not make a separate layout for the ready screen and Share.
12. Do not add a sentence to any screen above. If something needs explaining, raise it first.
13. Do not show an error by a red border alone, and do not use a toast for the join result (6.3, 7.2).
14. Do not skip the 320 px and 200% text check on screens 4 and 7, where the keypad takes half the screen.
