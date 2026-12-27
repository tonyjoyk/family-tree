# Avatar figures, version 2: wireframes

For `_bmad-output/planning-artifacts/avatar-v2-spec.md` (the lead's correction at its top overrides the body). Backlog item "Avatar figures, version 2". Next: Tony picks A or B → UX audit → build.

Rebuild: `node design/wireframes/avatar-v2/build.js`. It reads the kit, page builders, CSS stack, line drawing and sheet styles from `../backlog-batch-1/build.js` (and through it, from the search-first set) and runs them with this set's avatar. Nothing is copied. Only `avatar-v2.css` is new.

## Sheets

- `png/avatar-v2-options.png`: today (batch 1 live: `beta-49`, `beta-10`) against option A and option B, on the family page and the person page. The contrast table is at the top.
- `png/avatar-v2-states.png`: the figures on the 24 grid with the colours and contrast; states for A and B (man, woman, no gender, photo, three "Name not added", In memory, family squares); true size at 1x, a 1.2 px blur, greyscale, and a 2x zoom; the family page in greyscale; 320 px; 200% text (family page and person heading).

Each frame is also its own PNG in `png/`, at 2x.

## What changed

- **One meaning per avatar: man or woman.** Blue for a man, pink for a woman. Person circles no longer take the birth family's tint. Family squares keep their tint and letter.
- **New figures, after Tony's sample.** Man: a head outline with short hair as a solid fill over the top, down to the temples, with a parting. Woman: a solid bob (fringe over the forehead, sides down to the jaw and turned in under it, the jaw closing the face). Both have the same open shoulder arc with a small gap under the head. Strokes and fills are in one colour. There is no face and no neck.
- **Two options:**
  - **A, like the sample:** the coloured figure alone, with no circle. The slot stays 48 (72 in the heading), so rows, steps and thread lines don't move. The figure fills the slot: a 40 box with a 3 px stroke (a 60 box with 4 px at 72).
  - **B:** the same figure on the light tint circle, with batch 1's box: 28 with a 2 px stroke (42 with 2.5 px at 72).
- **Same in both:** no gender keeps the first letter on slate. "Name not added" is the dashed ring on white with the figure at full colour and no tint; with no gender it shows "?". A photo comes first and has a 1 px hairline edge (the photo in the frames is a drawn stand-in, not a person). In memory is never greyed. Sizes don't grow with the text.

## Colours (as proposed in the spec, unchanged)

| Token | Hex | Contrast |
|---|---|---|
| `manInk` | #1746B0 | **8.27:1** on white (option A); **6.66:1** on `manTint` (option B) |
| `womanInk` | #A8174F | **7.24:1** on white (option A); **5.78:1** on `womanTint` (option B) |
| `manTint` | #DCE7FF | circle ground, option B only |
| `womanTint` | #FFDDE8 | circle ground, option B only |

Every value is checked in `build.js`, and the build stops if any is under 3:1. Greyscale values: figures 78 and 87, tints 231 and 230. So blue and pink look the same in grey, and the hair shape alone says man or woman. The greyscale frames show this holds.

## Open points for Tony

1. **A or B.** Recommendation: **B**. Every person keeps one shape: figure, photo, letter and placeholder are all 48 circles, and the teal couple thread joins circle to circle. The tint makes blue and pink show from arm's length. A is closer to the sample and its figure is larger. But in one column it mixes bare figures with circles (photo, slate letter, dashed placeholder), and the thread ends in empty space under a figure.
2. **The pink.** #A8174F reads darker and redder than the sample's pink. If Tony wants it lighter, other colours still pass 3:1 on white and on the tint, for example `blue` #1F5AE0 (5.84 on white, 4.70 on tint) with #C2185B (5.87 and 4.69). They are not drawn here.
3. **The sample screenshot** is not in the repo. It's a third-party app, used only for the figure's shape and proportions.

## Files

- `svg/figure-man.svg` and `svg/figure-woman.svg`: the figures on the 24 grid in `currentColor`, for the builder. The box and stroke per slot are in the file comment.
- `svg/avatar-a-{man,woman}-{48,72}.svg`: option A, the figure alone.
- `svg/avatar-b-{man,woman}-{48,72}.svg`: option B, the figure on its tint circle.
- `svg/avatar-placeholder-{man,woman}-{48,72}.svg`: "Name not added", the same in both options.
- `avatar-v2.css`: the tokens and avatar styles for these frames (on top of the batch 1 stack).
