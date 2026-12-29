---
name: Veedu
description: A white, near-black, hairline-quiet system for a shared family tree, read by ages 10 to 80+.
status: final for the beta. Tokens in tokens.ts and tokens.json are the source of truth.
colors:
  bg: '#FFFFFF'
  surface: '#F5F6F8'
  ink: '#111111'
  ink-muted: '#4A4D55'
  ink-placeholder: '#6B6F78'
  hairline: '#E4E6EA'
  border: '#868A93'
  primary: '#111111'
  primary-ink: '#FFFFFF'
  accent: '#14B8A6'
  accent-ink: '#085C55'
  accent-tint: '#E2F6F3'
  link: '#1746B0'
  focus: '#1F5AE0'
  yellow: '#FFD23F'
  yellow-tint: '#FFF6D6'
  coral: '#FF6B5E'
  danger: '#931C17'
  memory-tint: '#ECEFF5'
  memory-ink: '#3F4C68'
typography:
  display: { fontFamily: Hanken Grotesk, fontSize: 32px, fontWeight: 700, lineHeight: 38px }
  title: { fontSize: 26px, fontWeight: 700, lineHeight: 32px }
  heading: { fontSize: 20px, fontWeight: 700, lineHeight: 26px }
  name: { fontSize: 19px, fontWeight: 600, lineHeight: 24px }
  body: { fontSize: 17px, fontWeight: 400, lineHeight: 26px }
  meta: { fontSize: 16px, fontWeight: 400, lineHeight: 22px }
  button: { fontSize: 17px, fontWeight: 600, lineHeight: 24px }
  overline: { fontSize: 14px, fontWeight: 700, letterSpacing: 0.8px }
rounded: { xs: 4px, sm: 8px, md: 12px, lg: 16px, full: 9999px }
spacing: { '1': 4px, '2': 8px, '3': 12px, '4': 16px, '5': 20px, '6': 24px, '8': 32px, gutter: 20px }
components:
  button-primary: { background: '{colors.primary}', color: '{colors.primary-ink}', height: 56px, radius: '{rounded.sm}' }
  button-secondary: { background: '{colors.bg}', border: '1.5px {colors.ink}', height: 56px, radius: '{rounded.sm}' }
  text-field: { border: '1.5px {colors.border}', height: 56px, radius: '{rounded.sm}' }
  family-card: { border: '1px {colors.hairline}', radius: '{rounded.md}', minHeight: 80px }
  person-row: { minHeight: 76px, avatar: 48px }
---

# Veedu design system

Rules every screen must follow: [RULES.md](RULES.md)

## Brand and style

Veedu means home. The interface is a clean white room: the family is the only decoration. We take the qualities of the owner's Plaid references (white canvas, near-black type, one solid black button, grey hairlines, small line-art illustrations with a few flat fills) and make them ours with two motifs: the **roof line** (the mark) and the **thread** (a teal line that joins people).

Five principles:

1. **White first.** Every screen is white. Grey is for hairlines and one quiet surface. No cream, beige, rust, terracotta or gold.
2. **Black does the work.** At most one black button per screen, for the one job on it. Pages you only read (Home, a person, Search, Dates) have none. Type is near-black.
3. **Colour is a guest.** Teal, blue, pink, yellow and coral appear only in avatars, the thread, tags and spot illustrations. Never as a ground.
4. **Big and calm.** 17px body, 56px controls, 20px gutters, generous gaps. An 80-year-old reads it without glasses panic.
5. **One flourish.** The success state gets the illustration. Everything else stays quiet.

## Colors

| Role | Hex | On | Ratio | Use |
|---|---|---|---|---|
| `bg` | #FFFFFF | | | Every screen ground |
| `surface` | #F5F6F8 | | | Banner, link box |
| `ink` | #111111 | bg / surface | 18.9 / 17.5 | Text, icons, primary button |
| `inkMuted` | #4A4D55 | bg / surface | 8.5 / 7.8 | Second lines, hints |
| `inkPlaceholder` | #6B6F78 | bg | 5.0 | Placeholder only, never information |
| `hairline` | #E4E6EA | | | Dividers, card and search borders (decorative) |
| `border` | #868A93 | bg | 3.5 | Field and choice borders; the family page's thread lines (decorative, RULES 5.5) |
| `primary` / `primaryInk` | #111111 / #FFFFFF | | 18.9 | Primary button |
| `primaryDisabled` | #C9CCD2 | | graphic | Disabled button |
| `accent` | #14B8A6 | | graphic | The thread, the mark's dot, the success tick |
| `accentInk` / `success` | #085C55 | bg / tint | 7.9 / 7.0 | "Saved" line, date echo |
| `link` | #1746B0 | bg / surface | 8.3 / 7.7 | Inline links, always underlined |
| `focus` | #1F5AE0 | bg | 5.8 | 3px focus ring |
| `yellow` / `yellowTint` | #FFD23F / #FFF6D6 | ink on it | 13.1 / 17.5 | NEW and Today tags, duplicate panel |
| `coral` | #FF6B5E | | graphic | Illustration fills only |
| `danger` | #931C17 | bg | 8.7 | Remove link, error text |
| `memoryTint` / `memoryInk` | #ECEFF5 / #3F4C68 | | 7.5 | "In memory" tag; `memoryTint` is also the ground of a person avatar with no gender |
| `manTint` / `manInk` | #EEF3FF / #5985E8 | ink on tint / bg | 3.18 / 3.53 (graphic) | A man's avatar: the ground and the figure. Never text |
| `womanTint` / `womanInk` | #FFF0F5 / #D6628F | ink on tint / bg | 3.17 / 3.50 (graphic) | A woman's avatar: the ground and the figure. Never text |

All text pairs meet 7:1; the avatar figure pairs are graphics and meet 3:1. Run `node design/veedu/check-contrast.js`.

**Family tints** (`familyTints`): mint #E2F6F3, blue #E8EFFF, yellow #FFF3C4, coral #FFE7E3, lilac #EEE9FF, slate #ECEFF5. Each family takes the next tint in the order it was created. They are used by family squares only (family cards, the `FAMILIES` rows, pickers): a person's avatar takes its colour from man or woman (see Avatar), and where someone was born is said in words ("Kokkad family", "from the Chempakamattom family"). No family: slate. Ink on every tint is 16:1.

## Typography

**Hanken Grotesk**, weights 400, 500, 600, 700 (`@expo-google-fonts/hanken-grotesk`, already installed in the app). Why: it is the closest free match to the confident grotesque in the references, it has open shapes and a tall x-height that survive small sizes and old eyes, clear 1/l/I, and it was the Route A face the owner preferred. Malayalam falls back to Noto Sans Malayalam.

| Style | Size / line | Weight | Use |
|---|---|---|---|
| display | 32 / 38 | 700 | Person's name on S3, "Veedu" on S0 |
| title | 26 / 32 | 700 | Screen title, first thing under the top bar |
| heading | 20 / 26 | 700 | Panel and sheet titles |
| name | 19 / 24 | 600 | Called name in rows and cards |
| body | 17 / 26 | 400 | Sentences |
| meta | 16 / 22 | 400 | Relation lines, hints, counts |
| button | 17 / 24 | 600 | All buttons |
| overline | 14 / 18 | 700, +0.8 | Group headers (caps), tags, tab labels |

Nothing that carries meaning is below 16px. Sentence case everywhere except overlines. Negative tracking only on display and title.

## Layout and spacing

4/8 grid: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Gutter 20. Sections are 28 to 32 apart, a field and its label 8, stacked buttons 8. Targets are 48 or taller; buttons and fields are 56. One column only. At 200% text everything wraps: rows grow, the trail collapses to "Families › 1 more › Joy", avatars and icons keep their size (see `png/s3-person-200.png`).

## Elevation and depth

Flat. Structure comes from 1px hairlines and white space. The only shadow is `shadow.sheet` under a bottom sheet, with a 45% scrim. Cards never have shadows.

## Shapes

Buttons and fields 8. Cards and panels 12. Sheets 20 on the top corners. Tags 4. Avatars are circles for people and rounded squares (12) for families, so the two are never confused.

## Components

**Top bar.** 56 high, white, no border. Centre: the brand lockup from `brand/` (mark plus "Veedu", 28 high; written into the app by `npm run brand`), its name "Veedu" for screen readers. Left: Back arrow on inner screens. Right: one action, 48 high: Close (icon only) on S0c; Share on S1 and Edit (pencil) on S3 and on the family page (S2) as an icon (20) with one word in `button` (17/600 ink; grows with text size up to 135%, like the tab labels, so at 200% it never runs into the centred mark), no border, at least 72 wide. Edit's screen-reader name carries the person ("Edit Joy's details") or the family ("Edit the Kokkad family"). The screen title sits below, in `title`, left aligned. **Sticky name** (option A, Tony 28 Dec 2026; `design/wireframes/edit-and-sticky/`): on the person page and the family page, nothing changes on arrival; once the big name (or "Parambil family") has gone under the bar, it takes the mark's place in the bar in `heading` (20/700 ink), with a hairline under the bar; scrolling back up brings the mark back. At normal text it is centred between Back and the right action; at 150% and over it sits left, after Back, and wraps to two lines, never cut (RULES 6.6); the bar grows. Screen readers: the bar title is hidden (the H1 is still on the page); the document title is "Clara · Parambil family" ("Parambil family" on the family page), announced on arrival.

**Mark.** Candidate A3 "Unified Bond" v0.3 (two heads above a rounded V; teal and mint), installed locally for review and not yet approved; files, rules and the swap routine are in `brand/README.md`. Minimum 24 px for the colour mark, the deep-teal micro-mark at 16 px on light backgrounds, clear space one head diameter. The app icon is the white mark on deep teal (#005F59). The previous mark (black roof line, teal dot) is kept in `brand/previous/`.

**Person row.** Min height 76, padding 12 × 20. Avatar 48, blue for a man and pink for a woman (see Avatar). Line 1 `name`, with the slate "In memory" tag and lamp icon beside it when it applies. There is no "New" tag: the status line ("Added Mini.") confirms a save (removed 27 Dec 2026 at Tony's request: it was distracting and lasted one visit). Line 2 `meta` in `inkMuted`, built from phrases; the dot stays at the end of its phrase. **Relation words** (Tony, 28 Dec 2026): on the family page a child row says only "Son" or "Daughter" (the parent is right there), then the real name, then the age: "Son · Jose · age 45"; a husband or wife names the partner by first name: "Joji's wife · Elizabeth · age 48". Where the parent is not on screen (Search, Dates, the find screen) the parent keeps the whole name, "Antony Ittoop's son"; a father or mother is never named by first name alone, which reads as disrespectful to an elder. Husbands and wives use the first name everywhere ("Joji's wife"), the whole called name when another person in the tree has the same first name. Screen readers always hear the full relation ("Antony Ittoop's son"). **Real name** (option 3, Tony 28 Dec 2026; `design/wireframes/real-names/`): when the full name's given name differs from the pet name, it is line 2's first phrase, in the same quiet style: "Peramachi" / "Monamma · Achachen's wife · age 80". The given name is the first word of the full name with two or more letters, so leading initials are skipped ("C T Varkey" gives "Varkey"); it is left out when it matches any word of the pet name (case and accents ignored) and when there is no full name. Never shortened; it wraps like any phrase and may stand alone ("Sebastian ·" / "Baby's husband · age 54"). Shown on family page rows, person page relation rows, Search and the find screen; not on Dates, "Linked to", household labels, status lines, sheet titles or the trail. **Where it wraps** (one rule, `labels.lineBreaks`; revised after live QA of batch 1, 27 Dec 2026), in order: (1) the fewest lines, unless saving a line would break inside a short phrase; (2) breaks after a " · " first ("Jojy's son · age 34" never breaks as "age / 34"); (3) no line holding a single word when another break does as well ("Ouseph's" / "son · age 61", never "Ouseph's" / "son ·" / "age 61"); (4) ties go to a full first line. A phrase of three words or fewer breaks inside only when it is wider than the line, and then the next phrase joins its last line. A phrase of four or more words flows with the line and keeps its first two and its last two words together ("Wife · from the" / "Chempakamattom family", never "Wife ·" alone; UX audit M1), breaking before a small joining word last ("Father of" / "Appu and Ammu"). An age ("age 34") counts as one word. A word is never cut: one wider than the line takes a line of its own and breaks between syllables (soft hyphens, words of 8 letters and more, "ch", "th" and the like never split). On the web the words are measured once the row is on screen and laid out by that rule; native joins a short phrase's words with no-break spaces (U+00A0), which gives the same lines in most rows. **What stays unavoidable:** at 200% text on a 320 wide screen the line has about 195 px, so a two-word phrase such as "Kokkad family ·" (222) or "30 December ·" (212) does not fit whole and splits ("Kokkad" / "family ·" / "age 88", "Birthday · 30" / "December ·" / "turns 62"); three lines, every word whole, nothing scrolls sideways. Names follow the same no-cut rule. Chevron 20 in `border`; its empty sides run into the gap and the padding, so the glyph sits on the right gutter about 15 after the text (QA of batch 1: 11 more for the text, so "Thomas's daughter ·" fits two steps in at 320). Rows are divided by a hairline that starts at the text, not the avatar. **Married in:** the row sits under the partner, no divider, and a thin teal thread (one device pixel, `accent`) joins the two avatars. **Couple born in the same family** (RULES 5.5): when both have a father or mother on the page, each row keeps its line and adds the husband or wife as one extra line under line 2 ("Annie's husband"): `meta` `inkMuted`, no dot, 4 above (8 at 150% text and over, where 4 is lost beside the taller lines; UX audit m4), not a target. Screen readers hear one label per row, the dots as pauses: "Thomas. Ouseph's son, age 59. Annie's husband."; the real name and the state follow the name in the same stop: "Peramachi, Monamma. Achachen's wife, age 80.", "Ammachi, Annamma, in memory. Achachen's mother."

**Avatar** (backlog batch 1, 27 Dec 2026; figures and colours revised by avatar v2, option B2, same day; `design/wireframes/avatar-v2/`). A circle for a person, a rounded square (12) for a family. What it shows, in this order: the photo, then the figure, then the letter. **Photo** (profile photos, 27 Dec 2026; `photos-architecture.md`; revised after the photos UX audit): the thumbnail (128) in rows and avatars up to 48, the 512 file above that (the person heading), cropped to the circle, with a 1 px inner ring in `hairline` so a pale photo keeps its edge; its blur (thumbhash) shows while it loads, then the photo fades in; if it fails to load, the figure or letter shows instead. The photo path is independent of the figure styling. On the person page the one photo control is a camera badge on the 72 px heading avatar (WhatsApp's pattern; H1, Tony 28 Dec 2026): the camera 20 px in `ink` on a 28 px white circle with a 1 px `hairline` ring, 4 past the avatar's lower right, with or without a photo. It is its own 48 px target centred on the drawing (pressed: `surfacePressed`), so it never fights the tap that enlarges the photo, and comes after the heading in reading order. Screen readers hear "Add a photo of Joy", or "Edit Joy's photo" when there is a photo. It opens the photo sheet: in its header the person's 48 avatar before the title "Joy's photo"; then the choice rows "Take photo" (camera icon; on a phone it opens the camera, the back one) and "Choose photo" (image icon; the photo library or file picker); and, when there is a photo, the last row "Delete photo" in the same list (trash icon and text in `danger`, same height and divider; RULES 2.4 exception), which opens the safe-first confirmation ("Delete Joy's photo?", "Keep Joy's photo" first). Close with the sheet's ✕. The avatar itself: with no photo, a tap opens the same sheet (hidden from screen readers and out of the tab order, so the badge stays the one named control). With a photo, a tap on the photo enlarges it (a named button, "Enlarge Joy's photo"); pressed: `scrim` at half strength. No badge when photos are off, in a read-only month, or on "Name not added"; an existing photo still enlarges. **Photo viewer:** the 512 file centred on a near-opaque black backdrop (96%, so nothing behind it reads), square, as large as fits up to 512 px, corners 8, its blur first while it loads; a white × (28 px icon, 48 px target) at the right of its own 64 px band at the top, below the safe area, never over other text, focused on open; a tap on the backdrop or Escape (from the moment it opens) also closes it, and focus goes back to the avatar. Screen readers hear "Joy's photo, enlarged". Photos in rows do not enlarge. While a photo uploads online, the heading avatar shows a spinner on `scrim`. Status lines name the person: "Saved Joy's photo.", "Deleted Joy's photo.", "Joy's photo couldn't be saved. Try another one.", "Joy's photo was not saved. This month's photo limit is reached.", "Joy's photo was not saved. Photos can't be added right now." The cropper ("Joy's photo", RULES 1.1): the hint "Move the photo until Joy's face is in the circle." (`body`, `ink`); a square crop area with a round mask, at most `min(100%, 400px, 50vh)` so the page can always be scrolled beside it; "Make it bigger or smaller" over a slider (28 px thumb, 6 px track) between two 48 px outlined round buttons, minus and plus ("Make the photo smaller", "Make the photo bigger", 0.5 a tap), with pinch too; "Use this photo" as the black button and "Cancel" as a text button.

| Who | Mark |
|---|---|
| Man (`gender: 'm'`) | `manTint` circle; head and shoulders, no face, in `manInk`: an outlined head with short hair drawn as one solid fill swept across the top, and a short shoulder arc |
| Woman (`gender: 'f'`) | `womanTint` circle; the same shoulders, in `womanInk`, with a solid bob (fringe over the forehead, sides to the jaw) framing an open face. The bob is the one fill |
| No gender added | `memoryTint` (slate) circle, the first letter 19/600 in `inkMuted` (7.3:1), so it never pulls the eye before the name. There is no third figure. A family square's letter stays 19/700 `ink`: there the letter is the mark |
| "Name not added" | White ground, dashed 1.5px `border` ring. Inside, the man or woman figure in `manInk` or `womanInk`, full strength, no tint. No gender: "?" in `inkMuted` |
| Family (square) | The family's tint and its first letter. Squares are families, circles are people |

- **One meaning** (avatar v2, option B2, chosen by Tony 27 Dec 2026; `design/wireframes/avatar-v2/png/minimal-options.png`): the person avatar says man or woman, nothing else. The hair shape carries it (short swept hair or a bob; they sort correctly in greyscale); blue and pink only repeat it (RULES 7.2). The colours are deliberately pale so the names lead. A person has one avatar on every screen. Family tints are for family squares only.
- **Never set text in `manInk` or `womanInk`, or on the person tints.** They meet 3:1 for graphics, not the 7:1 text rule (RULES 7.3).
- Sizes do not change and do not grow with the text: 48 in person rows, pickers, Search, Dates, the find screen and the children sheet (figure box 32 × 32, stroke 2 px); 72 in the person heading (figure box 48 × 48, stroke 2.5 px). "Name not added" uses the same box. Drawn on a 24 grid, round caps and joins, `fill="none"` but for the one hair path (`fill="currentColor"`); the stroke width is set per size (1.5 and 1.25 grid units) so it lands on 2 and 2.5 px. Files: `design/wireframes/avatar-v2/svg/figure-man.svg` and `figure-woman.svg` (`currentColor`); ignore the other SVGs and hexes in that folder.
- The couple thread is teal, one device pixel wide (28 Dec 2026, Tony: thinner, not lighter) and joins a blue and a pink circle; thread lines stay `border` grey.
- "In memory" keeps the same figure and colours; the tag and lamp stay beside the name. Never grey an avatar. The add row keeps its plus with no avatar.
- Hidden from screen readers. The row's label carries the words: when line 2 is built from a gendered relation (son, daughter, wife, husband, father, mother, brother, sister) nothing is added ("Tony. Joy's son · age 36"); otherwise "man" or "woman" follows the name ("Ouseph, man. Kokkad family · about 88"). No gender: nothing, never "unknown". The person heading says it once, on the name: "Joy, man".
- Release gate: the "Open Thomas" check on a page of four brothers. If more than one elder in five is slower or opens the wrong brother, hold the figures until photos ship. No letter badge.
- **Source and licence.** Our own drawing after the Health Icons "person" outline (healthicons.org, People; `https://github.com/resolvetosavelives/healthicons`, `public/icons/svg/outline/people/person.svg`). The icons are CC0 1.0 Universal (public domain): no credit is required; we credit them here. Licence read 27 Dec 2026 from `https://raw.githubusercontent.com/resolvetosavelives/healthicons/main/LICENSE`. The website code is MIT and not used. Files: `design/wireframes/avatar-v2/svg/figure-man.svg` and `figure-woman.svg` (v2; batch 1 was `design/wireframes/backlog-batch-1/svg/`); in the app, `app/src/beta/ui/avatar.ts`.
**Quiet add row** (RULES 5.4, 5.5, 5.6; specified in `design/wireframes/search-first/README.md`, passed by the round-2 audit). One component on every page: person page groups, "Add a relative", the family page, the find screen ("Add a new person", `New person: "Jojy"`) and pickers ("Add her husband"). It replaced the person-row-shaped add row (plus in a 48 `surface` circle, 19/600 label, chevron) and the family page's black button.

| Part | Spec |
|---|---|
| Target | The whole row, at least 48 high (`size.target`), 13 above and below a 22 line. One row, one target |
| Plus | `plus` icon, 20 × 20 (× the text size, 32 at most), 2px stroke, `inkMuted`, no circle or fill, centred in the 48-wide column where a person row's avatar goes (at the row's step on the family page), on the first text line |
| Label | `meta` 16/22, weight 500, `inkMuted`, 14 after the plus column, lined up with the names. One line at normal text on a 375 phone (6.7); wraps at 150% and over and for long names, never cut |
| Chevron | None. A chevron means "opens a person"; this row adds |
| Divider | None above it on the person page; on the family page it follows the thread line rules, and in the flat list at 150% and over it has the hairline like every row |
| Pressed | `surfacePressed` background. Focus: the 3px `focus` ring |
| Screen reader | A button named with the person: "Add a child of Joy", "Add a relative of Joy", "Add a new person as Joy's brother or sister" |

Contrast: `inkMuted` on `bg` 8.45:1, on `surfacePressed` 7.28:1, on `surface` 7.82:1. Step up agreed in advance if elders miss it in testing: label and plus in `ink`, still no circle and no chevron.

**Find screen** ("Joy's brother or sister"; RULES 1.1, 4.3, 5.4). Every add row opens it. Top bar with Back. Overline "Add to Joy's family" in `meta` 500 `inkMuted`, the title in `title`, then the search field ("Type a name", 56 high, focused on arrival; at 150% text and up it waits for a tap while there are guesses). Before typing, up to three guesses under `IS IT ONE OF THESE?`, each a person row whose second line is the one reason it is there ("Kokkad family · not linked yet", "Joy's wife"; at most two parts, strongest first). A guess is never the person's ancestor or descendant, and a not-linked person is a guess for a father, mother, son or daughter only when their age is known and fits. Typing lists matches from the whole tree under `IN THE TREE`, close spellings included ("Joji" finds Jojy), names in any script (Malayalam too) and accents ignored; an ancestor or descendant who can still be linked says the tie first ("Tony's grandmother"); someone who can't be linked (a loop, or a father, grandmother or grandson for a husband or wife) is listed last with the reason and no chevron. The status line shows warnings only (RULES 6.4). "Add a new person" is the quiet add row, held just above the keyboard where the browser reports the visible height, else the plain last row (150% text and up, under 420 high). A typed name that finds nobody: "No one called "Jojy" yet." and, 16 below, an outlined full-width 56-high "Add Jojy as a new person" in its place. Tapping a person links at once and returns to the page the flow started from.

**Name not added row** (family page): a person row for an unnamed father or mother of two or more people on the page. Name "Name not added", line "Father of Joy and Jojy"; it opens the form to add the name. Their children hang under it (thread line).
**Linked to** (Edit form, between Save and the red "Remove … from the tree"; remove-link option A, 28 Dec 2026; RULES Exceptions). A group header "LINKED TO", then one row per stored link, divided by hairlines: the name in `body` 600, the relation under it in `meta` `inkMuted` ("Father", "Wife", "Children · 5", "Brother · father's name not added"), and at the right a quiet "Remove link" in `meta` 500 `inkMuted`, underlined, 48 high; it drops under the name when the row is narrow (320 wide, 200% text). Min height 64. Children are one row ("Tony, Tina and 3 more"). With a brother or sister through a named parent, one `meta` `inkMuted` hint under the rows: "Wrong brother or sister? Remove the father or mother they share." No links: no section. Screen readers hear "Remove Joy as Tony's father". "Remove link" opens the safe-first confirmation (UX-COPY.md, "Confirm a remove that keeps people").

**In the tree twice?** (Edit form, after "Linked to", before "Remove … from the tree"; merge-person round 2, M5). A group header "IN THE TREE TWICE?", then one full-width row: "Rosa chechi is the same person as…" in `body` `ink`, not underlined, a chevron at the right, hairlines above and below, 56 high. Screen readers hear "Rosa chechi is the same person as someone else in the tree. Choose who." Not shown for a "Name not added" person, in a read-only month or offline. It opens the pick screen.

**Same person, confirm sheet** (merge-person frame 4, audit M2 and M3). Title "Make Rosa chechi and Rosa one person?" (the one kept first); two rows, each an avatar (48), the name in `body` 600 and one `meta` `inkMuted` line ("Paul Parambil's daughter"), no chevron, no tags, a hairline between them; one body line ("Rosa's husband and 3 children move to Rosa chechi."; when both have a photo it adds "Rosa's photo is not kept."); a gap of 24; black "Keep both"; red "Make one person" last. Nothing else. At 150% text and over the rows have no avatar and run the full width; the sheet scrolls and the buttons stay stacked.

**Same person, refused sheet** (frames 12 and 13, audit M4). Title "Lucy Paul and Rosa chechi can't be one person", the reason only as the body ("Lucy Paul is Rosa chechi's mother.", "They have different fathers.", "One is a man and one is a woman."), then two outlined buttons: "Choose someone else", and "Open Lucy Paul's page" (a loop) or "Edit Lucy Paul's details" (parents differ, man and woman, "One is a father and one is a mother."). No black button.

**Family row:** the same row with the family's square tinted avatar (radius 12), the family name in `name` and a `meta` line: "Born in this family", "Also in this family" or "Not linked yet". Used in the `FAMILIES` group at the foot of S3.

**Choice row** (live `SheetRow`, the add-relative sheet). Full width, no border, no fill. Title in `body` 500, an optional second line in `meta` `inkMuted`, a hairline above each row. The add-relative sheet has no second lines ("Father", not "Father / Tony's father": the title already names Tony); screen readers still hear "Father. Tony's father". Min height 56 (64 with two lines), 12 top and bottom. The whole row is one target. Used in sheets and on question screens such as "How is Mini part of the Kokkad family?". Pressed: `surface`.

**Person heading (S3)** (H1 "compact left", Tony 28 Dec 2026; `design/wireframes/person-header/`; audit `_bmad-output/planning-artifacts/real-names-header-audit.md`). Avatar 72, top-aligned beside the text column: the name in `display`; 4 below, one line "Memma Antony's husband · Kokkad family" in `meta`, the relation 600 `ink` and the family `inkMuted`, through the phrase rule (it breaks after the dot, never inside "Kokkad family"; "No family yet" when there is none; the family alone when no relation is known). The one photo control is the camera badge on the avatar (see Avatar); there are no "Add photo" or "Edit photo" words (Tony, 28 Dec 2026: "no need to say Add photo again"). No real name in the relation line: the labelled "Full name" fact shows it. Plain text otherwise: no links (the family is a row in `FAMILIES`). At 150% text and over the avatar sits above the name. 16 below come the person's own facts, at the gutter, one line each, 4 apart, in this order: "Full name Monamma Varkey", "Birthday 1 June 1967 · age 59" (or "Born", or "Age About 59 years old", or with a rough age and a day and month "Birthday 14 August · about 70"), then for someone in memory the "In memory" tag followed by "Ormma 1 October 2001" on one line (the tag alone when there is no date; at 150% and over the date goes under the tag). Icon 20 in `inkMuted` before Full name and Birthday, label in `body` `inkMuted`, value in `body` 500 ink; the "Add family" link for someone with no family yet. A fact not added yet is left out. 12 below, "Add a relative" (a quiet add row), the relatives, each group ending with its quiet add row, and `FAMILIES`. Screen readers hear the heading "Antony Ittoop, man, in memory" (the tag is hidden from them), the relation and family, the camera badge ("Add a photo of Antony Ittoop"), then the facts. No black button on the page; the only button that can appear is the outlined Link in the not-linked panel.

**Family Edit sheet** (R2, Tony 27 Dec 2026; `design/wireframes/rename-options/png/r2-edit-sheet.png`). The family page's top-bar "Edit" opens one sheet titled "Edit the Kokkad family": "What is this family called?" with the name filled in, then the black Save. 32 below Save, last: the red underlined link "Remove the Kokkad family" when no one is in the family and it is not the last family; it opens the safe-first confirmation "Remove the Kokkad family?" ("No one is in it. Removing it can't be undone.", "Keep the Kokkad family" black and first, "Remove the Kokkad family" last), then the status line "Removed the Kokkad family.". While people are in it, a plain `meta` line in `inkMuted`, centred, in the link's place: "You can remove the Kokkad family once no one is in it." (not a control). The only family shows neither. The field is not focused on opening, so the keyboard never covers what is under Save. Under the family's name the page shows only the count ("12 people", "No one added yet"): there is no Rename link, and the empty page has no Remove button of its own. Saving a new name says "Renamed to Chiramel House family."

**Family card.** White, 1px hairline, radius 12, min height 80, padding 14 × 16. Square tinted avatar, name in `name`, count in `meta`, chevron. 8 between cards.

**Thread line** (family page, RULES 5.5). A child row is stepped in under its parent: 32 per step, 24 on screens under 360 wide, at most 3 steps (deeper rows stay at the third step, with no line of their own). One continuous line one device pixel wide (0.5 CSS px on 2x and 3x screens, 1 px on a 1x screen so it never vanishes) in `border` (#868A93, 3.5:1), square ends, runs at the parent's avatar centre (16 in on narrow screens), 8 left of the children's avatars: from 8 below the parent's avatar, or 8 below the wife's avatar when she sits under him, to the middle of the last child's row. Lines are `aria-hidden`; the row text says the relationship. Married-in partners keep the thin teal thread between the two avatars. Width history (Tony, 28 Dec 2026): 2px was too thick; a lighter `hairline` grey was too light, so the colour stayed `border` and only the width went to one device pixel. A hairline divides one line from the next, never inside a line. Stepped rows break long names between syllables at every text size. `NOT LINKED YET`: no steps, no lines. At 150% text and larger (the app's or the phone's): no steps and no lines, one list with hairlines, same order. There is no sort switch (the "By seniority / By age" toggle was removed 27 Dec 2026).

**Children row** (one pattern, RULES 5.3 and 5.5; fold-lines-check M1). "Children: " in `meta` `inkMuted`, then the names in `meta` 600 `ink`, named as the household label is: "Tony", "Tony and Tina", "Tony, Tina and Anu", "Tony, Tina and 2 more" (never cut a name; it wraps). Lined up with the names of the rows it stands for; the whole row one 48 target; pressed `surface`. Two jobs, told apart by the chevron (20, `border`): **right**, with the family name under it ("Puthenpurakkal family"), opens the sheet of children who belong to another family; **down** opens a folded line in place. A folded row has only one arrow: the round button on the line points at it, so the row itself shows none; where there is no button (150% text and over, a parent at the last step) the row keeps its down chevron (Tony, 28 Dec 2026).

**Fold button** (F1). On the line where it starts, 8 under the parent's avatar (or the wife's under him): a 24 circle, white, a 1px `border` ring, a 16 chevron in `inkMuted`, down when folded and up when open. It is the only arrow for a folded line: the Children row beside it has none. Its 48 target ends at the left edge of the children's avatars. Every line with a child has one, a single child with no children too. Pressed: `surfacePressed`. Focus stays with the control after a tap (the Children row when it folds, the button when it opens). No animation. At 150% text and over, and for a parent at the last step: a full-width row instead, "Hide Memachan's children" in `meta` `inkMuted` with an up chevron, lined up with the names, 48 target, wraps.

**Partner fold row** (option 2A, Tony 28 Dec 2026; `design/wireframes/married-in-partner/` "Round 2", frames `2a-folded`, `2a-open`, `z2a`; RULES 5.5). For a married son or daughter below the top of a line. Their own row adds "Married to Elsa" as its one extra `meta` line (`inkMuted`, 4 above, not a target). Straight under it, at their step, one full-width row, min 48 high, padding 6: the Fold button's circle (24, white, 1px `border` ring, 16 chevron in `inkMuted`, down folded, up open) centred in their 48 avatar column, then the words in their name column, 14 after the column. Folded: the Children row's words, "Children: " in `meta` `inkMuted` and the names in `meta` 600 `ink` ("Children: Jose and Mary"); with no children, "Wife: Elsa" or "Husband: George". Open: "Hide wife and children" ("Hide wife") in `meta` `inkMuted`, and the teal couple thread runs from the son's avatar through the row, behind the circle, to the wife's row. No right chevron: the circle is its only arrow. The whole row is the one target (pressed `surface`), `aria-expanded` says the state; screen readers hear "Thomas's wife and children: Elsa, Jose and Mary. Show all 3." or "Hide Thomas's wife and children". Starts folded on every page; each phone remembers. At 150% text and over it sits in the flat list with hairlines, the circle in the avatar column. The top couple of a line keeps the Fold button on its line.

**Group header.** Overline caps in ink, an optional lower-case note in `inkMuted` ("the eldest", the count "4 people"), then a hairline that runs to the right edge. 28 above, 4 below. Under `NOT LINKED YET` the count drops to its own line under the header at 150% text and over.

**Household label** (under `NOT LINKED YET`, backlog batch 1). One line naming a household of two or more who are linked to each other but not to the rest of the family: "Jojy and Jaya", "Jojy, Jaya and Kiran", "Jojy, Jaya and 2 more" (every person is still a row below). `meta` 16/22, weight 500, `ink`, at the gutter; 24 above after a hairline, 16 after the hint, 4 below. Plain text: not a button, not a heading. One person alone has no label. The hairline **between households** runs from the gutter to the right gutter at every text size (above the label, or above the row of a lone person); hairlines inside a household (the flat list at 150% and over) stay inset at the text column. Full width means "a new household"; inset means "same household". Screen readers: each household of two or more is a group named by the full sentence ("Jojy, Jaya and Kiran. Not linked to the rest of the family yet."); the visible label is hidden from them so it is not heard twice. The hint under the header: "Tap a person to link them."

**Primary button.** Black, white 17/600, 56 high, radius 8, full width. Pressed #2E3036. Disabled #C9CCD2 (Save is never disabled). One per screen.

**Secondary button.** White, 1.5px ink border, same size. **Text button:** ink 600, 48 high. **Destructive:** `danger` text, underlined, placed last.

**Above the keyboard** (QA, 28 Dec 2026: the "Add a family" sheet's button was under the keyboard). Sheets and docked buttons always stay above the on-screen keyboard: the sheet's button (Add family, Save, Done) and the focused field are in view while typing. Web: the viewport meta carries `interactive-widget=resizes-content`, so Android Chrome resizes the page for the keyboard and the dock and sheets sit on top of it; where only the visual viewport shrinks (iPhone Safari), a sheet lifts itself by the covered height (`useKeyboardInset`) and its content scrolls within what is left. Native: KeyboardAvoidingView.

**Text field.** Label 16/600 above, hint in `meta`, box 56 high, 1.5px `border`, radius 8, 18px text. Focus: 2px ink border and a 3px `focus` ring. Error: `danger` 2px border and a message that starts with an icon. Day, Month and Year sit in one row and stack at 200%. **Every field where a name is typed** (a person's name on the form, Search, the find screen, "Same person as…"; a family's name when starting a tree, adding or renaming a family, joining by name) sets `autoCapitalize="words"` (HTML `autocapitalize="words"`): the keyboard's own Shift gives a capital after each space, so nothing on screen jumps and the typed text is never rewritten (Tony, 28 Dec 2026).

**Name and "Which name is this?"** (names hybrid, Tony 28 Dec 2026; `design/wireframes/names/README.md`; RULES 8.9). First on the Add and Edit form: a Text field "Name" (no hint), then the label "Which name is this?" and two choice tiles, "Called name" and "Full name" (the "Man or woman" component, a radio group; stacked at 150% and over), then the second Text field, labelled "Full name (if you know it)" (placeholder "Full name") when Called name is chosen and "Called name (if different)" (placeholder "What the family calls her", "him" or "them") when Full name is chosen. Called name is chosen at the start; a name carried from Search or the find screen sets the tile once before the form shows (two or more words: Full name). Changing the tile only renames the second box; what is typed stays. Same name in both: a grey `meta` line with the `info` icon (20, `inkMuted`), "Same as above. Saved once.", no warning colour. Data: `calledName` is always the first box (the name shown), `legalName` the second, and `mainIsFull: true` when the first is the full name (missing means false). The person page's first fact reads "Called name Molly" when `mainIsFull`, else "Full name …"; a row's second line starts with that called name when it differs (real names). The surname family guess reads whichever box holds the full name.

**Age or date of birth** (option A, Tony 28 Dec 2026; `design/wireframes/age-dob/`; RULES 8.7). On the Add and Edit form, after the two name boxes and "Man or woman": two equal boxes in one row, labels "Age" and "Date of birth" (16/600) above them, "or" (`body` 600 `inkMuted`, hidden from screen readers) between. Age is a Text field typed straight in, number keypad, 3 digits at most, placeholder "Years"; with a number, "years" in `inkMuted` sits inside the box at the right ("70 years"); screen readers hear "Age in years". The date box looks like a Text field but is a button: placeholder "Day, month" with the calendar icon (20, ink) at the right; filled, the short date ("14 Aug", "14 Aug 1956", "1956") and no icon; screen readers hear "Date of birth: 14 August 1956. Change" ("…: not added. Add"). No hint line under the pair (Tony, 28 Dec 2026); an error shows under it. At 150% text and over, and under 370 wide, they stack: Age, its box, "or", Date of birth, its box. The date box opens the sheet "Annie's date of birth" ("Date of birth" with no name yet): Day, Month, "Year (if known)" (placeholder "Year"; stacked at 150% and over and under 360 wide), then the line the person page will read in `accentInk` with a tick ("Birthday 14 August", "Birthday 14 August 1956 · age 70", "Born 1956 · age 70"; no age for someone in memory), then the black Done. Done checks the date ("This day is not in that month.", "Please type the day." for a month alone) and keeps it; Close (×) leaves the date as it was. A year fills the age in (and the age is not stored); a different age clears the year when she leaves the Age box or saves, keeping the day and month (a lone month goes too), and the same age typed back keeps it; in memory with a year the Age box shows "From the date" and can't be typed in (code review M1); an age and a day and month are stored together. The person page then reads "Birthday 14 August · about 70". Ormma day keeps the Day, Month, Year row.

**Choice pair** (Man/Woman, With us/In memory). Two equal boxes with a radio dot. Selected: 2px ink border, filled dot, 700 text.

**Search field.** 56 high, 1px hairline, radius 8, magnifier in ink, placeholder "Search for a person".

**Adding from Search** (RULES 5.8, Tony 28 Dec 2026). Before anything is typed: the line "Type a name or a family name." and no add control. When the search finds people (or close spellings, "Did you mean:"), the list ends with the quiet add row "Add a new person" (5.4), which opens the empty form. When a typed name finds nobody: "No one called "Jojy" yet." in `body` and, 16 below, the outlined full-width 56-high "Add Jojy as a new person" (the same component as the find screen, `NobodyYet`), which opens the form with the name filled in. No link, no pinned footer ("Can't find them? Add a person" is gone).

**Status line (S7).** One line under the top bar, 40 min height, hairline below, announced as a status. Saving and loading: `inkMuted`. Saved: `accentInk` 600 with a tick (20, × the text size, 32 at most). Failed and offline: ink text on `yellowTint` with **Try again** as a link. Never a toast. **With Undo** (after a link to someone already in the tree): the sentence names only the two people ("Linked Jojy as Joy's brother."), and an **Undo** text button sits at the right, 48 high, the line at least 58 high so Undo is 8 or more clear of Edit in the top bar. No timer: it goes when the person leaves the page, makes another change or taps Undo. Offline, the yellow offline line sits under it. The line is fixed under the top bar while the page scrolls, and the page lands with the changed row in view.

**Beta banner.** Minimal, so it stays out of the way (Tony, 28 Dec 2026): `surface` fill, radius 12, padding 10 × 14. One sentence in `meta` (16/22) `inkMuted`, led by "Beta:" in weight 600, same grey (no black chip): "Beta: Anyone with the link can see and change this tree. Please share it only with family." Then a close × at the right (20 px `inkMuted` icon, 48 target that grows into the padding; screen readers hear "Close this notice"). Closing hides it until the page reloads; it is not remembered, so it comes back on every reload.

**Duplicate panel.** `yellowTint` fill, radius 12, padding 16, directly under the name field. Heading, sentence, the found person as a white mini row, then two secondary buttons with white fill: "Yes, it's the same Tony" and "No, add a new Tony". The black button on this screen stays Save (RULES.md 1.2, 3.3).

**Empty state.** Spot illustration, one sentence in `body`, centred, then the primary button. No second paragraph.

**Tab bar.** White, hairline on top, three tabs 56 high. Active: ink icon, 700 label and a 3px black bar above. Inactive: `inkMuted`.

**Spot illustrations.** Three only: S0 hero, empty family, tree ready. Rules: at most 260 wide; 1.5px ink line with a 3px roof; a ground line; flat fills from deep teal (`#005F59`), mint (`#54C5B5`) and aqua tint (`#E7F6F3`), with signature teal (`#008D80`) for a door or a tick, at most three fills per drawing (brand playbook p.17; recoloured 28 Dec 2026, no new drawings); two or three sparkles (+, o, -). Subjects are ours: roofs, doors, circles for people, a dotted thread between them. No faces, no gradients, no shadows.

## Do's and don'ts

- Do keep every ground white. Don't tint a screen.
- Do use at most one black button per screen. Don't colour a button teal or yellow.
- Do underline links. Don't rely on blue alone.
- Do let text wrap. Don't truncate a name.
- Don't add shadows, gradients, rust, cream or gold.
