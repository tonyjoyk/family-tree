# Kit notes for screen designers (after FS-01)

Source of truth: `kit.css` and `html/00-kit.html`. The class contract is in `_bmad-output/planning-artifacts/ux-audit-round2.md`. This file is a quick reference.

## Contract classes

| Class | Use |
|---|---|
| `.p-fam` | Hint line. Make it the last child of `.p-text` in `.person`, e.g. "Her family: husband, 2 sons". 16 regular. It is not a tap target. |
| `.house-more` | Last child of `.house`, after the two `.person` rows, e.g. "See Achachan's family, 7 people". |
| `.viewer` | Goes in `.topbar` after the h1: `<a class="viewer" aria-label="Using the app as Tony. Change."><span class="avatar">T</span>Tony</a>`. Add `.viewer.own-row` when the name will not fit beside the title. |
| `.viewer-line` | Foot of Home, before `.sync-line`: `<p class="viewer-line">Using the app as Tony. <a>Change</a></p>` |
| `.crumb.home` + `.ico-home` | First crumb: `<a class="crumb home"><span class="ico ico-home"></span>My family</a>` |
| `.crumb.more` | Collapsed middle of the trail, written in words, e.g. "2 more". Never use "...". |
| `.f-photo-add` | `<a class="f-photo-add">Add photo</a>` as a direct child of `.f-top`, right after the avatar. Leave it out when the person has a photo. |
| `.r-legal`, `.r-legal.is-match` | "Full name: Riya Thomas" as the last line in a `.result`'s `.p-text`. Add `.is-match` (bold) when the search matched the full name. |
| `.suggest` | Phrase suggestion row under the search field. |
| `.note.saved` | Inline save confirmation, e.g. `<p class="note saved">Photo added to Joymon.</p>` |
| `.stated` | `<p class="stated">He is with us. <a>Change</a></p>` |
| `.avatar.has-photo` | Hatched stand-in for a real photo. |
| `.avatar.sm` | 32px avatar. |

## Patterns that use existing classes
- **F1 "Who is using the app?"**
  - Each row is a `.sheet-row` containing an `.avatar` and an `.s-text`. Put the called name in `<b>` and the full name in `.s-sub`.
  - The current viewer's row is `.is-current`, with "Using the app now" as its sub-line.
  - The last row is "Someone else", with `.ico-search`.
- **One-fact text sheet:** a `.sheet` holding `.sheet-head`, one `.field` and a `.btn.primary` Save, drawn over `.kbd`.
- **Placeholder card:** `.person.is-placeholder` with NO link inside. On the placeholder's own view, `.focus.is-placeholder` carries the "Add her name" action.
- **Add-relationship sheet:** `.sheet-row` rows, words only, each with two lines (`.s-text` + `.s-sub`).
- **Empty box with a button:** `.empty` containing a `.btn.secondary.small`.
- **"Annu calls him X":** a plain `.row` placed after `.steps` in the "How you are related" card.

## Rules
- **No horizontal strips.** `.strip`, `.mini`, `.m-*`, `.house-title`, `.sub-head` and `.p-action` are deprecated. Remove every use of them from your screens.
- **Tap marker:** add `.tapped` plus `<span class="tap">n</span>`. It has ONE position, set by the kit. Delete any inline `.crumb.tapped` or `.act.tapped` overrides. Leave about 20px clear above a tapped element.
- **Kit and colour:** do NOT edit `kit.css`. Anything screen-specific goes in a `<style>` in your own head, grayscale only.
- **Meta tags:** no quote marks inside meta content. Keep titles under about 28 characters.
- **Render and check:**
  - Render with `node design/render.js <ID>`.
  - READ each `png/raw` file to check it.
  - Run `python3 design/check_grayscale.py`.
