# Married-in flow: approval wireframes

Tony's case. He opens the empty Kokkad family, adds his mom Mini and picks her birth family, Chempakamattom. Today she disappears from the Kokkad page. In the new flow she stays.

- Flow strategy (source of truth): `_bmad-output/planning-artifacts/beta-married-in-flow.md`
- UX audit of the two "not linked" screens: `_bmad-output/planning-artifacts/ux-audit-married-in-not-linked.md`
- Second audit of screen 09: `_bmad-output/planning-artifacts/ux-audit-s3-not-linked-v2.md`
- Overview of all screens: `png/flow-overview.png`
- Design rules every screen must pass: `design/veedu/RULES.md`. See "Rules check" below.
- Before and after for the redrawn screens: `png/compare-08.png`, `png/compare-09.png`, `png/compare-09-v3.png` (Before, Audit 1, v3), `png/compare-09-v4.png` (v3 next to v4, the rules fix) and `png/rules-fixes.png` (03, 07 and 05b before and after, with rule numbers). These are fixed snapshots; `build.js` does not remake them.
- Screen 09 at 200% text: `png/09-s3-not-linked-200.png` (built by `build.js`, not in the overview).
- Phone frame 390 px wide, rendered at 2x. Same tokens and parts as `design/veedu/comps`.
- A blue ring around a control shows what Tony taps next. On a row, the marker is the pressed fill with a blue bar on the left. Neither is part of the app.
- To rebuild: `node design/wireframes/beta-married-in/build.js`

## Main path

| # | Screen | What changes from today |
|---|---|---|
| 01 | S2 Kokkad, empty | Nothing. "Add the first person" as today. |
| 02 | S4 Add form, Mini, birth family Chempakamattom | New line under the birth family field: "After you save, we'll ask how Mini is part of the Kokkad family." |
| 03 | S4b "How is Mini part of the Kokkad family?" | New screen. Mini is already saved, and "Added Mini." shows here, the first screen after Save, and nowhere else (6.4). Live add-relative sheet rows, two lines with hairlines, no borders. A LINK HER TO SOMEONE header over the three answers (wife, mother, daughter), then 32px and an OR header over the two ways out ("Not now", "She is not in the Kokkad family"). No black button (1.1). Back means "Not now". |
| 04 | S4 "Mini's husband" | No status line: "Added Mini." stayed on 03 (6.4). Kokkad is empty, so there is no one to pick and the husband form opens straight away. "Add to the Kokkad family" at the top, "His family" set to Kokkad. Today you can only reach this form from a person's page, and "His family" starts at "Not sure yet". |
| 05 | S2 Kokkad with Joy and Mini | Same layout as today. Mini sits under Joy: "Joy's wife · from the Chempakamattom family". Status line: "Added Joy as Mini's husband." |
| 06 | S1 Home | Kokkad "2 people", Chempakamattom "1 person". Mini counts in both. |

## Branches

| # | Screen | What changes from today |
|---|---|---|
| 07 | S4c "Who is Mini's husband?" | New screen, used when the family already has people. A KOKKAD FAMILY header ("men with no wife added"), then the same person rows as the family page (avatar, name, line, chevron, hairlines), elder first. Last row "Add her husband" has the same shape with a plus avatar. Tapping a person links them at once. No status line and no black button (1.1, 6.4). |
| 08 | S2 after "Not now" | Today Mini would not be on Kokkad at all. Now she is under "Not linked yet". Drawn with 4 unlinked people so you can see how it scales: Mini ("from the Chempakamattom family", NEW), Thomas (born in Kokkad, "Kokkad family"), Rosamma ("No family yet", slate avatar) and Sherly ("from the Chiramel family"), under Ouseph and Mariakutty. Every row is a plain person row with no button. The header says "4 people" and one note says "Tap a person to link them to this family." The one black button is "Add someone to this family". Count "6 people". Status line: "Mini is in the Kokkad family. Not linked yet." (the result of "Not now"; "Added Mini." stayed on 03). |
| 09 | S3 Mini's page, not linked | v4, brought in line with RULES.md 1.1, 1.2 and 3.3; the v3 layout is kept. Top to bottom: trail; avatar and name, with "Chempakamattom family" and "Also in the Kokkad family" in `meta` 16/22, 4px apart (each tap area extends 24px invisibly, so both are 48px high with no visible gap); 24px below, a grey panel (`surface` #F5F6F8, no border, radius 12, padding 16) with "Mini is not linked to anyone in the Kokkad family yet." and, 12px below, the outlined button "Link Mini to the Kokkad family" (white fill, ink border); 16px below, outlined "Edit Mini's details"; 32px gap, then a RELATIVES group header and "No relatives added yet."; 16px below, the black "Add a relative", as on every person page; 24px below, the remove link. The panel is read first because of its fill and its place under the name; Edit next; then the black button in its own group. Nothing changes after linking except that the panel goes away. No birthday row, because Mini's birthday is not known here. At 200% text (`png/09-s3-not-linked-200.png`) the panel grows, the avatar moves above the name and everything wraps. Rounds side by side: `png/compare-09-v3.png`, and v3 next to v4: `png/compare-09-v4.png`. |
| 05b | S2 Kokkad, a daughter who married out | Later in the tree. Joy's sister Annu (born Kokkad) with her husband Saji under her: "Annu's husband · from the Puthenpurakkal family". Under the couple, one "Children" row lined up with the row text: "Children: Bibin, Binu" with "Puthenpurakkal family" on its second line, and the row chevron. The whole row is one target, 60px high (48 minimum). They are not counted: the page says "4 people". Why this and not name links: one row is one 48px target that cannot overlap another at any text size (8.1, 8.2, 8.3), and the family stays with the names (4.2); separate name links would sit on top of each other once the line wraps. |
| 05c | S2 Annu's children sheet | Tapping the Children row opens a small sheet: "Annu's children", a visible Close (8.4), and each child as a normal person row ("Annu's son · Puthenpurakkal family") that opens their page. No button (1.1, other sheets). |
| 10 | S5 sheet "Is Mini still part of the Kokkad family?" | New. Shown on Save when someone changes her birth family away from Kokkad and nothing else ties her to it. Black: "Yes, keep Mini in the Kokkad family", the choice that loses nothing (1.1). Outlined: "No, only the Chempakamattom family". A visible Close in the header (8.4); Close keeps her in the Kokkad family. |
| 11–12 | Fix Tony's saved record | Nothing new. This works in the live beta today: Mini's page, then Add a relative, then Husband. Type "Joy", change "His family" to Kokkad, Save. |

## Fixing Tony's record: which path is drawn

The strategy doc suggests fixing it through the duplicate panel ("Yes, it's the same Mini" opens S4b). That needs the new code.

The live beta can already do it. Open Mini's page, tap **Add a relative**, then **Husband**, type Joy and set **His family** to Kokkad. Saving adds Joy to Kokkad with the husband link, and the Kokkad page already places a husband or wife under their partner. So Mini shows up under Joy and the card says 2 people. I checked this in `app/src/beta/model/edits.ts` (the husband link) and `model/familyPage.ts` (husbands and wives on the page). The one catch: "His family" starts at "Not sure yet", so Tony has to pick Kokkad himself.

Screens 11 and 12 show this path because Tony can use it today. The strategy doc now says the same.

## Differences from the strategy doc

1. **Line on S4 (screen 02).** I added "After you save, we'll ask how Mini is part of the Kokkad family." under the birth family field. It tells Tony up front that she will not disappear. This line is now in the strategy doc too.
2. **Status line, not a toast.** The success message sits in the status line under the top bar, as it does across the beta. The design system says "Never a toast".
3. **"Add her husband" on S4c.** The "+" from the strategy copy is drawn as an icon, so the label says "Add her husband" without a second "+".
4. **The S5 sheet has a Close button** (RULES.md 8.4). Close means "keep her in the Kokkad family", so nothing is lost.

## Changes after the UX audit

- **08** dropped the outlined "Link Mini to this family" button under each person. With 15 unlinked people that was 15 buttons, and no other row on the page has a button. Linking now starts on the person's page.
- **09** dropped the bordered note, which looked like a text field. The status became a fact row, and linking became the black button, placed straight under it (later reversed by RULES.md 1.2, see below).
- **09, second audit.** The fact row read as something to read, not something to fix, and the page became four equal rectangles. Now the status sentence and the black button share one quiet panel, relatives have a group header, and the family links sit 4px apart.
- **05b is new.** It shows the "Children:" rule Tony chose. It is a separate screen so that 05 can stay as Tony's case: Kokkad was empty, Joy was just added, and the page says 2 people.
- **09, rules fix (v4).** RULES.md 1.2: "Add a relative" is always the black button on a person page, so its meaning never changes between visits. Link is an outlined button inside the grey panel (3.3). Layout as v3.
- **03, 07, 05b, rules fix.** Bordered cards became the standard rows (5.1, 7.4); S4b got two group headers (4.2, 4.3); "Added Mini." shows only on 03 (6.4); the children names became one 48px row with a sheet (8.1, 4.2). See `png/rules-fixes.png`.
- **The daughter question is settled.** If Mini is linked as someone's daughter, she has no card on the Kokkad page. She shows as a name in the "Children:" line under her mother. See the strategy doc.

## Open choices for Tony

1. **Which button is black.** Settled by RULES.md 1.2: "Add a relative" is always black; "Link … to the Kokkad family" is outlined in the grey panel and goes away once they are linked.
2. **Two taps to link from the family page.** Tap the row, then the button on the person's page. That extra tap is the cost of a clean list with no buttons on the rows.
3. **"No family yet"** is the wording for someone whose birth family is not known.
4. **What the "Children" row covers.** It lists children only, not grandchildren. It sits under the couple, opens a sheet with one row per child, and is hidden in the By age view.
5. **The Children row is a new pattern.** It is the couple's one extra line (5.3) made into a single 48px target, so it is not yet in DESIGN.md. If Tony agrees, it goes into DESIGN.md under Person row (7.4, 9.3).

## Rules check

Every screen checked against `design/veedu/RULES.md` (9.1). Fixed means changed in this round; the numbers are the rules it now meets.

| # | Screen | Result | Rules |
|---|---|---|---|
| 01 | S2 Kokkad, empty | Pass | 1.1 (black "Add the first person"), 4.1, 8.1 |
| 02 | S4 Add form | Fixed | 4.1 (note 10px above became 8), 7.1 (note icon was teal, now ink); 1.1 Save black |
| 03 | S4b How is Mini part of the Kokkad family? | Fixed | 5.1, 7.4 (live sheet rows), 4.2, 4.3 (two group headers, 32 between), 1.1 (no black button), 6.4 ("Added Mini." only here) |
| 04 | S4 Mini's husband | Fixed | 6.4 (carried "Added Mini." removed); 1.1 Save black |
| 05 | S2 Kokkad with Joy and Mini | Pass | 1.1, 4.3, 5.1, 6.3 |
| 05b | S2 a daughter who married out | Fixed | 8.1, 8.2, 8.3 (one 48px Children row), 4.2 (family kept with the names), 5.2 |
| 05c | S2 Annu's children sheet | New | 1.1, 1.3 (no button), 5.1, 8.4 (visible Close) |
| 06 | S1 Home | Pass | 1.1 ("Add a family" outlined), 4.3 |
| 07 | S4c Who is Mini's husband? | Fixed | 5.1, 7.4 (person rows, plus-avatar row, no dashed card), 4.3 (group header), 6.4 (status line removed), 1.1 |
| 08 | S2 Not linked yet | Fixed | 6.4 (status line now says only the "Not now" result), 4.1 (28px above the button became 20, which with the row's 12 makes 32); 5.2, 4.3 pass |
| 09 | S3 Mini's page, not linked | Fixed | 1.1, 1.2, 3.3 (Link outlined in the panel, "Add a relative" black), 2.1 |
| 09-200 | Same at 200% text | Fixed | Same as 09; 8.3 checked, nothing cut off |
| 10 | S5 sheet | Fixed | 8.4 (Close added), 2.5 ("Yes, keep Mini in the Kokkad family"); 1.1 black is the choice that loses nothing |
| 11 | Repair 1, add-relative sheet | Fixed | 4.1 (6px under the name became 4); matches the live sheet |
| 12 | Repair 2, husband form | Pass | 1.1 Save black |
