# Veedu website: copy and section plan

One page that shows how the app works, in one scroll, for every age. Every clip is the real app on a local server with the sample Parambil family (`tools/sample-family.js`); no real family appears anywhere. Copy follows `design/veedu/UX-COPY.md` and the brand playbook (pp. 6–7: plain, warm, respectful; say what is true).

Status: first draft for Tony, 28 Dec 2026. Lines marked **[Tony]** need his answer before the page goes live.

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
| 7 | Feature | Easy to read at any age | `large-text.png` (a person page at 200% text), still |
| 8 | Trust | Who can see your tree | none (a quiet grey panel) |
| 9 | Two ways | Two ways to use Veedu | one small brand illustration (the S0 hero houses), the only one on the page |
| 10 | FAQ | Questions | none |
| 11 | Footer | Veedu lockup · links | none |

## Copy

### 0. Top bar
- Veedu lockup (links to the top of the page; screen readers hear "Veedu, home").
- Link: **Open Veedu**

### 1. Hero
- Overline: **Veedu · a free family tree app**
- H1: **Record everyone in your family and how they're related.**
- Lead: Veedu keeps one family tree that your whole family can open and update on their phones. Nobody needs an account.
- Black button: **Open Veedu** (https://veeduapp.vercel.app)
- Outlined button: **See the code on GitHub** (https://github.com/tonyjoyk/family-tree)
- Under the phone: The family page lists everyone eldest first, with lines from parents to their children. Sample family.
- Clip description for screen readers: The Parambil family page. Tapping "Children: Anil, Divya and Rahul" shows Thomas's three children under him.

### 2. Find anyone by name
- H2: **Find anyone by name**
- Text: Type a first name, a full name or a family name in Search, then tap the person to open their page.
- Clip description: Typing "Joseph" in Search finds Josekutty, whose full name is Joseph Varghese. Tapping him opens his page.

### 3. See each person's close family
- H2: **See each person's close family**
- Text: Each person's page shows their parents, husband or wife, children, and brothers and sisters. Tap any of them to open their page.
- Clip description: Thomas's page shows his birthday, his parents Varghese and Rosa, his wife Elsa and his children. Tapping his son Anil opens Anil's page.

### 4. Add a relative in a few taps
- H2: **Add a relative in a few taps**
- Text: Tap “Add a child of Paul” or any other Add line, then type the name. Veedu first lists people already in the tree, so you can pick them instead of adding them again.
- Clip description: On Paul's page, "Add a child of Paul" opens a search. Nobody is called Maya yet, so Maya is added as a new person, Paul's daughter.

### 5. Birthdays and ormmas
- H2: **Birthdays and ormmas, month by month**
- Text: Dates lists every birthday and ormma (the yearly day a family remembers someone who has died) for the next 12 months, soonest first.
- Clip description: The Dates tab lists January's birthdays with each person's new age, and Varghese's ormma.

### 6. Share the tree
- H2: **Share the tree with your family**
- Text: Send the tree's link on WhatsApp. Or tell your family its name and its 5-number family code, and they can find it in Veedu.
- Caption under clip 1: Share shows the link and the family code.
- Caption under clip 2: On another phone, find "Parambil", type the code, and the tree opens.
- Clip descriptions: (1) Tapping Share opens the link and the family code 48213, with Copy link and Share on WhatsApp. (2) On a new phone, "Join a family tree", type Parambil, tap the Parambil family, type 48213, and the Parambil family tree opens.

### 7. Easy to read at any age
- H2: **Easy to read at any age**
- Text: Names and buttons are large, and every page is tested with text twice as big.
- List:
  - Names come first, in large type.
  - Each button says what it does.
  - After a change, one line says what changed. A new link can be undone.
- Picture description: Thomas's page with text twice as big. His name, birthday and "Add a relative" fill the screen.

### 8. Who can see your tree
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
- **Who can see my family tree?** Anyone who has its link, or knows its name and family code. They can also change it. Share them only with family.
- **Do I need an account?** No. Open the link, or find your family by name and type its code. Nobody signs up or logs in.
- **What does it cost?** Nothing. Veedu is free while it is in beta. **[Tony]**
- **Can I start my own tree?** Yes. Open Veedu, tap "Start a family tree", type your family's name and choose a 5-number family code.
- **Do I need to install anything?** No. Veedu opens in the web browser on any phone or computer.
- **What if I make a mistake?** Open the person and tap Edit to change their details. After you link two people, Undo appears at the top of the page.

### 11. Footer
- Veedu lockup
- Links: **Open Veedu** · **Code on GitHub**
- Line: Veedu is in beta. The screens on this page show a sample family.

### Page title and link preview
- `<title>`: Veedu: one family tree for your whole family
- Description and `og:description`: Record everyone in your family and how they're related, in one family tree your whole family can open and update.
- `og:image`: the generic brand card (`brand/sharing/veedu-preview-1200x630.png`); no family names.

## Open questions for Tony
1. **Wedding anniversaries.** You asked to mention them with birthdays, but Dates shows only birthdays and ormmas; the app has no wedding date yet. The page leaves them out until they are built. Build them first, or keep the page as it is?
2. **Cost.** "Nothing. Veedu is free while it is in beta." Is that the promise you want to make?
3. **Open source licence.** The repo has no LICENSE file, so legally nobody may copy it yet. Add one (MIT is the common choice) before the page says "open source" and "copy it".
4. **Where it lives.** Same Vercel project (for example `/about`, or the home page for people with no tree on this phone), or a separate project with its own address? See the report.
5. **Room for new trees.** The beta allows 50 findable trees (`MAX_TREES`). Should the page say so, or say nothing until it is close to full?
