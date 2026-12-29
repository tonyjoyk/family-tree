# Your families, step 1, batch 1: built UX audit

29 Dec 2026. UX auditor. Stories B, C, D and H, as built, from the 25 screenshots `app/e2e/artifacts/local-yf-*.png`, against the approved frames (`e1-welcome`, `r4-welcome`, `e2-who`, `e2-search-v2`, `e2-none`, `e2-add`, `s3-who-200`, `n1-not-welcome`), `your-families-step1.md` 5.1 to 5.4 with the owner's decisions, RULES.md, DESIGN.md and UX-COPY.md. I also read `WelcomeScreen.tsx`, `WhoScreen.tsx`, `model/who.ts` and suites 30, 31, 32 and 36 to check what the screenshots cannot show. No tests were run and nothing was changed.

## Verdict

**The screens pass. Batch 1 must not go live on its own.** Every screen matches its frame and the spec's copy word for word, and all five of the builder's deviations are accepted. There is one must-fix, and it is a release condition, not a defect in what was built: until story E ships, a wrong answer to "Which one is you?" cannot be put right.

| Lesson | Result |
|---|---|
| One black button per screen (1.1, 2.1) | Pass. Welcome: "Open the Parambil tree". "Which one is you?": none. "Add yourself": Save |
| 48 px targets (8.1) | Pass. Suites 31 and 32 assert no small targets on both welcomes and on "Which one is you?" at 375, 320 and 200%. Buttons and fields are 56 |
| Nothing by colour alone (7.2) | Pass. Links are underlined, the chosen tile has a dot and a thick outline, avatars differ by hair shape |
| 200% text (8.3) | Pass. Titles and both add-yourself buttons wrap, nothing is cut, nothing scrolls sideways (asserted) |
| Names first | Pass. Rows lead with the name; "For Rosa" sits above the title; the greeting names her |
| Keep it simple | Pass. No screen gained a line, a heading or a control beyond the spec |

## The builder's five deviations

| # | Deviation | Judgement |
|---|---|---|
| 1 | Second line on "Which one is you?" is "partner or parent, then age" | **Accept.** It gives the frame's lines exactly: "Joseph's wife · age 58" for someone listed under the family she married into, "Paul Parambil's son · age 61" for someone born there, "Age 92" when there is nobody to name. The parent is named in full (RULES 5.1) and screen readers hear "Elsa. Joseph's wife, age 58." (8.6) |
| 2 | The welcome count includes people in memory ("8 people") | **Accept.** A tree holds its dead, and the family page already counts everyone on it (RULES 5.5). The page under it then says "Parambil family · 7 people": a different thing with a different title, so it does not read as a mistake |
| 3 | "I'm not Rosa" is the live blue link, not black | **Accept.** DESIGN.md's `link` token is blue and underlined (8.3:1), and the approved greeting frame `e3-parambil` draws "I'm not Elsa" blue. One link style in three places beats matching one frame |
| 4 | "You" is not shown yet | **Accept for the build order.** See finding 1 for what it means for going live |
| 5 | After "Add yourself" her page opens with "Added Maria." | **Not a deviation.** It is spec 5.4 and the UX-COPY pattern "Adding yourself" |

## Findings

**1. Must-fix-before-live. No way back from a wrong answer until story E.**
In batch 1 the only way to change who she is, is "I'm not Elsa" on the greeting line, which goes when she leaves the page (5.3). After that nothing on Home or on a person page offers it (checked in the code: story E's link at the end of her page and Home's "Which one is you?" are not built). Three ways an elder gets stuck:
- She taps the wrong row. Tapping chooses at once, with no confirm, and the tree then opens on that person's family every time.
- She opens a link for one person that was forwarded to her. There is no greeting line after a named link, so there is no way back at all.
- She taps "Not now", or presses Back by habit. She is never asked again.
UX-COPY's Useful test fails here: no way out when something goes wrong.
**Fix:** deploy batch 1 only together with story E (her page's "I'm not Rosa" and Home's "Which one is you?"). No change to the batch 1 screens. If batch 1 has to go out alone, ship Home's "Which one is you?" link with it and show it whenever the question has been asked, whether or not someone is chosen.

**2. Later. The "40 people" screenshot shows nothing about 40 people.**
`local-yf-d-who-40.png` is byte-for-byte the same as `local-yf-d-who.png`: the shot is taken at the top of the list, where the home family is identical. The test itself does assert that the pinned button stays in view and the last row clears it, so the behaviour is covered; only the evidence is missing.
**Fix:** in suite 32, take `yf-d-who-40` after the scroll to the end of the list, so it shows the last row above the pinned button.

**3. Later. "Full name (if you know it)" on "Add yourself".**
She is asked whether she knows her own name. It is the live form's label, which the spec keeps, so it is compliant; it fails On voice for this one screen.
**Fix:** when the form is "Add yourself", the second box reads "Full name (if different)", matching the live "Called name (if different)".

**4. Later. The named line splits a phrase at 200%.**
`local-yf-c-welcome-for-rosa-200.png` breaks "George's wife · Annie's / mother". DESIGN.md's person-row rule breaks after the dot first.
**Fix:** run the welcome's line under the title through the same phrase rule (`labels.lineBreaks`), giving "George's wife ·" / "Annie's mother".

**5. Later. The pinned button's top edge is darker than drawn.**
Built: 1px `border` (#868A93), the same grey as the button's outline 12 px under it, so two matching lines sit close together. Frame `e2-who`: a hairline (#E4E6EA). It comes from the shared dock edge, which other screens use.
**Fix:** on "Which one is you?" only, draw the dock's top edge in `hairline`. Do not change the shared default without checking the Edit form.

**6. Later. Write the accepted deviations into the documents (RULES 9.4).**
- `your-families-step1.md` 5.1 and DESIGN.md "Welcome page": the count is everyone in the tree, people in memory included; the example may stay "7 people".
- Spec 5.1 and 5.10: "I'm not Rosa" is the `link` style; frames `r4-welcome` and `n1-not-welcome` (black) are superseded.
- Spec 5.2: the second line is the partner first for someone listed under the family she married into, the parent first otherwise, then the age.

## Checked and found right

- **Welcome (5.1):** square 88, "For Rosa" above the title, the title once, "George's wife · Annie's mother" (two phrases), one black button, the link under it. Plain and named, at 375, 320 and 200%.
- **"Which one is you?" (5.2):** Back, the mark, "Not now"; the field "Type your name", not focused on arrival (focus is on the title); `PARAMBIL FAMILY` first; Elsa once, under the family she married into; Mary (in memory) not listed; the pinned button with the thin grey outline (approved exception). Typing hides the pinned button; results end with the same button 12 below; no match shows `No one called "Maria" in this tree yet.` and "Add yourself as Maria". No black button.
- **"Hello Elsa." (5.3):** the live result line with "I'm not Elsa" where Undo sits; one line at 375; her household is open under it.
- **"Add yourself" (5.4):** the title, "Family you were born in", the typed name carried in (asserted), black Save pinned; Back with something typed asks "Discard this new person?". Her page then says "Added Maria." with "Add a relative" in view.
- **Landing (story B):** the family page is the first screen; Back reaches Home and stays there. Both are the live pages, unchanged.
- **Copy:** every string matches the spec and RULES 6.5's fixed words. Sample names only (Parambil, Gomez, Thomas).
