# Adding relatives: four concepts to compare

Sally, UX. 27 Dec 2026. For Tony to review as wireframes. Nothing here is built, and no rule has changed.

> **Superseded where it conflicts with `design/veedu/RULES.md`** (5.4, 5.6, 6.7; search-first build, 27 Dec 2026). Concept 1 was approved and built with later changes: add rows are quiet rows with no second line (the old "You don't need their father's name." is gone), "Add a son or daughter" became "Add a child", and every add row opens the find screen first. Where this file and RULES.md differ, RULES.md is right.

Tony's three cases, used in every concept:

| Case | Tony's words | In the app |
|---|---|---|
| Wife | "somebody parallel to Joy" | Mini becomes Joy's wife |
| Son | "somebody directly below" | Tony becomes Joy's son (and Mini's) |
| Brother | "parallel, but outside Joy's immediate family" | Jojy becomes Joy's brother through a shared father, who may have no name yet |

Background: `veedu-family-data/design-notes/ux-ideas-adding-relations.md` (ideas A to I). Concept 1 grows idea F, Concept 2 is idea G, Concept 3 keeps today's single entry, and Concept 4 is new (Tony's thread lines).

## Shared principles

Every concept keeps the approved person page: Edit in the top bar, Joy's own details under his name, relatives next, families last, and no black or outlined button on the page. Adding stays quiet: an add point looks like a row or a small plus, never a button, and a full family shows fewer of them than an empty one. The relation comes first and is decided by where you tap, so the form never asks "related how?" and the three common cases (wife, child, brother or sister) take one tap and one form. The form says the result in a plain sentence before Save, and the status line says it back after Save. A brother or sister never needs the parent's name. Nothing depends on a swipe or a long press, and every frame must hold at 200% text.

Shared copy, the same in all four concepts:

| Case | Form overline and title | Sentence under the title | Status line on Joy's page after Save |
|---|---|---|---|
| Wife | "Add to Joy's family" / "Joy's wife" | "Mini will be Joy's wife." | "Added Mini as Joy's wife." |
| Son | "Add to Joy's family" / "Joy's son or daughter" | "Tony will be Joy's son, and Mini's son." | "Added Tony as Joy's son, and Mini's son." |
| Brother | "Add to Joy's family" / "Joy's brother or sister" | "Jojy will be Joy's brother. You can add their father's name later." | "Added Jojy as Joy's brother. Their father's name isn't added yet." |

Notes on the copy:

- The sentence uses the name as it is typed. Before a name is typed it reads "He will be…", "She will be…" or, before Man or Woman is chosen, "This person will be…".
- "and Mini's son" matches the code today: a child added from Joy also takes Joy's wife as mother (`linkRelative` in `edits.ts`). With no wife the sentence stops at "Joy's son."
- "Son or daughter" and "father or mother" forms exist today (Man or Woman decides). "Brother or sister" as one form is new and small.
- After Save the app returns to Joy's page, so the status line sits on the page where the new row appears (RULES 6.3, 6.4).

## Sample people and states

Fictional ages. Kokkad family is mint, Chempakamattom is blue.

- **Joy** (called name; full name Joy Antony). Kokkad family. Birthday 14 August 1964 · age 62.
- **Mini**, wife, from the Chempakamattom family. **Tony**, son, age 36. **Tina**, daughter, age 33. **Jojy**, brother, no birthday added.

The story runs in this order, and each frame names its state:

| State | Parents | Wife | Children | Brothers and sisters |
|---|---|---|---|---|
| S0 start | none | none | Tina | none |
| S1 after wife | none | Mini | Tina | none |
| S2 after son | none | Mini | Tony, Tina | none |
| S3 after brother | "Name not added" father | Mini | Tony, Tina | Jojy |

With no parent added, Joy's heading has no "Ouseph's son" line: it reads "Joy", then "Kokkad family", then the birthday line.

For the long-family frame (4a) only: Ouseph (about 88) and Mariakutty (in memory) with eight children, eldest first: Baby 68, Lissy 66, Jojy 64, Joy 62, Thomas 59, Annie 57, Babu 55, Molly 52.

## Notes for the illustrator

- Build with `design/wireframes/profile-page/build.js` as the model, on `veedu.css`, `beta-married-in/wire.css` and `profile-page/profile.css`. Put new CSS in `design/wireframes/relations/relations.css`.
- Every person page starts from frame B of the profile page (`B-after-joy`): `status`, `topbar('back')` with `.tedit` "Edit", `trail('Kokkad family','Joy')`, `.ident` (avatar "J" 72 mint, "Joy" display, "Kokkad family" `.fm`), `.dl` birthday line, then the relatives, then `FAMILIES`, `tabs('Families')`. Below, "page top" means exactly that.
- `FAMILIES` in S0: one row, "K" mint, "Kokkad family", "Born in this family". From S1: add "C" blue, "Chempakamattom family", "Also in this family".
- Mark the control tapped next with `.tapme` and a numbered blue circle beside the frame (1 wife, 2 son, 3 brother), as on `compare-joy.png`.
- Forms use `field`, `nameField`, `birthday`, `gender`, and `save` (black, docked). The sentence is a `.note` (tick 18, 16/500 ink) 8 below the title.
- Status line: `ok('…')` under the top bar.
- Caption each frame with one line. Captions are given below.

---

## Concept 1: Slots in place

**Idea:** each relatives section ends with its own quiet add row, so where you tap is the relation.

How it works: `PARENTS`, `WIFE`, `CHILDREN` and `BROTHERS AND SISTERS` always show on a person page, each closed by an add row that names the relation. A place that is full loses its row: no "Add Joy's wife" once Mini is there, no parent row once both parents are there. The single "Add a relative" row goes away, because the four sections cover all eight relations.

Add rows (kit `addRow`, plus on `surface`, chevron):

| Section | Row title | Second line | Shown when |
|---|---|---|---|
| PARENTS | "Add Joy's father or mother" | none | neither is added |
| PARENTS | "Add Joy's father" or "Add Joy's mother" | none | one is added, or one is "Name not added" |
| WIFE | "Add Joy's wife" | none | no wife |
| CHILDREN | "Add a son or daughter" | none | always |
| BROTHERS AND SISTERS | "Add a brother or sister" | none (was "You don't need their father's name."; superseded, RULES 5.4) | always |

The three cases:

- **Wife:** Joy's page, tap "Add Joy's wife" under `WIFE`. Form "Joy's wife" with today's fields. Save. Mini's row replaces the add row.
- **Son:** tap "Add a son or daughter" under `CHILDREN`. Form "Joy's son or daughter"; Man is chosen, so the sentence reads "Tony will be Joy's son, and Mini's son."
- **Brother:** tap "Add a brother or sister". Form "Joy's brother or sister". After Save, Jojy's row sits under `BROTHERS AND SISTERS` and `PARENTS` still shows the open place as "Add Joy's father". The hidden "Name not added" father is drawn as that open place, not as a person row. Filling it makes him father of both: "Ouseph will be Joy's and Jojy's father."

Pros and cons:

- **Cognitive load:** lowest. No new idea to learn: a row under a header. The relation is never a question.
- **Elders:** rows are 64 to 76 high and worded in full. Risk: up to four plus rows on an empty page, two on a full one. They are grey and last in each group, so names still lead.
- **200% text:** rows wrap like every other row. No new layout.
- **Scale:** with 8 brothers and sisters the add row is under the eighth row, which is where a ninth would go. 12 grandchildren do not appear on Joy's page; on Ouseph's page his 8 children list in full. The page gets longer, not harder.
- **Shows relationships?** Only by group headers, as today. It does not show the shared parent.
- **Rule changes:** 5.4 ("one add row per list") holds if each section counts as a list; 4.3 loses "the add row needs no header". An empty section with only an add row is new.
- **Effort:** S to M. Existing rows and forms; one new generic form (brother or sister); the sentence line.

Frames:

**`1a-joy-page`** (S0). Caption: "Each group ends with its own add row. Where you tap is the relation."
1. Page top.
2. `group('PARENTS')`, then `addRow("Add Joy's father or mother")`, one line.
3. `group('WIFE')`, then `addRow("Add Joy's wife")`. Marker 1.
4. `group('CHILDREN')`, then `prow('Tina','Daughter · age 33', mint)`, hairline from the text edge, `addRow('Add a son or daughter')`. Marker 2.
5. `group('BROTHERS AND SISTERS')`, then `addRow('Add a brother or sister')`, one line (the second line in the first draft is superseded, RULES 5.4). Marker 3.
6. No `.addsep` and no "Add a relative" row.
7. `group('FAMILIES')`, Kokkad row. `tabs`.

**`1b-add-son-form`** (S1, Mini added). Caption: "The form already knows the relation and says the result before Save."
1. `status`, `topbar('back')`.
2. Overline "Add to Joy's family" (`meta`, `inkMuted`); title "Joy's son or daughter" (heading).
3. `.note`: "Tony will be Joy's son, and Mini's son."
4. `nameField('Tony')`.
5. `gender('m')`: "Man or woman", Man selected with its tick.
6. `field('Family they were born in', 'Kokkad family')` as a select.
7. `birthday` with 1990 in Year.
8. `save`, docked.

**`1c-added-brother`** (S3). Caption: "Jojy is Joy's brother. The father's place stays open; no name was needed."
1. `status`, `topbar('back')` with Edit, then `ok("Added Jojy as Joy's brother. Their father's name isn't added yet.")`.
2. Trail, heading, birthday line.
3. `PARENTS`: `addRow("Add Joy's father")`, `addRow("Add Joy's mother")`.
4. `WIFE`: `prow('Mini','Wife · from the Chempakamattom family', blue)`.
5. `CHILDREN`: Tony "Son · age 36", Tina "Daughter · age 33", `addRow('Add a son or daughter')`.
6. `BROTHERS AND SISTERS`: `prow('Jojy','Brother', mint)`, `addRow('Add a brother or sister')` with no second line now.
7. `FAMILIES` (two rows), `tabs`.

**`1d-joy-page-full`** (S3 plus Ouseph and Mariakutty as parents). Caption: "A full family shows two add rows, not four."
1. Page top, with "Ouseph's son" as the `.rl` line in the heading.
2. `PARENTS`: Ouseph "Father · about 88"; Mariakutty with the In memory tag, "Mother". No add row.
3. `WIFE`: Mini. No add row.
4. `CHILDREN`: Tony, Tina, add row.
5. `BROTHERS AND SISTERS`: Jojy "Brother", add row.
6. `FAMILIES`, `tabs`.

---

## Concept 2: Family map

**Idea:** a small fixed picture of Joy's closest family sits above the relatives; empty places are plus circles.

How it works: a block under Joy's details with three bands. Parents on top, Joy with his wife and his brothers and sisters in the middle, children below. No pan, no zoom, no drag. Tapping a person opens their page; tapping a plus opens the form for that place. The relatives list stays below the map, without add rows, because the map cannot hold a long family.

Map anatomy (new component `.fmap`, 350 wide inside the gutters):

- **Chip:** 80 wide, min 96 high, one target. Avatar 48, then the name in 16/22 weight 500, centred, up to two lines. A plus chip is `.av.plus` (plus on `surface`, no dashed border, so it matches the kit) with its label in `inkMuted`: "Add father".
- **Band 1, parents:** centred, 12 apart. Father and mother, or one plus chip "Add father or mother" when both are missing.
- **Band 2, Joy:** left to right: Joy and his wife inside one `surface` panel (radius 16, padding 8), which is how the picture says "married" without a line. Joy's avatar has a 2px ink ring and his name is 700. Then 16 of white, then one brother or sister chip, then the plus chip "Add brother or sister". Four chips at most.
- **Band 3, children:** centred under the panel, up to three chips and the plus chip "Add son or daughter".
- **Overflow:** when a band has more people than fit, the last person chip becomes a count chip: a `surface` circle with the number, label "8 brothers and sisters" or "12 children". It scrolls to that section of the list below. This is a visible control, not a gesture.
- **Lines:** two only. A 1.5px `hairline` tick, 12 tall, from band 1 to band 2 and from the panel to band 3. No elbows, no boxes.
- **200% text:** the map is not drawn. Its places become the add rows of Concept 1, in the same sections. So at 200% text Concept 2 is Concept 1.

The three cases:

- **Wife:** tap the plus beside Joy inside the panel ("Add wife"). Form "Joy's wife".
- **Son:** tap the plus in the children band. Form "Joy's son or daughter", sentence as in the shared table.
- **Brother:** tap the plus to the right of the panel ("Add brother or sister"). Form "Joy's brother or sister". After Save, Jojy's chip appears beside the panel and band 1 shows "Add father" and "Add mother".

Pros and cons:

- **Cognitive load:** the picture is the closest to a drawn tree, and "beside" and "below" are literal. But the page now says everything twice: once in the map, once in the list.
- **Elders:** 80 by 96 targets are fine. Names under circles are short and centred, which reads slower than a row. Two layouts to learn (map and list), and a third at large text.
- **200% text:** the map goes away. People who most need large text never see this concept.
- **Scale:** holds 2 parents, 1 wife, 1 brother or sister and 3 children. Past that it shows counts. With 8 siblings the middle band reads "8 brothers and sisters", which is a list link, not a picture.
- **Shows relationships?** Yes for a small family; no better than a list for a large one.
- **Rule changes:** new component (7.4, 9.3 exception); 5.1 (a second shape for a person); the first relative row moves about 340px down the page, against the approved "relatives right under the person".
- **Effort:** L. New component, overflow rules, a second layout for large text, screen-reader order.

Frames:

**`2a-joy-page-map`** (S0). Caption: "A small picture of Joy's family. Empty places are plus circles."
1. Page top.
2. 24 below the birthday line: `.fmap`. Band 1: plus chip "Add father or mother". Tick. Band 2: panel with Joy (ring) and plus chip "Add wife" (marker 1); then plus chip "Add brother or sister" (marker 3). Tick. Band 3: chip Tina, plus chip "Add son or daughter" (marker 2).
3. `group('CHILDREN')`: Tina's row. No add rows in the list.
4. `FAMILIES`, `tabs`.

**`2b-add-brother-form`** (S2). Caption: "Tapping the plus beside Joy opens the form with the relation set."
1. `status`, `topbar('back')`.
2. Overline "Add to Joy's family"; title "Joy's brother or sister".
3. `.note`: "Jojy will be Joy's brother. You can add their father's name later."
4. `nameField('Jojy')`, `gender('m')`, `field('Family they were born in','Kokkad family')`, `birthday` empty.
5. `save`.

**`2c-added-brother`** (S3). Caption: "Jojy sits beside Joy. The parents' places are still open."
1. Top bar with Edit, `ok("Added Jojy as Joy's brother. Their father's name isn't added yet.")`, trail, heading, birthday.
2. `.fmap`. Band 1: "Add father", "Add mother". Band 2: panel with Joy (ring) and Mini (blue); then Jojy, then "Add brother or sister". Band 3: Tony, Tina, "Add son or daughter".
3. List: `WIFE` Mini; `CHILDREN` Tony, Tina; `BROTHERS AND SISTERS` Jojy.
4. `FAMILIES`, `tabs`.

**`2d-joy-page-200`** (S3, `--k:2`). Caption: "At 200% text the map becomes the same places as rows."
1. Top bar, collapsed trail, heading in one column, as in `D-after-joy-200`.
2. No map. `PARENTS`: "Add Joy's father", "Add Joy's mother" as add rows, text wrapping. `WIFE`: Mini. `CHILDREN`: Tony, Tina, "Add a son or daughter". `BROTHERS AND SISTERS`: Jojy, "Add a brother or sister".
3. `FAMILIES`, `tabs`. Nothing cut off.

---

## Concept 3: One add, then "where do they go?"

**Idea:** keep the single "Add a relative" row; it opens one sheet whose rows each carry a tiny picture of the place.

How it works: the page is exactly the approved one. The row opens a sheet, "Who are you adding to Joy's family?", with one row per place. I merged the two steps in the brief (above, beside or below, then the relation) into one sheet of four rows: with Man or Woman deciding on the form, each place needs only one row, and a second sheet would be an extra step for the common cases.

Sheet rows (`crow`, 64 min, led by a new 48 picture tile):

| Picture | Row title | Second line | Shown when |
|---|---|---|---|
| plus above Joy's dot | "Joy's father or mother" | "Above Joy" | a parent's place is open |
| plus beside Joy's dot, touching | "Joy's wife" | "Beside Joy" | no wife |
| a short bar with Joy's dot and the plus hanging from it | "Joy's brother or sister" | "Beside Joy, same father and mother" | always |
| plus below Joy's dot | "Joy's son or daughter" | "Below Joy" | always |

Picture tile (new, `.pos`): 48 by 48, `surface`, radius 12. Joy is a filled ink dot 12. The new person is a 14 circle with a 1.5px ink outline and a small plus. One 1.5px ink line joins them. No colour, no text.

The three cases:

- **Wife:** Joy's page, tap "Add a relative", then "Joy's wife". Form "Joy's wife".
- **Son:** "Add a relative", then "Joy's son or daughter". Form as in the shared table.
- **Brother:** "Add a relative", then "Joy's brother or sister". Form as in the shared table. Back on Joy's page, Jojy is under `BROTHERS AND SISTERS` and `PARENTS` shows a "Name not added" row, "Father", with "Add his name" (today's behaviour).

Pros and cons:

- **Cognitive load:** the page is the calmest of the four: one add row. The cost is one more tap for every add, and the sheet is a question ("which one?") where Concepts 1 and 4 have none.
- **Elders:** the row says "Add a relative" in words, so it is easy to find. The pictures are small and abstract; the row titles must carry the meaning alone. Wrong picks are cheap: the form title and sentence say what was picked.
- **200% text:** four rows wrap and the sheet scrolls. The tile keeps its size.
- **Scale:** not affected by family size. The page never grows an add row.
- **Shows relationships?** No. It only helps adding.
- **Rule changes:** 5.1 says choice rows have no avatar; the tile needs an exception or a rule line. Nothing else.
- **Effort:** S. Today's sheet with four rows instead of up to eight, the tile, the sentence line.

Frames:

**`3a-joy-page`** (S0). Caption: "The approved page, unchanged. One add row."
1. Page top.
2. `group('CHILDREN')`: Tina.
3. `.addsep`, then `addRow('Add a relative','Parent, wife, child, brother or sister')`. Markers 1, 2 and 3 all point here.
4. `FAMILIES`, `tabs`.

**`3b-where-sheet`** (S0). Caption: "One sheet. Each row shows where the new person goes."
1. Frame 3a under `.scrim`.
2. `.sheet`: handle; `shead('Who are you adding to Joy\'s family?')` with Close.
3. Four `crow` rows with the `.pos` tile at the left, 12 gap, in the order of the table: father or mother, wife, brother or sister, son or daughter. "Joy's wife" has `.tapme`.
4. Home indicator.

**`3c-add-brother-form`** (S2). Caption: "The form repeats the choice in words before Save."
1. As frame 2b. Add the same `.pos` tile (brother or sister picture) at the left of the title line, 12 gap, so the picture carries over from the sheet.

**`3d-added-brother`** (S3). Caption: "The status line says the relation back. The father shows as 'Name not added'."
1. Top bar with Edit, `ok("Added Jojy as Joy's brother. Their father's name isn't added yet.")`, trail, heading, birthday.
2. `PARENTS`: row with a `surface` avatar and no letter, "Name not added", second line "Father", and under it the link "Add his name" (as the live S3 "parent without a name" variant).
3. `WIFE`: Mini. `CHILDREN`: Tony, Tina. `BROTHERS AND SISTERS`: Jojy "Brother".
4. `.addsep`, `addRow('Add a relative','Parent, child, brother or sister')`.
5. `FAMILIES`, `tabs`.

---

## Concept 4: Thread lines

**Idea:** a quiet vertical line runs down from each parent; their children sit on it, eldest first, and the add points sit on the lines.

Tony's reference is a Reddit thread: the line shows who belongs to whom, and anything indented under a line belongs to the row that starts it. It applies to two pages.

### The parts

- **Parent line (`.tl`):** 2px, `border` grey, at the parent's avatar centre. It starts 8 below the parent's avatar, or 8 below the wife's avatar when there is one, and ends level with the last row on it. No elbows and no boxes.
- **Indent:** each generation steps 32 to the right. Avatars stay 48. The name column is 254 wide at the top level, 222 one level in, 190 two levels in.
- **Couple thread:** the short 2px teal thread we already have (`.prow.spouse`). The wife or husband sits directly under their partner at the same indent. Grey line means children; teal thread means married. Each row also says the relation in words, so nothing rests on the lines or their colour alone (7.2).
- **Order:** eldest first on every line. People with no age go last on their line. One fixed order, so the "By seniority / By age" switch can go (Tony's backlog item).
- **Line add row (new, `.ladd`):** 48 high, at the indent of the line it belongs to. Plus 20 in a 32 `surface` circle, then one line in 16/22 weight 500 ink. Smaller than a person row on purpose, so a line reads as people first.
- **"Show" row (new, `.lshow`):** 48 high, same indent, chevron-down 20 then words: "Show 12 more children". Tapping opens the rest in place and the row becomes "Show fewer". A visible row, never a swipe (8.4).
- **Collapse rule:** a line shows its first 4 people. More than 4: the first 3, then the Show row.
- **Depth cap:** two indents, which is three generations (a head, their children, their grandchildren). A fourth generation is not indented further. The grandchild's row gets one extra line in `meta` (rule 5.3, as `kidsrow`): "3 children", and the row opens that person's page, where they head their own line. This is Reddit's "continue this thread".
- **Parent not known:** the line is headed by a "Name not added" row. On the family page its second line reads "Father of Joy and Jojy"; on Joy's page it reads "Father", with "Add his name".
- **200% text:** the indent step drops from 32 to 16. Lines stay. The name column two levels in is about 222 wide, near eleven letters a line at 38px, and names wrap. The line add row and Show row wrap to two or three lines. To be tested on a real phone before any build.

### On the family page

The Kokkad page becomes one thread per head of family, in place of the `GENERATION 1 / 2 / 3` headers and the sort switch. Ouseph and Mariakutty head a line; their children sit on it, each with their wife or husband under them; each child's own children sit one level in.

- Add points: one line add row at the foot of each top-level line: "Add a son or daughter of Ouseph". Nested lines carry no add row here, so a family of eight has one plus row, not nine. To add Joy's child from this page, open Joy.
- A household that is not joined to the rest is its own thread with its own head. This is the gap a drawn tree would show: before the link, "Jojy, Jaya and Kiran" stand as a separate thread under `NOT LINKED YET`, visibly not on Ouseph's line.
- The black "Add someone to this family" button stays for now (its future is already an open question in RULES 1.1).

### On Joy's page

The relatives become one thread, three generations, centred on Joy. Top to bottom:

1. Head of the line: Joy's father and mother (father, teal thread, mother). If neither is added: a line add row "Add Joy's father or mother" heads the line. If a brother or sister exists without a parent: "Name not added".
2. On the head's line, eldest first: Joy's brothers and sisters and Joy himself. Joy's row has a 2px ink ring on the avatar, his name in 700, second line "This page", and no chevron. It is not a target.
3. Under Joy, at his indent: Mini with the teal thread, or the line add row "Add Joy's wife" in her place.
4. Joy's own line, one level in: Tony, Tina, then "Add a son or daughter of Joy".
5. At the foot of the head's line: "Add a brother or sister of Joy".

When Joy has more than three brothers and sisters, the head's line shows the ones older than Joy as one Show row ("Show 3 older brothers and sisters"), then Joy and his family, then a second Show row for the younger ones. Joy's wife and children are never pushed down by a long line.

The three cases:

- **Wife:** Joy's page, tap "Add Joy's wife", directly under Joy's row where a wife sits. Form "Joy's wife". After Save, Mini is under Joy with the teal thread.
- **Son:** tap "Add a son or daughter of Joy" at the foot of Joy's line. Form and sentence as in the shared table. Tony appears on Joy's line above Tina (eldest first).
- **Brother:** tap "Add a brother or sister of Joy" at the foot of the parent's line. Form "Joy's brother or sister". After Save, the head of the line is "Name not added" and Jojy is on it with Joy. Jojy has no age, so he sits last on the line. The same add from the family page is "Add a son or daughter of Ouseph" at the foot of Ouseph's line.

Pros and cons:

- **Cognitive load:** one idea, "things on a line belong to the row above", used on both pages. It shows the shared parent, which no other concept does, and that is exactly what was invisible when Jojy was added. Add points need no explanation once the line is understood. The risk is the first minute: a line is a convention, and some elders will not have met it.
- **Elders:** all rows stay standard rows; only the left edge moves. Indent costs name width, most at large text. Joy appearing in his own thread ("This page") is new and needs testing.
- **200% text:** works on paper with a 16 indent; the tightest of the four concepts after the map. Must be tested.
- **Scale:** 8 siblings: the family page shows 3 and "Show 5 more children"; Joy's page folds the others around Joy. 12 grandchildren under one child: 3 and "Show 9 more children". Depth is capped at three generations per view. Long families become long pages with clear lines, which is what the lines are for.
- **Shows relationships?** Yes, best of the four, and on the family page too.
- **Rule changes:** 5.1 (rows may be indented; Joy's own row has no chevron), 5.4 (a smaller add row, one per line), 4.3 (the person page has one `RELATIVES` header, not four groups), new components `.tl`, `.ladd`, `.lshow` (7.4, 9.3), the family page loses its generation headers and sort switch.
- **Effort:** L for both pages. M for the family page alone (display only: lines, order, Show rows, one add row).

Frames:

**`4a-family-page-threads`** (long family). Caption: "One line per parent. Children sit on it, eldest first; grandchildren one step in."
1. `status`, `topbar('back')`, title "Kokkad family", "22 people · Rename". No sort switch, no generation headers.
2. `prow('Ouseph','Kokkad family · about 88', mint)`; teal thread; `prow('Mariakutty','Ouseph\'s wife', mint)` with the In memory tag.
3. `.tl` from under Mariakutty's avatar to the last row of this list.
4. One indent in: Baby "Ouseph's son · age 68". Lissy "Ouseph's daughter · age 66". Jojy "Ouseph's son · age 64", with Jaya under him on a teal thread ("Jojy's wife"), and a second `.tl` from under Jaya, two indents in: Kiran "Jojy's son · age 34".
5. One indent in: `.lshow` "Show 5 more children".
6. One indent in: `.ladd` "Add a son or daughter of Ouseph".
7. Black button "Add someone to this family", `tabs`.
8. Side note beside the frame, not in the UI: "Joy, Thomas, Annie, Babu and Molly are behind 'Show 5 more children'. A fourth generation would show as '3 children' on Kiran's row."

**`4b-joy-page-threads`** (S0). Caption: "Joy's page as a thread. A wife goes under Joy, a child on Joy's line, a brother on his parent's line."
1. Page top.
2. `group('RELATIVES')`.
3. `.ladd` "Add Joy's father or mother" at the top level, heading a `.tl`.
4. One indent in: Joy's row (ring, 700, "This page", no chevron).
5. Same indent, directly under Joy: `.ladd` "Add Joy's wife". Marker 1. No teal thread yet.
6. Second `.tl` from under that row, two indents in: Tina "Daughter · age 33"; `.ladd` "Add a son or daughter of Joy". Marker 2.
7. Back one indent in, at the foot of the first line: `.ladd` "Add a brother or sister of Joy". Marker 3.
8. `FAMILIES`, `tabs`.

**`4c-added-brother`** (S3). Caption: "Jojy joins the line of Joy's father, whose name can come later."
1. Top bar with Edit, `ok("Added Jojy as Joy's brother. Their father's name isn't added yet.")`, trail, heading, birthday.
2. `group('RELATIVES')`.
3. Top level: "Name not added" row (`surface` avatar, no letter), second line "Father", link "Add his name" under it. `.tl` starts under it.
4. One indent in: Joy (ring, "This page"); teal thread; Mini "Wife · from the Chempakamattom family" (blue).
5. Second `.tl` from under Mini, two indents in: Tony "Son · age 36", Tina "Daughter · age 33", `.ladd` "Add a son or daughter of Joy".
6. One indent in: Jojy "Brother", with a chevron.
7. One indent in: `.ladd` "Add a brother or sister of Joy".
8. `FAMILIES` (two rows), `tabs`.

**`4d-joy-page-threads-200`** (S3, `--k:2`). Caption: "At 200% text the steps are half as deep and every row wraps."
1. Frame 4c with a 16 indent. Top bar, collapsed trail and one-column heading as in `D-after-joy-200`.
2. Status line wraps to four lines.
3. Two levels in, "Tony" and "Tina" fit on one line; "Wife · from the Chempakamattom family" wraps to four lines one level in. `.ladd` rows wrap to two or three lines with the plus at the top.
4. Nothing cut off, no sideways scroll.

---

## Overview sheet

**`0-overview`**. Title: "Adding a relative: four ways". Sub-line: "Same people on every page. Look at where the plus is."

Four frames of Joy's page side by side, all in state S2 (no parents, Mini, Tony and Tina, no brothers or sisters), each 390 wide, scaled to fit one sheet:

| Frame | What to draw | Caption |
|---|---|---|
| Concept 1 | As 1a with Mini's row in `WIFE` (no add row there) and Tony above Tina | "1. Slots in place. Each group has its own add row. 3 add rows here." |
| Concept 2 | As 2a with Mini in the panel and Tony, Tina in band 3; list below | "2. Family map. A small picture on top, the list under it. 3 plus circles here." |
| Concept 3 | As 3a with `WIFE` and `CHILDREN` groups filled | "3. One add. The page is unchanged; the choice comes in a sheet. 1 add row here." |
| Concept 4 | As 4b with Mini under Joy on the teal thread and Tony, Tina on Joy's line | "4. Thread lines. Lines show who belongs to whom; add points sit on them. 3 add rows here." |

Under the frames, one comparison strip:

| | 1 Slots | 2 Map | 3 One add | 4 Threads |
|---|---|---|---|---|
| Taps to the form | 1 | 1 | 2 | 1 |
| Shows the shared parent | no | partly | no | yes |
| Works at 200% text | yes | turns into 1 | yes | yes, to be tested |
| 8 brothers and sisters | long list | a count | no change | fold and "Show" rows |
| New components | none | map | picture tile | line, small add row, Show row |
| Effort | S to M | L | S | L (M for the family page alone) |

---

## Other patterns for showing relationships clearly

Five patterns that are in real use and fit Veedu. None of them adds a person; they make the result easier to check.

| Pattern | How it would apply here | With Concept 4? |
|---|---|---|
| **The relation said back on every row** | We already do it on the family page ("Ouseph's son"). Extend it: every row and every status line names the relation to the person whose page it is, including the wider ones ("Joy's nephew"). Needs a small table of relation words. | Yes. It is what keeps the lines from carrying meaning alone. |
| **Lineage line** (breadcrumb) | One plain line under the name: "Ouseph › Joy › Tony". It answers "whose son is this?" at a glance and costs one line. Plain text, not links. | Yes. It is the thread laid flat, and it survives 200% text where indent is tight. |
| **Indented outline** (file-explorer style) | The same idea as thread lines, with open and close controls per branch. We would use it only as the fold rule of Concept 4: worded "Show 12 more children" rows instead of small triangles, which are under 48px. | It is part of Concept 4. |
| **Generation bands** | Today's family page: `GENERATION 1`, `2`, `3` headers. It shows the level but not whose child someone is, which is how Jojy could sit in generation 2 unlinked and look fine. | No, pick one for the family page. Threads replace bands. |
| **"How are they related?"** | A row on a person page that takes a second person and answers in steps: "Jojy is Joy's brother. Joy is Tony's father. So Jojy is Tony's uncle." Idea E, on demand. Ancestry and FamilySearch both have this. | Yes, independent of layout. A good later addition. |

---

## Recommendation

Build **Concept 1** for adding on the person page: it is the smallest change, has no question to answer, and holds at 200% text with nothing new to learn.
Use **Concept 4's lines on the family page first** (display, fixed eldest-first order, one add row per head's line): that is where the shared parent and the unlinked household need to be seen, and it retires the sort switch already on the backlog. Bring the lines to the person page only after two elders pass a test with frames 4b and 4c.
Keep the sentence on the form and the said-back status line whichever is chosen; drop Concept 2 (it disappears at large text), and hold Concept 3's sheet as the fallback if the extra add rows of Concept 1 test as clutter.
