# Veedu design rules

Every screen must pass these. Tokens and components are in [DESIGN.md](DESIGN.md).

## 1. Button roles are fixed per screen type

**1.1 Each screen type has one black button, and it is always the same one.**
Why: an elder learns once where "the main thing" is.

| Screen type | The black button |
|---|---|
| Start | Start a family tree. "Join a family tree" is outlined (many family trees, 28 Dec 2026) |
| Start your family tree, step 1 | Choose a code |
| Choose a family code | Start the tree |
| Join a family tree (find by name) | None. Tapping a row chooses |
| Join the Kokkad family tree | Open the tree |
| Welcome (a tree opened for the first time on a phone, or a link for one person; your-families step 1, 5.1) | "Open the Parambil tree". For a link for one person, the link "I'm not Rosa" under it |
| "Which one is you?" (your-families step 1, 5.2) | None. Tapping a person chooses, with no confirm. One outlined "Not here? Add your name" is pinned to the foot of the screen at all times, above the keyboard while typing (an Exception below; owner, 29 Dec 2026); when nothing is found it reads "Add yourself as Maria". "Not now" is the words at the right of the top bar |
| Home | None. "Add a family" is outlined. **Your families first** (owner, 29 Dec 2026): when the phone knows who she is, her own families (born into and married into) are the big cards under `YOUR FAMILIES`; every other family is behind one quiet row "Related families" with the first two names ("Gomez, Thomas and 3 more"), which opens the page "Related families" ("Families added to this tree by your relatives.", the same cards; Back is Home). "No family yet" is not a family: the row never names or counts it (unless it is all there is), and on the page it comes last under its own line, "People not in a family yet."; with nobody chosen or nothing behind the row, the page shows Home instead. With her families first, "Add a family" opens the new family's page, so it is not lost behind the row (code review, 29 Dec 2026). With nobody chosen ("Not now", or never asked) Home lists every family under `FAMILIES`, as before. Search, the beta notice, "Add a family" and "Which one is you?" stay where they are. When nobody is chosen and "Which one is you?" has been asked, the link "Which one is you?" sits at the foot, beside "Other family trees" (your-families step 1, 5.10) |
| Family page | None. "Add someone to this family" is a quiet add row at the foot (5.4, 5.5). An empty family keeps the black "Add the first person". "Edit" is in the top bar: one sheet to rename the family or remove it (DESIGN.md "Family Edit sheet"). On every family page "Share" and "✎ Edit" sit together in the top bar, so nothing moves between pages (owner, 29 Dec 2026, v3 12). The count is a grey pill beside the family name ("Parambil family 7"); there is no `ELDEST FIRST` header (v2 1, 2; v3 13). On a page that is one of the two families of the person looking, the two names are tabs in the title's place, each with its count (your-families step 1, story F; 8.13) |
| Person page | None. "Add a relative" sits under the details and each group of relatives ends with its own quiet add row ("Add Joy's mother", "Add a child"), 5.6. "Edit" is in the top bar. On the page of "You", the "You" tag sits beside her name and the page ends with the link "I'm not Rosa" under a hairline (your-families step 1, 5.7, 5.10) |
| Add or Edit form | Save. "Add yourself" (from "Which one is you?", your-families step 1, 5.4) is the Add form titled "Add yourself", with the same fields and Save |
| Search | None. When a typed name finds nobody, one outlined "Add Jojy as a new person" (5.8); with matches, a quiet "Add a new person" row ends the list. No "Can't find them? Add a person" link |
| Dates | None |
| Share sheet ("Share the Parambil tree", from "Share" beside a family's name or Home's top-bar Share) | "Send on WhatsApp". "Copy the link" is outlined. Under the code, one quiet line keeps what families are told today: "Anyone with the link or the code can see and change this tree." (sharing v3, story 1) |
| Privacy note (`/privacy`, "Your family tree is for your family"; `PRIVACY-NOTE.md`) | None. It is to read, not to agree to: no "Accept". One screen: the title and five lines, nothing more. Reached by one tap from Start ("Who can see your family tree") and the Share sheet ("Privacy", a quiet line). The beta notice's "Read more" is hidden for now (owner, 29 Dec 2026; backlog) |
| Share page (`/t/<key>/share`: "Share the family tree"; with `?new=1`, "Your family tree is ready") | "Copy link". "Share on WhatsApp" is outlined (unchanged by sharing v3 story 1) |
| "How is Mini part of the Kokkad family?" | None. Every answer is a row |
| Pickers ("Who is Mini's husband?", "Add to Joy's family") | None. Tapping a row chooses |
| Find or add a relative ("Joy's brother or sister") | None. Tapping a person links them at once. When a typed name finds nobody, one outlined "Add Jojy as a new person" |
| "Father or mother?", "Thomas can't be Joy's brother" | None. Choice rows, or outlined buttons |
| Photo crop ("Joy's photo") | Use this photo |
| Photo sheet ("Joy's photo": Take photo, Choose photo, Delete photo) | None. Choice rows; "Delete photo" is the last row, red, with a trash icon (the 2.4 exception below) |
| Enlarged photo | None. The × closes it; so do the backdrop and Escape |
| Confirmation sheet | The choice that loses nothing ("Keep Joy", "Keep editing") |
| "Same person as Rosa chechi" (pick the other copy) | None. Tapping a row chooses; there is no "Add a new person" |
| "Make Rosa chechi and Rosa one person?" | "Keep both" |
| "Lucy Paul and Rosa chechi can't be one person" | None. Two outlined buttons |
| "Remove Rosa from the tree?" | "Keep Rosa", unchanged. When a copy is likely, one outlined button comes first ("Same person as Rosa chechi", "Same person as someone else", "She is Mary Joseph") |
| "Annie's date of birth" (the date sheet of the Age or date of birth field) | Done. Close (×) leaves the date as it was |
| Other sheets | None, or one "Done" |

Pages you read (Home, Family page, Person page, Search, Dates) have no black button. Pages where you do one job (forms, Share, confirmations) have one. The Family page follows the other pages you read (search-first audit, 27 Dec 2026): its only black button is "Add the first person", on an empty family, where there is nothing to read.

**1.2 A temporary or state-specific action never takes the black button.**
Why: the button's meaning must not change between two visits to the same page.
Do: "Link Mini to the Kokkad family" is outlined, inside a panel. On a person page it is the only button.
Don't: make it black because nothing else on the page is.

**1.3 A sheet counts as its own screen.**
Why: the scrim hides the page behind it.

## 2. Button hierarchy

**2.1 At most one black button is visible per screen.**
Why: two black buttons is a question with no answer.
Don't: black "Yes, it's the same Tony" above black Save.

**2.2 Second-level actions are outlined: white fill, 1.5px ink border.**
Do: "Link Mini to the Kokkad family".
Don't: fill a button with yellow, grey, teal or red.
Exception (owner, 29 Dec 2026): on "Which one is you?" the add-yourself buttons ("Not here? Add your name", "Add yourself as Maria") are outlined with a 1px `border` line, not 1.5px ink, so they are clear without pulling the eye from the names (DESIGN.md "Quiet outlined button"; recorded under Exceptions).

**2.3 Low-emphasis actions are underlined links.**
Do: "Add family", "Other family trees" (A photo is added or changed with the camera badge on the person's avatar, an icon control named "Add a photo of Joy" or "Edit Joy's photo", not words; Tony, 28 Dec 2026.)

**2.4 The action that removes or loses something is a red underlined link, placed last.**
Why: the hardest action to undo should be the hardest to hit by mistake.
Do: "Remove Joy from the tree" at the foot of "Edit Joy's details", 32 below Save. Save sticks to the bottom of the screen while the form scrolls and comes to rest above the link at the end, so Save is read and tabbed to before Remove (4.5).
Don't: a filled red button, or the destructive choice first in a sheet.
Exception: in the photo sheet (WhatsApp's pattern, Tony 28 Dec 2026), "Delete photo" is a row like "Take photo" and "Choose photo": red text and trash icon, the last row. It still opens the safe-first confirmation, so it is never a one-tap loss.

**2.5 Edit, link, remove and confirmation buttons name the person or family.**
Why: the label must make sense read alone or by a screen reader.
Do: "Keep Joy", "Link Mini to the Kokkad family".
Don't: "OK", "Yes", "Confirm".
The top-bar action is one word with its icon ("Edit"). Its screen-reader name carries the person: "Edit Joy's details".

**2.6 Buttons are full width, stacked, 8 apart. Never side by side.**
Why: labels wrap at 200% text.

## 3. Panels and notices

**3.1 Grey panel (`surface`): a status the person may act on later.**
Why: quiet fill says "note this", not "stop".
Do: "Mini is not linked to anyone in the Kokkad family yet." with its outlined button.

**3.2 Yellow panel (`yellowTint`): a question to answer before going on, or a problem.**
Why: yellow is our only "check this" colour.
Do: "Already in the tree?", "You're offline."
On "Add the name" (a "Name not added" father, mother, husband or wife) the panel "Already in the tree?" shows when there is exactly one likely named person who would not be refused: their card, then the outlined "Yes, she is Mary Joseph" ("Yes, he is …"). It acts at once, with Undo; no confirm, as an unnamed copy has nothing to lose (merge-person, M6).

**3.3 A panel gets attention from its fill and position. Its buttons are outlined.**
Why: rule 1.2.
Do: put the panel directly under the thing it is about.

**3.4 Panels have no border. One panel per screen. The panel is not tappable.**
Why: a bordered box looks like a text field; a tappable box hides its button.
Don't: the 1.5px grey box around "Mini is not linked…" (first draft of wireframe 09).

## 4. Spacing and grouping

**4.1 Use only 4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 64. Gutter 20.** (28 is only the space above a group header, rule 4.2.)

**4.2 8 inside a group, 32 between groups.**
Why: distance is how the eye knows what belongs together. A group header's 28 above and 4 below make the 32.
Don't: four full-width buttons 8 to 20 apart (wireframe 09, audit 1).

**4.3 Every group of rows or actions starts with a group header.**
Why: an add row or a hint needs something to belong to.
Do: `PARENTS`, `CHILDREN`, `RELATIVES` (a person page with no relatives yet, 5.6), `ELDEST FIRST`, `NOT LINKED YET`, and on the find screen `IS IT ONE OF THESE?` (guesses before typing) and `IN THE TREE` (people found by typing). On "Which one is you?" each family's name heads its people (`PARAMBIL FAMILY`, `GOMEZ FAMILY`; your-families step 1).
An add row belongs to the group above it and needs no header of its own. The person's own details under the heading (birthday, full name, ormma) are part of the heading and need no header either.

**4.4 Stacked links keep normal line height, 4 apart. The tap area grows invisibly to 48.**
Why: tall lines split things that belong together.
Do: "Chempakamattom family" / "Also in the Kokkad family".

**4.5 Reading order: who, status, main action, other actions, remove.**
On a person page: who (name, how they are related, family, then their own details), status, relatives (each group: its people, then its add row), families. On a form: fields, Save, remove. The Edit form in full: fields, Save, "Linked to", "In the tree twice?", "Remove … from the tree".
The Remove sheet: title, body, then (when a copy is likely) one outlined button, the black "Keep …", the red link last. From there the person being removed is the copy, and the page lands on the one kept (merge-person, M1).
Why: the details that are about this one person belong with their name (Tony, 27 Dec 2026).

## 5. Lists

**5.1 Every row in a list of people has the same shape: avatar, name and tags, one second line, chevron.** Choice rows in sheets and on question screens have no avatar (DESIGN.md, Choice row).
Why: 15 people stay scannable.
Don't: a new card or dashed border for one list.
On the family page a child's second line says "Son" or "Daughter", not "Antony Ittoop's son"; a husband or wife says "Joji's wife" (first name). Elsewhere a parent is always named in full (DESIGN.md "Person row", Tony 28 Dec 2026).
The real given name, when it differs from the pet name, is the first phrase of that second line, in the same quiet style ("Monamma · Achachen's wife · age 80"), on rows that say who the person is: family page, person page relatives, Search, the find screen; not Dates (Tony, 28 Dec 2026, option 3: the least busy; DESIGN.md "Person row").

**5.2 No buttons on rows. The whole row is one target and opens the detail page; actions live there.**
Why: one button per person doubles the list.
Do: "Tap a person to link them." once, under `NOT LINKED YET` (it was "…to this family", wrong for someone born in this family; backlog batch 1).

**5.3 A row may carry one extra line, in `meta`. If it opens something, the whole line is one 48px target.** A line that only says something (the husband or wife of a couple born in the same family, 5.5) is not a target.
Do: one "Children: Bibin and Binu" row with "Puthenpurakkal family" under it and a right chevron, opening a sheet of the children (wireframe 05b).
Don't: a separate link for each name; the links overlap once the line wraps (8.2).

**5.4 An add row is a quiet row: a thin plus and one grey line of words. Always last in its list or group.**
Why: people outrank add rows on every page; the plus and the word "Add" still say what it does (search-first audit round 2, 27 Dec 2026).
One component everywhere (person page, family page, find screen, pickers), as DESIGN.md "Quiet add row": a 20px plus in `inkMuted` with no circle (it grows with the text size, to 32 at most; built-screens audit m5), the label in `meta` 16/22 weight 500 `inkMuted`, no chevron, one line at normal text (6.7), the whole row a 48px target with a pressed state. Never lighter or smaller than that. If testing shows elders miss it, the label and plus go to `ink`; still no circle and no chevron.
A list has one. On a person page each group of relatives has one (5.6). An open place may have two ("Add Joy's father", "Add Joy's mother"). Exceptions to "last": "Add a relative" sits under the person's details (5.6), and on a family page the parent row sits above the head it adds to (5.5). On the find screen "Add a new person" may be held at the foot of the screen, just above the keyboard; it is still the last row of its list, read last, and shown once.
Do: "Add a child" closing Joy's children; "Add her husband" closing "Who is Mini's husband?".
Don't: the old plus in a filled circle, a second line under an add row, a chevron on an add row.

**5.5 A family page has one order, thin lines from each parent to their children, and lines that fold.**
Eldest generation at the top. Within a generation, and under each parent, eldest first. Someone with no birthday or age goes last in their group. There is no sort switch ("By seniority / By age" was removed, Tony, 27 Dec 2026, Concept 4 "Thread lines").
Why: the line shows who belongs to whom at a glance; one order means nothing to learn or choose.
- A child hangs under their father, else their mother, when that parent is on the page; one step in (32; 24 on screens under 360 wide). At most 3 steps: anyone deeper stays at the third step, in the same order, with their husband or wife and children, and with no line of their own (the line would run into their avatars); their second line says whose child they are. The count is everyone on the page, folded or not.
- The line is one device pixel in `border` (#868A93, 3.5:1; Tony, 28 Dec 2026: thinner than 2px, but not lighter), the teal couple thread as thin, 8 left of the child's avatar. It starts 8 below the parent's avatar, or 8 below the wife's avatar when she sits under him, runs on through the rows with no gaps and square ends, and stops at the middle of the last child's row. A parent with one child is joined to them all the same. It never crosses an avatar or text.
- A hairline divides one line (a head and everyone on it) from the next; there are no hairlines inside a line.
- Lines are decoration: hidden from screen readers. Each row still says the relationship in words ("Joy's son · age 36", "Children: Bibin and Binu"), and screen-reader order is the order on screen (4.5).
- **Folding: text rows** (F1, Tony 28 Dec 2026; as text rows, owner 29 Dec 2026, backlog "Family page folds as text rows", private `design-notes/family-page-fold-opinion.md`). A parent's line can fold: their children (and everyone under them) go behind one fold row. **Every fold, the top one included, is a full-width text row right under its person** (under the couple when a wife sits under him), at their step: the words in their name column in `body` ink, a muted chevron at the right (down folded, up open; never a plus; it grows with the text to 32 at most, as the add row's plus does). No round button on the line. Copy: a head's children "Show 4 children" / "Hide 4 children" ("Show 1 child"); a married son or daughter (2A, below) "Show wife and 2 children" / "Hide wife and 2 children", "Show husband and 1 child", "Show wife". Digits, never words; no names on screen (accepted cost: a folded row gives a count, not the names). It is a row of its own, so 5.2 holds. One button with `aria-expanded`; screen readers hear the words, then whose and the names ("Show wife and 2 children. Thomas's: Elsa, Jose and Mary."). The tapped row does not move (people open below it) and keeps the focus. Open, the household keeps its indent and thread; no `WIFE` or `CHILDREN` headers, the second lines as before ("Thomas's wife · age 58"). Every line with a child can fold, a single child with no children of their own too. On a page of more than 12 people only each head's own line starts open (the third generation is folded); smaller pages start open. Each line remembers its fold on this phone. Opening someone (from Search, a person page) or adding or linking a child opens the lines above them. At 150% text and over the same rows sit in the flat list; at 200% a row wraps with the chevron on its first line. `NOT LINKED YET` never folds. A folded head keeps "Add a child of …" under its fold row.
- A wife or husband who married in sits straight under their spouse with the teal couple thread, as before (not in the flat list at 150% and up; built-screens audit m6).
- **A married son or daughter: partner and children folded together** (option 2A, Tony 28 Dec 2026; `design/wireframes/married-in-partner/` "Round 2"). The family's own children lead; the people who married into the next generation are one tap away. The top couple of a line stays as above. For anyone else on a line whose husband or wife (or the other parent of their child) sits under them:
  - Their row adds the one extra `meta` line (5.3), "Married to Elsa" (the partner's called name, whole), not a target. A case B line (both born here) takes its place when there is one.
  - Straight under their row comes the fold row (above), at their step, one line at 375: "Show wife and 2 children" folded; "Hide wife and 2 children" open, then the partner's row with the teal thread through the row's empty avatar column, then the children, exactly as before. The words change with the chevron, so the state never rests on the arrow alone.
  - Screen readers hear "Show wife and 2 children. Thomas's: Elsa, Jose and Mary." (with its expanded state).
  - Every such line starts folded, on every page, whatever its size; each phone remembers its own choice, and opening someone inside it (Search, a person page, adding or linking) opens it, as for any fold.
  - At 150% text and over the same row sits in the flat list, between hairlines.
- **A couple both born in this family** (backlog batch 1, 27 Dec 2026). A thread only joins two avatars one above the other, so it depends on whether both have a father or mother on the page.
  - *Case A, one of them has none:* that one has no parents' line to leave and sits straight under the other with the teal couple thread, exactly like someone who married in: "Thomas's wife" (or "Annie's husband" when only Annie has a parent on the page and Thomas sits under her). Neither has a parent on the page: the wife under the husband; no gender added, the younger under the elder. Their children hang from the lower avatar, as for any couple. Same tint on both: correct, they are from the same family.
  - *Case B, both have one:* each stays in their parents' line; no thread. Both rows keep their line with the age ("Ouseph's son · age 59") and add the husband or wife as the one extra `meta` line under it (5.3): "Annie's husband", "Thomas's wife", `inkMuted`, no dot, 4 above (8 at 150% text and over, where 4 is lost beside the taller lines; UX audit m4), not a target. Children hang under the father only; the wife gets no "Children:" row. With more than one husband or wife, the first is named (6.9).
  - Every person shows once; the count does not change.
- **When the page falls into parts** (people linked to each other but not to the rest, for example after removing a middle person), the part that stays under `ELDEST FIRST` is chosen by, in order: (1) it holds a born-here head of a line (born here, no father or mother added): yes beats no; (2) the most people born here; (3) the most people; (4) the eldest person. A head's age alone never decides, so a lone elder, an older couple or a dated stray added on their own never takes the top from the family. The other parts go under `NOT LINKED YET` (batch 1 audit, "The split"; code review C1). So removing Joy leaves Ouseph and Mariakutty on top and Mini, Tony and Tina as a household under `NOT LINKED YET`. Children with an unnamed father (two or more) hang under one "Name not added" row, "Father of Joy and Jojy", which opens the form to add his name.
- **Removing a person never puts someone born in another family on this page** (joined-family bug, owner default, 29 Dec 2026). A husband, wife or parent left with no tie to the page stays here under `NOT LINKED YET` only when they have no family of their own ("Mini stays in the Kokkad family, not linked yet."); born elsewhere, they stay on their own family's page ("Mini stays in the tree."). The Remove sheet says exactly what the save does. A family can be removed once no one was born in it: people under `NOT LINKED YET` who were only added from it stay in the tree.
- At 150% text and larger (8.3), set in the app or on the phone, the steps, the lines and the couple thread go: one list, the same order, a divider between rows. `NOT LINKED YET` never has steps or lines: each household is a short list, divided from the next by a full-width hairline, and a household of two or more opens with its label ("Jojy, Jaya and Kiran"; DESIGN.md, Household label).
- Long names in stepped rows break between syllables ("Chem-pa-ka-mattom") at every text size; screen readers, copy and search get the plain name.
- **Adding from the family page** (search-first audit round 2, "A only"): no hint under `ELDEST FIRST` (the hint "Tap a person to add their relatives." was removed at Tony's request, 27 Dec 2026; `NOT LINKED YET` keeps "Tap a person to link them."). Above a head who has no father or mother added: "Add Ouseph's father or mother". Closing each top line (one per head), one step in and on the head's line: "Add a child of Ouseph" (no line when the head has no children yet). Last, after a hairline: "Add someone to this family". All are quiet add rows (5.4). The parent row and the child row open the find screen; the foot row opens the form until phase 2 (built-screens audit m1; see "Open deviations"). No other add rows, at any size: no row for the head's brother or sister, a second wife or husband or a second parent, and rows never appear or disappear as the family grows. Which lines get a row is one function in the page model, so the fallback (a row on every line with children, at most five) is a small change. At 150% text and up: hint, parent row, people, child row, foot row, in one flat list with hairlines.
Don't: indent so far that names wrap to one word; draw a line under an avatar.

**5.6 On a person page each group of relatives ends with its own add row, in place, and "Add a relative" sits under the details.**
Concept 1 "Slots in place" (Tony, 27 Dec 2026), with the search-first audit round 2. Group order stays: `PARENTS`, wife or husband, `CHILDREN`, `BROTHERS AND SISTERS`. Every add row is a quiet row (5.4), one line, and opens the find screen ("Joy's brother or sister"), where a person already in the tree is linked with one tap.
- **"Add a relative"** sits directly under the person's details, above the first group, once (it is gone from the foot). It is in view on arrival at 375 × 812 and at 200% text. It opens the full choice, which always offers every relation, a second father, mother, wife or husband included, with no warning (Tony, 27 Dec 2026, answer 8). Screen readers hear "Add a relative of Joy".
- `PARENTS`: "Add Joy's father or mother" when both are missing; else "Add Joy's father" or "Add Joy's mother" for the one missing. An unnamed parent is an open place, not a person row: "Add Joy's father", with no second line. The family page still shows him as a "Name not added" row when he heads the line of two or more children (5.5: "Father of Appu and Ammu"), because there he holds them together. It is one place seen from two sides: naming him from the family page, or adding or linking a father from any child's page, fills it for all his children (checked after live QA, 27 Dec 2026).
- A "Name not added" husband or wife shows as a row in the husband-or-wife group when they are the other parent of children on the page (merge-person, case a): "Name not added" / "Mother of Annie and 7 others" ("Annie's mother" for one child), with the dashed avatar. The row does not count toward the group header and opens "Add the name". An unnamed *parent* stays an open place.
- Wife or husband: "Add Joy's wife" (a man), "Add Mini's husband" (a woman), "Add … husband or wife" (no gender, opens a two-row choice). Shown only while they have none; a second husband or wife is added from "Add a relative".
- `CHILDREN`: "Add a child" (the same word as the family page's "Add a child of Joy"; the choice sheet keeps Son and Daughter). `BROTHERS AND SISTERS`: "Add a brother or sister". Screen readers hear the person: "Add a child of Joy".
- A page with no relatives at all shows one `RELATIVES` group with only two rows: the one most likely place, then "Add a relative". The likely place is the wife or husband place for someone known to be 18 or older, else "Add Joy's father or mother" (also when no age is added). Why: four headers each with only an add row is a form, not a page.
Don't: a black button; a group's add row above the people it adds to ("Add a relative" is the one exception); a second line under an add row.

**5.7 A link the tree can't hold is never offered** (QA of a real tree, 28 Dec 2026; server rules 8 and 15).
Someone's husband or wife is never offered or linked as their father, mother, son, daughter, brother or sister, nor a brother's or sister's husband or wife as the father or mother they would share; a brother or sister (sharing a father or mother) is never offered as husband or wife. Typed on the find screen they show as "can't be linked", and the tap opens the usual sheet: "Mary can't be Joseph's mother" / "Mary is Joseph's wife." / "Choose someone else". For a father's or mother's place, the guesses also leave out a brother's or sister's husband or wife (the same generation); typing still finds them. A father is never a woman and a mother never a man: changing a known Man to Woman (or back) for someone's father or mother is refused on the form with what to change first ("Mary is Annie's father. Change that first in Annie's details."); from unknown it saves, and their father places become mother places.

**5.8 One way to add a new person after a search, everywhere** (Tony, 28 Dec 2026: Search and the find screen had two different ways).
Wherever a typed name finds nobody (the Search tab, the find screen, pickers): "No one called "Jojy" yet." and, 16 below, an outlined full-width 56-high "Add Jojy as a new person", with the typed name in it, which opens the form with that name filled in. When the search finds people, the list ends with the quiet add row "Add a new person" (5.4), which also opens the form with the typed name filled in (code review L8). Before anything is typed, no add control on Search.
Don't: a link ("Can't find them? Add a person"); a pinned footer; a black button; a different label on another screen.

## 6. Copy

**6.1 Plain words a grandmother uses.**
Do: "Family they were born in".
Don't: "maiden family", "unlinked", "sync".

**6.2 Labels are relative to the person shown.**
Do: on Joy's page, "Father"; on the family page, "Ouseph's son".

**6.3 Results show in the status line under the top bar. Never a toast, never a pop-up.**
Why: toasts vanish before a slow reader finishes.
The line is fixed under the top bar while the page scrolls. After a link to someone already in the tree it carries one "Undo" (a 48px target, 8 clear of Edit above it) and then has no timer: it stays until the person leaves the page, makes another change or taps Undo. Every such link gets it: from the find screen, and from "Yes, it's the same Tony" in the add form (built-screens audit m2). Undo takes back everything the link did; then "Undone. Jojy is not Joy's brother now." (the usual 10 seconds), or "Couldn't undo. Jojy's family was changed." Undo never clears what someone else changed meanwhile, even on a phone that has not caught up yet: the whole Undo is refused instead, with that line (search-first code review M1). If the link itself was refused (someone else added Joy's father first), the line with Undo goes and the refusal says what happened. Offline, the result line with Undo stays, and the offline line sits under it.
Don't: mark the saved person with a badge as well (the old yellow "NEW" tag). The status line already says it, and a badge that lasts one visit only adds noise.

After "Which one is you?" the line "Hello Elsa." carries "I'm not Elsa" where Undo sits (the same 48px target), with no timer: it goes when she leaves the page (your-families step 1, 5.3). It is not shown after a link for one person: the welcome page has just said "For Rosa".

**6.4 A status line belongs to the screen where the action ended. It clears when the person leaves.**
"Saved" shows only for a change made on that screen, or just before landing on it. The find screen shows warnings only (offline, read only, "Couldn't save"): never "Saved", "Saving…", "Updated just now." or a result line carried from the page before, because there they read as if the choice were already made (built-screens audit M2).
Don't: "Removed Kunjamma from the tree." still showing on Search and Dates.
An Add or Edit form shows only lines made since it opened, and warnings: an old "Saved Joy's details." never shows on a reopened form (QA, 28 Dec 2026).

**6.5 Our fixed words:** "No family yet", "Not linked yet", "In memory", "Family they were born in", "from the Chempakamattom family", "Also in the Kokkad family", "Not now", "I'm not Rosa", "You", "Which one is you?", "Not here? Add your name", "Family you were born in" (your-families step 1; the last on "Add yourself", in place of "Family they were born in").
Don't: "Unknown", "Late", "Deceased", "Skip".

**6.6 Sentence case. Never truncate a name.**

**6.7 One line. Labels, add rows and status lines fit on one line at normal text on a 375px phone.** (Tony, 27 Dec 2026)
If a label doesn't fit, choose shorter words; never cut the meaning. At 200% text a line may wrap; that is fine. A result line with Undo may take two lines at normal text: with Undo beside it, most names wrap ("Linked Rosamma as Tony's mother."), and at 320 wide every name does. That is allowed; never shorten the sentence for it (built-screens audit m8).
Do: "Add a child of Joy". Don't: "Add a son or daughter of Joy".

**6.8 Say only what happened, between the two people.**
A status line after a link names the two people and how they're now related. Nothing more.
One pattern for every link (search-first audit, section 5): **"Linked [person] as [person]'s [relation]."**
Do: "Linked Jojy as Joy's brother." "Linked Ouseph as Thomas's father." "Added Tony as Joy's son."
Don't: add the links that came with it ("Mariakutty is his mother; Joy and Jojy are his brothers"), or what is still missing ("Their father's name isn't added yet"). Those links are still made (see the search-first plan); the pages show them.
Two copies made one (merge-person): "[Kept] and [copy] are one person now." / "Undone. [Kept] and [copy] are two people again." A "Name not added" place filled for its children: "[Person] is now [mother] to [child] and [n] others." ("[Person] is now [child]'s [mother]." for one).
After a link is removed (Edit form, "Linked to"; remove-link audit S3, 28 Dec 2026): **"[Person] is no longer [person]'s [relation]."** ("Joy is no longer Tony's father.", "Rosamma is no longer Tony's wife."), and for more than one: **"[Person] is no longer [relation] to [person] and [n] others."** ("Joy is no longer father to Tony and 4 others."; two are both named: "…to Tony and Tina."). After Undo: "Undone. Joy is Tony's father again." / "Undone. Joy is father to Tony and 4 others again." Refused: "Couldn't undo. Tony's family was changed." These may wrap to two lines beside Undo (6.7).

**6.9 Name one person when one is enough.**
A row that could name both parents names one: the father, or the one who is added.
Do: "Add a child of Joy". Don't: "Add a child of Joy and Mini".

**6.10 Short, but never at the cost of clear.**
Test every label: would a 70-year-old know what tapping it does, and who it is about? If shortening makes that unclear, keep the longer words and shorten something else.

**6.11 How copy is checked.** Every new screen's copy is checked against 6.1–6.10 in its UX audit. For longer text (help, notices, docs), also use BMAD's editorial review (`.claude/skills/bmad-review`, `references/editorial-common.md`), with these rules as the style guide. Write and check all copy with `design/veedu/UX-COPY.md`.

## 7. Colour and type

**7.1 Every ground is white. Colour appears only in avatars, tags, the thread and illustrations.**

**7.2 Meaning never rests on colour alone.**
Do: links underlined, selected toggle has a tick, "In memory" has a lamp and words; the hair shape carries man or woman in an avatar, colour supports it (blue and pink only repeat the shape).

**7.3 Nothing that carries meaning is under 16px. Text pairs meet 7:1.**

**7.4 Use a component from DESIGN.md. A new one is an exception (9.3).**

## 8. Elder access

**8.1 Every target is 48px or taller. Buttons and fields are 56.**
Don't: the 21px "Kokkad family" link in the person header.

**8.2 No target inside or overlapping another.**

**8.3 At 200% text everything wraps in one column. No sideways scroll, nothing cut off.**
Do: buttons grow; icon stays beside the label.

**8.4 No hidden gestures. Everything a swipe or long-press does, a visible control also does.**
Do: sheets close with a visible button.

**8.5 Every focusable thing shows the 3px blue focus ring.**

**8.6 Screen readers hear a name and a state.**
A person row is one label: the name, then the real name, "man" or "woman" and "in memory" when they apply, then the second line with its dots as pauses (real names, 28 Dec 2026).
Do: "Peramachi, Monamma. Achachen's wife, age 80.", "Ammachi, Annamma, in memory. Achachen's mother.", "Mini, new, from the Chempakamattom family. Opens Mini's page." Headers are headings. The status line is announced.
Her own row, wherever a person row is drawn, is heard with "you" after her name: "Elsa, you. Joseph's wife, age 58." (your-families step 1, 5.7).
A list that changes as she types announces one short line, never the rows: "3 people found", `No one called "Maria" in this tree yet.` (Search, the find screen, "Which one is you?"; code review 2, 29 Dec 2026).

**8.7 Never make a date the only way to say how old someone is.** (Tony, 28 Dec 2026; `design/wireframes/age-dob/`, option A)
Why: elders often don't know a birth year, and a link to "type a rough age instead" was not found.
Do: on the Add and Edit form, "Age" and "Date of birth" side by side with "or" between, equal weight, both in view; the year says it is optional ("Year (if known)"). A year fills the age in. An age that differs from the one the year gives clears the year when she leaves the Age box or saves, and keeps the day and month (a month with no day goes too); the same age typed back keeps the year (code review M1, 29 Dec 2026). For someone in memory with a birth year the Age box reads "From the date" and can't be typed in. An age and a day and month are kept together. No hint line under the pair.
Don't: hide the age behind a link, or ask for Day, Month, Year with nothing else.

**8.8 Nothing typed is lost to a Back.** (QA, 28 Dec 2026: an elder pressed the Android Back mid-way through adding a relative.)
With unsaved changes on the Add or Edit form (a date still in its sheet counts), or a name typed on the find screen, the top-bar Back, the phone's Back and the browser's Back all ask first with the same sheet: "Discard your changes to Joy?" ("Discard this new person?", "Discard the name you typed?"), "What you typed here hasn't been saved.", the black "Keep editing" first and the red "Discard" last (1.1, 2.4). Closing the tab asks through the browser. Nothing typed: Back leaves at once. Only the screen in front asks: a page opened from the form or the find screen leaves with Back at once (code review M2, 29 Dec 2026). The keyboard's own first Back (it closes the keyboard) is not caught.

**8.9 One "Name" box, and the person says which name it is.** (Tony, 28 Dec 2026; `design/wireframes/names/`, the hybrid of A and C)
Why: an elder starts with the pet name one day and the full name the next; "Name the family uses" made her type it twice or lose one.
Do: the Add and Edit form opens with "Name", then "Which name is this?" (Called name / Full name, the same tiles as "Man or woman") right under it, then the other box, named for the other name: "Full name (if you know it)" or "Called name (if different)". On "Add yourself" it is "Full name (if different)": she is never asked whether she knows her own name (your-families step 1, 5.4). The name in the first box is the main name on every page. The app guesses once, before the form is on screen, and only for a name carried from a search: one word is a called name, two or more words (initials count) a full name. The same name in both boxes shows "Same as above. Saved once." in grey and the second is saved empty. The person page names the other one under the heading ("Called name Molly", "Full name Mary Paul").
Don't: change the tile while she types, or guess on the Edit form.

**8.10 The name stays in view.** (Tony, 28 Dec 2026; `design/wireframes/edit-and-sticky/`, sticky A)
On the person page and the family page, once the big name (on a family page with tabs: the tabs) scrolls under the top bar it shows, smaller, in the bar in place of the mark; Back stays on the left, Share and Edit on the right. At 150% text and over it takes its own line under the bar's row (Back, Share and Edit stay on the row), left aligned, and wraps to two lines, never cut (UX audit, 29 Dec 2026). Screen readers hear the page's H1 and the document title, never the bar title twice.

**8.11 A choice that reveals a field shows it.** (Tony, 28 Dec 2026; `design/wireframes/edit-and-sticky/`, "mem" option B)
Tapping "In memory" reveals one box, "Ormma day (the day they passed)", 16 under the tiles inside the same field, and the page glides it into view (a jump with Reduce Motion). It opens the same sheet as Date of birth ("Annie's Ormma day": Day, Month, "Year (if known)", Done). Focus stays on the tile.
Don't: add a field below the fold or behind the keyboard and leave it there.

**8.12 One Edit, where she looks, and her natural tap works.** (Tony, 28 Dec 2026; `design/wireframes/edit-and-sticky/`, round 2, version 2)
On the person page one "✎ Edit" (pencil and word) follows the name; there is no Edit at the top right. Tapping the name or a fact row opens the Edit form focused on that field (Birthday opens it at Age or Date of birth). Once scrolled, Edit sits in the top bar beside the name. Screen readers hear one "Edit Clara's details".
Don't: a pencil on every row, or a second Edit button.

**8.13 Her families are two tabs, never a menu.** (owner, 29 Dec 2026; your-families step 1, story F)
The family she was born in and the family she married into, the tree's own family first, on either of their pages, in the title's place, each with its count pill. A `nav` "Your families" of two links; the one on show has `aria-current`, bold words and a bar (never colour alone). Tapping the other replaces the page, so Back (in the top bar and on the phone alike) goes where the first tab was opened from: Home from Home, her page from her page (code review, 29 Dec 2026). The words wrap, never cut. At 150% text and over they stack, full width. Nobody chosen, one family, or another family's page: no tabs.
Don't: a drop-down, a swipe, or "Switch family".

## 9. Process

**9.1 Every new or changed screen is checked against this file before Tony sees it.**

**9.2 Audits cite rule numbers.**

**9.3 An exception needs Tony's sign-off and is recorded below with the date, the screen and the reason.**

**9.4 If a rule is wrong, change the rule here first, then the screens. Never the other way.**

## Exceptions

| Date | Screen | Rule | Why (Tony's sign-off) |
|---|---|---|---|
| 28 Dec 2026 | Edit form, "Linked to" | 5.2 (no buttons on rows) | Each row has a quiet "Remove link" (48 target). These are form rows, not a list of people to open; the person page itself gets no new controls. Option A, Tony 28 Dec 2026 (`design/wireframes/remove-link/`). |
| 28 Dec 2026 | Edit form, "Linked to" | 2.4 (removal is red) | "Remove link" is grey (`inkMuted`, 8.6:1), not red: four red links above "Remove Joy from the tree" would frighten, and it removes no one. It opens the safe-first sheet, whose last choice is red ("Remove as father"). Same sign-off. |
| 29 Dec 2026 | "Which one is you?" (your-families step 1) | 1.1 (Search has no pinned footer) | One outlined "Not here? Add your name" is pinned to the bottom at all times, right above the keyboard while typing ("Add yourself as Maria" when nothing is found): the list is every person in the tree, and the way out must not be at its end. The list keeps room at its foot so the last row clears it. Owner's decision v3, 14 (`your-families-step1.md`). |
| 29 Dec 2026 | "Which one is you?" (your-families step 1) | 2.2 (1.5px ink outline) | "Not here? Add your name" and "Add yourself as Maria" take a 1px `border` (#868A93, 3.5:1) outline, so they are clear without pulling the eye from the names. Owner's decisions v2, 5 and v3, 14. |
| 28 Dec 2026 | Photo: "Before the camera" step and the cropper | 8.1 / DESIGN.md button height 56 | "Open the camera" and "Use this photo" are 64 high (and the cropper's outlined "Take again" / "Choose another" with them): a senior holds the phone at arm's length right after the shutter. Only these two screens. Tony 28 Dec 2026 (`design/wireframes/photo-badge/`, "After the shutter", option 3 with 1). |

## Open deviations (live app, not yet fixed)

Screens already live that break a rule above. Tony has not approved changing them yet, so they are not Exceptions (9.3). Fix them only once he does.

| Screen | What breaks the rule | Rules |
|---|---|---|
| S4 duplicate panel | "Yes, it's the same Tony" is a black button, so the form shows two black buttons with Save. DESIGN.md wants two outlined buttons in the yellow panel. | 1.2, 2.1, 3.3 |
| Status line, every screen but the find screen | A result line also shows on any screen opened within 2.5 seconds of the action (so "Removed Kunjamma from the tree." can follow onto Search), and a warning line stays up to 20 seconds on every screen it reaches (`statusOf` in `app/src/beta/ui/status.ts`). The find screen shows warnings only, made there (6.4). | 6.4 |
| Family page, foot row | "Add someone to this family" opens the empty form ("Already in the tree?" still catches a duplicate), not the find screen. The person-first foot row is phase 2 of search first (built-screens audit m1, 27 Dec 2026). | 5.5 |
