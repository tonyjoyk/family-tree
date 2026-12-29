# Veedu beta: people who married in

Status: UX flow for approval. Extends `beta-shared-tree.md`.

## The rule

A person is on a family's page, and counts once on its card, when any one of these is true:

1. **Born in.** Their birth family is this one.
2. **Husband or wife.** Their husband or wife was born in this family. (Works today.)
3. **Mother or father.** Their child was born in this family. (New. Covers a mother with no husband link.)
4. **Added here, not linked yet.** Someone added them from this family's page and nothing above is true yet. (New.)

Birth family never changes because of this. Cases 2 to 4 always show "from the Chempakamattom family".

**Recommendation: remember it on the person.** Add one optional field, `joinedFamilyId`: the family the person was added from when it is not their birth family. The only way to avoid it is to force a link before saving, or to invent a "Name not added" husband. Both fail in Tony's case: the family is empty, and a made-up husband is a guess. Without the field, "Not now" sends her back off the page, which is the bug we are fixing. It is read only when rules 1 to 3 do not place the person in that family. It has no form field of its own.

## The flow

### Trigger

Ask only when all three are true: the form was opened from a family page (S2), the birth family chosen is a different family or "Not sure yet", and the duplicate check is done. The person is saved first, with `joinedFamilyId` set, so nothing is lost.

On S4, as soon as such a birth family is picked, a line under the field says what will happen: "After you save, we'll ask how Mini is part of the Kokkad family." It tells the person she will not vanish from the page they started on.

### S4b "How are they part of this family?" (new, full screen)

- Status line: "Added Mini." It shows here, the first screen after Save, and nowhere else (RULES.md 6.4).
- Heading: **How is Mini part of the Kokkad family?**
- Line: "Mini is from the Chempakamattom family." (Left out for "Not sure yet".)
- Rows are the live add-relative sheet rows: two lines, hairlines, no borders, 64px high (RULES.md 5.1, 7.4). Words follow man or woman.
- Two groups: a "Link her to someone" header over the three answers, then 32px and an "Or" header over **Not now** and **She is not in the Kokkad family**, so the ways out don't read as more answers (4.2, 4.3). No black button (1.1).

| Row | Second line | Next |
|---|---|---|
| **She is someone's wife** | "Choose her husband" | S4c |
| **She is someone's mother** | "Choose her son or daughter" | S4c |
| **She is someone's daughter** | "Choose her father or mother" | S4c |
| **Not now** | "She stays in the Kokkad family. Link her later." | S2 |
| **She is not in the Kokkad family** | "Keep her only in the Chempakamattom family" | S2 |

No Close button. Back means "Not now".

### S4c "Choose the person" (new, full screen)

- Heading: **Who is Mini's husband?** ("Who is Mini's son or daughter?", "Who is Mini's father or mother?")
- No status line (6.4). A group header "Kokkad family", note "men with no wife added".
- List: the same person rows as the family page (avatar, name, line, chevron, hairlines), elder first. Only people who can take the link: for husband, men born here with no wife; for child, people born here with no mother; for parent, anyone born here.
- Last row, always: **Add her husband** ("Add her son or daughter", "Add her father or mother"), second line "He is not in the tree yet." Same row shape, with a plus in the avatar. No dashed card.
- Tap a row: the link is made at once. Return to S2.
- **Add her husband** opens the normal S4 form, titled "Mini's husband", birth family set to Kokkad. Save returns to S2.

### First person in an empty family (Tony's case)

There is no one to choose, so S4c is skipped: the first three rows open the S4 form directly. Tony taps **She is someone's wife**, types "Joy", taps **Save**. The Kokkad page then shows Joy with Mini under him.

### Confirmations (status line on S2)

- Linked: "Linked Mini as Joy's wife. She is in the Kokkad family now."
- Added on the spot: "Added Joy as Mini's husband."
- Not now: "Mini is in the Kokkad family. Not linked yet." ("Added Mini." was already shown on S4b.)
- Not in this family: "Added Mini to the Chempakamattom family.".

### Adding from a person's page (S3, add-relative sheet)

No question: the row chosen already makes the link. Only the confirmation grows when the birth family differs: "Added Mini as Joy's wife. She is in the Kokkad family too."

### Editing the birth family later (S5)

On Save, if the birth family changed away from family F:

- She still has a husband, wife or child born in F: no question. "Saved Mini's details. She stays in the Kokkad family as Joy's wife."
- Nothing else ties her to F: a sheet. Title **Is Mini still part of the Kokkad family?** Black button **Yes, keep Mini in the Kokkad family** (the choice that loses nothing; sets `joinedFamilyId`, then opens S4b) and outlined **No, only the Chempakamattom family**. A visible Close in the header means "keep her" (RULES.md 1.1, 8.4).

## How married-in people are shown

**Home, family card (S1).** Counts everyone under rules 1 to 4. A married-in person counts in both families.

**Family page (S2).** (One order since 27 Dec 2026: eldest generation at the top, thin lines from each parent to their children, no sort switch; RULES.md 5.5.)
- Husband or wife: directly under the partner, same generation. Line 2: "Joy's wife · from the Chempakamattom family". (Today's behaviour.)
- Mother or father with no partner link: one generation above the child. Under the child's other parent if that parent is on the page. Line 2: "Tony's mother · from the Chempakamattom family".
- Added here, not linked: under "Not linked yet", as a plain person row with no button. The header shows the count ("3 people") when there is more than one. One note under the header: "Tap a person to link them to this family." Tapping a row opens the person's page (S3), where the link button is. Line 2: "from the Chempakamattom family". Born here with no links: "Kokkad family", as today. Birth family "Not sure yet": "No family yet", slate avatar.
- Children of a daughter who married out. Joy's sister Annu was born in Kokkad and married into the Puthenpurakkal family. Her sons Bibin and Binu are Puthenpurakkal by birth. They appear on the Kokkad page as one "Children" row under their mother (under her husband's row, if he is shown): "Children: Bibin, Binu", with "Puthenpurakkal family" on its second line and a chevron. The whole row is one 48px+ target (RULES.md 8.1, 8.2); it opens a small sheet, "Annu's children", with each child as a normal person row that opens that person. They are not counted in the Kokkad total, and their full cards stay on the Puthenpurakkal page. (Decided by Tony.)

**Person page (S3).** Under the birth family link, a second link: "Also in the Kokkad family". Each link sits on its own 48px line.

When not linked, top to bottom: the name and the two links; a grey panel (`surface`, no border) with "Mini is not linked to anyone in the Kokkad family yet." and the outlined button **Link Mini to the Kokkad family** (white fill, opens S4b); outlined **Edit Mini's details**; a RELATIVES group; the black **Add a relative**; the remove link. (Since the person page redesign of 27 Dec 2026 the page has no black button: Edit is in the top bar, each group of relatives ends with its own add row, RULES.md 5.6, and Remove is in Edit. The outlined Link is then the only button.) Per RULES.md 1.2 as first written, **Add a relative** stayed the black button on a person page, linked or not; the panel gets attention from its fill and position, not from a black button (3.3). Once she is linked, the panel goes away and nothing else moves. Drawn in wireframe 09 (v4).

**Search.** Typing a family name finds married-in people too. Result line: "Joy's wife · from the Chempakamattom family". Not linked: "Chempakamattom family · also in the Kokkad family".

## Edge cases

| Case | Rule |
|---|---|
| Mother of a child here, no husband link | Rule 3 places her. "Tony's mother · from the Chempakamattom family". No husband link is invented |
| Widowed, partner in memory | Nothing changes. The link stays and she stays under him. |
| Two marriages | The beta allows one husband or wife. A second family is reached through rule 3, as a child's mother or father. If both partners are on one page, she is listed once, under the first |
| Partner removed from the tree | If that leaves her with no tie to the family **and she has no birth family of her own**, the app sets `joinedFamilyId` to it. She moves to "Not linked yet" and does not vanish. The remove warning adds: "Mini stays in the Kokkad family, not linked yet." Born in another family, she stays on her own family's page and is not kept on his (owner default, joined-family bug, 29 Dec 2026); the warning says "Mini stays in the tree." |
| Birth family "Not sure yet" | Same S4b, without the "is from" line. Card line: "Joy's wife". She also counts on the "No family yet" card until a birth family is set |
| Duplicate | The check runs before S4b. **Yes, it's the same Mini** from a family page adds no one. If she is not on this page yet, it sets `joinedFamilyId` and opens S4b. If she is: "Mini is already in the Kokkad family." |
| Chosen as someone's daughter | The link is made and `joinedFamilyId` is cleared. She belongs to her birth family, so she has no card on this page. She shows as a name under her mother, by the "Children" rule: a "Children: Anu" row with "Chiramel family" on its second line. Confirmation: "Linked Anu as Tina's daughter. Anu is in the Chiramel family and shows under Tina." |
| Chosen as someone's daughter, no birth family ("Not sure yet") | Added after review. `joinedFamilyId` is kept, so she stays on this page as a normal, counted card one generation below her parent (rule 4 counts her as that parent's child). Confirmation: "Linked Anu as Tina's daughter. She is in the Kokkad family now." If the parent is later removed, she goes back to "Not linked yet". |
| Father or mother already in the tree | Added after review. A real father or mother is never replaced. S4b hides the daughter row when both are real, and names the one free place otherwise ("Choose her mother"). The add form fixes Man or Woman to the free place. Only a "Name not added" placeholder can be replaced. |

## Screens that change

| ID | Change | Needs |
|---|---|---|
| S1 | Family card count uses rules 1 to 4 | Display |
| S2 | Rule 3 placement; not-linked people as plain rows with "from the X family", a count in the header and one section note, no button on the row; empty state only when the count is 0 | Display |
| S2 | "Children" row under a daughter who married out ("Children: Bibin, Binu" / "Puthenpurakkal family"), one 48px target that opens a sheet of person rows; not counted | Display |
| S3 | "Also in the Kokkad family" link; when not linked, a grey panel with the status and an outlined **Link Mini to the Kokkad family**. no black button on the page (RULES.md 1.1, 1.2); longer remove warning | Display. Remove needs data |
| S4 | After Save from a family page with another birth family, go to S4b. New confirmations. Duplicate "Yes" from a family page joins and opens S4b | Data |
| S4b (new) | "How is Mini part of the Kokkad family?": three answer rows, then an "Or" group with two ways out; live sheet rows, no black button | Data |
| S4c (new) | "Who is Mini's husband?" picker of standard person rows, last row **Add her husband** with a plus avatar; plus the empty-family variant that skips it | Display. Uses today's link edits |
| S5 | "Is Mini still part of the Kokkad family?" sheet when the birth family changes | Data |
| Search | Family-name match includes married-in people; new result lines | Display |

**Data and server:** one new optional field, `joinedFamilyId`, on Person. The server's field check (`app/api/_lib/validate.ts` and its types) must accept it. No migration: missing means none. S6 and S7 do not change.

## Fixing Tony's data

His mom has birth family Chempakamattom and no record of Kokkad, so the app cannot guess. After the change he sees the same empty Kokkad page. To fix it:

1. Tap **Add the first person** and type "Mini". The duplicate panel shows: "Already in the tree? We found Mini, Chempakamattom family."
2. Tap **Yes, it's the same Mini**. No one new is added. S4b opens.
3. Tap **She is someone's wife**, add his dad, **Save**. Or tap **Not now**.

Two taps and her name put her on the Kokkad page.

**Simpler, and it works today with no new code:** open Mini's page (Chempakamattom card, or Search), tap **Add Mini's husband** (before 27 Dec 2026: **Add a relative**, then **Husband**). Type "Joy" and change **His family** from "Not sure yet" to **Kokkad family**. **Save**. This makes the husband link, so rule 2 puts Mini on the Kokkad page under Joy and the card says "2 people". The only catch is that "His family" starts at "Not sure yet", so Tony must pick Kokkad. Use this path for Tony's record now; the duplicate-panel path above stays as the general fix after the change ships. Drawn in `design/wireframes/beta-married-in/` (screens 11 and 12).
