# Avatar v2 (B2), Search focus and family Edit sheet: built-screens audit

Sally (UX), 27 Dec 2026. Audits the built screens `app/screenshots/beta-66` to `beta-75`, plus `beta-54`, `57`, `60`, `63` (person page, placeholder, photo rows), against Tony's choice of B2 (`design/wireframes/avatar-v2/png/minimal-options.png`), the approved frames `design/wireframes/rename-options/png/r2-edit-sheet.png`, RULES 2.4, 5.1, 5.5, 7.1 to 7.3 and DESIGN.md (Avatar, Family Edit sheet). Judged at true size (screenshots halved to 375 and 320 wide), in greyscale, and in greyscale with a 1.2 px blur.

## Verdict: PASS WITH FIXES

Nothing blocks the build going to live QA. Five small fixes: two in the screenshot seed and tests, one one-line style change, one check on a real iPhone, one line of copy to decide. No redraw.

## What passes

| Question | Result |
|---|---|
| Do names lead over avatars at true size? | Yes. Measured colours are exactly B2: figure #5985E8 on #EEF3FF, #D6628F on #FFF0F5. The tint is 1.11:1 against white, so the circle almost disappears and the bold black name is the first thing read in every row on the family page, Search and Dates. Tony's complaint is answered. Two exceptions, both expected or small: photos (meant to stand out) and the letter avatar (fix 2). |
| Man or woman by hair, true size | Yes. Man: open ring with a solid cap swept across the top. Woman: solid bob, clearly wider than the head. All 14 figure avatars on `beta-68` sort correctly at 375 wide and on `beta-70` at 320. |
| Same in greyscale | Yes (`beta-69`). Figures are grey 131 and 138 on 243 and 245, so colour gives nothing and the shapes still sort every row. With the 1.2 px blur the pair still reads: ring with a dark top against a solid wide shape. Weaker than the darker pair, but it holds. |
| Contrast | 3.18 and 3.17 on the tints, 3.53 and 3.50 on white. Passes 3:1 for graphics with almost no margin. See "Limits". |
| One person, one avatar | Ouseph shows his photo on the family page (`beta-68`), Search (`beta-66`), Dates (`beta-67`) and as Father on Thomas's and Joy's pages (`beta-60`, `beta-54`). Wireframe-audit fix 2 is closed, but see fix 1. |
| Photo rows | Photo covers the tint, hairline ring kept, same 48 size, couple thread still joins photo to pink circle. |
| "Name not added" | Dashed grey ring, white ground, full-strength blue figure, muted name. Reads as "a man, name unknown", not as a named person. Correct in grey too. |
| No gender (Achu) | Slate circle and "A". Cannot be mistaken for a man or woman. See fix 2 for its weight. |
| In memory | Same pink figure, tag and lamp beside the name. Not greyed. |
| Married-in rows | Mini, Saji, Rosamma carry no other family's tint; line 2 says the family. |
| 320 and 200% text | Avatars stay 48, flat list, every word whole, nothing clipped (`beta-70`, `beta-71`). |
| Family page hint | "Tap a person to add their relatives." is gone; `NOT LINKED YET` keeps "Tap a person to link them." as RULES 5.5 says. |
| Top-bar Edit | Pencil and "Edit" in ink, same place as on a person's page. No blue "Rename" under the name; only the count. |
| Edit sheet, people in the family (`beta-72`) | Matches the frame word for word: "Edit the Kokkad family", "What is this family called?", name filled in, black Save, then the centred grey line "You can remove the Kokkad family once no one is in it." Not a link, not red. Field not focused. |
| Edit sheet, empty family (`beta-74`) | Red underlined "Remove the Chiramel family", last, well below Save (RULES 2.4). |
| Confirm (`beta-75`) | "Remove the Chiramel family?", "No one is in it. Removing it can't be undone.", "Keep the Chiramel family" black and first, red link last. Safe-first, names the family (RULES 2.5). |
| Edit sheet at 320, 200% (`beta-73`) | Title wraps to three lines with the close button beside it, Save then the grey line in reading order, nothing cut. Matches the frame. |
| Search on arrival (`beta-66`) | Field has the focus ring and the cursor. `keyboard.ts` holds the keyboard through the tab tap for iPhone Safari. See fix 3. |

## Limits of B2, recorded so nobody goes further

- 3.18 and 3.17 are the floor. **Do not lighten either ink or darken either tint again**; `check-contrast.js` already fails the build under 3.
- The figure must stay in a 32 box at 48 and a 48 box at 72 (it is, by measurement). A smaller figure at these colours would fail the blurred check.
- A 70-year-old with weak contrast vision will rely on line 2 ("Ouseph's wife", "Mini's son") more than on the avatar. That is acceptable only because every row with a relation says it in words. Keep the batch 1 rule: where line 2 names no relation, the screen-reader label says "man" or "woman".

## Findings and fixes

1. **Ouseph and Thomas have the same photo in the seed** (`beta-63`, `66`, `67`, `68`). On the family page it looks like one man listed twice, three rows apart, and it makes "same avatar for this person everywhere" impossible to judge by eye. Seed problem, not an app bug.
   **Fix:** add a second synthetic portrait (different ground colour and shirt) to `e2e/fixtures/` and give it to Thomas in the screenshot seed. Re-shoot `beta-60`, `63`, `66`, `67`, `68` to `71`. In `13-photos`, assert that Ouseph's avatar has the same image source on the family page, a child's `PARENTS` row, Search and Dates.

2. **The letter avatar is now the heaviest mark on the page.** "A" is 19/700 in `ink` (#111111). Beside the pale figures it pulls the eye before the name "Achu" (`beta-66` row 1, `beta-67` December, `beta-68`). It is the one avatar that still does what Tony objected to.
   **Fix:** in `Avatar`, set the person letter to 19/600 in `inkMuted` (#4A4D55; about 7.3:1 on `memoryTint`, so it keeps the 7:1 text rule). Family squares keep `ink`: there the letter is the mark. Update the DESIGN.md Avatar table row "No gender added" to match.

3. **Keyboard on arrival is unproven on a real iPhone.** The screenshot shows focus, not a keyboard, and iPhone Safari is the one browser that refuses a keyboard outside a tap. The stand-in field in `keyboard.ts` is the right approach but only a phone proves it.
   **Fix:** in live QA, on an iPhone in Safari and on an Android phone in Chrome: tap the Search tab from Families and from Dates, and from the "Search" link if any; the keyboard must be up with no second tap, and the page must not zoom. Also check: back from a person's page to Search keeps the typed word and the results in view (the keyboard must not cover the first result after a back). If iPhone still says no, accept "cursor in the field, one tap opens it" and say so in the release note; do not add a hint line.

4. **Search line 2 says "No family yet" for people shown on the Kokkad page** (`beta-66`: "Jaya: Jojy's wife · No family yet", "Mariakutty: Ouseph's wife · No family yet"). The search word was "Kokkad" and both women are on that family's page, so a 70-year-old reads this as a mistake. Older than this build and out of avatar scope, but the new Search screenshots are the first place it shows clearly.
   **Fix (small, for Tony to confirm):** when someone has no birth family but is married into one, drop the "No family yet" phrase from the Search line and show the relation alone ("Jojy's wife"), as the family page already does. One change in `searchInfo`; the "No family yet" card on Families is unchanged.

5. **Three Edit-sheet states are approved but not evidenced.** No screenshot or visible test for: the only family (neither red link nor grey line), typing at 320 and 200% (sheet above the keyboard with the field and Save in view), and the two status lines ("Renamed to … family.", "Removed the … family.").
   **Fix:** no new frames needed. Add e2e assertions for the three in the family-edit suite, and one screenshot of the only-family sheet (`beta-76`), so the sheet with nothing under Save is seen once.

## Checked and left alone

- Placeholder figure at full strength on white is slightly stronger than a named man's on his tint. Correct: the dashed ring and muted name mark it, and it should not vanish.
- Photos lead over names in their rows. That is what a photo is for; the hairline ring keeps a pale photo's edge.
- In greyscale the teal couple thread and the grey thread line look alike. Batch 1, position tells them apart, no change (as in the wireframe audit).
- The person page shows "Kokkad family" as text with no square, so the blue square against blue circle question from the wireframe audit no longer arises there.

## Re-check after fixes

Short second pass only: `beta-60`, `63`, `66` to `68` re-shot (fix 1, 2), the new `beta-76` (fix 5), and the live QA note for fix 3. Fix 4 waits on Tony's yes.
