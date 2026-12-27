# Avatar figures, version 2: spec

> **Decision (27 Dec 2026, Tony): option B2**, chosen from the six quieter variants on `design/wireframes/avatar-v2/png/minimal-options.png` (B0 was the earlier lead's call: option B with the lighter pair, #1F5AE0 on #DCE7FF and #C2185B on #FFDDE8; Tony found it took too much attention from the names). B2 is option B, paler: `manInk` **#5985E8** on `manTint` **#EEF3FF** (3.18:1; 3.53:1 on white), `womanInk` **#D6628F** on `womanTint` **#FFF0F5** (3.17:1; 3.50:1 on white). Figures from `svg/figure-man.svg` and `svg/figure-woman.svg` (currentColor, one filled hair path each), 32 box with a 2 px stroke in the 48 circle and 48 box with 2.5 px in the 72 circle (audit fix 1). No gender: slate and the letter. "Name not added": dashed `border` ring on white, the figure in the B2 ink, or "?" in `inkMuted`. In memory: never greyed. Family squares keep the family tint and letter. Photo (1 px ring) > figure > letter. The inks are never used for text. **This block and the build plan (`plan-avatar-v2-b2.md`) win over everything below**: ignore the darker hexes in the spec body, the `avatar-b-*` and placeholder SVGs, `avatar-v2.css` and the README table.

> **Correction from the lead after checking Tony's sample screenshot (27 Dec 2026). This overrides the icon description below where they differ.**
> Tony's sample (a health app's patient list) shows:
> - **Man:** head outline with **short hair drawn as a solid fill** across the top of the head, and a shoulder arc under it.
> - **Woman:** the same head with a **solid bob haircut** (fringe over the forehead, sides down to the jaw), and the same shoulder arc.
> - **No circle behind the figure.** The figure itself is coloured: medium blue for the man, medium pink for the woman. Strokes and hair fills are the same colour.
>
> So the man **keeps a filled hair shape** (not a plain head), and the woman's hair is a filled bob (not a thin arc). The drawer draws two options for Tony:
> - **A, like the sample:** the coloured figure alone in the 48/72 box, no tint circle.
> - **B:** the same figure on the light `manTint`/`womanTint` circle.
>
> The colours (`manInk` #1746B0, `womanInk` #A8174F, tints #DCE7FF / #FFDDE8) stay as proposed below unless contrast on white fails for option A (figure on white needs at least 3:1). The sample screenshot is not in the repo; the drawer gets it from the lead's scratchpad.


Sally (UX), 27 Dec 2026. Backlog item "Avatar figures, version 2". Replaces the figure and colour parts of DESIGN.md "Avatar" (batch 1). Next: wireframe sheet in `design/wireframes/avatar-v2/` → Tony → UX audit → build.

## Problem and decision

Tony, on batch 1 live: "The colours are confusing. Colour and icon inside are not consistent." Today the circle's tint shows the birth family and the figure shows man or woman, so a woman sits on blue (Mini, Rosamma) and a man on yellow (Saji). Two cues, two meanings, one small circle.

**Decision:** the person avatar says one thing: man or woman. Blue for men, pink for women, and the same head-and-shoulders figure for both, with short hair on the woman. The family tint leaves person avatars.

## 1. The icon

One figure, drawn on the 24 grid, outline only (`fill="none"`, round caps and joins). No fill anywhere in the set.

| Part | Man | Woman |
|---|---|---|
| Shoulders | `M4.5 22.5c0-4.2 3.4-6.5 7.5-6.5s7.5 2.3 7.5 6.5` (as batch 1) | the same |
| Head | circle, centre 12, 8.5, radius 4.5 | the same circle (batch 1 used a smaller, lower head: drop that) |
| Hair | **none.** The batch 1 filled cap is removed | one outline arc around the head, radius 6.3 from the head's centre, from ear to ear over the crown, ends at y 12.6 on both sides (jaw level). It stops at least 1.5 grid units above the shoulders: short hair, not long |

- The only difference between the two is the woman's hair. Her head outline is 12.6 units wide against his 9, so the silhouettes differ without colour.
- Sizes are unchanged and do not grow with the text:

| Circle | Where | Figure box | Stroke | `stroke-width` on the grid |
|---|---|---|---|---|
| 48 | rows, pickers, Search, Dates, children sheet, find screen | 28 × 28 | 2 px | 1.7143 |
| 72 | person heading | 42 × 42 | 2.5 px | 1.4286 |

- The hair's outer edge stays at least 8 px clear of the circle edge at 48; only the shoulders come near it.
- Still our own drawing after Health Icons "person" (CC0); the credit in DESIGN.md stays.
- **Open point for the drawer:** Tony's screenshot is not in the repo. Get it from Tony or the coordinator and match the proportions (head size, shoulder width, where the hair ends) before the sheet goes to him. If his sample shows a mark on the man, tell Sally before drawing it.
- **Agreed step-up** if the greyscale check (section 5) fails at 48: fill the band between the hair arc and the head in the figure colour. Nothing else changes.

## 2. Colour tokens

Four new tokens in `tokens.json`, `tokens.ts` and the app theme. Blue is our `link` blue; pink is the same weight of colour moved to rose. Tints are one step stronger than the family tints so they read as blue and pink at 48.

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `manTint` | #DCE7FF | circle ground, men | 1.24 on white (decorative ground) |
| `manInk` | #1746B0 | figure, men | 6.66 on `manTint`, 8.27 on white |
| `womanTint` | #FFDDE8 | circle ground, women | 1.25 on white |
| `womanInk` | #A8174F | figure, women | 5.78 on `womanTint`, 7.24 on white |

- Both figures pass 3:1 for non-text by a wide margin. No text is ever set in these colours or on these tints.
- **Greyscale:** the two tints (grey 231 and 230) and the two figures (78 and 87) are the same in grey, as intended. Shape carries it: hair or no hair. The row label still says "man" or "woman" when line 2 names no relation (batch 1 rule, unchanged). RULES 7.2 holds.
- **No gender added:** `memoryTint` slate #ECEFF5, the first letter in `ink` (19/700 at 48, as now; 16.4:1). No third figure, never "?".
- **"Name not added":** white ground, dashed 1.5 px `border` ring (unchanged). Inside, the man or woman figure in `manInk` or `womanInk` at full strength, no tint. The dashed ring, the white ground and the muted name say "not a real entry yet"; the figure keeps its meaning. No gender: "?" in `inkMuted`. This replaces the faint `border`-grey figure and needs no extra token.
- **In memory:** same colours as anyone else. Never grey an avatar; the tag and lamp do that job.
- DESIGN.md principle 3 gains pink: "Teal, blue, pink, yellow and coral appear only in avatars, the thread, tags and spot illustrations." RULES 7.1 is unchanged.

## 3. Family tint

- Person circles no longer take `tintIndex`. Family squares (family cards, the `FAMILIES` group, pickers) keep their family tint and letter, and the order of tints is unchanged.
- Where someone was born is still said in words: the `FAMILIES` rows on the person page ("Born in this family"), the heading's "Kokkad family", and "from the Chempakamattom family" on line 2. No wording changes.
- On the family page a married-in row ("Joy's wife") loses its different tint. Accepted: the teal thread and "Joy's wife" already say she married in, and her own page names her family. Do not add a third line.
- **Couple thread:** stays 2 px teal `accent`. It now always joins a blue and a pink circle, which reads better than before. **Thread lines** stay `border` grey. No change to RULES 5.5.
- A blue or coral family square can sit near a man's or woman's circle (person page, `FAMILIES`). Accepted: squares hold a letter, circles hold a figure, and the person tints are stronger. The auditor checks this frame.
- This closes the fix "One tint per person on every screen" (Mariakutty mint on one page, slate on another): a person now has one colour everywhere.

## 4. Unchanged

- Order: photo, then figure, then letter. A photo covers the tint completely; its 1 px ring stays as built. A photo that fails to load falls back to the figure on its gender tint.
- Sizes, the upload spinner, the cropper, the add row's plus, and all screen-reader behaviour (avatars hidden, "man" / "woman" in the label rules).
- The release gate stays open: "Open Thomas" on a page of four brothers. Brothers now look identical (same blue, same figure); names do the work until photos.

## 5. Frames for the drawer

One sheet, 375 wide unless said. Use the batch 1 demo tree (Kokkad family) so before and after match.

1. **Icon sheet:** man and woman at 48 and 72, on tint; no gender; both placeholders and "?"; a family square. Enlarged 4× with the 24 grid beside them.
2. **Family page** (as `beta-49`): Ouseph and Mariakutty with the couple thread, Joy and Mini, Tony, Tina and Saji, thread lines, `NOT LINKED YET` with the household and Rosamma. One row with a photo.
3. **Person page** (as `beta-10`): Joy's heading at 72, parents, wife, children, and `FAMILIES` with the mint K and blue C squares.
4. **Search** results and **Dates**, each with men, women, one no-gender letter and one photo.
5. **Placeholder** (as `beta-57`): "Name not added" father above his sons; and one for a mother.
6. **320 px:** the family page, stepped rows.
7. **200% text:** family page (flat list) and the person heading (avatar above the name).
8. **Greyscale:** frames 1 and 2 with all colour removed.
9. **Before and after:** frame 2 beside batch 1's `beta-49`, and the heading beside `beta-10`.

README in the folder: what changed, the four hex values, the open point on Tony's screenshot.

## 6. Acceptance

**UX audit (wireframes, then built screens):**

1. Every man is blue with the plain figure; every woman is pink with the hair figure; on every screen. No woman on blue, no man on pink, no person circle in mint, yellow, coral or lilac.
2. The man has no cap and no fill; the two figures differ only by the hair.
3. In the greyscale frame, a reviewer sorts all the avatars on the family page into men and women with no mistakes at 48, at arm's length. If not, apply the step-up in section 1.
4. Figure on tint is 3:1 or better (`check-contrast.js` passes).
5. No gender: slate and a letter. Placeholder: dashed ring on white with the coloured figure or "?"; it cannot be mistaken for a named person.
6. Family squares keep tint and letter; nobody mistakes a blue square for a man (frame 3).
7. The couple thread and thread lines are unchanged and still clear between a blue and a pink circle.
8. A photo row shows no tint or figure; the ring is there.
9. 320 px and 200% text: avatars keep 48 and 72, nothing clipped, no new wraps against batch 1.
10. The same person has the same avatar on the family page, their own page, Search and Dates.

**Builder:**

- `app/src/beta/ui/avatar.ts`: new paths (no cap, new woman head and hair); colour by gender. `Avatar` in `kit.tsx`: circles ignore `tintIndex`; squares keep it. Drop the faint `border` figure.
- Tokens: the four values in `design/veedu/tokens.json`, `tokens.ts` and `app/src/theme/`. Add to `check-contrast.js`: `manInk` on `manTint`, `womanInk` on `womanTint`, each on `bg` (min 3), and `ink` on `memoryTint` is already there.
- Unit tests (`ui/__tests__/avatar.test.ts`): man → blue pair, woman → pink pair, none → slate and letter, placeholder variants, square → family tint; the man's SVG has no filled path; photo still wins.
- e2e: `09-a11y-phones` (the figure count must not depend on the cap path; add: no person circle uses a family tint), `13-photos` (fallback figure is the blue man), `03-family-order` (thread positions unchanged). Run these plus a smoke test while fixing; the full suite once before live.
- Screenshots: re-run `app/scripts/beta-screenshots.js` for every `beta-*` and `onboarding-*` shot that shows a person avatar; check 375, 320 and 200% by eye before handing over.
- Docs in the same change: DESIGN.md (Avatar table and bullets, Person row "on the family tint", Family tints paragraph, principle 3, Colors table), RULES.md 7.2 "Do" line (add: man and woman differ by shape, not only blue and pink), and the backlog (this item, and the "one tint per person" fix).

## Open questions for Tony

1. Is the hair on the woman right against your screenshot, and is a plain head right for the man?
2. Are these the blue and pink you want, or lighter?
