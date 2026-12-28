# Family page critique: the thread-line layout

28 Dec 2026. UX critique for Tony, who said: "It's a bit confusing to scroll and understand quickly." Not yet a decision; it ends with three directions to wireframe.

Looked at: `app/e2e/artifacts/local-15-family-375.png`, `local-03-thread-lines.png`, `local-03-thread-320.png`; `app/screenshots/beta-72` and `beta-75`; RULES 5.1 to 5.6; DESIGN.md "Person row" and "Thread line"; `design/wireframes/relations/CONCEPTS.md` (Concept 4) and `design/wireframes/fold-line/`.

## 1. What the layout is trying to do

Answer "whose child is this?" without reading. A grey line drops from each parent; children step in 32 and sit on it, eldest first. A teal thread joins husband and wife. One fixed order, nobody hidden, so nothing to learn or choose (RULES 5.5).

The aim is right. The drawing is where it goes wrong on a phone.

## 2. Where it fails

1. **Indent eats the name column.** At 375 wide the text gets about 254 at the top, 222 one step in, 190 two steps in. At 320 it is less. The deepest rows hold the youngest people, and they get the least room.
2. **Second lines now wrap.** Real names added a phrase to line 2. In `local-15` Achachen takes two lines ("Varkey · Ammachi's son · / age 84"), Baby takes three, Thankachan two. Row heights are 76, 120, 160. A list with uneven rows can't be scanned by rhythm. At 320, "Baby" already wraps without a real name.
3. **Lines lose their start when you scroll.** A line means "child of the avatar it starts under". Scroll one screen and that avatar is gone: you see a grey line and no owner. In `local-15` only five people fit on the first screen, so most lines are seen without their parent.
4. **Two kinds of line, told apart by colour and a few pixels.** Grey means children, teal means married. Both are 1px and both run between avatars. On Mini's row the teal thread ends and a grey line starts 8 below it. A 75-year-old in daylight will not read that difference.
5. **The same indent means two things.** A wife sits at her husband's step (not a child), and their children step in under her avatar, so the children look like hers alone and the husband looks like a brother of his wife.
6. **Exceptions the reader must decode.** Couples born in the same family (Case A sits under, Case B adds a third line "Annie's husband"), the 3-step cap (deeper rows stop stepping and lose their line), "Name not added" heads, married-out "Children:" rows. Each is reasonable alone; together the picture is not consistent.
7. **The page changes layout.** At 150% text the steps and lines go (beta-75). `NOT LINKED YET` is flat with household labels. So we already keep two layouts, and the people who most need help see the flat one.
8. **No "you are here".** The page never marks me or my household. With 30 people I start from the eldest and scroll every time.
9. **Finding one person is slow.** No way to skip a branch, no landmarks between the header and the foot. A family of 30 with wrapping is 8 to 10 screens. Search exists, but it is a different tab and a different task ("I know the name") from "show me Joy's family".
10. **Add rows interrupt the people.** "Add Ammachi's father or mother" is the first row on the page, before any person, and each head gets another.

Root cause: we are drawing a tree in a one-column list. A tree needs width; a phone has none. Outline views work in file explorers because rows are one short line. Ours are two or three.

## 3. What to keep

- Eldest first, one fixed order, no sort switch.
- One row shape: avatar, name, one second line, chevron; the whole row opens the person (5.1, 5.2).
- **The relationship in words on every row** ("Joy's son · age 36"). This already does the lines' job, and it survives scrolling, 200% text and screen readers.
- Married-in partner directly under their spouse.
- The flat list we ship at 150% text, and the household label under `NOT LINKED YET` ("Jojy, Jaya and Kiran"). These are the seed of the replacement, already built and tested.
- "In memory" tag, quiet add rows, the count under the title.
- From the fold wireframes: fold state remembered on the phone, search still finds folded people, a new child opens its group.

## 4. Principles for the replacement

1. **Full width for every row.** No steps. Nesting, if any, is at most one level and is shown by grouping, not by indent.
2. **Words carry the relationship; lines are dropped** (or kept only as the short couple thread).
3. **Groups have names.** A group opens with a label naming the people in it, so a screen with no context still says where you are.
4. **Even rows.** Line 2 fits one line at 375 for ordinary names. If the real name can't fit, the relation and age win and the real name moves to the person page.
5. **Expand and collapse is one obvious target.** The whole header row, 48 or taller, with a chevron that turns and a count ("5 people"). Never a small triangle, never a second chevron on a person row (5.2).
6. **Safe defaults.** Nothing is lost by folding: the count stays, search opens the group, state is remembered. First visit: my own household open.
7. **Show where I am.** A "You" tag on my row, and my household open and near the top or reachable in one tap.
8. **One layout at every text size.** The flat list at 100% and 200% is the same list.
9. **Add rows after people,** last in their group.

## 5. Patterns and when each fits

| Pattern | Fits when | Here |
|---|---|---|
| **Grouped list with section headers** (Contacts, Settings) | Groups are few, flat and have clear names | Best fit: a household is a natural group and we already label them |
| **Accordion** (headers that open and close) | Long list, user wants one part at a time; headers are full-width rows | Good for 20+ people. Allow several open at once; closing others by itself is disorienting for elders |
| **Outline / tree view** (file explorer, Reddit) | Deep nesting, short one-line rows, wide screen | Today's design. Poor fit: our rows are tall and the screen is narrow |
| **Sticky header** | Groups are taller than a screen | Cheap answer to "whose line am I on?": the household label stays at the top while its rows scroll. Must be one line; switched off at 150% text and over, where it would cover too much |
| **Drill-down** (master, then detail) | Hierarchy is deep; each level is a short list | Shows one generation or household per screen; costs taps and loses the overview |
| **Jump index or filter chips** | 50+ items with a known key | Too much now; Search covers it |

## 6. Three directions to wireframe

Draw each with the 9-person Kokkad family and a 30-person one, at 375, 320 and 200% text. Test each with "Find Tina" (the elder test from the fold-line README).

**A. Flat list grouped by household, with expand and collapse** (recommended).
No steps, no lines. Each household is a header row: "Achachen and Peramachi · 5 people", chevron. Under it, full-width rows: the couple, then their children, eldest first. A child with their own family shows once as a row here ("Achachen's son · age 59") and their household follows as its own group, in eldest-first order. Tap the header to fold to one row. The header sticks while scrolling. `NOT LINKED YET` uses the same groups, so the page has one pattern. Open question for the frames: how a married child's row points to their household below (a quiet "Thomas's family" line, as the "Children:" row does today).

**B. One level of nesting: couple row with children folded under it.**
Keeps "children belong under their parents" but caps it. Each couple is a row pair; under them one summary row, "Children: Thomas, Baby and 3 more", which opens in place to full-width rows with a light tint or a single left bar instead of steps. Grandchildren are reached by opening the child's own summary row, which appears in place, still full width. This is fold-line F1 without the indent. Closest to today; least to relearn.

**C. Generations as sections, with "my household" on top.**
Section headers `GRANDPARENTS`, `PARENTS`, `CHILDREN`, `GRANDCHILDREN` (plain words, counted from the eldest), each collapsible and sticky. A pinned first group, "Your family", shows me, my wife or husband and children. Simplest to scan by age; weakest at "whose child", so line 2 must always name the parent. Worth drawing mainly to compare, since generation bands were dropped once for hiding who belongs to whom (CONCEPTS.md).

Sally's pick: A, with B's summary-row wording for folded groups. Either way, record the decision in RULES 5.5 and remove the thread-line rules rather than adding to them.
