# Veedu brand kit

**Status: A3 "Unified Bond", live since 28 Dec 2026 (Tony approved).** The brand playbook is [`playbook/Veedu-Brand-Playbook-v1.0.pdf`](playbook/Veedu-Brand-Playbook-v1.0.pdf) (v1.0, 28 Dec 2026); read it before any brand, icon, illustration or sharing work. Its colour values are reference candidates until matched to the shipped tokens (playbook p.12), and trademark screening is still open.

Everything the app shows of the brand comes from this folder. To swap in a new version:

1. Put the new files here (same names, or change the paths in `brand.json`).
2. From `app/`: `npm run brand` (add `-- --capture http://127.0.0.1:PORT` with a local server running to photograph the real top bar).
3. Check `preview-sheet.png`. Then build, test locally, and deploy once approved.

## Folders

| Folder | What | Source |
|---|---|---|
| `marks/` | Colour, black and white mark and lockup, outlined wordmark (DM Sans Bold candidate), stacked lockup, 1024 px transparent mark PNG | candidate package v0.3 |
| `icons/` | App tile studies (deep teal = recommended), 1024 px app icon PNG, adaptive foreground (white mark, middle 66%), deep-teal micro-mark favicon SVG and actual-size PNGs | candidate package v0.3 |
| `sharing/` | `veedu-preview-1200x630.png`, the WhatsApp / link preview image | made by `npm run brand` from the colour lockup on white (the package had none) |
| `tokens/` | `candidate-tokens.json` (role proposals only, **not applied** to the app), the package manifest and readme | candidate package v0.3 |
| `previous/` | The roof-and-dot mark, app icon and top bar this version replaced (for the old/new comparison) | the app before v0.3 |
| `review/` | Real top-bar screenshots from the local app | `npm run brand -- --capture` |

`brand.json` holds the name, the one-line description ("One family tree that your whole family builds together."), the icon tile colour and which file feeds each placement.

## What `npm run brand` writes

- `app/public/`: `og-image.png` (copy of the preview), `apple-touch-icon.png` (180), `icons/icon-192.png`, `icon-512.png` (from the deep-teal tile SVG, same artwork as `icons/veedu-app-icon-1024.png`), `icons/maskable-512.png` (adaptive foreground on #005F59), `favicon.svg` and `icons/favicon-16/32/48.png` (deep-teal micro-mark)
- `app/assets/images/`: `icon.png` (1024), `favicon.png` (48, Expo makes `/favicon.ico` from it), `splash-icon.png` (colour mark), `android-icon-foreground/background/monochrome.png`
- `app/public/index.html`: icon links and the link-preview tags (`og:*`, `twitter:card summary_large_image`) between the `brand:start` / `brand:end` markers. Every link gets the same card: no family name, photo or tree key.
- `app/public/manifest.json` and `app/app.json`: name and description (theme and background colours stay white; the Android adaptive icon background follows the tile colour)
- `app/src/beta/ui/brand.ts`: the top-bar artwork (the colour lockup, 28 px high, so the mark is about 27 px wide)
- `brand/preview-sheet.png`: every placement at real size, old and new side by side

Rules kept from the playbook: use the files as supplied (no redrawing, stretching, recolouring or effects); the UI font stays Hanken Grotesk; buttons stay black and links blue; WhatsApp caches previews, so a new card can take a while to show.
