# Family page add rows: independent usability opinion

**Date:** 27 Dec 2026
**By:** senior usability review, independent of the wireframe audit
**Looked at:** frames F0 to F6d in `design/wireframes/search-first/`, the live family and person pages, `search-first-add-relative.md` sections 0, 6 and 8, and `design/veedu/RULES.md`.
**Question:** do many add rows overload the family page, and can it be made calmer?

Names are the repo's fictional sample family. Row counts for larger families are my estimates; nothing here has been tested with users yet.

## 1. Verdict

**At 15 people, option 1 is not an overload. At 25 to 40 people it is.** I would not build option 1 as drawn.

- **The rows grow with the number of parents, not the number of people.** Option 1 puts one row under every parent who has children, plus about three more. The 15-person page has 3 such parents and 5 rows. A 40-person family over three or four generations has perhaps 10 to 13, so 12 to 15 grey rows: about one row in four is not a person. A phone shows about seven rows at a time, so every screenful carries one or two.
- **Older readers pay more for each extra row.** Finding one name in a list gets slower with age, and slower again when look-alike items sit between the names. People open this page mostly to read it and find someone. They add far less often.
- **Repeated "+" rows read as a form.** One add row says "you can add here". Ten say "this family is unfinished, fill these in". That is the wrong message under a couple who have all the children they will have. After a few visits people also stop seeing rows that repeat, so the rows cost attention without staying useful.
- **The rows do not answer the owner's own example.** "Add a child of Ouseph" is how you add Joy's brother, but the user has to work that out. That is reasoning, not recognition. The audit already found the opposite mistake: tapping the head's brother row makes Jojy an uncle.
- **Coverage is uneven.** Thomas has no children on the page, so he gets no row. The user still has to learn "tap the person". If they must learn it anyway, teach it once and well.

What option 1 gets right: a visible row with words is the easiest thing for an elder to find. Older users rarely explore, do not discover long-press or swipe, and trust a control more when it says what it does. So the fix is fewer visible rows, in fixed places. Hiding them is not the fix.

Two facts make this easier than it looks:

- People tap the thing they are thinking about. Someone who wants Joy's brother looks for Joy and taps him. Row taps already work and have a chevron.
- The extra tap is cheap. Not finding the way is what costs. On Joy's page today the brother row sits near the foot of a long page. That is the real gap.

## 2. Ways to make it calmer

**A. Edges and a hint (option 2, strengthened).**
- *Looks like:* "Add Ouseph's father or mother" above the head. One "Add a child of Ouseph" closing each top line. The foot row "Add someone to this family". One line under the header: "Tap a person to add their relatives."
- *Discovery:* reads the hint, or simply taps Joy.
- *Cost:* Joy's child takes two taps to reach the find screen, not one. Hints are often skipped.

**B. Teaching rows while the family is small.**
- *Looks like:* every parent's line gets its row, as in option 1, but never more than three line rows on the page. When there would be more, only the top line keeps its row.
- *Discovery:* the first people added are added from rows in plain sight. That is when the habit forms.
- *Cost:* rows disappear once, as the family grows. Someone who joins a large tree never sees them.

**C. Tap a row to open a small strip under it ("Add child · Add brother or sister · Add parent").**
- *Looks like:* the row expands in place, with three links.
- *Discovery:* by accident, on the first tap.
- *Cost:* too high. A row tap now does two things, and opening Joy's page needs a second target inside the row (rule 8.2), or a second tap. Three links side by side break at 200% text (2.6, 8.3). Not recommended.

**D. A bare "+" at the end of each line.**
- *Looks like:* a 32px circle with no words.
- *Discovery:* poor. A plus alone does not say who or what. Readers with little English, or little reading, depend on the picture and the word together.
- *Cost:* wrong-line taps, and just as many marks on the page. Not recommended.

**E. A row only on the line you last touched.**
- *Looks like:* come back from Joy's page and "Add a child of Joy" shows under Tina, for that visit.
- *Discovery:* only after you have already found the person page.
- *Cost:* the page looks different on each visit. Elders rely on things staying where they were. Not recommended.

**F. A sticky bottom "Add" bar that asks "Who is this related to?"**
- *Looks like:* a 56px outlined bar above the tabs, always in view.
- *Discovery:* the best of all. It never moves.
- *Cost:* it takes a tenth of the screen, and more at 200% text on a 320px phone. The question is abstract, and it adds a step. Keep the plain foot row.

**G. Make the person page finish the job.**
- *Looks like:* on Joy's page, an add row is in view without scrolling, and the brother row says "Add a brother or sister" in words.
- *Discovery:* it is the first thing seen after tapping Joy.
- *Cost:* a small change to the person page order.

## 3. Recommendation: A + B + G

Build edges and the hint, show teaching rows while the family is small, and fix the person page.

- **The family page stays a page you read.** It carries two or three quiet rows at any size, each 48px high, one line each ("Add a child of Ouseph", rules 6.7 and 6.9), with no second line.
- **Adding stays contextual.** You tap the person, then the place. It is two taps and the same find screen.
- **Drop "Add Ouseph's brother or sister" from the family page.** Keep it on Ouseph's page. It is the row most likely to be tapped by mistake. This narrows the owner's list of usual places, so it is his call.
- **Nothing is hidden.** There is no mode, no gesture and no tap inside a row (8.2, 8.4). Screen-reader order is the order on screen, with the hint read once under the header.
- **At 200% text** the rows wrap in the flat list and still name the person (8.3).

**Traps.**
1. **The hint is the weak point.** If elders do not tap a person to add, this fails quietly, and the fallback is option 1 capped at five rows. The flow behind the rows is the same, so the switch is cheap.
2. **Two taps where one would do** for a child of Joy in a large family. I accept this only if G is done. Without G the second tap lands on a long page with the row out of sight.
3. **The disappearing rows in B.** Hold the cap at three and never bring a row back and take it away again.
4. **"Child of Ouseph" as the way to add a brother.** Do not rely on it. The word "brother" must appear on Joy's page.

## 4. What to test with elders

Test with five to eight people aged 60 to 80, on their own phones, at their own text size, in Malayalam where they prefer it. Use a 30-person tree. Give no hints.

1. "Add Joy's brother." Note where the first tap lands and whether they reach the find screen within a minute.
2. "Add a child for Thomas", who has none on the page.
3. "Add Ouseph's father."
4. Show option 1 and the recommended page in turn. "Find Tina." Time it. Then ask what the grey rows are for. Listen for "something is missing" or "I have to fill these".
5. Count wrong-person adds: a row tapped on the wrong line, or the head's brother row.
6. Repeat task 1 at 200% text on a 320px-wide phone.
7. Repeat task 1 a week later, unprompted, to see what was remembered.

Pass mark: at least four in five complete tasks 1 to 3 unaided, and nobody adds a person in the wrong place without noticing.
