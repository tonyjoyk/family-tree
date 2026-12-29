# Your families, step 1: screens and stories

29 Dec 2026. Sally (UX designer), BMAD `bmad-agent-ux-designer` (ux-audit, then UX for one epic), run by hand, headless. **Status: for the owner to review, then for development. Nothing is built.**

The owner chose "a tree for each family, kept the same", in two steps. **This is step 1:** the screens that let a person who married in see her two families and move between them, on today's single tree. No server change. Step 2 (a family gets its own tree) reuses every screen here.

Sample names: **Parambil** is the family married into. **Elsa** was born in the **Gomez** family (already in the tree). **Rosa** was born in the **Thomas** family (nobody has added it). **Tom** is Elsa's son, **George** is Rosa's husband. "Puthenpurackal" is a long sample name.

The drawings (26 frames, a review page, the build) are with the owner's design notes, outside this repo: `design-notes/privacy/round4/final/` (`review.html`, `review.png`, `png/`, `build.js`). Frame names below (`e3-parambil`) are the files in `png/`.

## Owner's decisions, 29 Dec 2026 (v2)

The owner approved the screens, with five changes. They are written into the sections below; where an older frame differs, these win. Frames: `e3-parambil-v2` (to confirm), `e3-320-v2`, `s2-tabs-200-v2`, `e2-search-v2`. The older frames are kept; `e4-gomez`, `e5-scrolled`, `r5-parambil`, `r7-thomas`, `s1-long`, `e2-none` and `e2-who` are not redrawn and follow v2 when built.

| # | Decision | Where |
|---|---|---|
| 1 | **The count is inside each tab,** beside the name, as a number on a soft grey pill: "Parambil family ⑦". No brackets, no "7 people" line | 5.5 |
| 2 | **No "Eldest first" header.** The list starts under the tabs | 5.5 |
| 3 | **The tabs are the title.** The family's name is on screen once (and in the bar once the tabs have scrolled under it) | 5.5 |
| 4 | **Share and Edit are both in the top bar:** Back at the left, the logo in the middle, "Share" then "Edit" at the right, one tap each. Reason: Home has Share there, both stay in view when the page is scrolled, and neither takes room from the tabs. There is no "Edit this family" row (an earlier draft of today had one; the owner dropped it) | 5.5 |
| 5 | **"Not here? Add your name" after search results is a button,** not a quiet row. It, "Add yourself as Maria" and the pinned button share one quieter outline: 1px `border` (#868A93, 3.5:1), not 1.5px ink | 5.2 |

Looked at and not chosen for Share: the right end of the tab row (two names, two counts and Share do not fit 375 wide, and it reads as a third tab); a row at the end of the list (out of sight in a large family).

## 1. What changes, in short

| # | New | Where |
|---|---|---|
| 1 | Veedu remembers **which person is looking**, on the phone, per tree | Nothing on the server |
| 2 | **"Which one is you?"**, asked once per tree on a phone, with search | A new screen |
| 3 | A link sent from a person's page opens **"For Rosa"** and skips the question | Person page, welcome page |
| 4 | **Her two families are tabs** where the family's name was | Family page |
| 5 | **"You"** beside her name | Every row and her own page |
| 6 | **"Add the family you were born in"** when it isn't in the tree | Family page, one new screen |
| 7 | **"I'm not Rosa"** | Welcome page, the greeting line, her own page |

## 2. Audit of the round 4 drawings

What the owner's review and the rules found, and the fix. Rule numbers are `design/veedu/RULES.md`.

| # | Finding | Rule | Fix |
|---|---|---|---|
| 1 | The band "Parambil family tree" repeats the title "Parambil family" | UX-COPY "nothing said twice" | No band. The name shows in the top bar on scroll only (8.10) |
| 2 | Two outlined buttons under the band read as two actions, not two views | 2.2, 7.4 | Tabs, drawn like the tab bar: bold words and a 3 px black bar |
| 3 | With tabs named "Parambil family" above a title "Parambil family", the name is on screen twice again | UX-COPY "nothing said twice" | The tabs take the title's place (open question 1) |
| 4 | "I'm not in the tree yet" sits after the last person: out of sight in a large tree | UX-COPY "useful" | An outlined button pinned to the bottom of the screen |
| 5 | "I'm not in the tree yet" says what is wrong, not what tapping does | UX-COPY principle 6 | "Not here? Add your name" |
| 6 | No search on "Which one is you?" | 5.8 | The live Search field on top |
| 7 | No way to open the tree without choosing | UX-COPY "useful" | "Not now" in the top bar (6.5 fixed words) |
| 8 | The "You" mark was a black pill at 13 px | 7.3, DESIGN principle 2 | The "In memory" tag shape, teal tint, 14 px bold |
| 9 | The live family page folds a wife under her husband, so her "You" row could be hidden | 8.11 | Her household is open the first time |
| 10 | Rosa's second button, "Your own family", opened a question, not a family | 1.2 | No tab until the family exists: a quiet add row instead |
| 11 | "Add the Thomas family" was black on a find screen | 1.1 | Outlined, like "Add Jojy as a new person" |
| 12 | The frames had a phone status bar, divider lines on the family page and a grey status line | 7.4 | Redrawn from the live screenshots (`app/e2e/artifacts/local-*.png`) |

## 3. Where "who you are" is kept

- **On the phone, per tree. Never on the server, never in the tree's file.**
- One entry in the phone's storage per tree, through the same safe store as `src/beta/ui/fold.ts` (it falls back to memory when storage is off): key `veedu.me.<tree key>`, value `{ "id": "<person id>" | null, "asked": true | false, "last": "<family id>" | null }`.
  - `id`: the person she said she is. `null`: not chosen.
  - `asked`: "Which one is you?" has been answered or passed with "Not now". It is not asked again.
  - `last`: the one of her families she looked at last.
- It is not proof of who she is. It only decides what she sees first. Everyone with the link can still see and change the whole tree, as today.
- **Her families** (`myFamilies`): the family she was born in (`familyId`) and the family she married into, where each exists in the tree. Two at most.
  - **The family she married into** (built, batch 1 fixes, 29 Dec 2026), for a woman, or anyone whose gender is not set: her husband's birth family, else a child's birth family (as `otherFamilies` does: a widow whose husband is not in the tree, or is "Name not added", but whose children were born Parambil, is in the Parambil family), else the family she was added from and not linked to yet (`joinedFamilyId`). Never her own birth family.
  - **Remarriage:** with two husbands born in other families, the one she has children with counts; if both or neither, the one linked last (the most recent marriage). With no husband, the children's family that most of her children were born in, the youngest child's on a tie.
  - **Her children's father is "Name not added"** and she married again: her children's family wins over the later husband's (the one she has children with, even unnamed).
  - A man keeps one family, his own (section 8); `joinedFamilyId` still counts for him. **He lands** where the family page shows him: a married-in man with no birth family lands on his wife's family, the group "Which one is you?" lists him under (code review of E, 1).
  - **Accepted (code review of E, 3):** when neither partner's gender is set, each may take the other's birth family as the one married into, so the man can have two families. With no gender there is no way to tell them apart; setting the gender with Edit puts it right.
  - **On "Which one is you?"** someone with neither family (a man who married in, with no birth family set) is listed where the family page shows him: under his wife's family, not under "No family yet". Order: the tree's home family first if it is one of hers (the family named like the tree, else the first family), otherwise the birth family first. The order never changes while she uses the app.
- A link can name a person: `/t/<key>#p=<person id>`. The part after `#` is read on the phone and never sent to the server.

## 4. Routing

`me` is the entry above. "Named link" means `#p=` holds the id of a living person in this tree. A person in memory can never be "you".

| # | When | She sees |
|---|---|---|
| 1 | A link to a person, a family or any inner page | That page. No welcome, no question |
| 2 | `me.id` is set and still in the tree (every return visit) | Her family page: `last` if it is still one of hers, else the first of her families. A name on the link is ignored |
| 3 | `me.id` not set, named link | **Welcome, "For Rosa"** (`r4-welcome`). "Open the Parambil tree" sets `me.id` to Rosa and `asked`, then rule 2, with no greeting line. "I'm not Rosa" opens "Which one is you?" |
| 4 | `me.id` not set, no name, the tree is new to this phone | **Welcome** (`e1-welcome`), then "Which one is you?" |
| 5 | `me.id` not set, not asked, the tree is already on this phone (people who use Veedu today) | "Which one is you?", once, with no welcome |
| 6 | `me.id` not set, asked | The tree's home family page, as live, with no tabs. Home shows the link "Which one is you?" |
| 7 | `me.id` is no longer in the tree (removed, or made one with another person) | If the app knows which person was kept, `me.id` follows. Otherwise `me` is cleared and rule 5 applies |
| 8 | A new phone | Nothing is kept on Veedu's side, so rules 3 or 4 apply again: one link, one tap |
| 9 | Joining with the family's name and code (owner default, 29 Dec 2026) | "Which one is you?" straight away, with no welcome (she has just typed the name and code). If the phone already knows her in that tree, rule 2. With nobody to choose yet, the home family page |

Leaving "Which one is you?":

| She taps | Result |
|---|---|
| A person | `me.id` is set, `asked` is true. Her family page opens with the line "Hello Elsa." and "I'm not Elsa" |
| Not now | `asked` is true. The tree's home family page opens |
| Back (top bar or phone) | The page she came from. With no page before it, the same as "Not now" |
| Not here? Add your name | "Add yourself" (section 5.4) |

Switching tabs replaces the page in the history: Back from either family goes to Home, never to the other tab.

## 5. Screens and states, with exact copy

All use components that are live, except the three marked **new** in section 6.

### 5.1 Welcome (`e1-welcome`, `r4-welcome`)

Shown the first time a tree is opened on a phone, and for a named link while the phone does not know who she is. Top bar with the mark only. Centred: the tree's family square (88), then:

| Element | Plain link | Named link |
|---|---|---|
| Line above the title (`meta`) | none | For Rosa |
| Title (`title`) | Parambil family tree | Parambil family tree |
| Line under it (`meta`) | 7 people (everyone in the tree, people in memory included; built, UX audit 6) | George's wife · Annie's mother (breaks after the dot first, `labels.lineBreaks`) |
| Black button | Open the Parambil tree | Open the Parambil tree |
| Link under it | none | I'm not Rosa (the blue, underlined `link` style; frames `r4-welcome` and `n1-not-welcome` drew it black and are superseded) |

The named line is who she is, in at most two phrases: husband or wife first, then one child ("Annie's mother"), else a parent ("Paul Parambil's daughter"). It lets her check the link is hers. No "Find the family you were born in" row: the tabs and the add row replace it.

### 5.2 "Which one is you?" (`e2-who`, `e2-search`, `e2-none`, `s3-who-200`)

Asked once per tree on a phone (rules 4 and 5), and whenever she taps "I'm not Rosa".

- **Top bar:** Back, the mark, and at the right the words **Not now** (17/600, 48 high).
- **Title:** Which one is you?
- **Search field** (the live Search field; `autocapitalize="words"`): placeholder **Type your name**. Not focused on arrival, so the keyboard does not cover the names.
- **Before typing:** every living person, one group per family, the tree's home family first. Group header: the family's name (`PARAMBIL FAMILY`, `GOMEZ FAMILY`). Rows are the live person rows with the find screen's divider. Order inside a family: as on its family page. A person appears once, under the family she married into if she has one. The second line names the parent or partner in full, as on Search ("Joseph's wife · age 58", "Paul Parambil's son · age 61"): the partner first for someone listed under the family she married into, the parent first otherwise, then the age; "Age 92" when there is nobody to name (built, UX audit 6). The count of people found is announced in one hidden line ("3 people found"), as on Search; the list itself is not a live region. If she has chosen before, her row carries "You".
- **Pinned to the bottom, always in view while the field is empty:** one outlined button, **Not here? Add your name**, on a `hairline` top edge (frame `e2-who`; the shared dock edge elsewhere stays `border`). The list scrolls under it and ends with enough space for the last row to clear it.
- **Typing, with matches** (close spellings too, as Search): the matching rows, then, 12 below, the button **Not here? Add your name**, full width, 56 high, outlined quietly (1px `border`; owner, 29 Dec; `e2-search-v2`). The no-match button and the pinned button take the same outline. The pinned button is hidden while there is text, so the keyboard and the button never squeeze the results.
- **Typing, no match:** the line **No one called "Maria" in this tree yet.** and, 16 below, the outlined button **Add yourself as Maria**.
- No black button. Tapping a person chooses at once; there is no confirm. The next page says "Hello Elsa." with "I'm not Elsa", which is the way back.

### 5.3 The greeting line (`e3-parambil`)

The live status line, after she picks herself on "Which one is you?": **Hello Elsa.** and, where Undo sits, the link **I'm not Elsa**. Like a line with Undo it has no timer: it goes when she leaves the page. It is not shown after a named link, because the welcome page has just said "For Rosa" with "I'm not Rosa".

### 5.4 "Add yourself" (`e2-add`)

"Not here? Add your name" opens the live Add form, with three changes:

- Title: **Add yourself**.
- "Family they were born in" reads **Family you were born in**.
- A name typed in the search is carried into "Name", as from Search today.
- The second name box reads **Full name (if different)**, not "Full name (if you know it)": she is not asked whether she knows her own name (UX audit 3). When the first box is the full name it stays "Called name (if different)".
- "Already in the tree?" offers only people who can be "you": never someone in memory (code review 6).

Everything else is the live form: Name, Which name is this?, Man or woman, Age or Date of birth, black **Save**. Save sets `me.id` to the new person and opens **her own page**, marked You, with the live line "Added Maria." From there "Add a relative" links her to her husband or her parents, as today. Back with something typed asks "Discard this new person?" (8.8) and returns to "Which one is you?".

### 5.5 The family page with her two families (`e3-parambil`, `e4-gomez`, `s1-long`, `s2-tabs-200`)

On a family page that is one of her two families:

- **No band.** Under the top bar (and the status line, when there is one) come the **tabs**: the two family names, "Parambil family" and "Gomez family", equal width. The one on show is bold ink with a 3 px black bar under it; the other is grey. A hairline runs under both.
- The tabs take the place of the title. The page's H1 is still there for screen readers, hidden from view.
- **Each tab carries its family's count** (owner, 29 Dec; `e3-parambil-v2`): after the name, a number on a soft grey pill (`memoryTint` #ECEFF5; 14/600; `inkMuted`, `ink` on the tab on show; 24 high, radius full, 7 after the name). The pill stays with the word "family" when a long name wraps. Heard as "Parambil family, 7 people". There is no "7 people" line.
- The tabs run edge to edge, half the screen each, so the name and its pill fit on one line at 375.
- **The top bar holds Share and Edit** (owner, 29 Dec): Back at the left; at the right "Share" (share icon and word, ink, as on Home; heard as "Share the Parambil tree"), then "Edit" (pencil and word, as live; it opens the live Edit sheet). Each is 48 high, one tap; 6 between them; Edit ends on the gutter.
- **The logo sits in the middle of the room left** between Back and the two actions. When the lockup does not fit that room (a 320 phone, or text at 150% and over), the logo is its mark alone (`e3-320-v2`, `s2-tabs-200-v2`). If the two words still do not fit (under 280 wide, which is 200% browser zoom), Share and Edit show their icons alone, each still a 48 target with its full name for screen readers ("Share the Parambil tree", "Edit Parambil family's details").
- **Scrolled** (RULES 8.10): the family's name takes the logo's place, in the same room, between Back and the two actions.
- Then the list, 12 under the tabs: the households and the add rows, as live. **No `ELDEST FIRST` header** (owner, 29 Dec).
- Tapping the other tab shows that family's page at once. A person added there is in that family, once.
- A long name wraps onto a second line inside its tab and is never cut; both tabs take the height of the taller one.
- **At 150% text and over** the tabs stack, full width, each on its own line: the one on show has the black bar at its left and bold words; the other has the row chevron at its right. Each keeps its count pill, which grows with the text. Share and Edit stay in the top bar, with the logo as its mark alone (`s2-tabs-200-v2`). On a 320 phone the tab's name may wrap to two lines, its pill with the word "family" (`e3-320-v2`).

On any other family page, and for anyone with one family or none, the page is the live page: title, Share beside it, count.

### 5.6 The scrolled state (`e5-scrolled`)

RULES 8.10, as built. When the tabs have gone under the top bar, the name of the family on show ("Parambil family") takes the mark's place, with the hairline under the bar. Scrolling back up brings the mark and the tabs back.

### 5.7 "You" (`e3-parambil`, `e4-gomez`, `r7-thomas`, `n2-not-page`)

A tag beside her name: **You**. The "In memory" tag's shape, teal tint, deep teal bold words, no icon. It shows on her row wherever a person row is drawn, and beside her name on her own page. Screen readers hear "Elsa, you." (on a row: "Elsa, you. Joseph's wife, age 58."). The first time her family page opens after she is known, the household that holds her is open, even if the page would fold it. After that her own Show and Hide choices win.

### 5.8 "Send the tree to Rosa" (`r1-page`, `r2-sheet`, `r3-message`)

On the page of every living person who is not "You", a quiet row under "Add a relative", with the share icon: **Send the tree to Rosa**. It opens a sheet:

| Element | Copy |
|---|---|
| Title | Send the Parambil tree to Rosa |
| One line (`meta`) | This link is for Rosa only. |
| Black button | Send on WhatsApp |
| Outlined button | Copy the link (then "Copied", as the Share sheet) |

The WhatsApp message, with a blank line between paragraphs:

> Rosa, this is our Parambil family tree on Veedu. Open it to see your family and add the people you know: `<link>#p=<Rosa's id>`
>
> This link is for you. Please don't send it to anyone else.

When the tree has a code, the live Share message's code line follows as a third paragraph. The family's own Share sheet does not change.

### 5.9 "Add the family you were born in" (`r5-parambil`, `r6-born`, `r6-born-typed`, `r7-thomas`)

When Veedu knows who she is and her birth family is not set, her family page shows one quiet add row under the count, above `ELDEST FIRST`: **Add the family you were born in**. If she has no family at all, the row shows on the tree's home family page. The row never blocks the page and goes once the family is set.

It opens **Which family were you born in?**:

- Top bar with Back. Title: **Which family were you born in?**
- A text field, placeholder **Type the family name**, `autocapitalize="words"`. At 150% text and over it waits for a tap, like the find screen.
- **Before typing:** group header `IN THIS TREE`, then the tree's other families as family rows (square, name, "4 people"). The family she married into is not listed. Tapping one chooses it.
- **Typing:** the list narrows. **No match:** the line **No Thomas family in this tree yet.** and the outlined button **Add the Thomas family**.
- No black button.

Result: her record gets that birth family (a new family is made first, in the same save). The new family's page opens with both tabs and the line **Added the Thomas family.** (a new family) or **Added Rosa to the Gomez family.** (one already there). She can change it later with Edit, as today.

**The empty birth family** (`r7-thomas`): she is its only person, so it is never truly empty. "1 person", `ELDEST FIRST`, the quiet row "Add Rosa's father or mother", her row with "You", then "Add someone to this family".

### 5.10 "I'm not Rosa" (`n1-not-welcome`, `n2-not-page`)

Three places, one result: "Which one is you?" opens, with Back. All three are the blue, underlined `link` style (built; frames `n1-not-welcome` and `r4-welcome` drew it black and are superseded).

| Where | Copy |
|---|---|
| Welcome page of a named link | I'm not Rosa |
| The greeting line | I'm not Elsa |
| The end of her own page, under a hairline after `FAMILIES` | I'm not Rosa |

Nothing changes until she picks someone else. "Not now" there clears who she is: the tabs and "You" go, and Home shows the link **Which one is you?** at its foot (beside "Other family trees").

## 6. Proposed changes to RULES.md and DESIGN.md

Not made here: another builder is editing both files. To be merged when these stories start (RULES 9.4: the rule first, then the screens).

**RULES.md**

| Rule | Change |
|---|---|
| 1.1, new rows | **Welcome:** "Open the Parambil tree". **"Which one is you?":** none; tapping a row chooses; one outlined "Not here? Add your name" pinned to the bottom. **"Which family were you born in?":** none; a row chooses; when nothing is found, one outlined "Add the Thomas family". **"Send the Parambil tree to Rosa" sheet:** "Send on WhatsApp"; "Copy the link" is outlined |
| 1.1, Family page | Add: on a page that is one of the two families of the person looking, the two names are tabs in the title's place, each with its count; Share and Edit are both in the top bar; no `ELDEST FIRST` header (owner, 29 Dec) |
| 2.2 | Add: the add-yourself buttons on "Which one is you?" ("Not here? Add your name", "Add yourself as Maria") are outlined with 1px `border`, not 1.5px ink, so they are clear without pulling the eye from the names (owner, 29 Dec). An exception for this screen (9.3) |
| 4.3 | Add the headers: a family's name on "Which one is you?" (`PARAMBIL FAMILY`), and `IN THIS TREE` |
| 6.3 | Add: after "Which one is you?" the line "Hello Elsa." carries "I'm not Elsa" where Undo sits, with no timer |
| 6.5 | Add the fixed words: "You", "Which one is you?", "I'm not Rosa", "Not here? Add your name", "Family you were born in" |
| 8.6 | Add: her own row is heard as "Elsa, you. Joseph's wife, age 58." |
| 8.10 | Add: on a family page with tabs, the name moves into the bar once the tabs have gone under it |
| New 8.13 | **Her families are two tabs, never a menu.** The family she was born in and the family she married into. The words wrap, never cut. At 150% text and over they stack, full width |
| Exceptions | "Which one is you?" keeps one outlined button pinned to the bottom. Search has no pinned footer (1.1); here the list is every person in the tree, and the way out must not be at its end. Needs the owner's sign-off (9.3) |

**DESIGN.md**

| Component | Change |
|---|---|
| **Family tabs** (new) | A `nav` of two links, equal width, each at least 56 high. Words in `name` (19/24): 700 `ink` on show, 600 `inkMuted` otherwise. A 3 px `ink` bar under the one on show, on a full-width `hairline`. Padding 8 × 6. Stacked from 150%: left aligned, a 4 px `ink` bar at the left of the one on show, the row chevron (`border`) on the other, a `hairline` under each |
| **"You" tag** (new) | The "In memory" tag: 26 high, radius full, 14/700, `accentInk` on `accentTint` (7.0:1), padding 0 × 10, no icon. 8 after the name |
| **Top bar** | The right action may be the words "Not now" with no icon, on "Which one is you?" only. It grows to 135%, like Edit |
| **Share beside the family name** | With tabs there is no name to sit beside: Share is in the top bar (icon and word, ink, as Home's), left of Edit, at every text size |
| **Top bar, two actions** (family page with tabs) | Right: Share, then Edit, each 48 high, 6 apart. The logo is centred in the room between Back and the two; it is the mark alone (28 high) when the lockup does not fit; the sticky name takes the same room. Under 280 wide the two actions are icons alone, 48 targets, full names for screen readers. This widens "Right: one action" |
| **Count pill** (new) | Inside a family tab, 7 after the name: 24 high, min width 26, radius full, `memoryTint`, 14/600 `inkMuted` (`ink` on the tab on show), grows with the text. Not a target |
| **Quiet outlined button** (new) | The outlined button with a 1px `border` line. On "Which one is you?" only |
| **Status line** | The action at the right may be "I'm not Elsa" (the Undo link's style and 48 target) |
| **Quiet add row** | May carry the share icon in place of the plus: "Send the tree to Rosa" |
| **Welcome page** (new) | Family square 88 (radius 20), 40 above and 20 below; the line above the title and the line below in `meta`, centred; the title in `title`, centred; 32 above the black button; the link 8 under it |
| **Sticky name** | "Once the big name has gone under the bar" also means the tabs |

**UX-COPY.md**, Patterns table: add "Asking who she is" (Which one is you? / Not here? Add your name / Not now), "A link for one person" (For Rosa / I'm not Rosa / This link is for Rosa only.) and "Greeting" (Hello Elsa. · I'm not Elsa).

## 7. Accessibility

- **Tabs:** a `nav` named "Your families" holding two links; the one on show has `aria-current="page"`. Links, not ARIA tabs, because each opens a page. The hidden H1 ("Parambil family") and the document title stay, so a screen reader hears the page's name once. The bar title on scroll stays hidden from screen readers (8.10).
- **Not colour alone (7.2):** the tab on show has bold words and the bar; "You" is a word.
- **Targets (8.1, 8.2):** tabs 56 or taller; "Not now", "I'm not Rosa", Share and the fold buttons 48; buttons and fields 56. The "You" tag is not a target.
- **Text size (8.3):** checked at 200% (`s2-tabs-200`, `s3-who-200`): the tabs stack, the pinned button wraps to two lines, the title wraps, nothing is cut and nothing scrolls sideways. Check 320 px in the build.
- **"Which one is you?":** focus lands on the title. Each row is one button: "Elsa. Joseph's wife, age 58." The pinned button comes after the list in reading order. The list keeps bottom space equal to the pinned button, so a focused row is never under it. The count of results is announced as on Search.
- **Status:** "Hello Elsa." and "Added the Thomas family." are announced as status lines.
- **Contrast:** grey tab words 8.5:1; "You" 7.0:1; all others are live pairs.
- **Focus ring (8.5)** on tabs, "Not now", the pinned button and every link.
- **No hidden gestures (8.4):** the tabs do not swipe.

## 8. Edge cases

| Case | What happens |
|---|---|
| **Two people on one phone** | The phone holds one person per tree: the last one chosen. "I'm not Elsa" is on the greeting line and at the end of her own page. Accepted for the beta |
| **A named link is forwarded** | On a phone that already knows who is looking, the name is ignored. On a new phone the welcome says "For Rosa" with "I'm not Rosa". If she opens it anyway she sees Rosa's families first and "You" on Rosa; "I'm not Rosa" on that page puts it right. Nothing more is exposed: the link already opens the whole tree |
| **No birth family set** | No tab for it. The row "Add the family you were born in" (5.9) |
| **Born in the family, not married into another** | One family: no tabs. The live page, with "You" on her row |
| **A man whose wife married in** | One family, his own. His wife's family is one tap from her page and on Home (open question 3) |
| **Born in one family of the tree, married into another** | Two tabs, the tree's home family first |
| **No family at all ("No family yet")** | The home family page, with the add row |
| **Someone picks a person in memory** | Not possible: they are not listed, and a link that names one is treated as having no name |
| **Two people with the same name** | Both listed; the family header and the second line tell them apart |
| **A very large tree** | Search on top; families as groups; the pinned button always in view |
| **Her record is removed, or made one with another** | Routing rule 7 |
| **Her birth family is removed** | Her tabs go; the add row comes back |
| **A family is renamed** | The tab follows the name |
| **Storage is off (private browsing)** | Kept for the visit only; she is asked again next time |
| **Offline** | Choosing who she is works offline (it is on the phone). "Add yourself" and "Add the Thomas family" use the live offline save |
| **People who use Veedu today** | Asked once, on their next open (rule 5). "Not now" leaves everything as it is today |
| **A link to a person's page** | Opens that page. She is asked the next time she opens the tree itself |
| **The tab bar's Families tab** | Home, with every family, as today |

## 9. Stories

These replace the paused stories **2, 3 and 4** of `sharing-v3-stories.md`. That file is not edited.

| Paused story | Replaced by |
|---|---|
| 2 Opening a tree lands on its home family page | **A** and **B** (it lands on *her* family; the home family when Veedu doesn't know her) |
| 3 Home with "Related families" | **Dropped for step 1.** Home stays as live, every family listed. Her own family is reached by the tabs (**F**); Home only gains the link in **E** |
| 4 The welcome page, once per tree per phone | **C** (with "For Rosa"; without the row "Find the family you were born in"), then **D** and **H** |
| (new) | **E** You, **F** tabs, **G** birth family, **I** the link for one person |

Order: each story is shippable alone and the app works after each. All are screen only; no server change. Sizes as in `sharing-v3-stories.md` (S half a day, M a day).

**For every story.** Copy is checked against `design/veedu/UX-COPY.md` before the build. The RULES and DESIGN changes of section 6 that the story needs are merged first. Screenshots use the sample families from an e2e fixture, at 375 px, 320 px and 200% text, under `e2e/artifacts/`. The wrap and accessibility e2e checks cover every new screen. vitest and the type check pass. Tests run on the local server only.

### A. The phone remembers who is looking (S)

Logic only; nothing on screen changes.

**Done when**
- `me` is read and written per tree through the shared safe store (section 3), with the memory fallback.
- `myFamilies(person, tree)` returns her birth and married-into families that exist, two at most, in the fixed order.
- `entryStep` returns the step for every row of section 4, given: the path, `#p=`, `me`, whether the tree is new to this phone.
- `#p=` is read on the phone and removed from the address bar after it is read. An id that is unknown, or of a person in memory, counts as no name.

**Tests.** vitest: `myFamilies` (born only; married in; both; a family removed; none; order with and without the home family); `entryStep`, every row of the routing table; `me` with storage off.

### B. Opening a tree lands on a family page (S, needs A)

**Done when**
- Opening `/t/<key>` shows her family page (`last`, else her first family) when `me.id` is set, and the tree's home family page when it is not. Home is not painted first.
- Back, and the browser's Back, go to Home. From Home, neither Back nor a reload bounces to the family page.
- The Families tab shows Home. A deep link opens its page. A tree with no family stays on Home.
- Visiting one of her families writes `last`.

**Tests.** vitest: `homeFamily`. e2e `30-open-lands-on-family`: fresh open; Back reaches Home and stays; reload; a new tab; a deep link; with `me` set it lands on her last family.
**Screenshots.** The family page as the first screen; Home after Back.

### C. The welcome page, plain and "For Rosa" (M, needs A)

**Done when**
- Routing rules 3 and 4 show the page of 5.1 with the exact copy. A tree already on this phone never shows the plain welcome.
- "Open the Parambil tree" on a named link sets who she is and lands on her family page with no greeting line. On a plain link it goes on to "Which one is you?" (story D; until D ships, to the family page).
- "I'm not Rosa" opens "Which one is you?" (until D ships, it opens the tree with nobody chosen).
- One black button. The named line is at most two phrases.

**Tests.** vitest: the named line (husband and child; wife only; parent only; nobody). e2e `31-welcome`: plain first open; second open skips it; named link shows "For Rosa"; a named link on a phone that knows someone else is ignored; a link naming a person in memory is plain.
**Screenshots.** Plain; "For Rosa"; both at 200%.

### D. "Which one is you?" (M, needs A, B)

**Done when**
- The screen of 5.2: Back, "Not now", the title, the search field (not focused on arrival), the people grouped by family, the pinned outlined "Not here? Add your name".
- People in memory are not listed. Each person is listed once.
- Typing filters with the live Search matching; the pinned button hides while there is text; results end with the quiet row; no match shows the line and "Add yourself as Maria" (until H ships, both open the live Add form).
- Tapping a row sets who she is and opens her family page with "Hello Elsa." and "I'm not Elsa" (5.3). "Not now" and Back behave as in section 4.
- It is asked once: rules 4 and 5, never again after an answer or "Not now".
- No black button. The last row clears the pinned button.

**Tests.** vitest: the list (grouping, order, in-memory people left out, married-in people under one family). e2e `32-which-one-is-you`: asked once for a new phone and once for a phone that has the tree; pick; "Not now"; Back; search with results; no match; the pinned button with 40 people; "I'm not Elsa" on the greeting line reopens it.
**Screenshots.** The list with 40 people; results; no match; 320 px; 200%.

### E. "You", and "I'm not Rosa" (S, needs D)

**Done when**
- Her row carries the "You" tag wherever a person row is drawn, and her own page carries it beside her name (5.7). Screen readers hear "Elsa, you. …".
- Her household is open the first time her family page shows after she is known.
- Her own page ends with "I'm not Rosa" under a hairline; it opens "Which one is you?", where her row carries "You".
- When nobody is chosen and the question has been asked, Home shows the link "Which one is you?".

**Tests.** e2e `33-you`: the tag on the family page, Search and her own page; the folded household opens once; "I'm not Rosa" then another person moves the tag; "Not now" there removes it and Home shows the link.
**Screenshots.** Family page with "You"; her own page's end; Home with the link.

### F. Her two families as tabs (M, needs E)

**Done when**
- On a family page that is one of her two families, the tabs of 5.5 take the title's place, each with its count pill; Share and Edit are both in the top bar, one tap each, with the logo as its mark alone where the lockup does not fit; there is no "7 people" line and no `ELDEST FIRST` header; the H1 stays for screen readers.
- One family, no family, or another family's page: the live page, unchanged.
- The other tab opens that family's page and replaces the history entry.
- Scrolled: the family's name takes the mark's place once the tabs are under the bar (5.6).
- A long name wraps inside its tab; both tabs keep one height. From 150% text the tabs stack with the bar at the left and the chevron on the other.
- The tabs are a `nav` "Your families" with `aria-current` on the one on show.

**Tests.** vitest: `showTabs(page family, me, tree)`. e2e `34-family-tabs`: Elsa sees both; switching; Back goes to Home from either; a person added on the Gomez tab is in the Gomez family; another family's page has no tabs; a person born in the family has none; the sticky name on scroll; 200% stacks; a long name is not cut.
**Screenshots.** Both tabs; scrolled; a long name at 375 and 320; 200%.

### G. "Add the family you were born in" (M, needs F)

**Done when**
- The row of 5.9 shows when Veedu knows who she is and her birth family is not set, and goes once it is.
- "Which family were you born in?" lists the tree's other families, filters as she types, and offers the outlined "Add the Thomas family" when nothing is found.
- Choosing sets her birth family (and makes the family, in the same save), opens that family's page with both tabs and the status line of 5.9.
- Works offline with the live save. Back with a name typed asks before discarding (8.8).

**Tests.** vitest: the family list (her married-into family left out). e2e `35-born-family`: the row for Rosa and not for Elsa; pick a family already there; add a new one; the page that opens has her as its one person with "You"; the row is gone; Edit can change it.
**Screenshots.** The row; the screen before typing; no match; the new family's page; 200%.

### H. "Add yourself" (S, needs D)

**Done when**
- "Not here? Add your name" and "Add yourself as Maria" open the Add form titled "Add yourself", with "Family you were born in" and the typed name carried in (5.4).
- Save sets who she is and opens her own page, marked You, with "Added Maria."
- Back with something typed asks "Discard this new person?" and returns to "Which one is you?".

**Tests.** e2e `36-add-yourself`: from the pinned button; from a no-match search with the name carried; Save; Back.
**Screenshots.** The form; her page after Save.

### I. "Send the tree to Rosa" (S, needs C)

**Done when**
- Every living person's page, except the page of "You", has the quiet row "Send the tree to Rosa" under "Add a relative".
- It opens the sheet of 5.8. "Send on WhatsApp" opens WhatsApp with the message; "Copy the link" copies the link with `#p=`.
- The family's own Share sheet and message are unchanged.

**Tests.** vitest: `personMessage` with and without a code. e2e `37-send-to-person`: the row on Rosa's page, not on a page in memory, not on the page of "You"; the sheet; the WhatsApp link holds the message and `#p=`; opening the copied link on a clean phone shows "For Rosa".
**Screenshots.** The row; the sheet; the sheet at 200%.

## 10. Open questions, with defaults

| # | Question | Default |
|---|---|---|
| 1 | Do the tabs take the title's place, or sit above the live title? | **Take its place** (`e3-parambil`). Above the title (`x1-tabs-over-title`) keeps the live heading but says "Parambil family" twice, which is what the band was dropped for |
| 2 | May she open the tree without saying who she is? | **Yes: "Not now"** in the top bar. Without it a visitor who is not in the tree must add himself to look |
| 3 | Which families are "yours"? | **Born in and married into, two at most.** A man whose wife married in has one. A child reaches his mother's family from her page |
| 4 | Where does the link carry the person? | **After `#`**, so it never reaches the server. The architect confirms it survives WhatsApp and the router; if it does not, `?p=` (it would then show in server logs as an id, with no name) |
| 5 | Is "Hello Elsa." shown after a named link too? | **No.** The welcome page has just said "For Rosa" |
| 6 | Are people who already use Veedu asked "Which one is you?" | **Yes, once**, on their next open. Otherwise they never get their tabs |
| 7 | The pinned button on "Which one is you?" is an exception to "no pinned footer" | **Accept it** for this one screen (RULES 9.3 needs the owner's sign-off) |
| 8 | Should the family's own Share sheet ask "Who is it for?" | **Not in step 1.** "Send the tree to Rosa" on her page covers it; look again after the beta's first week |
| 9 | With Share and Edit in the top bar on a tabbed page, where is Share on a family page without tabs? | **The same on every family page:** Share and Edit in the top bar, so Share does not move from page to page. This changes the live page (DESIGN.md "Share beside the family name"). If the owner would rather not touch it, only tabbed pages change |
| 10 | (Closed, 29 Dec: there is no Edit row; Edit stays in the top bar) | |
| 11 | Does the family page without tabs also lose `ELDEST FIRST` and move its count into a pill? | **It loses `ELDEST FIRST`; the count line stays** under the title, as there is no tab to carry it |

## Owner's decisions, 29 Dec 2026 (v3, final before build)

These answer questions 9 and 11 above.

| # | Decision |
|---|---|
| 12 | Share and ✎ Edit sit together in the top bar on **every** family page, tabbed or not, so nothing moves between pages. This replaces story 1's "Share beside the family name" (live since 29 Dec) |
| 13 | A family page without tabs shows its count as the same grey pill beside the family name in the title ("Parambil family 7"). "Eldest first" is dropped on every family page |
| 14 | RULES 9.3 exceptions approved, for "Which one is you?" only: the pinned "Not here? Add your name" button, and the thin grey outline on the add-yourself buttons |
