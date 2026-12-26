# Building a route's mood board

Route A (`route-a-thread/`) is the reference. Copy it, then change only what belongs to your route.

```
cp -r route-a-thread route-b-veedu      # then rename the CSS class route-a -> route-b everywhere in the copy
node design/moodboards/build.js route-b           # writes route-b-veedu/index.html
node design/moodboards/check-contrast.js b        # WCAG ratios for your tokens (7 / 4.5 / 3)
node design/moodboards/render-moodboards.js route-b   # png/route-b-veedu.png + png/screens/route-b-*.png
```

Look at the PNG (crop it, it is tall) and iterate. No network fonts, no CDNs, no JavaScript.

## Files a route owns (edit these)

| File | What it holds |
|---|---|
| `route.json` | `class` (`route-b`), `title`, `letter`, `name`, `brand`. |
| `tokens.css` | CSS variables only, on `.route-x`. The contract is listed at the top of `shared/phone.css`. |
| `overrides.css` | The small set of treatments tokens cannot express (FocusCard, separators, header glyphs, Next row, step numbers). Everything scoped under `.route-x`. |
| `contrast.json` | Optional extra pairs for `check-contrast.js`, with the ratio the strategy quotes (`claimed`). |
| `assets/icons.svg` | The sprite. Keep the same symbol ids: `i-home i-people i-search i-calendar i-back i-camera i-plus i-tick i-edit i-close i-warning i-remembrance i-birthday i-person`. Do not hard-code `stroke-width` or caps in symbols; the CSS sets them (`--icon-w`, `--icon-w-active`). Colour fills with `style="fill:var(--accent-3)"`. |
| `assets/*.svg` | `mark.svg`, `wordmark.svg`, `app-icon.svg` (+ `app-icon-dark.svg` if the route has one), `illo-1..5.svg` (viewBox 0 0 240 160). |
| `content.html` | The nine board sections. Copy route A's and change copy, swatches, type specimen, components and the Voice lines. Keep the section ids `s1`..`s9`, the numbering and the order. |
| `README.md` | Decisions, changed values, interpretations. Note any corrected contrast ratio here. |
| `index.html` | Generated. Never edit by hand. |

`content.html` placeholders (resolved by `build.js`): `{{r:key}}` from route.json, `{{svg:assets/x.svg|class=foo}}` inlines an SVG, `{{phone:A1}}` inserts a scaled phone (A1 A5 A7 D2 E3 A9 E2).

## What not to touch (shared by all routes)

`shared/phone.css`, `shared/board.css`, `shared/board.template.html`, `shared/screens.template.html`, `shared/fonts.css`, `shared/fonts/`, `build.js`, `check-contrast.js`, `render-moodboards.js`, `brand-strategy.md`.
If a shared change is needed, put it in your route's `overrides.css` (it loads last). If it is a real bug in a shared file, tell the lead instead of editing it.

## Hooks the shared screens give you

The screen markup is identical in every route. These hooks exist so CSS alone can change the look:
- Tokens: `--ink --bg --surface --border --hairline --muted --on-ink --accent-1..4 --accent-1-text --tint-1..3 --mem-fill --mem-icon --focus-bg --focus-fg --btn-bg --btn-fg --card-bg --card-title-bg --step-bg --radius --radius-sm --radius-btn --radius-field --card-bw --icon-w --icon-w-active --title-ls --font --font-display --display-weight`.
- Avatars carry `data-t="1|2|3"` (hash of the name) and pick `--tint-1..3`. The viewer's own avatar also has class `you` (route C: cobalt ring).
- `.sh-glyph` in every section header (hidden by default; `data-ring="0|1|2"` is the closeness level, for route C). Style it as a dot, leaf, stripe or ring glyph.
- `.f-deco` inside `.focus`: an empty absolutely positioned layer for the centre-block decoration (route C rings, route D leaf). It sits under the text.
- `.crumbs .sep` holds a chevron character: change it with CSS (`font-size:0` plus a pseudo-element, or `content`).
- `.result.is-next` is the first row on Dates. `.d-type .row-ico` is the Ormma/Birthday icon (symbols `i-remembrance`, `i-birthday`). `.tag.mem` holds the `i-remembrance` icon.
- `.steps .n` is the step number circle (`--step-bg`), `.steps li::before` is free for the connecting line.
- `.sect-title` uses `--card-title-bg`. `.avatar .cam` is the camera badge.
- Phone screens are 375 x 812 CSS px, shown at 280 px on the board (scale 0.7467). `render-moodboards.js` also exports each one unscaled (2x) for Miro.

## Board spec deviations already made in the reference (keep them for comparability)

- Phones are 280 px wide, not 300: five 300 px phones do not fit in a 1,440 px column. The phone band bleeds 40 px into the side padding.
- The illustration set is 3 per row at about 464 x 309 (2:3 ratio of 240 x 160), not five at 480 x 320, for the same reason. The sixth cell holds the sparkle marks and style rules.
- A7 and E2 are shown as the top 812 px of the scrolling screen with the sticky button and tab bar (the wireframes render them 1,480 and 1,424 tall).
- The 200% screen is wireframe A9 (Mariakutty's Home, `.t200`).
