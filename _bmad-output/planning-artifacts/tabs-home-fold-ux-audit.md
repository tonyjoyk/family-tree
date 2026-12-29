# UX audit: tabs, Home "Your families", fold text rows

Sally, 29 Dec 2026. From the built screenshots in `app/e2e/artifacts/` (20 files), against RULES.md, DESIGN.md, UX-COPY.md and `your-families-step1.md` (story F, v2, v3). Reader: a woman over 70 on a phone. Sample names only.

## Verdict: SHIP AFTER FIXES

One must-fix, and it is about the evidence, not the design. The tabs and the fold rows are ready for her.

## What she can do

| Task | Result |
|---|---|
| Tell which family she is on | Yes. Bold name, black bar, and the name in the top bar once scrolled (`local-f-tabs`, `local-f-scrolled`). At 200% the bar moves to the left (`local-f-200`) |
| Switch families | Yes. Tabs are about 56 high; names wrap and are never cut, at 320 and with a long name (`local-f-320`, `local-f-long-320`) |
| Get back Home | Yes. Back, or "Families" in the tab bar |
| Find the other families | Yes at 320 and 200% ("Related families · Thomas, Chiramel and 2 more"). **Not shown at 375, normal text** (must-fix 1) |
| Understand the fold rows | Yes. "Show wife and 3 children", "Show husband", "Hide 4 children": words change with the chevron, and they read apart from the grey add rows |

Fixed rules: no black button on any screen (correct for pages you read). Share and Edit are in the top bar on every family page. Nothing is clipped, overlapping or scrolling sideways at 320 or 200%.

## Must fix

1. **`local-home-yours-375.png`, `local-home-yours-related.png`, `local-home-yours-nobody.png`: all three are drawn at 200% text.** `local-home-yours-related.png` is the same file, byte for byte, as `local-home-yours-related-200.png`. So Home at 375 and normal text, the size she is most likely to use, has not been seen: the first screen ends at the top of the first card, and the "Related families" row is not in any 375 capture. Fix: open these three with `?textScale=1` (as the 320 run in `e2e/41-home-your-families.test.js` does), capture again, and confirm a plain open of Home is not double size on a real phone.

## Should fix

1. **`local-home-yours-related-320.png`: the card "No family yet" sits under "Families added to this tree by your relatives."** It is not a family, and the Home row counts it in "and 2 more". Fix: keep it out of the count and put it last under its own line, or drop it from this page.
2. **Count pill, all family pages: a bare "7" at 14 px.** Approved (v2 1), but under RULES 7.3's 16 px. Watch in the test whether she reads it as people; if not, raise the digit to 16.
3. **`local-f-scrolled.png`: the name in the bar wraps to two lines at normal text.** No capture of a long name ("Puthenpurackal family") scrolled at 320. Fix: add that screenshot; the name must wrap, not cut, and not push Share or Edit.
4. **`local-fold-text-200.png`, `local-f-200.png`: the fold chevron stays small while the words double.** Fix: grow it with the text, to 32 at most, as the add row's plus does.
5. **Grey tab (`local-f-tabs.png`):** may read as switched off. Watch in the test before changing anything.

## Notes, no action

- "Show wife and 4 children" at 200% against 3 at 375 is the test adding a child, not a wrong count. The same goes for Gomez 3 and 4.
- `local-home-yours-320.png` is captured scrolled; the mark under the top bar is the title's tail, not a stray character.
