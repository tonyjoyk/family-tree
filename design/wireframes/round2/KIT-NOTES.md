# Kit notes for screen designers (after FS-01)

Source of truth: `kit.css` and `html/00-kit.html`. The class contract is in `_bmad-output/planning-artifacts/ux-audit-round2.md`. This file is a quick reference.

## Contract classes

| Class | Use |
|---|---|
| `.p-fam` | Hint line. Make it the last child of `.p-text` in `.person`, e.g. "Her family: husband, 2 sons". 16 regular. It is not a tap target. |
| `.house-more` | Last child of `.house`, after the two `.person` rows, e.g. "See Achachan's family, 7 people". |
| `.viewer` | Always `.viewer.own-row`, in `.topbar` after the h1: `<a class="viewer own-row" aria-label="Using the app as Tony. Change."><span class="avatar">T</span><span class="v-who">Using as <b>Tony</b></span><span class="v-dot">&middot;</span><span class="v-change">Change</span></a>`. Reads "Using as Tony · Change". |
| `.viewer-line` | Deprecated. Do not use. The foot-of-Home line is removed. |
| `.crumb.home` + `.ico-home` | First crumb: `<a class="crumb home"><span class="ico ico-home"></span>My family</a>` |
| `.crumb.more` | Collapsed middle of the trail, written in words, e.g. "2 more". Never use "...". |
| `.f-photo-add` | `<a class="f-photo-add">Add photo</a>` as a direct child of `.f-top`, right after the avatar. The empty centre avatar carries a camera badge, and avatar plus words are one target that opens the photo sheet. Leave it out when the person has a photo. Do not re-declare it per screen. |
| `.group-head.plain` | Sentence-case 18px group headers, used on Dates. |
| `.d-when`, `.d-soon` | Relative time on a row, e.g. `12 January<span class="d-when">, in 5 weeks</span>`. `.d-soon` is the Dates-row version; at 200% it stacks on its own line. |
| `.r-legal`, `.r-legal.is-match` | "Full name: Riya Thomas" as the last line in a `.result`'s `.p-text`. Add `.is-match` (bold) when the search matched the full name. |
| `.suggest` | Phrase suggestion row under the search field. |
| `.note.saved` | Inline save confirmation, e.g. `<p class="note saved">Photo added to Joymon.</p>` |
| `.stated` | `<p class="stated">He is with us. <a>Change</a></p>` |
| `.avatar.has-photo` | Hatched stand-in for a real photo. |
| `.avatar.sm` | 32px avatar. |
| `.topbar .step` | First run only. The step in words on the right of the bar: `<a class="back">..Back</a><span class="step">Step 2 of 4</span>`. No progress bar. At 200% it takes its own row under Back. |
| `.ob-head`, `.ob-title`, `.ob-help` | First run only. The page title sits in the body, not the bar: `<div class="ob-head"><h1 class="ob-title">Your father</h1><p class="ob-help">...</p></div>`. Title 28 bold, helper 18. |
| `.ob-quiet` | First run only. A plain 16 line under the fields, e.g. "Everything stays on this phone. No account is needed." |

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
- **First run foot pair (O2 to O5, O10):** `.foot` holds one `.btn.primary` (Next) and then one `.btn.text` skip link ("Skip, add him later"), centred, 48 tall.
- **Choice rows on a page (O5):** `.sheet-row` rows straight in `.body`, each with `.s-text` and `.s-sub`. The chosen row is `.is-current` with an `.ico-check` on the right. The same rows go in a `.sheet` for O9.
- **"Add next" prompt on Home (O7):** an `.empty` holding one sentence, a `.btn.secondary.small` and a `.btn.text.small` "Not for me".
- **Family words foot line (O7, A1, A2, A9, A10):** a `.stated` line before the sync line: `<p class="stated" id="words"><span>Family words: Malayalam, Kerala Christian.</span> <a>Change</a></p>`. Keep the words in a `<span>` so "Change" wraps whole.
- **Family on the add form (D2, D4, G4, O8):** a `.stated` line after "He is with us": `<p class="stated"><span>Family: <b>Kokkad</b>.</span> <a>Change</a></p>`.

## 200% text (`body.t200`)
- Chrome scales with the content: trail, Back and viewer at 1.75x, page title 1.6x, tab labels 1.5x, buttons and inputs 2x. Targets stay 48 or taller.
- The trail is two lines: the home crumb, then the current name (wraps). No middle crumbs, no "2 more".
- Sheets open as full pages with Close at the top left. Form rows stack one per row.
- Drawn on A9 and G1 to G4. The rules are in the "200% text" block of kit.css.

## Rules
- **No horizontal strips.** `.strip`, `.mini`, `.m-*`, `.house-title`, `.sub-head` and `.p-action` are deprecated. Remove every use of them from your screens.
- **Tap marker:** add `.tapped` plus `<span class="tap">n</span>`. It has ONE position, set by the kit. Delete any inline `.crumb.tapped` or `.act.tapped` overrides. Leave about 20px clear above a tapped element.
- **Kit and colour:** do NOT edit `kit.css`. Anything screen-specific goes in a `<style>` in your own head, grayscale only. The one exception is the marked "First run (O1 to O10)" block appended at the end of `kit.css` (26 Dec 2026). It only adds classes and changes no Round 2 screen.
- **Meta tags:** no quote marks inside meta content. Keep titles under about 28 characters.
- **Render and check:**
  - Render with `node design/render.js <ID>`.
  - READ each `png/raw` file to check it.
  - Run `python3 design/check_grayscale.py`.
