# Story 1 "Share beside the family name": built UX audit

29 Dec 2026. Audited from the eight `local-share-*.png` screenshots in `app/e2e/artifacts/`, against RULES.md, DESIGN.md ("Share beside the family name", "Share sheet") and UX-COPY.md. The WhatsApp message is not in any screenshot; it was read from `app/src/beta/model/share.ts`.

## Verdict

**Pass, with one must-fix.** The build matches the owner's intent: the loud full-width button is gone, a quiet teal "Share" sits beside the family name, and the sheet has the black "Send on WhatsApp" over the outlined "Copy the link" and nothing else. It holds at 320 wide and at 200% text.

**Is Share findable enough for an elder? Yes; do not make it louder.**
- It has an icon and a word, so it never rests on colour (7.2). The teal `accentInk` #085C55 on white is about 7.9:1.
- It sits level with the page's largest text, in the top-right corner, straight under "Edit", which uses the same icon-and-word pattern. An elder who has found Edit has learned the pattern.
- At 200% text it moves to its own line under the count, at the left gutter, and is larger than body text. It is still on the first screen.
- Remaining risk: a word with no border may not read as a button to a first-time elder. This is a guess until someone watches one (finding 6).

## What passes

| Check | Result |
|---|---|
| One black button per screen (1.1) | Pass. The family page has none; the sheet has one. On the empty family, "Add the first person" stays the only black button on the page |
| Nothing by colour alone (7.2) | Pass. Share has an icon and a word; the code is bold as well as placed after its label |
| 200% text, 320 wide (8.3) | Pass. The name wraps and is never cut, Share drops under the count, the sheet title breaks, both buttons stay on one line, no sideways scroll |
| Sheet copy, four tests | Pass. The title carries the decision, there is no body line, the buttons are verb + object |
| Share on every family page | Pass on Parambil, Gomez and the empty long-name family; Home's top-bar Share opens the same sheet |
| 48 px targets (8.1) | Not provable from screenshots. Share and Close look right; confirm both in the e2e run (finding 5) |

## Findings

1. **must-fix-before-live. The WhatsApp message runs together.** `shareMessage()` joins its three lines with one line break. In WhatsApp the long link wraps, and "If the link doesn't open…" starts straight under it with no gap, so the line an elder needs when the link fails is the hardest to find.
   Fix: in `app/src/beta/model/share.ts`, change `lines.join('\n')` to `lines.join('\n\n')`. Update `share.test.ts` and the "three lines" sentence in DESIGN.md "Share sheet" to say there is a blank line between them. No word changes: the three sentences pass Clear, Concise, Useful and On voice.

2. **later (owner decision). On the Gomez page, Share opens "Share the Parambil tree".** The person tapped Share beside "Gomez family", and nothing on that page says Parambil. The message also says "This is our Parambil family tree", which is the wrong "our" for someone from the Gomez side. This is as specified (Share sends the whole tree), and it depends on the paused question of which family is "home", so do not patch it with a body line now.
   Fix when that question is settled: either the sheet and message name the family the person is on, or the family page says which tree it is part of.

3. **later. "Family code 48213" gives no reason to be there.** It fails Useful for someone who does not know what the code is for: it can't be tapped and has no next step. It is already in the message.
   Fix: watch in testing. If people ask what it is, either drop the line from the sheet or make it "Family code 48213, for anyone whose link doesn't open".

4. **later. Close on the sheet at large text.** At 200% the X stays at its normal size beside text twice as big, and it floats beside the middle of a five-line title (at 320, beside the middle of three lines) instead of in the top corner where people look for it.
   Fix: in `Sheet` (`app/src/beta/ui/overlay.tsx`), align Close to the title's first line (`alignItems: 'flex-start'`) and scale its icon with the text, as the Share icon does (20 to 30).

5. **later. Three states have no screenshot, so they are not audited:** "Link copied" with its tick, "Couldn't copy. Press and hold the link to copy it." with the link, and the message as it looks inside WhatsApp.
   Fix: add the two sheet states to the e2e screenshots (375 and 200%), and assert there that Share and Close are at least 48 high and Share at least 72 wide. Send the message to one real phone once and read it.

6. **later. Findability is untested with an elder.**
   Fix: ask one person over 70 to "send this tree to your sister" from a family page, with no hints. If they miss Share, the first step is a 1.5px `accentInk` outline around the same word and icon, not a return to the full-width button.

7. **later. Two colours for one action.** Share is teal on the family page and ink in Home's top bar. Each matches its place (top-bar actions are ink), so leave it; note it in DESIGN.md so it is not "fixed" by accident.

## Must-fix list

1. Put a blank line between the three lines of the WhatsApp message (`lines.join('\n\n')` in `share.ts`; update the test and DESIGN.md).
