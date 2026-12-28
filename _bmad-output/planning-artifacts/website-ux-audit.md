# Veedu website: UX and copy audit before publishing

28 Dec 2026. Audited: `website/index.html`, `styles.css`, `clips.js`, `COPY.md`, the nine screenshots in `website/review/`, the eight posters in `website/media/`. Checked against the backlog brief, `design/veedu/UX-COPY.md`, `brand/README.md` and playbook pp. 4-7, 15-23. The clips were judged from posters and the full-page captures, not watched frame by frame. Nothing was tested against the live site.

## Verdict

**Not ready to publish yet; close.** The page does what Tony asked: real app screens lead, headings name features, no slogans, the type is large, 200% text reflows with no sideways scroll, focus is visible, clips can be paused and stay still under reduced motion. Seven things must change first. Four are about the truth of what the page promises (M1 to M4), three about reading order and wording (M5 to M7). None needs a redesign.

## Must fix before publishing

**M1. "Open source" with no licence.** The repo has no LICENSE file, yet the page says "open source" and "you can copy it". Either add the licence (see Decisions 3) or change card 2 to: "Veedu's code is public on GitHub. It runs on Vercel and keeps trees in Supabase, and both have free plans." and drop "you can copy it and host your own Veedu".

**M2. The GitHub button lands on a README that contradicts the page.** `README.md` is titled "Kokkad family tree" (a real family's name; the page promises sample names only), gives the old address `veedu-family.vercel.app`, says "creating new trees is switched off there", and has no steps for running your own copy (the deploy command uses Tony's own Vercel scope; Supabase setup is missing). Fix the README in the same release: title "Veedu", address `veeduapp.vercel.app`, a short "Run your own Veedu" section (the env names are already in `hosting-decisions.md`).

**M3. Confirm new trees can be started on the live app.** The page says "Start a family tree in two steps" three times. Playbook p.23: "no sign-up promise while new-tree creation is disabled". The README says it is off; the code suggests it is on. Tony or the coordinator opens the live start screen once and looks (no test run). If it is off, card 1 and the FAQ answer become "join your family's tree with its name and code" only.

**M4. Who can see the tree comes after sharing, not before.** Playbook p.7: "Explain who can view and edit before sharing." Today the Share section (6) is followed by "Easy to read" (7) and only then the grey panel (8); the hero says "Nobody needs an account" with no consequence. Fix both:
- Hero lead: "Veedu keeps one family tree that your whole family can open and update on their phones. Nobody needs an account: anyone with the tree's link can see and change it."
- Move section 8 (the grey panel) to sit straight after section 6, and move "Easy to read at any age" after it.

**M5. Three clips open on the home page, not on the feature.** In the page captures, Search (390), Dates and Share all show the home page with its Beta notice under headings about something else; the posters show the right screen, then the clip jumps away from it. Re-cut `search`, `dates` and `share` so the first frame is the poster's screen (Search field, the Dates list, the Share page), or start one tap before it and hold the last frame for 2 seconds before looping. `share` is 4.7 s; make it at least 7 s so a slow reader can read the code.

**M6. "Link" means two things.** The page uses "link" for the tree's web link nine times, then for joining two people: "A new link can be undone." and "After you link two people, Undo appears at the top of the page." UX-COPY principle 4 also bars it. Change to:
- List item: "After a change, one line says what changed, with Undo beside it." (only if Undo shows for every change; otherwise "…says what changed.")
- FAQ: "Open the person and tap Edit to change their details. If you add the wrong person as a relative, tap Undo, which shows right after."

**M7. Section 4 explains itself with a stranger's name and a made-up term.** "Tap “Add a child of Paul” or any other Add line" (the reader has not met Paul; "Add line" is our word). Change to: "On a person's page, tap “Add a child”, “Add a brother or sister” or another Add row, then type the name. Veedu shows people already in the tree first, so nobody is added twice." Use the exact row labels the app shows.

## Fix soon after (not blocking)

1. **Hero second button.** "See the code on GitHub" means nothing to most readers and, at 390, pushes the first app screen below the fold. Replace it in the hero with a plain link under the black button: "Or run your own copy" to `#ways-title`. GitHub stays in card 2 and the footer.
2. **"Tested with text twice as big" is about us, not the reader.** Change section 7's sentence to: "Names and buttons are large. Veedu follows the text size set on your phone, up to twice as big." (True today: the app follows the phone's text size; the in-app control is hidden.)
3. **FAQ 1: "Share them only with family."** "Them" has no clear owner. "Share the link and the code only with family."
4. **Section 6:** "its 5-number family code" reads oddly. "Or tell your family its name and its family code (5 numbers), and they can find it in Veedu." The app says "5 numbers".
5. **Section 5:** the bracket splits the sentence. "Dates lists every birthday and ormma for the next 12 months, soonest first. An ormma is the yearly day a family remembers someone who has died."
6. **Missing from the brief: photos and the demo tree.** The clips show a camera on each avatar but the page never says photos exist. If photos are live, add to section 3: "You can add a photo of each person." Add a "See a sample tree" link in card 1 once the demo tree is loaded (backlog order item 5).
7. **Who runs it and where the tree is kept.** A page this honest about access should say one more true thing. New FAQ: "Who runs Veedu?" with one or two sentences Tony writes (one person, a beta, trees kept in Supabase). Tony's call on wording.
8. **200% text at 390:** the h1 runs to one or two words a line and fills more than a screen (`text200-390.png`). Lower the h1 floor from `2.25rem` to `1.875rem`. The top-bar link wraps to two lines; add `white-space: nowrap` to `.toplink` and let the gap shrink.
9. **Pause button sits on the phone.** At 390 and in the pair at 1280 the round button covers the phone's corner and the Dates tab. Move it to the stage's corner clear of the phone (below the phone on narrow screens).
10. **Large-text picture:** the last row is cut mid-row (Varghese's avatar under his name). Crop or scroll the capture so it ends on a whole row; this picture is the proof of the claim beside it.
11. **Overline** repeats the logo 60 px above it. "A free family tree app" alone is enough.
12. **Add `og:url` and a canonical link** once the address is chosen (Decisions 4).

## What is right and should not change

- H1 and lead are Tony's own sentence, split well. Headings are verbs plus the feature. No slogan anywhere; the playbook's own "Every family has a story" sample (pp. 22-23) is correctly not used.
- One illustration, small, in "Two ways" (p.17: one small supporting moment). Black buttons, blue links, Hanken Grotesk, white first.
- Text before clip on phones; 19 px body, 48 px targets, rem sizing, contrast noted and above AA; posters and browser controls without JavaScript.
- Sample names only (Parambil, Gomez). The link preview uses the generic card (p.21).
- The trust wording itself is accurate and plain; only its position changes (M4).

## Tony's open decisions, with a recommendation each

1. **Wedding anniversaries: leave them off the page.** The app has no wedding date; playbook p.18 bars advertising features that are not there. When they are built, add "and wedding anniversaries" to section 5 in the same deploy and re-record `dates`.
2. **"Free": keep "Nothing. Veedu is free while it is in beta."** It is true and promises nothing about later; hosting is on two free plans with real limits, so do not promise "always free". "Free" in the overline and in "Use the free app" agrees with it. Only switch to a flat "Veedu is free." if Tony means to keep it so.
3. **Licence: add MIT before publishing** (M1). It is the simplest and matches "copy it and host your own". Add one line to the README that the Veedu name and logo are not covered (trademark screening is still open, `brand/README.md`). If Tony wants more time to choose, publish with the M1 fallback wording.
4. **Where it lives: the same Vercel project, at `/about`.** The home address must stay the app: the WhatsApp message tells families "open veeduapp.vercel.app, tap Join a family tree", and shared links live there. Add a quiet "How Veedu works" link on the app's start screen. One deploy, one address to remember, no second project to keep alive.
5. **50-tree limit: do not print the number; say there is a limit.** Add to the FAQ answer "Can I start my own tree?": "Veedu is in beta and has room for a small number of family trees. If it is full, Veedu says so before you choose a code." (The app already checks at step 1.) Watch `blob-budget.js`; at 80% full, decide whether to raise the limit or change card 1.

## Order of work

M1 and M2 (licence and README) → M3 (one look at live) → M4, M6, M7 and items 1 to 5 (copy and order, one pass in `index.html` and `COPY.md`) → M5 (re-cut three clips) → new screenshots → publish. Items 6 to 12 can follow.
