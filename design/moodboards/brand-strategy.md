# Brand strategy and mood board brief: Kokkad family app

Author: Sally (UX and brand). Date: 26 Dec 2026. Status: for Tony's review.
Input: UX spec Round 2, the B&W wireframes in `design/wireframes/round2/`, and the two reference images in `design/moodboards/reference/`.
The references are inspiration only. Do not copy their logo, marks or illustrations, and do not name that company anywhere on the boards.

This document is the single source for the four mood boards. Builders: where a value is given here, use it exactly. Where something is not specified, follow section 0 and the B&W kit (`design/wireframes/round2/kit.css`).

---

## 0. Rules that apply to every route

These hold for all four routes, so the boards differ only in brand, never in usability.

- **Layout is frozen.** Every phone screen keeps the wireframe's layout, order, copy, sizes and targets (frame 375 x 812, card targets 56, links 48, edge 8, pad 16). Routes change colour, type family, corner radius, border weight, icons and decoration only.
- **Type scale is frozen** (from the kit): display 28 bold, name 22 bold, large 20, body 18, secondary 16, caps tag 14 bold. Line height 1.4. No italics. Body is never under 17. Routes change the font family and weight names only.
- **Contrast.** The UX spec asks for 7:1 on text, which is stricter than WCAG AA. All ink and muted text pairs below meet 7:1 on the page background. Accent-coloured text uses the listed "dark" accent and meets 4.5:1 at least. Borders of tappable things and icons meet 3:1.
- **Bright accents are decoration.** The bright accent hexes are for illustration fills, dots, stripes and tints. They are never used for text or as the only carrier of meaning. Every state keeps its word or icon from the kit (the "In memory" words, the NEW tag, the tick, the bold current crumb).
- **Links** stay bold and underlined in ink. **One filled primary button per screen.**
- **Photos are never greyed, tinted or desaturated**, including for people in memory.
- **In memory.** Always the words "In memory" in a quiet tag, plus the route's small remembrance icon. Never red, never black-bordered portraits, never a cross-out, never a sad face. An ormma row uses the same card as a birthday row, at the same size. Remembered people are shown with the same dignity and the same position rules as the living.
- **Illustrations never sit inside a PersonCard or a list row**, and never push content down on the five tested screens by more than is stated in the screen direction. They belong to empty states, onboarding, success moments, the Dates page header and the boards.
- **Illustration canvas.** Draw each as inline SVG, `viewBox="0 0 240 160"`, `fill="none"` by default, `stroke-linecap="round"`, `stroke-linejoin="round"`. Use only circles, ellipses, rects, lines, polylines and simple paths (arcs and at most two cubic curves per path). No gradients, no shadows, no faces with features (a head is a plain circle), no text inside illustrations.
- **Sparkle marks** (the playful touch): three primitives only. A plus (two 8 px lines crossed), a small ring (circle r 3, no fill) and a dash (6 px line). Two to four per illustration, placed in the empty corners, never touching the subject. Each route says which it uses and in which colour.
- **Reduced motion** is respected: with it on, all motion becomes a 150 ms fade.

---

## 1. Brand foundation (shared)

**Audience.** One family, 3,000+ people, aged 10 to over 80. Many elders use Android with large text. Cousins abroad use it too. Typical moment: standing in a wedding hall or at a funeral, one hand free, poor signal, asking "Who is this, and what do I call them?"

**Emotional job.** Functionally the app answers a question. Emotionally it does four things:
- *Belonging:* "I am part of this, and here is exactly where."
- *Memory:* the people who are gone stay in the family, with their ormma day kept.
- *Pride:* a large family, known by name.
- *Respect:* the right word for each elder, so nobody is addressed wrongly.

**Brand principles.**
1. **The person is the picture.** Faces and names carry the screen. The brand stays at the edges.
2. **Calm first, a wink second.** White space and black type do the work. One small playful thing per screen at most.
3. **Speak like family.** "You call her Annu Chechi", never "kinship term". Malayalam words where the family uses them.
4. **The same dignity for everyone.** A 10-year-old, an 80-year-old and someone in memory get the same card.
5. **Ours, not generic.** There should be something a Kokkad cousin recognises as home, without turning into a tourist poster.

**The brand must never be:** cutesy or childish (no mascots, no emoji, no cartoon faces); funereal (no black borders, no grey portraits, no heavy religious imagery); cluttered; "genealogy-website brown" (parchment, crests, oak trees, sepia); corporate-fintech cold; Kerala cliché (houseboats, kathakali faces, elephants).

**Accessibility.** As section 0, plus: comfortable at 200% text (nothing truncates, nothing scrolls sideways, decoration hides before content wraps badly); nothing on a timer; every icon has a label; reading order matches visual order.

---

## 2. Naming

| # | Name | Malayalam | Meaning and rationale |
|---|---|---|---|
| 1 | **Kokkad Family** | കൊക്കാട് | Plain and unmistakable. Nothing to explain to anyone. The safe default. |
| 2 | **Bandham** | ബന്ധം | "Bond, relationship". It is the app's subject. Elders use the word daily ("bandhukkal" are relatives). |
| 3 | **Nammal** | നമ്മൾ | "We, all of us" (the inclusive we). Warm, short, two syllables, fits a me-centred app that widens outward. |
| 4 | **Thanal** | തണൽ | "Shade". The family as the tree you rest under. Gentle, slightly poetic. |
| 5 | **Koottu** | കൂട്ട് | "Company, togetherness". Friendly and young. Double letters make it a little harder to spell. |
| 6 | **Aaru?** | ആര്? | "Who?" Names the core job with a smile. Fun, but a question mark in a name is awkward and it may feel light at a funeral. Better as a feature name or tagline. |

Say and spell test: Bandham, Nammal and Thanal are all two syllables, spelled as they sound, and are words an 80-year-old already says. "Ormma" is not offered because the app already uses it for the remembrance day.

Every route carries the descriptor "the Kokkad family" under the wordmark, so the family name is always present.

| Route | Name used on the board |
|---|---|
| A. Thread | **Bandham** |
| B. Veedu | **Kokkad Family** |
| C. Circles | **Nammal** |
| D. Canopy | **Thanal** |

Names and routes are separable. Tony can pick route C with the name "Kokkad Family", for example.

---

## 3. The four routes

How they differ at a glance:

| | A. Thread | B. Veedu | C. Circles | D. Canopy |
|---|---|---|---|---|
| Illustration subject | People joined by one line | Kerala home and its objects | Dots, rings and orbits | Leaves, trees, flowers |
| Temperature | Cool white, bright accents | Warm paper, kasavu gold | Pure white, one strong blue | Soft green-white |
| Type | Neutral grotesque | Soft serif titles, sans body | Friendly geometric | Characterful grotesque |
| Shape | Radius 12, medium | Radius 6, squarer | Pills and full rounds | Radius 16, one leaf corner |
| Centre-person block | Ink black | Cream with gold stripe | Ink black, rings | Deep forest green |
| Closest to the reference | Closest | Furthest | Close | Middle |

---

### Route A. Thread

**Idea:** one unbroken line runs from you to every relative. **Adjectives:** clear, connected, bright.

**Mark.** 48 x 48 grid. Two circles, r 6: one at (12, 14), stroke ink 3, fill teal `#14B8A6`; one at (36, 34), stroke ink 3, fill white. One thread path, stroke ink 3, no fill, joins them with a single loop in the middle: `M12 20 C12 38 30 40 25 25 C20 10 36 12 36 28`. The loop reads as a knot. **Wordmark:** "Bandham" in Hanken Grotesk 700, letter-spacing -0.02em, ink, sentence case; mark to the left, gap equal to the circle diameter. Descriptor "the Kokkad family" in 400, muted, beneath. **App icon:** white rounded square (radius 22%), the mark centred at 60% of the width; a second version reversed on ink for dark home screens.

**Palette.**

| Role | Hex | Notes |
|---|---|---|
| Ink (text, primary button) | `#111111` | 18.9:1 on background |
| Background | `#FFFFFF` | |
| Surface (inputs, grouped areas) | `#F5F6F8` | Ink on it 17.5:1 |
| Border (cards, inputs) | `#878B93` | 3.4:1, drawn at 1.5 px |
| Hairline (dividers only) | `#E3E5E9` | Decorative |
| Muted text | `#55585F` | 7.1:1 on white, 6.6:1 on surface |
| Accent 1, teal | `#14B8A6` | The thread, success fills. Text version `#0A6B63` (6.4:1) |
| Accent 2, blue | `#1F5AE0` | Focus ring, "you" dot in illustrations (5.8:1) |
| Accent 3, yellow | `#FFD23F` | Birthday, NEW highlight. Ink on it 13.1:1 |
| Accent 4, coral | `#FF6B5E` | Sparkles and small fills only. Never errors, never text |
| Tints | teal `#E2F6F3`, yellow `#FFF6D6`, blue `#E8EFFF` | Ink on teal tint 16.8:1 |
| In memory | Tag fill `#ECEFF5`, text ink (16.4:1), icon `#5B6B8C` (4.6:1) | Cool slate. Icon: a small candle |

Errors use ink with the warning icon and the 3 px underline, as in the kit. No red.

**Typography.** Latin: `@fontsource/hanken-grotesk`, weights 400 and 700. Malayalam: `@fontsource/noto-sans-malayalam`, 400 and 700. Stack: `"Hanken Grotesk", "Noto Sans Malayalam", sans-serif`. Titles letter-spacing -0.01em. Board-only sizes: hero 72/700, section title 40/700.

**Illustration system.** Stroke ink 2, round caps. People are a circle head (r 9) on a half-round shoulder (a path arc 28 wide). Exactly one teal thread, stroke 2.5, runs through every picture and never breaks. Flat fills in teal, blue, yellow and coral, at most three fills per picture, each offset 2 px from its outline (the fill sits slightly down and right of the stroke). Sparkles: plus and ring, in ink.
1. **Empty state ("No one here yet").** A person at (60, 90), fill blue. The teal thread leaves their shoulder, makes one loose loop at the centre and ends at a dashed circle r 12 at (180, 80) with a small plus inside it. Two sparkles top right.
2. **Onboarding hero.** Five people in a gentle arc from (30, 110) to (210, 70): heads r 12, 9, 9, 7, 7, with fills blue, none, yellow, none, coral. The thread weaves over and under them left to right with one knot loop between the second and third. A ground line at y 130, 180 long. Three sparkles.
3. **Added successfully.** Two people side by side at (95, 85) and (145, 85). The thread between them ties a small bow (two loops of r 7). Above the bow, a yellow circle r 14 with an ink tick inside. Sparkles left and right.
4. **Ormma.** A candle at centre: rect 14 x 44 at (113, 70), stroke ink, fill white; a flame as a drop shape 10 x 16, fill yellow; a 60 px base line. The thread enters from the left, circles the candle once at its foot and exits right, drawn in `#5B6B8C` instead of teal. One ring sparkle only. No coral in this picture.
5. **Birthday.** A person at (120, 95), fill yellow. Above them the thread draws three bunting triangles between two points (60, 40) and (180, 40), filled coral, teal and blue. Four sparkles.

**Iconography.** Outline, stroke 2, round caps and joins, 24 grid. Active tab icon is the same outline at stroke 2.5 (not filled).

**Components.**
- *Primary button:* ink fill, white text 20/700, height 56, radius 12, full width. *Secondary:* white, 2 px ink outline, radius 12.
- *PersonCard:* white, border 1.5 px `#878B93`, radius 12, pressed state fill `#F5F6F8`. NEW card: 3 px ink border and a yellow NEW tag with ink text.
- *Chips and tags:* radius 8, 1.5 px border, ink text. "In memory" as above.
- *Avatar:* circle. No photo: fill is one of the three tints, chosen by a hash of the name, with the initial in ink 700. Placeholder person (name not added): dashed 2 px ink ring, white fill, silhouette.
- *Breadcrumb trail:* the separators become a short teal line (12 px, stroke 2.5) in place of the chevron, so the trail reads as the thread. Current crumb bold. A screen reader still hears "then".
- *Tab bar:* white, top hairline. Current tab: ink pill behind the icon, white icon, bold label, as in the kit.
- *Section headers:* 18/700 ink, with a 6 px teal dot before the text (decorative, hidden from screen readers).

**Motion.** The thread draws itself (stroke-dashoffset, 400 ms, ease-out) on success and onboarding. Cards re-centre with a 200 ms slide up.

**Voice.** Plain, quick, a little bright.
- Empty: "No one added here yet. Add the first person and the thread starts."
- Success: "Chikku is added. He is now linked to Annu Chechi."
- Ormma reminder: "12 January is Appa's Ormma day. We remember him."
- No results: "We could not find 'Anu'. Try another spelling, or the word you call them."

**Screen direction.**
- **A1 Home.** White page. Title in Hanken 700. Search box: surface fill `#F5F6F8`, 1.5 px border, radius 12. Section headers get the teal dot. Cards as above with tinted initials avatars. "In memory" tags in slate with the candle icon. No illustration on this screen. Tab bar as in the kit.
- **A5 Annu Chechi's family.** The breadcrumb uses thread separators. The FocusCard stays an ink block with white text, square top, radius 0 (full bleed), and a 3 px teal line along its bottom edge. "View or edit details" is a white 2 px outline button, radius 12. The camera badge is white with an ink icon.
- **Details (A7).** Same ink header. Section cards: white, 1.5 px border, radius 12, title row on surface grey. In "How you are related" the step numbers sit in 24 px teal-tint circles joined by a vertical 2.5 px teal line, so the chain is the thread. EDIT and + ADD stay ink, bold, underlined. Sticky "Show his family" is the ink button.
- **D2 Add form.** Inputs keep the underline style but on a surface-grey filled field with radius 12 on the top corners and a 2 px ink underline (3 px when focused, plus a 3 px blue focus ring outside). Toggle: selected side ink with white tick and text. "Add photo" outlined, radius 12. Save is the ink button.
- **E3 Dates.** No illustration; decoration is limited to the row icons. Each row gets a 20 px icon before the type word: candle (slate) for Ormma, a small bunting flag (ink outline, yellow fill) for Birthday. The "Next" row sits on a teal-tint card, radius 12, the only tinted row. Month headers 18/700 with the hairline beneath.

**Risk and fit.** Closest to the references, so it may feel the least "ours" and the most like a product from somewhere else. The thread needs care not to look like a network diagram. Suits Tony if he wants the look he already likes with the least surprise, and suits the younger and overseas family.

---

### Route B. Veedu (home)

**Idea:** the app feels like walking into the family house: white walls, a gold-edged cloth, a lamp, a verandah. **Adjectives:** warm, rooted, dignified.

**Mark.** 48 x 48 grid. A low Kerala roof: polyline `4,27 24,11 44,27`, stroke ink 3, with each eave tip turned up by a 3 px tick (`4,27 2,24` and `44,27 46,24`). Under the ridge a filled gold circle r 4 at (24, 27) (the lamp, or the person at the door). Below, two horizontal lines from x 10 to x 38 at y 36 (stroke gold `#C9972B`, 3) and y 41 (stroke gold, 1.5): the kasavu border. **Wordmark:** "Kokkad" in Fraunces 600, ink, with "Family" in DM Sans 400, same size, muted; mark to the left. On one line or stacked. **App icon:** warm white `#FDFBF7` rounded square, the mark centred at 62% width, and the double gold stripe repeated full-width across the bottom edge of the icon.

**Palette.**

| Role | Hex | Notes |
|---|---|---|
| Ink (text, primary button) | `#1F1A17` | Warm black. 16.7:1 on background |
| Background | `#FDFBF7` | Lime-washed wall |
| Surface | `#F6F0E6` | Ink on it 15.2:1 |
| Border (cards, inputs) | `#8C8172` | 3.7:1, drawn at 1.5 px |
| Hairline | `#E6DECF` | Decorative |
| Muted text | `#5A5148` | 7.5:1 on background, 6.9:1 on surface |
| Accent 1, kasavu gold | `#C9972B` | Stripes, lamp, highlights. Text version `#75560C` (6.6:1) |
| Accent 2, laterite | `#C4553B` | Roof tiles, small fills. Not for errors |
| Accent 3, banana-leaf green | `#2F7D4F` | Success fills, leaves (4.9:1) |
| Accent 4, backwater blue | `#2C6E9B` | Focus ring, sky and water fills (5.3:1) |
| In memory | Tag fill `#F3EAD3`, text ink (14.4:1), icon `#75560C` (5.7:1) | Warm cream. Icon: a small lit lamp (nilavilakku in outline) |

**Typography.** Titles and names: `@fontsource/fraunces`, 600 (use the variable package and set `font-variation-settings: "SOFT" 50, "WONK" 0`; if the static package is used, plain 600). Body and UI: `@fontsource/dm-sans`, 400 and 700. Malayalam: `@fontsource/noto-serif-malayalam` 600 for titles and names, `@fontsource/noto-sans-malayalam` 400 and 700 for body. Fraunces is used at 20 px and above only (display 28, name 22, large 20, page titles). Everything at 18 and below is DM Sans. Buttons are DM Sans 700.

**Illustration system.** Stroke ink 2, round caps. Objects of the house, drawn flat-on like an elevation, each sitting on a ground line. Fills are solid and stay inside the lines (no offset). Gold is in every picture. The kasavu double stripe (3 px over 1.5 px, 3 px apart) appears once per picture as a ground or border. Sparkles: plus and dash, in gold. No people except as plain head-and-shoulder shapes seen through a door or on a verandah.
1. **Empty state.** An open doorway: rect 60 x 90 at (90, 40), stroke ink, with a door leaf ajar (a narrow parallelogram, fill laterite). A pair of sandals as two small ellipses at the threshold. Kasavu stripe as the ground, 160 long. Two sparkles.
2. **Onboarding hero.** The family house front: a wide roof (polyline from (30, 70) to (120, 30) to (210, 70), fill laterite, upturned eaves), wall rect 150 x 55 below, a central door, two windows as 16 x 20 rects, three verandah posts. On the verandah, three head-and-shoulder shapes of different sizes, fills gold, green, blue. A coconut palm at right: a curved trunk line and five arc fronds, green. Kasavu stripe as ground. Three sparkles.
3. **Added successfully.** A row of four steel tumblers (rect 16 x 24 with a 20 px lip line), the fourth just placed and filled gold, with two small steam curls above it. A green tick in a 28 px circle above. Reads as "one more glass of chaya on the tray". Tray is a 110 px line with turned-up ends.
4. **Ormma.** A nilavilakku at centre: a round base ellipse 40 x 8, a stem line 50 high with two small disc ellipses on it, a bowl ellipse 34 x 8 on top, and one flame as a drop shape, fill gold. No other colour. A single jasmine string as five small white circles (stroke ink 1.5) curving on the left. Kasavu stripe as ground. One dash sparkle.
5. **Birthday.** A banana leaf (a long ellipse 150 x 60, fill green, centre rib line) with a round payasam bowl on it (circle r 18, fill gold), a small banana, and two dots of pickle in laterite. Four sparkles.

**Iconography.** Outline, stroke 1.75, square caps and mitred joins softened with a 1 px radius, 24 grid. Slightly more formal than the other routes. The Home icon is the roof of the mark.

**Components.**
- *Primary button:* ink `#1F1A17` fill, text `#FDFBF7` 20/700 DM Sans, height 56, radius 6.
- *Secondary:* 2 px ink outline, radius 6, background `#FDFBF7`.
- *PersonCard:* fill `#FFFFFF` on the warm background (the card is the whitest thing on the page), border 1.5 px `#8C8172`, radius 6. Names in Fraunces 22/600. NEW card: 3 px ink border, gold NEW tag with ink text.
- *Chips and tags:* radius 4, 1.5 px border.
- *Avatar:* circle with a 2 px gold ring outside a 2 px white gap (like a framed photo on the wall). No photo: fill `#F6F0E6`, initial in Fraunces 600 ink. Placeholder: dashed ink ring, silhouette.
- *Breadcrumb trail:* as the kit, chevrons in muted, on the page background.
- *Tab bar:* fill `#FDFBF7`, and the kasavu double stripe as its top border in place of the hairline. Current tab: ink pill, bold label.
- *Section headers:* DM Sans 18/700, ink, with a 24 px wide gold double stripe beneath the first word (decorative).

**Motion.** Slow and settled: 250 ms fades and a 4 px rise. The lamp flame flickers once (scale 1 to 1.08 to 1, 600 ms) when an ormma page opens. Nothing bounces.

**Voice.** Warm and a little formal, the way one speaks to an elder.
- Empty: "This part of the house is quiet. Add the first person."
- Success: "Chikku is added. Welcome home."
- Ormma reminder: "12 January is Appa's Ormma day. A day to remember him."
- No results: "We could not find 'Anu'. Try another spelling, or ask an elder what the family calls them."

**Screen direction.**
- **A1 Home.** Warm background, white cards. "My family" in Fraunces 600. Search box white with 1.5 px border, radius 6. Section headers carry the short gold stripe. Avatars with the gold ring. "In memory" tags in cream with the lamp icon. Tab bar with the kasavu top border. No illustration.
- **A5 Annu Chechi's family.** The deliberate departure: the FocusCard is not inverse. It is a full-bleed block in surface `#F6F0E6` with ink text, a kasavu double stripe along its top and bottom edges, the avatar at 88 with the gold ring, and the name in Fraunces 28/600. "View or edit details" is the 2 px ink outline button. It still reads as "the centre" because it is the only full-bleed tinted block and the only place with the stripe above and below.
- **Details (A7).** Same cream header. Section cards white, radius 6, with Fraunces 20/600 titles and a hairline under the title. Row labels muted DM Sans 16, values DM Sans 18/700. In "How you are related" the step numbers are plain Fraunces numerals in gold-dark `#75560C`. Sticky "Show his family" ink button on a `#FDFBF7` bar.
- **D2 Add form.** White fields with a 1.5 px border all round, radius 6 (the underline becomes the bottom edge at 2 px ink; 3 px when focused, with a blue focus ring). Labels DM Sans 16/700. Toggle selected side ink. The dashed avatar placeholder keeps its dashes in ink. Save is the ink button.
- **E3 Dates.** Page title in Fraunces. Month headers in Fraunces 20/600 with the short gold stripe. Row icons: the lamp for Ormma, a small banana-leaf shape (green) for Birthday. The "Next" row sits in a white card with a 3 px gold left edge plus the word "Next" as its header, so the cue is not colour alone.

**Risk and fit.** Furthest from the references: warm paper and a serif move away from the fintech look, and it can slide toward "heritage" if overdone. The lamp and house must feel like this family's home, so they need a check with elders (see open questions). Fraunces needs testing with elders at 200%. Suits the family's older half and anyone who wants it to feel unmistakably Malayali.

---

### Route C. Circles

**Idea:** the concept itself is the brand: you are the dot, your family are the rings around you. **Adjectives:** simple, modern, playful.

**Mark.** 48 x 48 grid, centre (24, 24). A filled ink dot r 5 at the centre (me). A full ring r 12, stroke ink 3. An outer ring r 20, stroke ink 3, drawn as a 300 degree arc that leaves a 60 degree gap centred on the 2 o'clock position (path `M41.3 14 A20 20 0 1 0 44 24`, which starts at 2 o'clock, runs anticlockwise the long way round and ends at 3 o'clock; adjust so the gap is centred). In the middle of the gap, at (43.3, 18.8) on the r 20 path, place a filled cobalt `#2B4EFF` dot r 4: a relative in orbit. **Wordmark:** "nammal" in Figtree 700, lower case, letter-spacing -0.02em, ink; the mark to the left at cap height x 1.4. Descriptor "the Kokkad family" in Figtree 400, muted. **App icon:** ink `#0B0B0F` rounded square, the mark in white with the orbiting dot in yellow `#FFC83D`. This is the only route with a dark icon.

**Palette.**

| Role | Hex | Notes |
|---|---|---|
| Ink (text, primary button) | `#0B0B0F` | 19.6:1 on white |
| Background | `#FFFFFF` | |
| Surface | `#F4F4F7` | |
| Border (cards, inputs) | `#888892` | 3.5:1, drawn at 1.5 px |
| Hairline | `#E4E4EA` | Decorative |
| Muted text | `#55555E` | 7.4:1 on white, 6.7:1 on surface |
| Accent 1, cobalt | `#2B4EFF` | "You", focus ring, current ring. White on it 5.8:1. Tint `#E8ECFF` |
| Accent 2, sun yellow | `#FFC83D` | Birthday, NEW. Ink on it 12.7:1 |
| Accent 3, coral | `#FF7A66` | Small dots only |
| Accent 4, mint | `#7ADCC0` | Small dots, success fill behind an ink tick |
| In memory | Tag fill `#ECE9FA`, text ink (16.5:1), icon `#6A5FB0` (4.5:1) | Soft lilac. Icon: a ring with a small dot resting at its top, like a star |

**Typography.** Latin: `@fontsource/figtree`, 400 and 700 (800 for the board hero only). Malayalam: `@fontsource/manjari`, 400 and 700; its round strokes match the rings. Stack: `"Figtree", "Manjari", sans-serif`. Manjari sets slightly small: apply `size-adjust: 108%` in its `@font-face` on the board and note it for the app.

**Illustration system.** Pure geometry. Stroke ink 2 for rings, no outlines on dots. Only circles, arcs and dots; a person is a dot, a family is dots on a ring. Dot sizes r 4, 6, 9 and 14. One cobalt dot per picture is "you". Rings may be dashed (4 on, 6 off) to mean "not yet". Sparkles: ring and plus, in ink, plus the occasional tiny coral dot r 2.
1. **Empty state.** A cobalt dot r 9 at (120, 80). Around it one dashed ring r 36 and a faint second dashed ring r 60 (stroke `#888892`). A small plus at the 2 o'clock point of the inner ring.
2. **Onboarding hero.** Centre (120, 84). Cobalt dot r 9. Three solid rings r 26, 46 and 68 (the outer one clipped by the canvas top and bottom, which is fine). Dots on the rings: inner ring three dots r 6 (yellow, coral, ink); middle ring four dots r 5 (mint, ink, yellow, white with ink stroke); outer ring five dots r 4. Three sparkles outside.
3. **Added successfully.** A ring r 40 at centre with four dots on it; a fifth dot, yellow r 7, has just landed at the top: show two short motion arcs (6 px dashes) trailing it. In the centre, a mint circle r 16 with an ink tick.
4. **Ormma.** A single quiet ring r 44, stroke ink 2. At the top of the ring, a dot r 6 in lilac `#6A5FB0` with a thin halo ring r 11 (stroke `#6A5FB0`, 1.5). Inside the ring, bottom, the cobalt "you" dot r 6. One ring sparkle. Reads as "still in our circle".
5. **Birthday.** A yellow dot r 14 at centre. Twelve short rays (8 px lines, alternating coral and ink) around it at r 26, like a sparkler. An outer ring r 50 with three small dots. Four sparkles.

**Iconography.** Outline, stroke 2, fully round caps and joins; any icon that can be built from circles is (search, person, calendar with round corners r 4). 24 grid.

**Components.**
- *Primary button:* ink fill, white text 20/700, height 56, radius 28 (a full pill), full width.
- *Secondary:* 2 px ink outline pill.
- *PersonCard:* white, border 1.5 px `#888892`, radius 20. NEW card: 3 px ink border, yellow NEW pill.
- *Chips and tags:* full pills, 1.5 px border.
- *Avatar:* circle. No photo: fill is cobalt tint `#E8ECFF`, yellow tint `#FFF3CF` or lilac `#ECE9FA` by name hash, initial ink 700. The viewer's own avatar always carries a 2 px cobalt ring with a 2 px white gap: "this is you". Placeholder: dashed ring, silhouette.
- *Breadcrumb trail:* crumbs separated by a small ink dot r 2 in place of the chevron; current crumb bold. Home crumb keeps its icon.
- *Tab bar:* white, top hairline. Current tab: ink pill, white icon, bold label.
- *Section headers:* 18/700, preceded by a 16 px closeness glyph: a dot for "My household", a dot in one ring for the next circle out, a dot in two rings for the one after. Decorative and hidden from screen readers; the words carry the meaning.

**Motion.** Re-centring is the signature: the tapped avatar scales and slides into the FocusCard position (250 ms, ease-in-out) while a ring expands and fades behind it once. Success: a dot drops onto its ring with one small overshoot (spring, under 400 ms).

**Voice.** Short, light, direct. The friendliest of the four.
- Empty: "No one in this circle yet. Add the first."
- Success: "Chikku is in. Your circle just grew."
- Ormma reminder: "12 January is Appa's Ormma day. Always in our circle."
- No results: "No one called 'Anu' yet. Try another spelling, or the word you call them."

**Screen direction.**
- **A1 Home.** White page. Title Figtree 700. The viewer control avatar has the cobalt "you" ring. Search box is a pill (radius 28), surface fill, 1.5 px border. Section headers with the closeness glyph. Cards radius 20. "In memory" tags as lilac pills with the ring-and-dot icon. No illustration.
- **A5 Annu Chechi's family.** FocusCard is the ink block with white text, full bleed, with radius 24 on its two bottom corners. Behind the avatar, two concentric rings (r 56 and r 72, stroke white at 16% opacity) are clipped by the block: the only decoration. "View or edit details" is a white 2 px outline pill. Dot separators in the trail.
- **Details (A7).** Same ink header. Section cards radius 20, title row plain with a hairline. In "How you are related" each step number is in a 28 px ring (stroke ink 2); the last step, the person themselves, is a filled ink circle with a white numeral. Sticky "Show his family" ink pill.
- **D2 Add form.** Fields are surface-filled with radius 14 and a 2 px ink bottom edge (3 px and cobalt focus ring when focused). The toggle is one pill split in two; selected side ink with a white tick. "Add photo" outlined pill. Save is the ink pill.
- **E3 Dates.** Row icons: the lilac ring-and-dot for Ormma, a yellow dot with four rays for Birthday. The "Next" row sits in a card radius 20 with a 1.5 px cobalt border and the header word "Next"; other rows keep dividers. Month headers 18/700.

**Risk and fit.** The most abstract: dots and rings say "family" only once you know the idea, and nothing in it says Kerala, so the warmth must come from photos, names and the Malayalam words. Pills at 200% text need a check, since a two-line label in a pill looks odd (fall back to radius 20 when a button label wraps). Suits younger users and Tony's taste for minimal, and it will age the slowest.

---

### Route D. Canopy

**Idea:** the family is the tree in the yard: you sit in its shade and new leaves keep coming. **Adjectives:** gentle, fresh, alive.

**Mark.** 48 x 48 grid. A half-disc canopy: path `M6 28 A18 18 0 0 1 42 28 Z`, fill ink-green `#14231B`. A trunk: line (24, 28) to (24, 43), stroke `#14231B` 3. Two hanging stems: lines (14, 28) to (14, 36) and (34, 28) to (34, 38), stroke `#14231B` 2, each ending in a filled dot r 3, mango `#FFC24B` on the left and hibiscus `#F0645A` on the right. A ground dash: line (17, 43) to (31, 43), stroke 3. The dots read as fruit or as people under the tree. **Wordmark:** "Thanal" in Bricolage Grotesque 700, ink-green, letter-spacing -0.01em; mark to the left. Descriptor "the Kokkad family" in 400, muted. **App icon:** pale leaf `#EFF4E9` rounded square with the mark centred at 62% width.

**Palette.**

| Role | Hex | Notes |
|---|---|---|
| Ink (text, primary button) | `#14231B` | Green-black. 16.0:1 on background |
| Background | `#FCFDF9` | |
| Surface | `#EFF4E9` | Ink on it 14.6:1 |
| Border (cards, inputs) | `#7C897E` | 3.6:1, drawn at 1.5 px |
| Hairline | `#DDE5D6` | Decorative |
| Muted text | `#4C5A50` | 7.1:1 on background, 6.5:1 on surface |
| Forest (centre block) | `#1C4A36` | White on it 10.1:1 |
| Accent 1, leaf | `#2E9E62` | Leaves, success. Text version `#1F6B43` (6.3:1) |
| Accent 2, tender leaf | `#C5E27A` | New growth, NEW tag. On forest 7.0:1 |
| Accent 3, mango | `#FFC24B` | Birthday, fruit. Ink on it 10.2:1 |
| Accent 4, hibiscus | `#F0645A` | Flowers, small fills only. Never errors |
| In memory | Tag fill `#EEECE4`, text ink (13.8:1), icon `#6B6657` (4.9:1) | Warm stone. Icon: a small five-petal jasmine flower in outline |

The primary button is green-black `#14231B`, not pure black: a deliberate equivalent that still reads as a black button beside the green accents.

**Typography.** Latin: `@fontsource/bricolage-grotesque`, 400 and 700 (variable; set `font-variation-settings: "wdth" 100`). Malayalam: `@fontsource/anek-malayalam`, 400 and 700. Stack: `"Bricolage Grotesque", "Anek Malayalam", sans-serif`. Bricolage has a lively large-size cut; at 18 and below set `font-optical-sizing: auto` so it calms down.

**Illustration system.** Stroke ink-green 2, round caps. Plants only: jackfruit leaf (an ellipse 2:1 with a centre rib), coconut frond (a curved spine with 7 to 9 short side strokes), mango, jasmine (five circles r 3 round a dot), hibiscus (five overlapping ellipses). Leaves are filled leaf green or tender leaf; one warm fill (mango or hibiscus) per picture. Fills are offset 2 px from the outline, like A. Sparkles: plus and ring in ink-green. People do not appear; a leaf or fruit stands for a person.
1. **Empty state.** A single seedling at centre: a stem line 40 high from a 70 px ground line at y 120, two small leaves at the top (ellipses 22 x 11, rotated minus 30 and plus 30 degrees, one leaf green, one tender). A small watering drop (drop shape 8 x 12, outline only) above right. Two sparkles.
2. **Onboarding hero.** A broad tree: canopy as three overlapping circles (r 38 at (95, 62), r 44 at (125, 54), r 36 at (155, 66)), fills leaf, tender, leaf; trunk as two lines widening to the ground at y 130; a ground line 170 long. Five small fruits (dots r 5, mango and hibiscus) hanging on short stems at different heights under the canopy. A bench as a 40 px line on two 8 px legs in the shade at left. Three sparkles.
3. **Added successfully.** A branch: a curved line from (40, 110) to (200, 60). Four leaves along it in leaf green and a fifth at the tip, larger and tender green, with two short "pop" dashes either side. A mango-coloured circle r 14 with an ink-green tick above the new leaf.
4. **Ormma.** A jasmine sprig: a gently curved stem from (70, 120) to (170, 50), three leaves in muted stone-green (`#6B6657` stroke, no fill) and three jasmine flowers, white fill, ink-green outline. One fallen flower rests on the ground line at (180, 124). No warm colour, no tender green. One ring sparkle.
5. **Birthday.** A mango on a stem at centre: an ellipse 50 x 62 tilted 15 degrees, fill mango, with a leaf at the top in leaf green. A string of five jasmine flowers looped loosely round it. Four sparkles, and three tiny hibiscus dots r 2.

**Iconography.** Outline, stroke 2, round caps and joins, with soft, slightly organic corners (corner radius 3 on a 24 grid). The Home icon keeps the kit's house; the "My family" icon keeps people.

**Components.**
- *Primary button:* `#14231B` fill, white text 20/700, height 56, radius 16.
- *Secondary:* 2 px `#14231B` outline, radius 16.
- *PersonCard:* white `#FFFFFF`, border 1.5 px `#7C897E`, radius 16. NEW card: 3 px ink border and a tender-leaf NEW tag with ink text and a tiny leaf icon.
- *Chips and tags:* leaf shape: radius 12 on three corners and 2 on the bottom-left ("one leaf corner"). 1.5 px border.
- *Avatar:* circle. No photo: fill `#EFF4E9`, `#FFF1D0` or `#F4EFE6` by name hash, initial in ink 700. Placeholder: dashed ring, silhouette.
- *Breadcrumb trail:* as the kit, chevrons in muted; the trail sits on surface `#EFF4E9` so it reads as a path.
- *Tab bar:* `#FCFDF9`, top hairline. Current tab: `#14231B` pill, white icon, bold label.
- *Section headers:* 18/700 ink, with a 14 px leaf glyph in leaf green before the text (decorative).

**Motion.** Soft and springy but small: new cards grow in from 96% scale (250 ms). On success one leaf unfurls (rotate from minus 20 degrees to 0, 350 ms).

**Voice.** Gentle, unhurried, kind.
- Empty: "Nothing planted here yet. Add the first person."
- Success: "Chikku is added. A new leaf on the family tree."
- Ormma reminder: "12 January is Appa's Ormma day. Remembered with love."
- No results: "We could not find 'Anu'. Try another spelling, or the word you call them."

**Screen direction.**
- **A1 Home.** Background `#FCFDF9`, white cards radius 16. Title Bricolage 700. Search box white, 1.5 px border, radius 16. Section headers with the leaf glyph. "In memory" tags in stone with the jasmine icon. No illustration.
- **A5 Annu Chechi's family.** The trail sits on the pale leaf surface. The FocusCard is a full-bleed forest `#1C4A36` block with white text (10.1:1). One large jackfruit-leaf outline (stroke `#C5E27A` at 30% opacity, 140 px long) is clipped at its top-right corner as the only decoration, kept clear of all text. "View or edit details" is a white 2 px outline button, radius 16. "Add photo" link in white, underlined.
- **Details (A7).** Same forest header. Section cards white, radius 16, title row on surface `#EFF4E9`. In "How you are related" the steps are joined by a vertical 2 px leaf-green stem with a small leaf at each step number. Sticky "Show his family" in `#14231B`.
- **D2 Add form.** Fields on surface `#EFF4E9`, radius 12 on the top corners, 2 px ink bottom edge (3 px with a leaf-dark `#1F6B43` focus ring when focused). Toggle selected side `#14231B` with white tick. "Add photo" outlined. Save in `#14231B`.
- **E3 Dates.** Row icons: jasmine (stone) for Ormma, a small mango (mango fill, ink outline) for Birthday. The "Next" row is a card on surface `#EFF4E9`, radius 16, with the header word "Next". Month headers 18/700 with the leaf glyph.

**Risk and fit.** Green is the classic "family tree" colour, so this is the route most at risk of looking like other genealogy products; the flat bright fruit and the black-green ink are what keep it fresh. A tree also implies top-down descent, which is not how the app works (it is me-centred), so the tree must stay as mood and never become a diagram. Suits a family that wants softness and warmth without a serif, and works well for all ages.

---

## 4. Mood board spec (identical for all four)

**Folder structure.**

```
design/moodboards/
  brand-strategy.md            this file
  reference/                   Tony's inspiration images (do not embed in boards)
  index.html                   compares all four side by side
  shared/
    board.css                  layout of the board itself (neutral, same for all)
    phone.css                  phone frame and the five screens' structure, driven by CSS variables
    screens.html.md            the fixed copy for the five screens (from the wireframes)
    fonts/                     the @fontsource files copied locally, so boards work offline
  route-a-thread/
    index.html
    tokens.css                 this route's CSS variables only
    assets/                    mark.svg, wordmark.svg, app-icon.svg, illo-1..5.svg, icons.svg
  route-b-veedu/               same contents
  route-c-circles/             same contents
  route-d-canopy/              same contents
  png/
    route-a-thread.png         full-page export, 1600 px wide, 2x
    route-b-veedu.png
    route-c-circles.png
    route-d-canopy.png
    index.png
    screens/route-a-A1.png ... individual phone screens, 5 per route, for Miro
```

**Build rules.** One self-contained HTML page per route, fixed width 1600 px, white board background `#FFFFFF` with 80 px outer padding, no JavaScript needed to read it. All fonts loaded from `shared/fonts/` (no network). All illustrations and icons are inline SVG. The five phone screens use the same HTML from `shared/` in every route and differ only through `tokens.css` and the route's small set of overrides (FocusCard treatment, separators, header glyphs). Screen copy is the wireframe copy, word for word: Tony as viewer, Joymon, Mini, Tinu, Ittoop, Annu Chechi, Bibin, Kunjoottan, Chikku.

**Section order (fixed, numbered on the board).**

| # | Section | Content | Approx. height |
|---|---|---|---|
| 1 | Hero | Route letter and name, the mark at 160 px, the wordmark, the one-sentence idea, the three adjectives | 520 |
| 2 | Palette | Swatches 160 x 120 with name, hex and role; then a row of text-pair samples with their contrast ratios printed; then the in-memory tag at real size | 420 |
| 3 | Type specimen | Latin and Malayalam side by side. Latin: "Annu Chechi's family", the alphabet, numerals, the full type scale with px labels. Malayalam: കൊക്കാട് കുടുംബം, അപ്പച്ചൻ, അമ്മച്ചി, ചേച്ചി, ചേട്ടൻ, കുഞ്ഞമ്മ, ഓർമ്മ, at 28, 22 and 18. One mixed line: "You call her അന്നു ചേച്ചി" | 560 |
| 4 | Illustration set | The five illustrations at 480 x 320 each in one row, captioned: Empty, Welcome, Added, Ormma, Birthday. Under them the sparkle marks and the style rules in one line | 520 |
| 5 | Icons and components | 12 icons (home, people, search, calendar, back, camera, plus, tick, edit, close, warning, remembrance) at 24 and 48; then buttons, PersonCard (normal, NEW, in memory, placeholder), tags, avatars (photo, initials, placeholder), breadcrumb trail, tab bar, section header | 720 |
| 6 | Screens | Five phones in a row at 300 px wide each (scaled from 375): A1 Home, A5 Annu Chechi's family, Details (Kunjoottan, A7), D2 Add form, E3 Dates. Captions beneath. Then one extra phone pair: A1 at 200% text and the in-memory Details header (E2), to prove the hard cases | 1,500 |
| 7 | In the world | The app icon on a simple Android home screen grid among grey placeholder icons; a splash screen (mark, wordmark, descriptor); a WhatsApp-style share preview card | 620 |
| 8 | Voice | The four microcopy lines set as real UI: an empty state with its illustration, a success sheet, an ormma notification, a search no-results screen | 520 |
| 9 | Notes | Risk and trade-off, who it suits, in three lines | 160 |

**`index.html` (comparison).** 1600 px wide. Four equal columns, A to D, with the same rows in the same order so the eye can run across: mark and name; idea and adjectives; palette strip; one type line in Latin and Malayalam; the Home screen (A1); the Annu Chechi screen (A5); the ormma illustration; the birthday illustration; the app icon; the success microcopy line; risk in one line. Each column header links to that route's page. No recommendation is printed on the comparison page, so Tony judges with fresh eyes.

**Quality checks before export.** Every text pair on a phone screen meets the ratios in this file. The five screens match the wireframes element for element (same count of cards, same lines, same order). Malayalam renders in the paired face, not a system fallback. No illustration contains text, a face or a religious symbol other than the plain lamp or candle described. Nothing from the reference images is reproduced. PNGs exported at 2x.

---

## 5. Recommendation

Lead with **C. Circles**, using B's warmth as a dial. It is the only route where the brand and the product idea are the same thing ("circles of closeness"), it sits squarely in the calm, black-and-white, playful look Tony asked for, and its mark, icon and motion all come from one simple shape that elders can read at any size.

Its weakness is that it is not visibly Malayali; if Tony misses that, the fix is cheap: keep C's system and borrow B's warm background and lamp for ormma, or simply name it "Kokkad Family".

All four are viable and all pass the same accessibility rules. A is the safest match to the references, B is the most rooted, D is the gentlest.

**Open questions for Tony.**
1. Ormma symbol: is a candle, a lit lamp (nilavilakku) or jasmine the right quiet symbol for this family, or should there be no symbol, only the words?
2. Name: is a Malayalam name wanted (Bandham, Nammal, Thanal), or should every route simply say "Kokkad Family"? The Malayalam spellings need a check by a family elder.
3. Is a non-black centre block acceptable (cream in B, forest green in D), or should the tested inverse black block stay in every route?
4. The UX spec sets text contrast at 7:1; the palettes here keep to that. Confirm that is still the bar, since it rules out lighter grey subtext like the references use.

## Addendum (26 Dec): general-purpose positioning

**Owner feedback.** This is a general-purpose app that anyone can use, not an app for one family. The boards branded it as "the Kokkad family" app, and Route B was named "Kokkad Family". Kokkad (Dad's side) and Chempakamattom (Mom's side) are the owner's own families and belong in sample data only.

**Working names.**

| Route | Old brand | New working name |
|---|---|---|
| A Thread | Bandham | Kinline |
| B Veedu | Kokkad Family | Hearth |
| C Circles | nammal | circles |
| D Canopy | Thanal | Canopy |

The Malayalam names (Bandham, Nammal, Thanal) stay as alternates for a Malayali-first launch.

**Tagline.** "who's who in your family" replaces "the Kokkad family" everywhere.

**Personalisation rule.** The brand never contains a family name. The app adapts to each user, so the boards show the owner's families as sample data: the share bubble reads "Join the Kokkad family on <Brand>", the notification label reads "<Brand> · now", the home-screen label is just "<Brand>", and the hero adds a muted "Your families: Kokkad · Chempakamattom".

**Caveat.** All names are working names. Each needs a trademark and app-store check before use.

**Open question.** Is the launch audience Malayali families first? Route B's Kerala imagery (kasavu gold, the home) fits that audience, but reads as niche for a global one. The answer decides whether B stays in the running and whether a Malayalam name returns.

## Decision (27 Dec): Veedu

The owner liked the Hearth/Route B look but not the English name, and chose Veedu (Malayalam for home, said "VEE-doo"). It is relevant to the idea and easy for English speakers to say. Veedu is the beta app's name.
