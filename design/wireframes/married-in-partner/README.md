# Married-in husbands and wives on the family page: three options

Tony, 28 Dec 2026, from his mother's feedback. After the father and mother, a son or daughter and their husband or wife who married in get the same place in the family page list. The person who married in should not; the family's own children should lead.

Drawing only; no app code. Sample names: the Parambil family (11 people) and Elsa from the Gomez family. Build: `node design/wireframes/married-in-partner/build.js` (same kit and method as `../age-dob/build.js`: batch 1 kit, live v2 avatars, the real teal lockup in the top bar).

- Overview, all options side by side, with the comparison table: [`png/married-in-overview.png`](png/married-in-overview.png)
- One PNG per frame, 375 wide at 2x: `png/t*.png` (today), `png/1a-*.png`, `png/1b-*.png`, `png/2-*.png`, `png/3-*.png`, `png/z*.png` (200% text, one per option)

The page in every frame: Paul Parambil and Lucy Paul (both in memory); their children, eldest first: Thomas 62 (wife Elsa, from the Gomez family; Jose 34, Mary 31), Annie 59 (husband George, who has no family of his own yet; Rosy 30), Ben 55 and David 50.

## Today

`app/src/beta/model/familyPage.ts` (`threadView`, `memberInfo`): each child born here is a row ("Son · age 62"). Their husband or wife is a full row right under them, joined by the teal couple thread ("Thomas's wife"), and is the same size as the child. The couple's children hang one step in, from under the lower avatar (the husband's or wife's), behind the round fold button. On pages over 12 people the third generation starts folded. Frames `t1-open` and `t2-folded`.

**The top couple stays as today in every option.** Lucy also married in, but she is where the line starts; the feedback is about the generation after the father and mother.

## The options

Taps are counted from the family page: to the partner's page / to a grandchild's page.

### 1. Less prominence

The partner stays in view, but quieter. Two variants.

**1a · Quiet row** (`1a-open`, `1a-folded`, `z1a`). Elsa keeps her row under Thomas, with the thread, but smaller: a 32 avatar centred in the 48 column, the name 17 regular (not 19 semibold), the row 56 high (not 76, still a 48 target). Smaller in size and weight, never only in colour.

- **Strengths.** Nothing is hidden; who married whom is still read at a glance. One tap to the partner. A style change, nothing to learn.
- **Weaknesses for elders.** Only half the answer: the partner is still a row between two children, so the list is just as long and the eye still stops on them. A smaller name may read as "less important person", which some families may dislike. Small avatars are harder to tell apart for low vision.
- **Taps.** 1 / 1 (2 when folded).
- **Build effort.** Small: a row style for "married in, under their spouse" (`kind: 'spouse'` already exists).
- **Risks.** A new row size breaks "every row has the same shape" (RULES 5.1); needs an exception written down.

**1b · Named on the child's row** (`1b-open`, `1b-folded`, `z1b`). No row for Elsa. Thomas's row adds the one extra meta line we already use for a couple both born here (RULES 5.3, case B): "Elsa's husband". The children hang from Thomas, so the line and its button start under him.

- **Strengths.** The family's children lead; the list is shorter by one row per couple. The partner's name is still on the page. The line and words already exist.
- **Weaknesses for elders.** The partner can't be tapped on the family page (the line is words, not a target, RULES 5.2 and 5.3): Thomas, then Elsa. Grandchildren seem to hang from one parent only.
- **Taps.** 2 / 1 (2 when folded).
- **Build effort.** Small to medium: `threadView` stops making `under` rows for married-in people; lines start from the head.
- **Risks.** People who married in are no longer rows on any family page (see "Who shows where").

### 2. Inside the arrow (recommended)

`2-folded`, `2-open-one`, `2-open-all`, `z2`. The round button sits under the child born here, not under the partner. Folded, the row beside it names the partner first, then the children: "Wife: Elsa · Children: Jose and Mary" (each phrase kept whole when it wraps). Open, Elsa comes first, joined to Thomas by the teal thread through the button, then Jose and Mary one step in: exactly today's rows.

- **Strengths.** Only the family's own children on arrival. Uses the fold that is built, live and already learned; one button, one place. The partner's name is still read in the folded row, without a tap. Grandchildren stay on their own family's page.
- **Weaknesses for elders.** The partner and the grandchildren are one tap away. On small pages (12 or fewer), where today everything starts open, the grandchildren now start hidden too. The open button sits between Thomas and Elsa, on the couple thread rather than the parent line.
- **Taps.** 2 (1 if open) / 2 (1 if open).
- **Build effort.** Medium: the toggle moves to the head's row; the folded row gets the partner phrase; married children's lines start folded on every page; a couple with no children gets a fold too ("Wife: Elsa").
- **Risks.** "Children:" now also carries a wife or husband: the words must say so (the fixed "Wife:" / "Husband:" first). Fold state on each phone means some people will see everything open, as today.

### 3. Off the family page

`3-family`, `3-thomas`, `3-annie`, `z3`. Neither the partner nor the couple's children are rows on the family page. Thomas's row says there is more on a second meta line: "Elsa's husband · 2 children". The row (as always) opens Thomas's page, which already shows `WIFE` (Elsa, "Wife · from the Gomez family") and `CHILDREN`.

- **Strengths.** The shortest, calmest page: only the parents and their children. No new parts: the person page is as today.
- **Weaknesses for elders.** The grandchildren leave their own family's page: a grandmother no longer sees her grandchildren where she looks for the family. "11 people" with six rows reads as a mistake. Everything below the children is two taps away and never in one view.
- **Taps.** 2 / 2.
- **Build effort.** Medium: `threadView` stops at the second generation; the count, Search ("Opening one unfolds their line") and the fold paths need new rules for people who are on the page but never shown.
- **Risks.** Large families lose the tree view that the page exists for. Adding a grandchild "to this family" lands them somewhere they can't be seen.

## Effects to note

**The "Children:" folded row.**
- 1a: as today, under the partner's quiet row ("Children: Jose and Mary"); the button sits under the small avatar.
- 1b: as today, but the button moves up under the child.
- 2: it becomes "Wife: Elsa · Children: Jose and Mary"; screen readers hear "Thomas's wife and children: Elsa, Jose and Mary. Show all 3." A married-out daughter's "Children: Bibin and Binu / Gomez family" row (children in another family) also goes inside her fold.
- 3: no third-generation folds; only Paul's line folds ("Children: Thomas, Annie and 2 more"). The married-out daughter's Children row moves to her page.

**Screen readers** (order is the screen order, RULES 4.5; lines are decoration).
- Today and 1a: "Thomas. Son, age 62." then "Elsa. Thomas's wife." The quiet row sounds like any row: the less-prominence is visual only.
- 1b: "Thomas. Son, age 62. Elsa's husband." Elsa is not heard on the page.
- 2: "Thomas. Son, age 62." then the folded row. Open: "Hide Thomas's wife and children", button, expanded; then Elsa, Jose, Mary.
- 3: "Thomas. Son, age 62. Elsa's husband, 2 children."

**Eldest first.** In every option only people born here are ordered; a husband or wife never had their own place in the order (they sit under their partner). 1b and 3 take them out of the list; 3 also takes the grandchildren out, so "Eldest first" covers two generations.

**Who shows where: married-in people with no family page of their own** (George, "No family yet"; today he shows only on Annie's family page).
- 1a, 2: still on the spouse's family page (2: once the line is open, and named in the folded row).
- 1b: named on Annie's row; his own row only on Annie's page (`HUSBAND`).
- 3: on Annie's page (`HUSBAND`, frame `3-annie`), in Search ("Annie's husband") and on Dates. On no family page at all. If 3 is chosen, Search must not say "opens his family" for him.

Elsa, from the Gomez family, also shows as a daughter on the Gomez family page, if one exists, in every option.

## Compared

| | 1a · Quiet row | 1b · Named on the row | 2 · Inside the arrow | 3 · Off the family page |
|---|---|---|---|---|
| Partner on arrival | Yes, smaller row | As words on the child's row | As words in the folded row | As words on the child's row |
| Grandchildren on the family page | Yes | Yes | Yes, one tap | No: on the parent's page |
| Taps to the partner's page | 1 | 2 | 2 (1 if open) | 2 |
| Taps to a grandchild's page | 1 (2 if folded) | 1 (2 if folded) | 2 (1 if open) | 2 |
| The family's children lead | Partly: still a row between them | Yes | Yes | Yes |
| New parts | Quiet row style | None (case B line exists) | None (fold exists); new folded-row words | None (person page exists) |
| Build effort | Small (style) | Small to medium (model, lines) | Medium (button position, folded row, default) | Medium (model, count, Search paths) |
| Main risk | Doesn't fully answer the feedback | Partner not tappable on the page | Grandchildren start hidden on small pages | Grandchildren leave their family page |

## Recommendation

**2, Inside the arrow.** It answers the feedback (only the family's own children on arrival) with the fold that is already built and learned, and keeps the grandchildren on their own family's page.
Fold every married child's line at the start, on every page, and name the partner first in the folded row ("Wife: Elsa · Children: Jose and Mary"), so who married whom is still read without a tap.
If elders miss the partners in testing, fall back to 1a (a quiet row, nothing hidden); keep 3 off the table, because grandchildren would leave their own family's page.

## Checked

- Every PNG looked at. The build checks for anything wider than the frame, targets under 48, a fold button covering an avatar or text, and a line crossing an avatar or text: no warnings.
- 200% text: the flat list (no steps, no lines, no buttons); folded rows keep their down chevron; "age 59" never splits; "Wife: Elsa ·" / "Children: Jose and Mary" wrap between phrases.
- Copy against `UX-COPY.md`: fixed words ("In memory", "Son", "Wife", "Children:"), names first, sample names only. No black button on the family or person page (RULES 1.1).

## Round 2

Tony, 28 Dec 2026: option 2 is the right direction. Improve it (line 1), and draw a version much closer to the person page, which his mother found easy to navigate (line 2). Build: `node design/wireframes/married-in-partner/round2/build.js`.

- Overview: [`round2/png/round2-overview.png`](round2/png/round2-overview.png)
- Frames, 375 wide at 2x: `round2/png/2a-*`, `2b-*`, `2c-*` (line 1), `pa-*`, `pb-*`, `pc-*` (line 2), `z*` (200% text, one per variant)

Every variant starts with each married child's line folded. Taps are counted from the family page: to the partner's page / to a grandchild's page.

### Line 1 · Option 2, improved

Every variant makes the same fixes to round 1:
- **Alignment.** The fold control is now a full-width row right under the child, at the child's step. The circle sits in the child's avatar column, and the words sit in the child's name column, so the two line up as one row. Before, the circle sat under the avatar and the words started a step further in.
- **One line.** At 375 the words fit on one line.
- **One target.** The whole row is one 48 target (the blue ring in `2a-folded`), so 5.2 still holds: it is a row of its own, not a button on the child's row.
- **State.** The words change with the chevron ("Children: …" becomes "Hide wife and children"). The state is not carried by the arrow alone.

**2A · Names** (`2a-folded`, `2a-open`, `z2a`). Thomas's row adds "Married to Elsa" as its one extra meta line (5.3). The fold row reads "Children: Jose and Mary". Open, it reads "Hide wife and children", followed by Elsa (with the thread) and then Jose and Mary.
- **Strengths.** Names first, everywhere: the partner on the child's row, the children in the fold. Closest to what is live (the circle and the Children row both exist). Opening shows today's rows unchanged.
- **Weaknesses for elders.** Married children get one more line of text. The circle is still a small mark to learn, but the row's words now explain it.
- **Taps.** 2 / 2.
- **Build effort.** Small: the toggle moves into a row under the head, the "Married to …" line is added, and lines of married children start folded.

**2B · Counts** (`2b-folded`, `2b-open`, `z2b`). Thomas's row has no extra line. The fold row reads "His wife Elsa and 2 children", or "Her husband George and 1 child". Open, it reads "Hide Elsa and the children".
- **Strengths.** The shortest rows. Reads as plain speech, and the partner is named.
- **Weaknesses for elders.** The children's names are hidden until the tap, so "is Mary on here?" needs a tap. "His" and "her" need a gender; without one the row falls back to "Elsa and 2 children".
- **Taps.** 2 / 2.
- **Build effort.** Small.

**2C · Words** (`2c-folded`, `2c-open`, `z2c`). There is no circle. The fold row reads "Show wife and 2 children" in the name column, with the chevron at the right like every other row's. Open, it reads "Hide wife and 2 children". "Married to Elsa" is on Thomas's row.
- **Strengths.** The most explicit: a verb says what a tap will do. Looks like the rest of the rows.
- **Weaknesses for elders.** A sentence under every married child makes the page busier and longer. Two right-hand chevrons now mean different things (open a page, or open in place); the down or up direction is the only difference.
- **Taps.** 2 / 2.
- **Build effort.** Small.

### Line 2 · The person-page look

These variants use section headings with a rule (as on the person page: `PARENTS`, `WIFE`, `CHILDREN`), plain full-width rows with a name, one line and a chevron, hairlines between rows, and no thread lines.

**PA · Couple and children** (`pa-page`, `zpa`). The sections are "Paul and Lucy" and "Their children". Thomas's row reads "Son · age 62" / "Married to Elsa · 2 children". The partner and the grandchildren are on the child's page, as on any profile.
- **Strengths.** The simplest page, and it looks exactly like the person page.
- **Weaknesses for elders.** Grandchildren leave their own family's page. This is round 1's option 3 in a new look, with the same problem: "11 people" above 6 rows.
- **Taps.** 2 / 2.
- **Build effort.** Medium: a new page shape, plus a count, Search and fold rules for people who are never shown.

**PB · By generation** (`pb-folded`, `pb-open`, `zpb`). The sections are:
- "Paul and Lucy"
- "Their children", where each married child's row reads "Married to Elsa"
- "Grandchildren 3": folded, one row reads "Show Jose, Mary and Rosy". Open, each family sits under a small heading such as "Thomas's children", and a "Hide grandchildren" row ends the section.
- last, "Married into the family" (Elsa, "Thomas's wife · from the Gomez family"; George, "Annie's husband · age 61")
- **Strengths.** Everyone is on the page, with no lines to read. Married-in people get a place of their own that plainly comes after the family's children, which answers the feedback directly. George, who has no family of his own, still has a family page to appear on. Headings are real headings, so a screen reader can jump between generations.
- **Weaknesses for elders.** A grandchild is far from their parent on the page (Jose sits two sections below Thomas), and the small headings carry the link the lines used to show. A big family has long sections, and more than one top couple (Paul's brother's line on the same page) does not fit "Paul and Lucy" without more rules.
- **Taps.** 1 / 1 (2 while folded).
- **Build effort.** Medium to large: sections by generation, small headings per parent, and rules for several heads, the "Not linked yet" group and a fourth generation.

**PC · Opens in place** (`pc-folded`, `pc-open`, `zpc`). The sections are "Paul and Lucy" and "Their children". Under each married child sits a "Show wife and 2 children" row. Open, a small profile appears in place, one step in, with mini-headings `WIFE` (Elsa) and `CHILDREN` (Jose, Mary), in the person-page look.
- **Strengths.** Exactly what the elder found easy (the person page's `WIFE` and `CHILDREN`), on the family page, opened only on request. The child's own row still opens their page.
- **Weaknesses for elders.** Small headings inside a section are a new level, and a grandchild's own children would need a profile inside a profile. At 150% text and over the step goes, so only the headings keep it apart.
- **Taps.** 2 / 2.
- **Build effort.** Medium: an in-place profile block, and fold state per child.

### Round 2 compared

| | 2A · Names | 2B · Counts | 2C · Words | PA · Couple and children | PB · By generation | PC · Opens in place |
|---|---|---|---|---|---|---|
| On arrival | Children; partner named on their row | Children; partner named in the fold | Children; partner named on their row | Parents and children only | Everyone; grandchildren folded on big pages | Children; partner named on their row |
| Taps to the partner / a grandchild | 2 / 2 | 2 / 2 | 2 / 2 | 2 / 2 | 1 / 1 (2 folded) | 2 / 2 |
| Open or closed, for an elder | Chevron and words | Chevron and words | Words and chevron | Nothing folds | Words and chevron | Words and chevron |
| Same look as the person page | No (lines) | No (lines) | No (lines) | Yes | Yes | Yes |
| Grandchildren on the family page | Yes | Yes | Yes | No | Yes | Yes |
| Build effort | Small | Small | Small | Medium | Medium to large | Medium |

### Round 2 recommendation

**Build 2A now.** It is a small change to the live fold: one full-width row with the circle under the child's photo, "Children: Jose and Mary" beside it, "Married to Elsa" on the child's row, and "Hide …" when open.
**Test PB against it with the elder who found the person page easy.** PB is the person-page look for the whole family: everyone on one page, married-in people last under their own heading, and no lines to read. It is the bigger change, so test it before building.
Skip PA, because grandchildren leave the page (as in round 1's option 3), and skip 2C, because it puts a long sentence under every married child.

### Round 2 checked

- Every PNG was looked at. The build checks for anything wider than the frame, targets under 48, overlapping targets (8.2), and lines or circles crossing an avatar or text: no warnings.
- At 200% text, line 1 is the flat list with the circle kept in the avatar column. Line 2's headings and rows wrap in one column, and the small profile loses its step. "age 59" never splits.
