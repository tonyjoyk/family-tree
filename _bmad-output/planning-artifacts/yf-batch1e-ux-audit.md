# Your families, step 1, batch 1E and the privacy note: built UX audit

29 Dec 2026. UX auditor. Story E ("You", "I'm not Rosa", Home's "Which one is you?") and the privacy note, as built, from `app/e2e/artifacts/local-yf-e-*`, `local-privacy-*` and the refreshed `local-yf-c-*`, `-d-*`, `-h-*`, against `your-families-step1.md` 5.7 and 5.10, frames `e3-parambil` and `n2-not-page`, `PRIVACY-NOTE.md`, RULES.md, DESIGN.md and UX-COPY.md. I also read `PrivacyScreen.tsx`, `ShareScreen.tsx`, `StartScreen.tsx`, the banner in `kit.tsx` and suites 33 and 38. No tests were run and nothing was changed.

## Verdict

**Pass. Nothing must be fixed before live.** Batch 1 can go out with story E. Six later items follow. One screen was judged from code and its test, not from a picture: the Share sheet with "Privacy" (finding 1).

| Check | Result |
|---|---|
| "You" (5.7) | Pass. Teal tint, deep teal bold, no icon, beside "Elsa" on her row at 375, 320 and 200%; her household is open. Suite 33 asserts "Elsa, you." on the family page, Search, a relative row and her own page's heading |
| "I'm not Elsa" on her page (5.10) | Pass. Last thing on the page, under a hairline after `FAMILIES`, blue underlined `link`, left aligned, 48 target. Matches `n2-not-page` except the colour, which the spec superseded |
| Home's "Which one is you?" (5.10) | Pass. At the foot, above "Other family trees" (seen at 200%), same link style |
| Privacy copy | Pass. Title and five lines match `PRIVACY-NOTE.md` word for word (asserted). No button, no "Accept". Back in the top bar |
| Fits one screen | Pass. At 375 × 812 it ends at about 530 of 812; at 320 × 640 it also fits. At 200% it scrolls, nothing cut or sideways |
| Three links | Pass. "How Veedu keeps your tree private" (Start), "Read more" (beta notice), "Privacy" (Share sheet); each 48 high, each opens the note, Back returns (asserted) |
| Four tests (UX-COPY) | Clear, Concise, On voice: pass. Useful: pass; every line says what to do. One doubt on the Start link's words, finding 2 |

## The previous audit (`yf-batch1-ux-audit.md`)

| # | Item | Now |
|---|---|---|
| 1 | Must-fix: no way back from a wrong choice | **Fixed.** Wrong row: "I'm not Elsa" on the greeting, then at the end of that person's page. Named link: "I'm not Rosa" on the welcome, then her page's end. "Not now" or Back: Home's "Which one is you?" |
| 2 | The "40 people" shot | Fixed. It shows the last row clear of the pinned button |
| 3 | "Full name (if you know it)" on "Add yourself" | Fixed: "Full name (if different)"; RULES 8.9 says why |
| 4 | Named line split at 200% | Fixed: "George's wife ·" / "Annie's mother" |
| 5 | Pinned button's dark top edge | Fixed: hairline on "Which one is you?" only |
| 6 | Write the deviations down | Done in spec 5.1, 5.2, 5.10 and DESIGN.md |

## The builder's two questions

**1. Is the single selectable mailto address enough? Yes.** One address that is both a link and plain words is right for a note meant to stay short; a second copy of it or a "Copy" button adds a control to a page whose point is that it has none. Where mailto fails she can still read it, and removing a whole tree is rare. Keep it, with finding 3.

**2. "Privacy" in the Share sheet: keep it at the foot.** The sheet is for sending. The line "Anyone with the link… can see and change this tree." already says the one thing she must know, and the black button should follow it directly. A blue link between them would pull the eye from the button, and tapping it closes the sheet, so she would lose her place mid-share. The beta notice carries "Read more" beside the same sentence, so the note is already one tap from that warning.

## Findings

**1. Later. The Share sheet picture is taken while the sheet is still sliding in.**
`local-privacy-link-share.png` shows the sheet half transparent over Home, so the place of "Privacy" cannot be judged by eye. The test proves it is shown, 48 high and opens the note; nothing checks it at 320 or 200%. **Fix:** in suite 38, wait for the sheet to settle before `privacy-link-share`; add shots at 320 and at 200% and assert "Privacy" can be scrolled into view there.

**2. Later, owner's call. "How Veedu keeps your tree private" promises more than the note says.**
The link says "private"; the first line it opens on says anyone with the link can see and change the tree. `PRIVACY-NOTE.md`'s own rule is never to imply protection that isn't there. The words are approved, so this is a question, not a defect. **Fix, if the owner agrees:** "Who can see your family tree" on Start. Change `PRIVACY-NOTE.md`, UX-COPY's pattern row, DESIGN.md and suite 38 with it.

**3. Later. The address breaks as "veedusupport@gmai" / "l.com" at 200%.**
`local-privacy-200-end.png`. It still reads and still works, but an elder copying it by eye may stop at the line end. **Fix:** on the address, `overflowWrap: 'break-word'` in place of `'anywhere'`, and a `<wbr>` after "@", giving "veedusupport@" / "gmail.com". No hidden character in the text: the copied address must stay plain (suite 38 asserts it).

**4. Later. With the beta notice open, Home's "Which one is you?" starts under the tab bar.**
`local-privacy-link-beta.png`: "Read more" makes the notice one line taller, and with three families the link's top half shows above the tab bar. It scrolls into view and the cut-off words hint at it, so the way back still works. **Fix:** none to the layout. In suite 33, assert the link can be scrolled fully into view with the notice open and three families.

**5. Later. Two small things on the privacy page.**
(a) The list's dot does not grow with the text: at 200% it stays 6 px beside 40 px words and sits high. **Fix:** size it `Math.round(6 * textScale)` and centre it on the first line. (b) `local-privacy.png` is taken after the test selects the address, so it shows a blue block she will never see. **Fix:** take the shot before the selection check.

**6. Later. Her row drops the age the frame and RULES show.**
Built: "Joseph's wife". Frame `e3-parambil` and RULES 8.6's example: "Joseph's wife · age 58". It is the live rule for someone married in who has a family of her own (`labels.familyCardInfo`), not story E's doing. **Fix:** change the RULES 8.6 example to "Elsa, you. Joseph's wife." or decide the age belongs on that row; do not change it in this batch.

## Checked and found right

- The family page still has Share beside the title, "7 people" and `ELDEST FIRST`: the v2 and v3 decisions (tabs, Share in the top bar, the count pill) belong to story F, batch 2.
- The "You" tag is hidden from screen readers and heard in the row's label; it is not a target. Both Home links stack, left aligned, 48 each. Sample names only (Parambil, Gomez, Thomas).
