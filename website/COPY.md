# Veedu website: copy and section plan

One page that shows how the app works, in one scroll, for every age. Every clip is the real app on a local server with the sample Parambil family (`tools/sample-family.js`); no real family appears anywhere. Copy follows `design/veedu/UX-COPY.md` and the brand playbook (pp. 6–7: plain, warm, respectful; say what is true).

Status: second draft, 28 Dec 2026, after the UX audit (`_bmad-output/planning-artifacts/website-ux-audit.md`, M1 to M7 applied) and Tony's decisions: the site gets its own address (separate Vercel project, not deployed yet), MIT licence, no wedding anniversaries until the app records them, the cost answer stays as written.

## Rules this page keeps
- Say what Veedu does, in the words a grandmother uses. No slogans ("Every family has a story", "Build it together").
- One idea per section: a heading that names the feature, one or two plain sentences, one looping clip.
- Claim only what the live app does today (playbook p.18: "no invented product features"). Wedding anniversaries are not in the app yet, so the page does not mention them (see "Open questions").
- Say plainly who can see and change a tree (playbook p.7).
- Sample names only: Parambil and Gomez, generic first names.

## Section plan

| # | Section | Heading | Clip or picture |
|---|---|---|---|
| 0 | Top bar | Veedu lockup · "Open Veedu" link | none |
| 1 | Hero | Record everyone in your family and how they're related. | `family` clip (the family page, a line of children opened) |
| 2 | Feature | Find anyone by name | `search` clip |
| 3 | Feature | See each person's close family | `person` clip |
| 4 | Feature | Add a relative in a few taps | `add` clip |
| 5 | Feature | Birthdays and ormmas, month by month | `dates` clip |
| 6 | Feature | Share the tree with your family | `share` and `join` clips, side by side |
| 7 | Trust | Who can see your tree (straight after sharing: playbook p.7, audit M4) | none (a quiet grey panel) |
| 8 | Feature | Easy to read at any age | `large-text.png` (a person page at 200% text), still |
| 9 | Two ways | Two ways to use Veedu | one small brand illustration (the S0 hero houses), the only one on the page |
| 10 | FAQ | Questions | none |
| 11 | Footer | Veedu lockup · links | none |

## Copy

### 0. Top bar
- Veedu lockup (links to the top of the page; screen readers hear "Veedu, home").
- Link: **Open Veedu**

### 1. Hero
- Overline: **A free family tree app**
- H1: **Record everyone in your family and how they're related.**
- Lead: Veedu keeps one family tree that your whole family can open and update on their phones. Nobody needs an account: anyone with the tree's link can see and change it.
- Black button: **Open Veedu** (https://veeduapp.vercel.app)
- Text link under it: **Or run your own copy** (to section 9)
- Under the phone: The family page lists everyone eldest first, with lines from parents to their children. Sample family.
- Clip description for screen readers: The Parambil family page. Tapping "Children: Anil, Divya and Rahul" shows Thomas's three children under him.

### 2. Find anyone by name
- H2: **Find anyone by name**
- Text: Type a first name, a full name or a family name in Search, then tap the person to open their page.
- Clip description: Typing "Joseph" in Search finds Josekutty, whose full name is Joseph Varghese. Tapping him opens his page.

### 3. See each person's close family
- H2: **See each person's close family**
- Text: Each person's page shows their parents, husband or wife, children, and brothers and sisters. Tap any of them to open their page. You can add a photo of each person.
- Clip description: Thomas's page shows his birthday, his parents Varghese and Rosa, his wife Elsa and his children. Tapping his son Anil opens Anil's page.

### 4. Add a relative in a few taps
- H2: **Add a relative in a few taps**
- Text: On a person's page, tap “Add a relative”, “Add a child” or “Add a brother or sister”, then type the name. Veedu shows people already in the tree first, so you can pick them instead of adding them twice.
- Clip description: On Paul's page, "Add a child of Paul" opens a search. Nobody is called Maya yet, so Maya is added as a new person, Paul's daughter.

### 5. Birthdays and ormmas
- H2: **Birthdays and ormmas, month by month**
- Text: Dates lists every birthday and ormma for the next 12 months, soonest first. An ormma is the yearly day a family remembers someone who has died.
- Clip description: The Dates tab lists January's birthdays with each person's new age, and Varghese's ormma.

### 6. Share the tree
- H2: **Share the tree with your family**
- Text: Send the tree's link on WhatsApp. Or tell your family its name and its family code (5 numbers), and they can find it in Veedu.
- Caption under clip 1: Share shows the link and the family code.
- Caption under clip 2: On another phone, find "Parambil", type the code, and the tree opens.
- Clip descriptions: (1) The Share page shows the tree's link and the family code 48213; tapping Copy link changes it to Link copied. (2) On a new phone, "Join a family tree", type Parambil, tap the Parambil family, type 48213, and the Parambil family tree opens.

### 8. Easy to read at any age
- H2: **Easy to read at any age**
- Text: Names and buttons are large. Veedu follows the text size set on your phone, up to twice as big.
- List:
  - Names come first, in large type.
  - Each button says what it does.
  - After a change, one line says what changed.
- Picture description: Thomas's page with text twice as big. His name, birthday and "Add a relative" fill the screen.

### 7. Who can see your tree
- H2: **Who can see your tree**
- Text: Anyone who has your tree's link, or knows its name and family code, can see and change it. There are no passwords, so share the link and the code only with family.

### 9. Two ways to use Veedu
- H2: **Two ways to use Veedu**
- Card 1, H3: **Use the free app**
  - Text: Open Veedu on any phone or computer. Start a family tree in two steps, or join your family's tree with its name and code.
  - Black button: **Open Veedu**
- Card 2, H3: **Run your own copy**
  - Text: Veedu's code is open source on GitHub. If you can run a website, you can copy it and host your own Veedu. It runs on Vercel and keeps trees in Supabase, and both have free plans.
  - Outlined button: **See the code on GitHub**

### 10. Questions
- **Who can see my family tree?** Anyone who has its link, or knows its name and family code. They can also change it. Share the link and the code only with family.
- **Do I need an account?** No. Open the link, or find your family by name and type its code. Nobody signs up or logs in.
- **What does it cost?** Nothing. Veedu is free while it is in beta. (Tony: keep.)
- **Can I start my own tree?** Yes. Open Veedu, tap "Start a family tree", type your family's name and choose a family code of 5 numbers. Veedu is in beta and has room for a limited number of family trees. If it is full, Veedu says so before you choose a code.
- **Do I need to install anything?** No. Veedu opens in the web browser on any phone or computer.
- **What if I make a mistake?** Open the person and tap Edit to change their details. If you add the wrong person as a relative, tap Undo, which shows right after.

### 11. Footer
- Veedu lockup
- Links: **Open Veedu** · **Code on GitHub**
- Line: Veedu is in beta. The screens on this page show a sample family.

### Page title and link preview
- `<title>`: Veedu: one family tree for your whole family
- Description and `og:description`: Record everyone in your family and how they're related, in one family tree your whole family can open and update.
- `og:image`: the generic brand card (`brand/sharing/veedu-preview-1200x630.png`); no family names.

## Decided (Tony, 28 Dec 2026)
1. **Wedding anniversaries:** left out until the app records wedding dates. Then add "and wedding anniversaries" to section 5 and re-record `dates` in the same deploy.
2. **Cost:** "Nothing. Veedu is free while it is in beta." stays.
3. **Licence:** MIT (`LICENSE` at the repo root). The README says the licence does not cover the Veedu name and logo.
4. **Where it lives:** its own address (a separate Vercel project, later). The page is self-contained and links to https://veeduapp.vercel.app absolutely. Add `og:url` and a canonical link once the address is known.
5. **Tree limit:** no number on the page; the FAQ says there is a limit and that Veedu says so before you choose a code.

## Still open
- **Who runs Veedu?** The audit suggests one more FAQ answer in Tony's own words (one person, a beta, trees kept in Supabase).
- **A sample tree:** add "See a sample tree" to card 1 once the demo tree is loaded.
