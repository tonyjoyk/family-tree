# Married-in flow: approval wireframes

Tony's case. He opens the empty Kokkad family, adds his mom Mini and picks her birth family, Chempakamattom. Today she disappears from the Kokkad page. In the new flow she stays.

- Flow strategy (source of truth): `_bmad-output/planning-artifacts/beta-married-in-flow.md`
- Overview of all screens: `png/flow-overview.png`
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
| 08 | S2 after "Not now" | Today Mini would not be on Kokkad at all. Now she is under "Not linked yet" with "from the Chempakamattom family" and a "Link Mini to this family" button. Count "1 person". |
| 09 | S3 Mini's page, not linked | New link "Also in the Kokkad family", and a bordered note: "Mini is not linked to anyone in the Kokkad family yet." with "Link Mini to the Kokkad family". |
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

## Question for Tony

**If Mini is linked as someone's daughter in the Kokkad family but her birth family is still something else, should she leave the Kokkad page?**

The current rule: picking "She is someone's daughter" links her to that parent, and then she belongs to her birth family only. She leaves the Kokkad page and shows only on her parent's page ("Linked Anu as Tina's daughter. Anu is in the Chiramel family and on Tina's page."). If you'd rather she stay on the Kokkad page, we keep the "joined Kokkad" mark after linking a daughter too.
