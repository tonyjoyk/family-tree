# Married-in flow: approval wireframes

Tony's case. He opens the empty Kokkad family, adds his mom Mini and picks her birth family, Chempakamattom. Today she disappears from the Kokkad page. In the new flow she stays.

- Flow strategy (source of truth): `_bmad-output/planning-artifacts/beta-married-in-flow.md`
- UX audit of the two "not linked" screens: `_bmad-output/planning-artifacts/ux-audit-married-in-not-linked.md`
- Second audit of screen 09: `_bmad-output/planning-artifacts/ux-audit-s3-not-linked-v2.md`
- Overview of all screens: `png/flow-overview.png`
- Before and after for the redrawn screens: `png/compare-08.png`, `png/compare-09.png`, and for 09's second redraw `png/compare-09-v3.png` (Before, Audit 1, Now). These are fixed snapshots; `build.js` does not remake them.
- Screen 09 at 200% text: `png/09-s3-not-linked-200.png` (built by `build.js`, not in the overview).
- Phone frame 390 px wide, rendered at 2x. Same tokens and parts as `design/veedu/comps`.
- A blue ring around a control shows what Tony taps next. The ring is not part of the app.
- To rebuild: `node design/wireframes/beta-married-in/build.js`

## Main path

| # | Screen | What changes from today |
|---|---|---|
| 01 | S2 Kokkad, empty | Nothing. "Add the first person" as today. |
| 02 | S4 Add form, Mini, birth family Chempakamattom | New line under the birth family field: "After you save, we'll ask how Mini is part of the Kokkad family." |
| 03 | S4b "How is Mini part of the Kokkad family?" | New screen. Mini is already saved. Five choices: wife, mother, daughter, Not now, not in the Kokkad family. Back means "Not now". |
| 04 | S4 "Mini's husband" | Kokkad is empty, so there is no one to pick and the husband form opens straight away. "Add to the Kokkad family" at the top, "His family" set to Kokkad. Today you can only reach this form from a person's page, and "His family" starts at "Not sure yet". |
| 05 | S2 Kokkad with Joy and Mini | Same layout as today. Mini sits under Joy: "Joy's wife · from the Chempakamattom family". Status line: "Added Joy as Mini's husband." |
| 06 | S1 Home | Kokkad "2 people", Chempakamattom "1 person". Mini counts in both. |

## Branches

| # | Screen | What changes from today |
|---|---|---|
| 07 | S4c "Who is Mini's husband?" | New screen, used when the family already has people. Shows men born in Kokkad with no wife, elder first, then "Add her husband". Tapping a person links them at once. |
| 08 | S2 after "Not now" | Today Mini would not be on Kokkad at all. Now she is under "Not linked yet". Drawn with 4 unlinked people so you can see how it scales: Mini ("from the Chempakamattom family", NEW), Thomas (born in Kokkad, "Kokkad family"), Rosamma ("No family yet", slate avatar) and Sherly ("from the Chiramel family"), under Ouseph and Mariakutty. Every row is a plain person row with no button. The header says "4 people" and one note says "Tap a person to link them to this family." The one black button is "Add someone to this family". Count "6 people". |
| 09 | S3 Mini's page, not linked | Redrawn after the second audit (`ux-audit-s3-not-linked-v2.md`, "Revised layout for 09"). Top to bottom: trail; avatar and name, with "Chempakamattom family" and "Also in the Kokkad family" in `meta` 16/22, 4px apart (each tap area extends 24px invisibly, so both are 48px high with no visible gap); 24px below, a quiet panel (`surface` #F5F6F8, no border, radius 12, padding 16) with "Mini is not linked to anyone in the Kokkad family yet." and, 12px below, the only black button "Link Mini to the Kokkad family"; 16px below, outlined "Edit Mini's details"; 32px gap, then a RELATIVES group header and "No relatives added yet."; 16px below, outlined "Add a relative"; 24px below, the remove link. No birthday row, because Mini's birthday is not known here. At 200% text (`png/09-s3-not-linked-200.png`) the panel grows, the avatar moves above the name and everything wraps. Three rounds side by side: `png/compare-09-v3.png`. |
| 05b | S2 Kokkad, a daughter who married out | Later in the tree. Joy's sister Annu (born Kokkad) with her husband Saji under her: "Annu's husband · from the Puthenpurakkal family". Under the couple, one line: "Children: Bibin, Binu (Puthenpurakkal family)". Each name is a link that opens that person. They are not counted: the page says "4 people". |
| 10 | S5 sheet "Is Mini still part of the Kokkad family?" | New. Shown on Save when someone changes her birth family away from Kokkad and nothing else ties her to it. |
| 11–12 | Fix Tony's saved record | Nothing new. This works in the live beta today: Mini's page, then Add a relative, then Husband. Type "Joy", change "His family" to Kokkad, Save. |

## Fixing Tony's record: which path is drawn

The strategy doc suggests fixing it through the duplicate panel ("Yes, it's the same Mini" opens S4b). That needs the new code.

The live beta can already do it. Open Mini's page, tap **Add a relative**, then **Husband**, type Joy and set **His family** to Kokkad. Saving adds Joy to Kokkad with the husband link, and the Kokkad page already places a husband or wife under their partner. So Mini shows up under Joy and the card says 2 people. I checked this in `app/src/beta/model/edits.ts` (the husband link) and `model/familyPage.ts` (husbands and wives on the page). The one catch: "His family" starts at "Not sure yet", so Tony has to pick Kokkad himself.

Screens 11 and 12 show this path because Tony can use it today. The strategy doc now says the same.

## Differences from the strategy doc

1. **Line on S4 (screen 02).** I added "After you save, we'll ask how Mini is part of the Kokkad family." under the birth family field. It tells Tony up front that she will not disappear. This line is now in the strategy doc too.
2. **Status line, not a toast.** The success message sits in the status line under the top bar, as it does across the beta. The design system says "Never a toast".
3. **"Add her husband" on S4c.** The "+" from the strategy copy is drawn as an icon, so the label says "Add her husband" without a second "+".
4. **The S5 sheet has no Close button**, because the strategy lists only the two answers. If it needs one, Close should mean "keep her in the Kokkad family", so nothing is lost.

## Changes after the UX audit

- **08** dropped the outlined "Link Mini to this family" button under each person. With 15 unlinked people that was 15 buttons, and no other row on the page has a button. Linking now starts on the person's page.
- **09** dropped the bordered note, which looked like a text field. The status is now a fact row, and linking is the one black button, placed straight under it.
- **09, second audit.** The fact row read as something to read, not something to fix, and the page became four equal rectangles. Now the status sentence and the black button share one quiet panel, relatives have a group header, and the family links sit 4px apart.
- **05b is new.** It shows the "Children:" rule Tony chose. It is a separate screen so that 05 can stay as Tony's case: Kokkad was empty, Joy was just added, and the page says 2 people.
- **The daughter question is settled.** If Mini is linked as someone's daughter, she has no card on the Kokkad page. She shows as a name in the "Children:" line under her mother. See the strategy doc.

## Open choices for Tony

1. **Which button is black.** While someone is not linked, "Link … to the Kokkad family" is the black button and "Add a relative" is outlined. Once they are linked, "Add a relative" goes back to black.
2. **Two taps to link from the family page.** Tap the row, then the button on the person's page. That extra tap is the cost of a clean list with no buttons on the rows.
3. **"No family yet"** is the wording for someone whose birth family is not known.
4. **What the "Children:" line covers.** It lists children only, not grandchildren. It sits under the couple and is hidden in the By age view.
