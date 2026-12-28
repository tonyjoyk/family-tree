# Veedu app icon: five concepts

Tony asked for a few better app icon suggestions, using logo design principles. Nothing here is in the app yet: these are options to choose from.

**Look at:** `png/app-icon-concepts.png` (each concept at 1024 master size, 180, 48 and 16 px, on a light and a dark home screen, in one colour, with today's icon first for comparison).

## The principles we checked

Simple (four shapes or fewer) · reads at 16 to 48 px and on a home screen · works in one colour · not the usual house or tree · means home, family and connection · Kerala without stereotype · balanced negative space · one stroke weight (24-unit grid, 2-unit round strokes, glyph inside the 4 to 20 safe zone; palette: `ink` #111111, white, `accent` #14B8A6).

## The concepts

| # | Name | Idea | Main strength | Main risk |
|---|---|---|---|---|
| 0 | Today: roof and dot | One person at home | Calm, already known | Close to common "home" symbols; thin at 16 px; no family or connection |
| 1 | Roof of three | The roof line is a family branch: elder at the ridge, two descendants at the eaves | Home and tree in one shape | Looks like "share" or a network |
| 2 | Nalukettu courtyard | A tharavadu from above: four roofs around the courtyard | Most distinctive, most Kerala, holds in one colour | Needs its story once; can read as "full screen"; leaves the roof line |
| 3 | Open doorway | An arched door with three generations inside | Welcoming, easy to name | Reads as a face or ghost; dots blur at 16 px |
| 4 | Two roofs, one V | Two family roofs meet; the valley is a teal V, the thread that joins them | Keeps roof and thread; boldest at 16 px; carries the V | In one colour it is an M |
| 5 | Lamp at home | Today's roof with a nilavilakku flame | Warm, smallest change | The lamp already means "In memory" in the app; busiest |

Also considered and dropped before drawing: a tree whose canopy is a roof (stacked chevrons read as a Christmas tree).

## Recommendation

1. **Two roofs, one V** (concept 4). It grows out of the two motifs Veedu already has, is the strongest small, and says what the app is about: families joined. Use the teal version everywhere; the one-colour version is for stamps only.
2. **Nalukettu courtyard** (concept 2), if Tony wants a fresh, fully ownable mark and is happy to tell its story once.

## Open points

- All tiles are white on ink, as today. An ink tile is hard to see on a dark home screen (see the dark mock); a white or teal-tint tile is worth testing for the chosen concept.
- Not yet tested with older family members. Do that with the chosen one or two before export.
- After the choice: refine weights, update `design/veedu/assets/` and DESIGN.md "Mark", then export the app icon set (a build task in `app/`).

## Files

- `svg/N-name.svg` app tile · `-mono.svg` ink on white · `-mono-reverse.svg` white on ink · `-glyph.svg` no tile (for the top bar). `0-today*.svg` is today's icon redrawn on the same grid.
- `build.js` writes the SVGs and renders the PNG: `node design/app-icon/build.js`.
