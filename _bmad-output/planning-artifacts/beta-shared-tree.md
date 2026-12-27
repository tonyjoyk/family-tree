---
name: Veedu beta, one shared family tree
status: final, build from this tonight
author: Sally (UX), produced with the BMAD skill bmad-agent-ux-designer
shape: experience spine (headless run; follows the skill's mobile experience example)
sources:
  - ux-design-specification.md (Round 2)
  - ../../design/moodboards/route-b-veedu/tokens.css
updated: 2026-12-26
---

# Veedu beta: experience spine

## Foundation

A phone-first web app. One shared tree behind one private link. No accounts, no "me", no photos. Visual identity is Route B (`tokens.css`); this spine is the behaviour and the copy. Spine wins on conflict with Round 2.

| Dropped from Round 2 | Replaced by |
|---|---|
| Home centred on the viewer, first run (O1 to O10), "Who is using", "Using as" | Everyone opens the same Tree home (S1) |
| "You call him…", kinship words for a viewer, Dad's side, Mom's side | Lines relative to a named person: "Joy's son", "Mini's husband" |
| Photos, one-fact edit sheets | Initial-letter avatars, one edit form |

Kept: vertical scroll, full person cards, search before add, the trail and Back, the saved line, "In memory", "Name not added".

**Model the screens assume**

- **Tree:** name, secret link id. **Family:** name. **Person:** called name (needed), full name, man or woman, birthday (day, month, year, each optional; or a rough age), alive or in memory, ormma date, birth family (optional), up to two parents, one husband or wife.
- Brothers and sisters are never stored. They are the people who share a parent.
- **Link:** `/t/{treeId}`, 22 or more random characters, pages marked noindex. Deep links: `/t/{id}/family/{fid}` and `/t/{id}/person/{pid}`. The phone remembers the last tree, so `/` reopens it.

## Information architecture

| ID | Surface | Reached from | Purpose |
|---|---|---|---|
| S0 | Start | `/` with no tree | Make a tree, get the link |
| S1 | Tree home | Families tab, the link | All families |
| S2 | Family page | A family card | Everyone in one family, eldest first |
| S3 | Person page | Any person card | One person and their relatives |
| S4 | Add a person | S2, S3, Search | Short form |
| S5 | Edit a person | S3 | The same form |
| S6 | Dates | Dates tab | Birthdays and ormmas |
| S7 | Status line | Every screen | Saving and offline |

**Navigation**

- **Three bottom tabs:** Families (S1), Search, Dates. Tapping Families always returns to S1.
- **Search:** called names, full names and family names. Result row: "Appu", then "Joy's son · Kokkad family". Footer, always visible: "Can't find them? **Add a person**".
- **Trail:** the first crumb is the house icon and "Families". Then the family, if you came through one, then each person: "Families › Kokkad family › Joy › Appu". More than two crumbs after the first collapse to "Families › 2 more › Appu". "2 more" opens the list "How you got here".
- The current crumb is bold and not a link. Tapping someone already in the trail cuts the trail back to them. From Search or Dates the trail starts fresh: "Families › Appu".
- **Back** (top bar and system) goes one step back in the trail.

## Voice and tone

| Do | Don't |
|---|---|
| "Joy's son", "Mini's husband" | "Your cousin", "You call him", "My family" |
| "from the Chiramel family" | "Married in", "In-law" |
| "In memory", "Ormma" | "Deceased", "Late" |
| "Name the family uses" | "Called name", "Nickname" |
| "Age not added", "Not linked yet" | "Unknown", "Orphan" |
| Verbs on buttons: "Add a relative", "Save" | "OK", "Submit" |

Sentences a 10-year-old can read. Sentence case.

## Screens

### S0 Start

| Step | Copy | Action |
|---|---|---|
| S0a | Title "Veedu". Line "One family tree that your whole family builds together." Button **Start a family tree** | To S0b |
| S0b | Label "What is your family called?" Hint "For example, Kokkad. You can add more families later." Button **Start** | Makes the tree and its first family in one step. Empty: "Please type the family name." |
| S0c | Title "Your family tree is ready". The link in a bordered box. Buttons **Copy link** (then "Link copied"), **Share on WhatsApp**, **Open the tree**. Line "Anyone with this link can see and change this tree." | Open goes to S2 for the new family |

S0c is reachable later from **Share** on S1.

### S1 Tree home

| Element | Copy and rule |
|---|---|
| Title | "Kokkad family tree". Right: **Share** |
| Beta banner | Not dismissable: "Beta. Anyone with the link can see and change this tree. Please share it only with family." |
| Search button | "Search for a person". Opens the Search tab |
| Family cards | "Kokkad family", then "14 people" ("1 person", "No one added yet"). Most people first. Tap opens S2 |
| No-family card | "No family yet", "3 people". Last, only when it has people |
| Button | **+ Add a family**. Sheet: "What is this family called?", **Add family** |

Count = people born in the family plus husbands and wives married into it.

### S2 Family page

Title "Kokkad family", then "14 people" and **Rename**. There is one order and no sort switch (the **By seniority** / **By age** buttons were removed 27 Dec 2026, Concept 4 "Thread lines"; RULES.md 5.5).

**On the page:** people whose birth family is this one, plus their husbands and wives.

**One order, with thread lines.** One heading, "Eldest first". The eldest generation is at the top; within a generation, and under each parent, elder first. A child hangs under their father (else mother) when that parent is on the page, one step in, with a thin grey line from the parent down to the last child. At most three steps; anyone deeper goes into their parent's "Children" row. Each married-in husband or wife sits directly under their partner. Two or more children of an unnamed father hang under one "Name not added" row ("Father of Joy and Jojy"). The lines are decoration, hidden from screen readers; the card's second line says the relationship. At 150% text and larger there are no steps and no lines: one list in the same order.

Generation rule (which person heads the page):
1. Treat the whole tree as a graph. Child = parent + 1. Husband and wife are equal. Two parents of one child are equal.
2. Pick the connected group that holds the most people on this page (tie: the group with the oldest person).
3. Walk it breadth first from any person, giving each a level. If two routes disagree, the first level given wins. Never fail.
4. Among the people on this page, the lowest level is the eldest generation, at the top.
5. People on this page outside that group go last under "Not linked yet", with the line "Add a parent, husband, wife or child to place them."

"Elder first" = full birth date, then birth year, then rough age. Unknown goes last, in the order added.

**Person card**

| Line | Example | Rule |
|---|---|---|
| 1, large | **Joy** | Called name. In memory adds the lamp icon and "In memory" |
| 2 | "Mathew's son · age 62" | Father's name first, else mother's. Rough age: "about 70". In memory: no age |
| 2, married in | "Joy's wife · from the Chiramel family" | No birth family: "Joy's wife" |
| 2, no parent or partner | "Kokkad family" | |

Tap a card to open S3. Last on the page: **Add someone to this family**. Empty: "No one has been added to the Kokkad family yet." and **Add the first person**.

### S3 Person page

| Block | Content |
|---|---|
| Top bar | **Back**, title = called name. Trail under it |
| Header | Called name (Fraunces, largest). "Full name: Joseph Mathew Kokkad". "Mathew's son". "Kokkad family" (link to S2) |
| Dates | "Birthday: 14 August 1964 · age 62". No year: "Birthday: 14 August". Rough: "About 70 years old". In memory: "In memory", "Ormma: 2 March 2015" |
| Top bar | **Edit** (screen-reader name "Edit Joy's details") |
| Relatives | In this order: **Parents**, **Husband** or **Wife**, **Children**, **Brothers and sisters**. Each relative is a full tappable card. Each group ends with its own add row, in place (Concept 1 "Slots in place", RULES.md 5.6) |
| Families | The families they belong to |

**Remove Joy from the tree** is a red link at the foot of Edit, not on this page.

**Add rows (slots in place).** Parents: "Add Joy's father or mother" when both are missing, else "Add Joy's father" or "Add Joy's mother". An unnamed ("Name not added") parent is shown as that open place, with "Name not added yet. Also the father of Jojy." under it. Husband or Wife: "Add Joy's wife" / "Add Mini's husband" while they have none. Children: "Add a son or daughter". Brothers and sisters: "Add a brother or sister" (with "You don't need their father's name." while they have no father). Groups with no one and no open place are hidden.

**No relatives yet.** One "Relatives" group with two rows: the most likely place ("Add Joy's father or mother" for someone under 18 and with us, otherwise the husband or wife place) and **Add a relative**, which opens the sheet with every relation. Four empty groups would read as a form.

Role lines are relative to the person on screen: "Father", "Mother", "Wife · from the Chiramel family", "Son · age 30", "Elder brother", "Younger sister" ("Brother" or "Sister" when an age is unknown). Children and siblings: elder first. Empty sections are hidden unless they have an add row.

**Remove.** Title "Remove Joy from the tree?" Body "This removes Joy for everyone. It cannot be undone." Buttons **Remove Joy** and **Keep Joy**. No Close. Back means Keep.

### S4 Add a person

| Entry | Next |
|---|---|
| S3 add row ("Add Joy's mother", "Add a son or daughter") | The form, titled "Joy's mother" or "Joy's son or daughter" (Man or Woman asked) |
| S3 **Add a relative** (no relatives yet) | Sheet "Add to Joy's family". Rows: Father, Mother, Wife (or Husband), Son, Daughter, Brother, Sister. Rows that cannot apply are left out |
| S2 **Add the first person** or **Add someone to this family** | The form |
| Search footer **Add a person** | The form |

**Form.** Title "Joy's son" (or "Add to the Kokkad family"). Save is always enabled.

| Field | Copy | Rule |
|---|---|---|
| Name the family uses | Hint "The name everyone calls them, like Joy or Annu." | Needed. "Please enter the name the family uses." |
| Full name | "Full name (if you know it)" | Optional |
| Man or woman | Buttons **Man**, **Woman** | Hidden when the relationship says it. Otherwise needed: "Please choose one." |
| Birthday | Day, Month, Year. "Leave the year empty if you don't know it." Link "Don't know the birthday? Type a rough age." | Echo line "14 August 1964". Future dates refused |
| Alive or in memory | Buttons **With us**, **In memory**. In memory shows "Ormma day (the day they passed)" | Default With us |
| Family | "Family they were born in": the families, "+ Add a family", "Not sure yet" | Son, Daughter, Brother, Sister, Father: the person's family. Mother, Husband, Wife: "Not sure yet". From S2: that family |
| Button | **Save** | Returns to where you started, with "Added Appu as Joy's son." New card has the NEW tag |

Links made on save: a son or daughter gets the person as parent, and the person's husband or wife as second parent. A brother or sister gets the same parents. If the person has no parents, the app makes one placeholder father, shown under Parents as the open place "Add Joy's father" with "Name not added yet. Also the father of Jojy."; tapping it adds his name. Placeholders are left out of counts, Search and Dates.

Linking an existing brother or sister ("Yes, it's the same Jojy") never replaces a real father or mother. A placeholder gives way to a real parent; two placeholders merge. If the two have different real fathers (or mothers), or one is the other's parent or grandparent, nothing changes and the status line says why: "Jojy was not linked: Jojy's father is already in the tree, and is not Joy's father." The server refuses the same change (rule 9 in `app/api/_lib/applyEdits.ts`).

**Duplicate warning.** Runs on leaving the name field and on Save. Match = same called name or full name in the tree, ignoring case and spaces, or one letter different. Panel: "Already in the tree? We found Appu, Kuttan's son, Kokkad family." Buttons **Yes, it's the same Appu** (links the existing person, adds no one) and **No, add a new Appu**.

### S5 Edit a person

**One form, not one-fact sheets.** The S4 form, filled in, titled "Edit Joy's details". One pattern to learn and to build. Save returns to S3 with "Saved Joy's details."

### S6 Dates

Whole tree, next 12 months, soonest first, under month headings ("January 2027"). Today's rows come first under "Today". Tap opens S3.

| Row | Example |
|---|---|
| Birthday (living people only) | "Joy · Birthday · 14 August · turns 63" (no "turns" without a year) |
| Ormma | "Appachan · Ormma · 2 March · 12 years" |

Empty: "No dates yet. Add a birthday on a person's page."

## State patterns

### S7 Saving and offline

One status line under the top bar. Changes show at once.

| State | Copy | Behaviour |
|---|---|---|
| Saving | "Saving…" | After 1 second of waiting |
| Saved | "Saved" with a tick | Stays until the user leaves the screen. No toast |
| Failed | "Couldn't save. We'll try again." with **Try again** | Retries every 10 seconds. The change stays on screen |
| Offline | "You're offline. Your changes will be sent when you're back online." | The tree stays readable |
| Loading | "Opening the family tree…" | First load only |
| Fresh data | "Updated just now." | Reloads on reopening and about every minute while in use |
| Bad link | "We couldn't find this family tree. Check the link, or ask the person who sent it." | Button **Start a family tree** |

### Edge cases

| Case | Rule |
|---|---|
| In two families (married in) | One birth family. They also appear on their partner's family page, under the partner, and count in both |
| No family yet | S3 shows "Family not added" with **Add family**. Found by Search, relatives and the "No family yet" card |
| Unknown birth year | Last in their group on the family page, no age. Still in Dates when day and month are known |
| Two people editing one person | Last save wins, for the whole person. If the person changed while your form was open: "Someone else changed Joy while you were editing. Your changes were saved over theirs." |
| Removing someone with children | Only that person goes. Body becomes "Joy's wife and 3 children stay in the tree, but will no longer be linked to Joy. It cannot be undone." |
| Removing a family | Only when it is empty |
| Link to a removed person | "This person is no longer in the tree." with **Go to Families** |

## Share message

"Join our family tree on Veedu. Open this link to see the Kokkad family and add the people you know: {link}
Please keep the link within the family. Anyone who has it can change the tree."

## Accessibility floor

Body 16px or larger. Targets 48px or taller. Works at 200% text on a 360px screen. Nothing scrolls sideways. State is never shown by colour alone. Every control has a spoken name ("Edit Joy's details"). The status line is announced when it changes.

## Acceptance checklist

1. A new visitor on `/` starts a tree, names the family and reaches S0c in three taps plus typing.
2. The same link on a second phone shows the same families and people. No screen asks who you are and no person is preselected.
3. S1 shows family cards with correct counts, **+ Add a family**, Share and the beta banner.
4. On an empty family, **Add the first person** saves with only a called name and Man or Woman.
5. From a person, each of Father, Mother, Husband or Wife, Son, Daughter, Brother, Sister can be added and shows in the right Relatives section on both pages.
6. A grandfather, his son, the son's wife and a grandchild show in that order, eldest at the top, the son and grandchild each one step in with a thin line from their parent, the wife directly under her husband with "from the X family".
7. An unlinked person appears under "Not linked yet". Contradictory links break nothing.
8. There is no sort switch. At 200% text on a 320px screen the family page is one list in the same order, with no lines and nothing scrolling sideways.
9. No copy says "you", "your cousin", "You call", "My family" or "Using as".
10. A name that exists shows the duplicate panel. "Yes, it's the same…" links the existing person and adds no one.
11. Edit changes every field in one form and shows "Saved Joy's details."
12. Remove needs confirmation and names the wife and children that stay. They are still in the tree afterwards.
13. Dates lists birthdays and ormmas in date order, with no birthday rows for people in memory.
14. With the network off, a save shows the failed or offline line and is sent when the network returns. A change on phone A appears on phone B within a couple of minutes or on reopening (changed from 30 seconds; see the architecture "As built" section).
15. At 200% text on a 360px screen: no sideways scroll, no cut text, targets 48px or taller, and the trail collapses.
