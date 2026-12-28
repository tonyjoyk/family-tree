# Pet name or full name: four options

Watching an elder add people (28 Dec 2026): sometimes she starts with the pet name, sometimes with the full name. Today the form asks for "Name the family uses" (required, and shown as the main name everywhere) and, further down, "Full name (if you know it)". So she types the same name twice, or skips the full name and the pet name is lost.

Direction to explore (only this one): the first box is a neutral "Name"; the person says, or the app works out, whether it is the pet name or the full name; the other name goes in the second box; and **whatever was entered first is the main name**.

This is drawing only; no app code changed. Overview: [`png/names-overview.png`](png/names-overview.png). Rebuild with `node design/wireframes/names/build.js`, which uses the same kit as `../edit-and-sticky/`. It has 23 frames at 375 px, 2x, and its checks (48 px targets, nothing too wide) pass. Sample: Mary Paul, called Molly, Parambil family. Yellow marks are notes on the drawing showing where the main name and the other name appear; they are not part of the design.

In every option the second name box sits straight under the first. Today it is below "Man or woman" (and below the family choice when adding). Keeping the two names together is part of the fix.

## Options

| Option | Pattern it reuses (where) | Strengths | Weaknesses for elders | Extra taps | Data impact | Build effort |
|---|---|---|---|---|---|---|
| **A · "Name", then "Which name is this?"** (recommended) | Choice tiles under the field, the same component as "Man or woman"; Called name chosen at the start | The usual case (pet name first) is today's form in kinder words. Typing the full name first costs one tap. The app still knows which name is which, so pages can label it ("Called name Molly") | One more question on the form, though it is already answered. "Called name" needs testing as a label (see below) | 0 for pet name first, 1 for full name first | Add one flag, `mainIsFull`. When it is true, `calledName` holds the full name (shown) and `legalName` holds the called name | Small: the form, the person page fact label, and the surname-based family guess reads whichever box holds the full name |
| **B · "Name" + "Other name (if any)"** | The Contacts "Nickname" field; Facebook "Other names" | Simplest: nothing to choose, and either order works | "Other" is vague. The app no longer knows which is the full name, so the page can only say "Also called". The surname-based family guess loses its source | 0 | None in shape, but `legalName` comes to mean "other name". The real-names rule (the given name from the full name, RULES 5.1) can no longer be trusted | Very small |
| **C · One "Name" box that guesses** | A smart default with a visible correction (Contacts splitting a name into parts) | No question for one-word names. Two or more words are taken as a full name and the tiles appear already set | Two-word pet names are common ("Baby Mol") and get guessed wrong; she has to notice and correct it. The form changes shape while she types | 0, or 1 when the guess is wrong | As A (`mainIsFull`) | Small, plus the guessing rules and their tests |
| **D · Two boxes, either is enough, + "Show on pages as"** | The display-name choice of iOS Contacts ("Prefer nickname") and Google accounts | Clear labels. The main name can be switched later with one tap, without retyping | The most to read. A choice between two names is a new kind of question. Neither box is required alone, which needs a "fill one of these" error | 0 with one name, 1 to change what shows | As A. The switch swaps the two values and flips the flag | Medium |

Frames:
- Today: `t1-twice`, `t2-skipped`
- A: `a1-empty`, `a2-called`, `a3-full`, `a4-same`, `a5-edit`
- B: `b1-empty`, `b2-full`, `b3-same`, `b4-person`
- C: `c1-one`, `c2-two`, `c3-wrong`
- D: `d1-both`, `d2-same`, `d3-edit`
- How it reads (A, C and D): `r1-person`, `r2-family`, `r3-search`, `r4-dates`
- A at 200%: `z1-form-200`, `z2-person-200`

### The same name typed twice (all options)
Under the second box, a grey line with an info icon and no warning colour: **"Same as above. Saved once."** Save still works and stores the second name as empty. Nothing to clear, nothing to confirm (UX-COPY: say the result, not the mechanism).

### How the main name reads (A, C and D)
- **Person page:** the main name is the heading ("Mary Paul"). The fact under it names the other one: "Called name Molly" when the main is the full name, "Full name …" as today otherwise.
- **Family page, person rows, Search:** the main name on the first line; the other name leads the second line ("Molly · Daughter · about 65"), following the real-names rule (RULES 5.1, option 3). That rule shows the given name from the full name, or here the called name when the full name is the main one. It is shown only when it differs.
- **Dates:** the main name only, as today.
- **Trade-off:** a family list mixes pet names and full names ("Annie", "Ben", "Mary Paul"). Each person reads the way whoever added them knows them. That is the point of the change, but the list is less uniform.

### Data, today and after
Today `calledName` is required and is the name shown on every page (about 160 uses in 20 files); `legalName` is the optional full name. Duplicate checks, merge and Search already look at both.

- **A, C, D:** keep `calledName` as the name shown, so those 160 uses don't change, and `legalName` as the other name. Add one optional boolean, `mainIsFull` (missing means false), which only affects labels ("Called name" / "Full name") and which box the family guess reads. Existing people are unchanged.
- **B:** no new field, but `legalName` stops meaning "full name".
- **The alternative, not recommended:** store by kind (`calledName` always the pet name) with a "show full name" flag, and route every display through one `shownName(p)` helper. The meaning stays cleaner, but all 160 uses change.

## Recommendation: A

One neutral "Name" box with the question right under it, already answered "Called name". Starting with the pet name is unchanged; starting with the full name costs one tap. Pages can still label which name is which, and the same name typed twice is saved once.

Leave out switching the main name for now. In A, changing the tile only changes what each name is called; to show the other name first, she retypes them. If people ask for it, add D's "Show on pages as" to the Edit form only, not the add form.

Label to test with two or three elders before building: "Called name" is the closest plain word for the name the family uses. "Pet name" is common in Indian English but fits poorly when the main name is a given name. Other candidates are "Home name" and "Everyday name". Two words fit the tiles at 375 px; longer labels would need the tiles stacked.

Screen readers: the tiles are a radio group named "Which name is this?"; the second box's label changes with the choice ("Called name, if different"), and the change is announced.

## Chosen direction: the hybrid of A and C (Tony, 28 Dec 2026)

There is one "Name" box with A's tiles, "Which name is this?" (Called name / Full name). The second box is named for the other one. The name entered first is the main name everywhere, whether it is the called name or the full name.

**The tile never changes while she types** (Tony, 28 Dec 2026). A tile that switched under her eyes would be a distracting change of context, so the app guesses only before the form is on screen.

Frames are in [`hybrid/png/`](hybrid/png/); the overview is [`hybrid/png/h-overview.png`](hybrid/png/h-overview.png). Rebuild with `node design/wireframes/names/hybrid/build.js`.
- From a search: `h1-find-one` → `h2-opens-called`, and `h3-find-two` → `h4-opens-full`
- Opening the form directly: `h5-typed-full` → `h6-tapped-full`
- The one-tap correction, the same name twice, the edit form: `h7-pet-correct`, `h8-same`, `h9-edit`
- How it reads: `h10-person`, `h11-family`
- 200% text: `h12-opens-full-200`

### Rules
| Rule | What happens |
|---|---|
| From a search | Coming from Search, or from the find screen's "Add Thomas Paul as a new person", the carried name is read once. One word means Called name. Two or more words means Full name, and initials count as words ("C T Mary"). The form opens already set: the tile is chosen and the second box is labelled "Full name (if you know it)" or "Called name (if different)". Nothing moves after arrival. |
| In the form | No guessing, ever. Called name is chosen at the start, and typing never changes the tile. Choosing Full name is one visible tap; the tiles sit right under the box. |
| Editing | The form shows what was saved and never guesses. |
| Two-word pet names | "Baby Mol" from a search opens as Full name; one tap on Called name corrects it. Anything typed in the second box stays; only its label changes. |
| Same name twice | "Same as above. Saved once." The second name is saved empty. |
| Main name | The name in the first box is shown everywhere: heading, family rows, Search and Dates. The other name is the fact under the heading ("Called name Molly" or "Full name …") and leads a row's second line, following the real-names rule. |
| Screen readers | The tiles are a radio group, "Which name is this?". On arrival from a search they are read as set ("Full name, selected"); there are no live announcements while she types. |

### Data impact
The data change is A's: one optional flag, `mainIsFull` (missing means false, so existing people are unchanged). `calledName` stays the name shown on every page, so its roughly 160 uses don't change. `legalName` holds the other name. The flag decides the labels and which box feeds the surname-based family guess. The guess is one function that runs when the form opens with a carried name; nothing extra is stored. Build effort is small: the form (tiles, label swap, "Saved once"), passing the carried name into the form's starting tile, the person page fact label, and the family-guess source.
