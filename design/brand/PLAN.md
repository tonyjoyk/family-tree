# Brand kit: one place to swap Veedu's logo and link preview

Tony is designing logos and brand details in ChatGPT. This plan makes swapping them in a quick, safe routine: drop the new files in one folder, run one command, check one preview sheet, deploy.

## Every place the brand shows today
| # | Where | File today | Size |
|---|---|---|---|
| 1 | **WhatsApp / link preview thumbnail** | none set, so WhatsApp falls back to the square app icon | needs a 1200 × 630 image + preview tags |
| 2 | iPhone home screen ("Add to Home Screen") | `app/public/apple-touch-icon.png` | 180 × 180 |
| 3 | Android / installed web app icon | `app/public/icons/icon-192.png`, `icon-512.png` | 192, 512 |
| 4 | Android adaptive icon (shape-masked) | `app/public/icons/maskable-512.png` | 512, logo inside the middle 80% |
| 5 | Browser tab (favicon) | `app/assets/images/favicon.png` (and icon-192 link) | 16, 32, 48 |
| 6 | Native app icon, splash (later, if we ship store apps) | `app/assets/images/icon.png`, `splash-icon.png`, `android-icon-*.png` | 1024 etc. |
| 7 | **Top bar mark** next to the word "Veedu" in the app | drawn in code (`app/src/beta/ui/svgs.ts`) | small, any size |
| 8 | Empty family illustration (house with a plus) | drawn in code (`svgs.ts`) | optional: keep or restyle |
| 9 | Name, tagline, colours in the installed app | `app/public/manifest.json` (name, description, theme colours) | text and colours |

## What Tony supplies (minimum three files)
Put them in `brand/` (one folder in the repo):
1. **`mark.svg`**: the logo mark alone, transparent background. SVG is best (sharp at every size); a 1024 px transparent PNG also works.
2. **`app-icon.png`**: the app icon as a 1024 × 1024 square, with its background, no rounded corners (phones round them). If missing, we build it from the mark + the background colour.
3. **`preview.png`**: the WhatsApp/link preview image, 1200 × 630, with logo, "Veedu" and a short line. If missing, we build it from a simple template (mark + name + tagline on the brand colour).

Optional: `wordmark.svg` (the word "Veedu" in the logo style, for the top bar and preview) and `brand.json`:
```json
{ "name": "Veedu", "tagline": "One family tree that your whole family builds together.",
  "colours": { "tile": "#…", "mark": "#…", "accent": "#…" } }
```

## One command makes everything
`npm run brand` (a small script in `app/scripts/brand.js`, using the browser that is already installed, no new packages):
- Makes every icon size above from `app-icon.png` (and the maskable one with the right safe margin), the favicons from `mark.svg`, and copies `preview.png`.
- Writes the link preview tags into `app/public/index.html`: `og:title`, `og:description`, `og:image` (1200 × 630), `twitter:card`. That turns the small WhatsApp square into a large picture card.
- Updates `manifest.json` (name, description, colours) and the app's top-bar mark from `mark.svg` / `wordmark.svg`.
- Renders **`brand/preview-sheet.png`**: every placement in one picture (a WhatsApp preview mock, light and dark home screens, a browser tab, the top bar, at real sizes), so Tony approves before anything goes live.

## Routine for each new version
1. Tony sends the files in chat (or uploads them to the repo).
2. I put them in `brand/`, run `npm run brand`, and send the preview sheet.
3. Tony says go: one deploy and one live check (paste the link in WhatsApp). Note: WhatsApp caches previews for a while; a new chat or a few hours shows the new card.

## Build steps (once)
1. The `brand/` folder with today's files as the starting version (nothing changes visually).
2. The script, the preview tags, the manifest update, and the top-bar mark reading from `brand/`.
3. The preview sheet.
4. Tests: the script runs, every expected file exists at the right size, the tags are present. Local only, then one deploy.
