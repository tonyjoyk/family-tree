# Veedu backlog

Ideas and fixes agreed for later. Not being built yet. Newest first within each section.

**Order agreed with Tony (27 Dec 2026):**
1. Search-first adding.
2. The still-relevant backlog items, each drawn, given a UX audit, built, reviewed and tested live.
3. Profile photos (public store with secret links; see `photos-architecture.md`). Started 27 Dec 2026, built locally; plan `plan-profile-photos.md`. Needs `BLOB_PUBLIC_BASE` in production before it shows.
4. Avatar colours and icons, version 2 (Tony, 27 Dec 2026; see the item below). Right before the demo tree. **Built 27 Dec 2026** (option B2; `plan-avatar-v2-b2.md`), locally; reviews and live tests next.
5. Last: load the WhatsApp family data into a separate demo tree from the private data repo, using best guesses and leaving out anything unsure. One command must wipe the tree and reload it, or load other fake data instead. Tony's real tree is never touched.
When an item starts, move it to a plan file and mark it here with the date.

## Product and design

- [ ] **Bring back "Read more" in the beta notice on Home.** (Tony, 29 Dec 2026) Hidden for now: set `SHOW_BETA_READ_MORE` to true in `app/src/beta/screens/HomeScreen.tsx`, restore suite 38's check for the link, and the beta notice lines in RULES.md, DESIGN.md, UX-COPY.md and PRIVACY-NOTE.md. The privacy note is still one tap from Start and the Share sheet.

- [ ] **Bring back "Read more" in the beta notice.** (Owner, 29 Dec 2026) Hidden for now behind a flag; it links the beta notice to the privacy page (`/privacy`). The page is still reachable from the Start page and the Share sheet. Turn the flag on when the owner asks.

- [ ] **Family page folds as text rows (owner approved, 29 Dec 2026; start after the sharing and privacy work, to avoid conflicts).**
  - Remove the round fold button.
  - Every fold, the top one included, is a full-width text row in ink with a muted chevron at the right, sitting right under its person.
  - **Copy:**
    - "Show wife and 2 children" / "Hide wife and 2 children";
    - "Show husband and 1 child";
    - "Show wife";
    - top fold: "Show 4 children" / "Hide 4 children".
  - **The open household keeps today's indent and thread,** so it's clear who belongs to whom. No "WIFE" or "CHILDREN" headers on the family page, and the second lines stay as today ("Thomas's wife · age 58").
  - **Accepted cost:** a folded row gives a count, not the children's names.
  - **Accessibility:** one button with `aria-expanded`; the tapped row doesn't move, and focus stays on it. At 200% text the row wraps, with the chevron on the first line.
  - **Test with an elder** (questions in the private note). If she misses names when folded, bring them back.
  - **Rules to reword:** RULES.md 5.5 and UX-COPY.md's fold rows.
  - **Design:** the private repo's `design-notes/family-page-fold-opinion.md` and `family-page-fold-recommended.png`.

- [ ] **After beta: check the starter's number with an SMS OTP.** (Tony, 29 Dec 2026) **Not planned for now (owner, 29 Dec 2026): stays in the backlog, not picked up for the beta; sign-in and phone-number login likewise.**
  - **In the beta,** starting a family tree asks for the starter's full name, their mobile number and the family code, with no OTP. The number is required but not checked, kept on the server outside the tree file and never shown.
  - **After beta,** "Send OTP" sends a one-time code by SMS (Twilio Verify; Tony chose SMS over WhatsApp because auto-fill works there). Then comes one screen: "Enter the OTP sent to +91…".
  - **OTP field:** one input (`type="text"`, `inputmode="numeric"`, `autocomplete="one-time-code"`; six separate boxes break auto-fill). iPhone offers the code from Messages; Android Chrome can fill it by itself (WebOTP). It moves on by itself at 6 digits. It has "Send OTP again (in 30 s)" and "Change number", and it is called "OTP", never "code", so it doesn't clash with the family code.
  - **SMS text:** to bind the code to the app's domain, the last line is `@<domain> #123456`. Twilio Verify does this only with a custom template requested from Twilio Support, so settle the custom domain first.
  - **To find out first:** whether Verify sends to Indian numbers by the international route; the domestic route needs DLT registration.
  - **Beta starters:** people who started trees in the beta confirm their number once, the next time they open their tree.
  - **Design:** the private repo's `design-notes/privacy/round3/` (`ux-audit.md` "After beta" and the wireflow).

- [ ] **Total number of people on the family page.** (Tony, 29 Dec 2026) The page that lists everyone in one family shows how many people it holds, e.g. "37 people" under the family name, as the family card on Home already does. Decide in wireframes: whether it counts people who married in, and where it sits so the sticky family name stays calm.

- [ ] **A more visible Share.** (Tony, 29 Dec 2026) Share is easy to miss today: a small "Share" at the top right of Home only. Make it easy to find, including on the family page itself, with "Send a link" and "Share on WhatsApp", the message carrying the family code. Draw it together with privacy round 3 (step S1, "Share from the family home page", in the private repo `design-notes/privacy/round3/`), so the share options match whatever is decided about who joins which tree.

- [ ] **Veedu website (one page).** (Tony, 28 Dec 2026; pick up after the current tasks are done.) A simple page that shows how the app actually works, so people get the point in one scroll.
  - **Show the app, not abstractions.** The page is centred on real app screens: looping GIFs or short muted videos of real flows (find a person, open their page, see parents and children, add a relative, the family page with lines, Dates with birthdays and anniversaries, sharing the link). Illustrations from the brand playbook may support, small; they never lead.
  - **Clear copy, not slogans.** Use the clear-writing skill and `design/veedu/UX-COPY.md`. Say what it does, e.g. "Record everyone in your family and how they're related, in one family tree your whole family can open and update." Avoid lines like "Every family has a story" or "Build it together" (Tony's feedback on the sample).
  - **Name the features:** everyone in one tree with their relationships; each person's page (parents, wife or husband, children, brothers and sisters); families and the family page; search by name; birthdays and wedding anniversaries in Dates; photos; works for elders (large text, simple steps); no account, one shared link (and, once built, find your family and type its code).
  - **Two ways to use it, both clear:** use the app Tony runs (link to the live app and the demo tree), or build your own from the open-source repo (link to the public GitHub repo, `tonyjoyk/family-tree`). Say plainly that a shared link lets anyone with it view and change the tree (brand playbook p.7).
  - **Easy to read for every age:** short sections, big type, one idea per section, works at 200% text; brand per `brand/` and the playbook in `brand/playbook/`.
  - **Design method:** Tony asked for "the Apple design skill" for front-end design. No skill by that name is installed in this session (checked 28 Dec 2026); confirm its name with Tony, or use the installed design skills and the playbook.
  - **Reference:** Tony's sample HTML is saved in the private repo at `design-notes/website/veedu-website-sample-2026-12-28.html` (good: structure, FAQ about who can see the tree, sample screen; to change: too visual and abstract, needs real app GIFs and plain feature copy).
  - **Process:** copy draft and section plan, wireframe, Tony picks, record the GIFs from the demo tree on a local server (no live writes), build (static page, can live on the same Vercel project), UX audit, one deploy.

- [ ] **Text size control hidden 28 Dec 2026; bring back in a better place later.** (Tony) The home page's "Aa Text size" link looked out of place, so it is off behind `SHOW_TEXT_SIZE` in `app/src/beta/screens/HomeScreen.tsx`. The app still follows the phone's or browser's text size, and `?textScale=` still works for tests and links. Options looked at: an "Aa" button beside Share in the top bar, or a quiet row at the foot of the home page.

- [ ] **Family photo.** (Tony, 28 Dec 2026; asked for again 29 Dec 2026) Let a family (Kokkad, Chempakamattom…) have a photo, for example a group picture or the tharavadu house, shown on the family card on the home page and at the top of the family page. Reuse the profile photo pipeline (crop, encode on the phone, Supabase storage, secret paths, the WhatsApp-style "Edit photo" sheet, tap to enlarge) and the free-plan limits. To decide in wireframes: the crop shape for a group photo (wide, not a circle), where it sits so the family page stays calm, and what shows without one (today's family letter square). Process: wireframes, Tony picks, UX audit, build locally, review, one deploy with a short live check.

- [ ] **Parked (Tony, 28 Dec 2026): family page as a simple list grouped by household (L1).** Critique `planning-artifacts/family-page-critique.md`; wireframes `design/wireframes/family-list/` (L1 first draft, L1 with family path, a simpler path-only header idea). Tony chose instead to keep the thread lines and add folding, with the third generation folded by default (design `design/wireframes/fold-line/`, option F1). Revisit if the lines still feel hard to read.

- [x] **Live 28 Dec 2026 (option 3, real name on the second line).** **Show a person's real name, not only the pet name.** (Tony, 28 Dec 2026) Family page rows (and lists) show only the called name ("Peramachi"); the real name ("Monamma Kokkad") is only on the person page. Find a minimal way to show it without making the page busy. Options to draw: (1) real given name after the pet name in lighter grey, "Peramachi  Monamma"; (2) real name in brackets, "Peramachi (Monamma)"; (3) real name leading the second line, "Monamma · Achachen's wife · age 80"; (4) a "Show real names" switch at the top that swaps them. Show it only when the real name differs from the pet name, given name only (house name is already the family). Check one line at 375 and 200% text (RULES 6.7), screen readers, Search (already finds real names). Pick up after the running tasks: wireframes, Tony chooses, UX audit, build.

- [x] **Remove a wrong link without removing the person.** (Tony, 28 Dec 2026) **Built 28 Dec 2026**, option A (`design/wireframes/remove-link/`; plan `plan-remove-link.md`): "Linked to" in the Edit form, one safe-first sheet, a parent removed from every child in one save, one Undo; e2e suite 14. Reviews and live smoke next. Today the only way to undo a wrong link (say a brother linked as someone's father) is the Undo on the status line, which goes away when you leave the page. After that the only option is removing the person, which deletes them. Needed: on the person page, a way to say "Joy is not Tony's father" that removes just that link, safe-first (a sheet, the keep choice first, the red remove last), with Undo. The model already has the edits (`unlinkParent`, `unlinkSpouse` in `app/src/beta/model/edits.ts`); only the screens are missing. Process: wireframes, then Tony sees them, UX audit, build, review, live smoke run.

- [ ] **Photos: "Saving Joy's photo…" and a spinner in "Preparing the photo…"** (photos UX audit, Later 12 and 13, 27 Dec 2026). While only a photo is waiting, the status line says the generic "Saving…"; make it "Saving Joy's photo…". On a slow phone, "Preparing the photo…" gives no sign of progress; add the spinner inside the button.

- [x] **Avatar figures, version 2: Tony's icon, blue for men, pink for women.** (Tony, 27 Dec 2026, after seeing batch 1 live. Pick up right before the demo tree is loaded.) **Built 27 Dec 2026**, option B2 (Tony's choice from `design/wireframes/avatar-v2/png/minimal-options.png`): man #5985E8 on #EEF3FF, woman #D6628F on #FFF0F5, figures from `svg/figure-man.svg` / `figure-woman.svg`; plan `plan-avatar-v2-b2.md`. Reviews and live tests next.
  Tony's review of the batch 1 figures: "The colours are confusing. Colour and icon inside are not consistent." Today the circle's tint shows the family a person was born in (mint, blue, slate, yellow), while the figure inside shows man or woman. So a woman can sit on blue and a man on pink-ish or yellow, and the two cues fight.
  - **Icon:** use the same icon as Tony's screenshot (the health app's patient list): a head-and-shoulders figure, with short hair on the woman. Draw our own version of that shape rather than copying the asset; check whether a Health Icons glyph (CC0) already matches it.
  - **Colour follows gender, not family:** a blue version for men and a pink version for women, both made from our palette (Plaid-inspired, DESIGN.md tokens). Add the two tints as tokens, check contrast of the figure on each (WCAG AA for non-text 3:1), and check they still read in greyscale, since colour must not be the only cue (RULES 7.1, 7.2). People with no gender keep a neutral tint and their letter.
  - **Family tint:** it leaves the person avatar. Family squares (the "K", "C" family icons) keep their family tint and letter, so where you were born is still shown there and on the second line.
  - **Process:** wireframe sheet (rows, heading, placeholder, 200% text, greyscale) → Tony sees it → UX audit → build → review → live tests. Update DESIGN.md (avatar entry, new tokens) and RULES.md, and every screenshot.

- [x] **Live 28 Dec 2026 (third generation folded on big pages).** **Explore: fold a person's line on the family page.** (Tony, 27 Dec 2026. Explore first; build only if it turns out to be a real problem.)
  Question: with grandparents, children and grandchildren all listed, will finding one person on a big family page (30 to 40 people) get tiresome? The person page already shows only parents, wife or husband, children and brothers and sisters. You go one level down by opening a child.
  - **Known patterns:**
    - a chevron on a row that folds the people under it, as in file trees, outlines and Reddit's "collapse thread";
    - a summary row such as "Joy's children (4) ›", like today's "Children: Bibin, Binu" row at depth;
    - "Show more" after the first few.
    The chevron fold is the most widely recognised, but it adds a control to every parent row, which works against a calm page.
  - **Before building, check:** how people actually find someone. Search finds a name in one step; the person page shows the close family. In the elder test, time "Find Tina" on a 30-person page and watch whether people scroll, use Search or open a parent.
  - **If it is needed, cheapest first:**
    1. fold automatically below the third step (already done as the Children row);
    2. fold long lines of more than 6 children into "Joy's children (8) ›";
    3. a chevron on head rows only.
    Remember the fold state per phone, and never hide anyone from Search.

- [x] **Search first when adding a relative, from the person page and the family page.** (Tony, 27 Dec 2026) **Live 27 Dec 2026** (plan `planning-artifacts/search-first-add-relative.md`; review fixes b688b7d; live e2e and QA passed).
  Connecting people is the app's main job. As the tree grows, the brother, father or wife being added is usually in it already, so an add row should open a search, not an empty form: likely people listed first (best guess at the top, each with its reason), type to search the whole tree, and "Add a new person" always in reach above the keyboard. Tapping a person shows what the link will change, in sentences, before it is saved. The app does what a link means and says so; it asks before changing anyone else; it never replaces a real parent. The family page gets quiet add rows on its lines ("Add a son or daughter of Joy", "Add Ouseph's father or mother") that open the same flow, and its black button becomes an add row, which would settle the open question below. Seven open questions for Tony are in the plan. Builds on ideas B, C and H below.

- [x] **One fixed order on the family page; remove the "By seniority / By age" switch.** (Tony, 27 Dec 2026) **Done 27 Dec 2026** with the thread lines (Concept 4) below; `plan-relations-slots-and-thread-lines.md`, RULES.md 5.5.
  The switch takes attention for little value. Use one order everywhere:
  - eldest generation at the top (a grandfather above his children);
  - within a generation, and under each parent, the eldest first;
  - people with no birthday or age at the bottom of their group.
  Remove the switch and its "By age" view. Check the Children row and "Not linked yet" still read well, and update RULES.md and the tests.

- [x] **Man and woman icons in place of the first letter in avatars.** (Tony, 27 Dec 2026) **Built 27 Dec 2026** with backlog batch 1 (`plan-backlog-batch-1.md`; spec and audit in `planning-artifacts/backlog-batch-1-*.md`). Figures from Health Icons (CC0, credited in DESIGN.md "Avatar"), in the family ink on the family tint; no gender keeps the letter. Still to do: the release gate (an elder opens the right brother in a list of four).
  Today a person's avatar is a circle in a light family tint with their first letter. Tony wants a simple man or woman figure instead. His sample (a health app's patient list) shows a head-and-shoulders outline: blue for men, pink for women, with short hair on the woman. Make our own version that fits the Veedu design system, not a copy.
  - **Source:** start from Health Icons (healthicons.org), an open-source set made for health apps. Their person and gender icons are a good base. Check the licence before shipping and record it in `design/veedu/DESIGN.md`. Use SVG, one outline weight that matches our other icons, and draw it in a 48 or 72 circle.
  - **Colour:** keep our palette, with no new blue and pink. Options to compare: the figure in `ink` on today's family tint, or two quiet tints from our tokens. Colour must not be the only cue: the figure's shape and the screen-reader text ("Joy, man") carry it too.
  - **States:** unknown gender gets a neutral figure; "Name not added" placeholders get a faint dashed figure (today they use a muted letter); "In memory" keeps its tag; the add row keeps its plus.
  - **Photos come first.** Order: photo, then figure, then letter as a last fallback. The figure is what shows until someone adds a photo (see `photos-plan.md`).
  - **Trade-off to check:** the letter helps tell apart two rows with the same tint, for example Tony and Tina. Test lists of siblings with figures and see whether names alone are enough.
  - **Where:** `Avatar` in `app/src/beta/ui/kit.tsx` (person rows, person heading, pickers, search, dates), `DESIGN.md` avatar entry, screenshots and tests. Draw one wireframe sheet (rows, heading, placeholder, 200% text) for Tony before building.

- [ ] **Make relations as clear as a tree.** (UX ideas, 27 Dec 2026; full note in the private data repo, `design-notes/ux-ideas-adding-relations.md`)
  **Concepts 1 and 4 built 27 Dec 2026** (`plan-relations-slots-and-thread-lines.md`; RULES.md 5.5, 5.6). That also covers F (open parent places, "Add Joy's father") and part of D (the status line says "Their father's name isn't added yet."). Not built from the wireframes: add rows and "Show more" rows on the family page, and the form sentence ("Tony will be Joy's son"). Tony agreed the wireframe recommendation (`design/wireframes/relations/CONCEPTS.md`): Concept 1 (slots in place) on the person page, Concept 4 (thread lines) on the family page, which also replaces the sort switch. Concept 3 is the fallback; Concept 2 is dropped. Trim the empty-page add rows, and check the lines at 200% text on a phone. Ideas A–E below stay for later.
  Recommended first:
  - A. Split "Not linked yet" into named households ("X, Y and Z · not linked to the rest of the family yet").
  - B. One grey "Link X to the family" card on the family page: who is X closest to, then how they are related, with one-tap rows.
  - C. Ask "how are they related?" after every add from a family page, with a brother/sister row.
  - D and E as the wording: explain the unnamed parent ("Their father's name is not added yet."), and say the relation back ("So X is Tony's uncle").
  Second wave: F, open parent places on the profile ("Add Joy's father"). Later: H, suggestions from names and ages. Not now: a drawn mini map or a full tree view.
  Open questions for Tony are in the note.

- [x] **The family page's black "Add someone to this family" button.** After the profile redesign, it's the only page you read that still has a black button. Decide whether it becomes an add row too.

- [x] **"Not linked yet" label for a whole household.** The label and its hint were written for one person who married in. Covered by idea A above. **Built 27 Dec 2026** with backlog batch 1 (`plan-backlog-batch-1.md`; spec and audit in `planning-artifacts/backlog-batch-1-*.md`). Households of two or more get a label ("Jojy, Jaya and Kiran"), a full-width hairline between households, and the hint "Tap a person to link them."

## Fixes

- [x] **Removing a middle person splits the family page the wrong way** (batch 1 audit, 27 Dec 2026). Remove Joy and the bigger group stays on top, so Ouseph and Mariakutty, the family's eldest, show under "Not linked yet" on their own family's page. Fix in `generationsFor`: the top group is the one holding the eldest born-here line head (ties: most born-here people, then most people). **Fixed 27 Dec 2026** with batch 1: the top group is the one holding the eldest born-here line head (`generationsFor`, unit-tested). **Corrected after code review (C1):** comparing the head's age first let a lone unlinked elder take the top; the keys are now: holds a born-here line head, most born-here people, most people, eldest person.
- [x] **One tint per person on every screen** (batch 1 audit 1-m3; built-screens audit m5): **Built 27 Dec 2026** with avatar v2: a person's colour comes from man or woman only, so it is the same on every screen. Mariakutty is mint on the family page and slate on Joy's page (and on Dates). With figures this shows more. Brothers with identical avatars are a separate, accepted point: names do the work until photos.
- [ ] **Very long names at 200% text break mid-word** (batch 1 audit). Consider syllable-aware breaks for long Malayalam house names.
- [ ] **The person page facts line breaks inside a date at 200% text** (built-screens audit m6): "Birthday 26 / December 1990 ·" (`beta-28`). It was there before batch 1. Build the facts lines from phrases too, as the row lines are.

- [ ] **Search-first QA follow-ups (live QA, 27 Dec 2026).** All 14 key flows passed; these are smaller points to decide or polish:
  - Linking a brother or sister whose parents are only a few years older than the person is accepted with no word (Rosa 1955 gets parents born 1948 and 1950). No limits is the rule, but a soft warning on the status line may help. Decide with Tony.
  - The typed add row reads `New person: "Babu"`, which looks like a label. Try "Add Babu as a new person" (check it stays one line, RULES 6.7).
  - "Added as a man · can't be linked" is stiff when a man is typed as a sister. Plainer: "Joy is a man".
  - A person with no age and no links is not guessed as a child; typing finds them. Fine for now.

- [x] **Linking someone as a brother or sister can replace their real parents.** **Fixed 27 Dec 2026**, first step of the relations build: a placeholder gives way, two placeholders merge, different real parents are refused with a status line, and the server refuses it too (rule 9). When linking an existing person as a sibling, `linkRelative` in `app/src/beta/model/edits.ts` copies the first person's parents onto the second with no check. It should refuse, as other links do, when the second person already has a real father or mother. Must be fixed before idea B or C ships.
- [x] **Two Remove sheet sentences say the same thing.** **Built 27 Dec 2026** with backlog batch 1 (`plan-backlog-batch-1.md`; spec and audit in `planning-artifacts/backlog-batch-1-*.md`). One body: who stays, once each, and whether the family page splits (`removeSheetText`). "Joy's wife stays in the tree, but will no longer be linked to Joy" and "Mini stays in the Kokkad family, not linked" repeat each other.
- [x] **A couple both born in the same family shows no couple line** on that family's page, and no "X's wife" label. **Built 27 Dec 2026** with backlog batch 1 (`plan-backlog-batch-1.md`; spec and audit in `planning-artifacts/backlog-batch-1-*.md`). Case A (one has no parent on the page): that one sits under the other with the couple thread. Case B (both have parents): each keeps their line and adds "Annie's husband" as an extra line.

## Before production

See `_bmad-output/planning-artifacts/production-readiness.md`.

## Tech debt

- [ ] **Real family names in the public repo's git history.** (Owner, 29 Dec 2026: fine to leave for now; keep as debt.)
  - The current files are being cleaned of real names; those files move to the private repo. Older commits still hold them.
  - Erasing them means a history rewrite (e.g. `git filter-repo` with a name list kept only in the private repo) and a force-push to `main`. That needs the owner's explicit OK at the time.
  - Before doing it: tell anyone with a clone; check that open branches, Vercel deploys and links to old commits are fine; keep a private backup of the old history.
