# Many family trees: UX audit of the built screens

28 Dec 2026. Strategy-tier audit of `app/e2e/artifacts/local-many-trees-*.png` (13 screens at 375 px, plus Start, create-code and join-code at 320 px and at 200% text) against `multi-tree-directions-audit.md` section 3, `RULES.md`, `DESIGN.md`, `UX-COPY.md` and the brand playbook p.15-22.

## 1. Verdict

**Ready after fixes.** The flow, the copy and the button roles match the spec: one black button per screen, no "Next", one plain code field on both sides, no extra sentences. Seven small fixes are needed before friends see it. None changes the flow.

Not checked, because the screenshots cannot show it: the screens with the number keypad open. See finding 7.

## 2. Must fix before live

**1. Start and Ready: the illustrations are from the old brand.**
- Rule: playbook p.17 (teal-led palette: deep teal, mint, aqua tint, ink, white). `DESIGN.md` "Spot illustrations" still lists blue, yellow and coral, so the rule file is out of date (9.4: change the rule first).
- What is wrong: a blue, yellow and coral house sits 60 px under a teal lockup. Start is now the front door for every friend, so the clash is the first thing they see.
- Fix now: keep the drawings, change only the fills in `app/src/beta/ui/svgs.ts`.
  - Blue `#1F5AE0` becomes deep teal `#005F59`.
  - Yellow `#FFD23F` becomes mint `#54C5B5`.
  - Coral `#FF6B5E` becomes mint `#54C5B5`.
  - Door and tick `#14B8A6` become signature teal `#008D80`. Tint `#E2F6F3` becomes `#E7F6F3`.
- Update the `DESIGN.md` line to "flat fills from deep teal, mint and aqua tint" in the same change.
- Do not draw or generate people spots for this release. Playbook p.18: new scenes need Tony's review. See finding 8.

**2. Ready: the Family code block is left-aligned under a centred screen.**
- Rule: owner lesson (lone or lopsided elements look off); DESIGN "Empty state" (centred).
- What is wrong: illustration, title, body and dock line are centred. The label and `4 8 2 9 1` hang on the left edge with empty space to their right.
- Fix in `ShareScreen.tsx` (code block): `alignItems: 'center'` on the block, `textAlign: 'center'` on both lines. Add `paddingLeft: 8` to the numerals, so the letter spacing after the last number does not pull them off centre. Keep 36 px bold and `marginTop: 24`.

**3. Errors show red text and a red border, but no icon.**
- Rule: DESIGN "Text field" (the message starts with an icon); RULES 7.2; spec section 3 screen 4 and section 4 item 13.
- Screens: create-code "Pick numbers that are harder to guess.", join-code "That code doesn't match…".
- Fix in `ui/form.tsx` line 32: a row with the 20 px alert icon in `danger`, 8 px gap, then the message. This is the shared field, so every form gains it. Re-shoot the Add and Edit form error states too.

**4. Home: the Beta notice is no longer true for a tree with a code.**
- Rule: playbook p.7 and p.20 (sharing consequences explicit); UX-COPY 7 (same words every time).
- What is wrong: Home says "Anyone with the link can see and change this tree." Ready says "Anyone with the link, or the name and code, can change this tree." A joiner who never had the link reads the Home line seconds after joining by name and code.
- Fix in `HomeScreen.tsx` line 41, only when the tree has a code: "Anyone with the link, or the name and code, can see and change this tree. Please share it only with family." Trees without a code keep today's words.

**5. Join code page: the title leaves "tree" alone on the second line.**
- Rule: owner lesson (lopsided); UX-COPY 11 allows two lines, not an orphan.
- What is wrong: "Join the Kokkad family tree" is one letter too long for one line at 375 px, so real names will wrap as the test name does: "…family" / "tree".
- Fix: a non-breaking space between "family" and "tree" in this title, so it breaks as "Join the Kokkad" / "family tree" (the Chiramel screenshot already looks right this way). Do the same in the Home title "Kokkad family tree".

**6. Start at 320 px and at 200% text: text is sliced by the button dock.**
- Rule: RULES 8.3 (nothing cut off); spec screen 1 fix (content scrolls above the dock).
- What is wrong: the content does scroll, but the dock has no edge, so "Nothing to sign up for" is cut through the middle of its letters and looks broken. At 320 × 640 the line that explains joining ("find your family and type its code") is out of view.
- Fix, two parts:
  - Dock: 1 px `border` hairline on top and 12 px padding above the first button, on Start and on the create and join code pages (the 200% create-code shot cuts "Anyone who finds…" the same way).
  - Start, new visitor: remove the large "Veedu" heading. The lockup 60 px above already says it (UX-COPY: nothing said twice), and the playbook's own first touchpoint is lockup plus the sentence (p.21). The sentence becomes the heading: 22 px, 600, centred. Set 24 px above and below the illustration. Both benefits then fit above the dock at 320 × 640.

**7. Check the two code pages on a real phone with the keypad open.**
- Rule: spec section 4 item 14; RULES 8.3.
- The 320 px and 200% shots have no keypad, so the hard case is unproven. On one small Android phone and one iPhone, at the largest text size, confirm on create-code and join-code:
  - the black button sits above the keypad;
  - the field and the error message are both in view after a wrong code;
  - "Pick another family" can be reached by scrolling.
- If the error is hidden, scroll the field to the top when an error appears. No layout change.

## 3. Later

**8. Playbook people spots for Start and Ready.** Playbook p.16 has the right subjects: "Invitation / connection" for Start and Ready. They need supplied artwork and Tony's review (p.18), at most 260 wide, on white (p.17). Until then the recoloured houses are honest and quiet. Add to the backlog with the website work.

**9. Two families with the same name and the same month look identical.** Screen 12 shows two rows, both "Chiramel family · Started Dec 2026". "Pick another family" already rescues a wrong pick, so this is safe. Later, when the months match, show the day: "Started 28 Dec 2026".

**10. Start with trees on this phone: a large empty gap.** One row, then 480 px of white above the dock. Acceptable; the dock is where the eye expects the buttons. No change.

**11. Ready at 200% text.** No screenshot exists. Three actions plus the dock line will fill most of the screen. Add the shot to the e2e set and check that the code is reachable by scrolling.

**12. Re-shoot for Tony.** The e2e names ("Kokkad5585", "Sizecheck", "Zqzqzqxx") and the `127.0.0.1` link make the screens look unfinished. Shoot the owner's set with "Kokkad", "Chiramel", code `48291` and a `veedu-family.vercel.app` style link, after fixes 1 to 6.

## 4. What is right and should not change

1. One black button per screen, always in the dock, with the outlined button under it (RULES 1.1, 2.6).
2. Button words: "Choose a code", "Start the tree", "Open the tree". No "Next" or "Continue".
3. One plain field for the code on both pages; large spaced numerals; the wrong numbers stay in the field.
4. Create-code line uses the family's name: "Anyone who finds Kokkad and types this code can open and change the tree."
5. No-match gives two short lines and no extra button. Join search has no black button.
6. "Pick another family" is an underlined blue link and appears only when the search showed more than one family.
7. The joined status line has a tick and words, not colour alone (7.2).
8. Every code screen at 320 px fits without sideways scroll, and labels wrap cleanly at 200%.
