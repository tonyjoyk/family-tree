# Privacy and sharing v3 (beta): stories

29 Dec 2026. Sofia (product owner), BMAD `bmad-agent-po`, headless. **Status: for the owner to review. Nothing is built.**
Source: [`sharing-v3-architecture.md`](sharing-v3-architecture.md) (called "the spec" below). Each story names its section. Written as one file, as asked; no ticket store was set up.

**Order and why.** Stories 1 to 4 change screens only and can go live one at a time. Story 5 is the only server change. Stories 6 to 8 use it. Stories 9 and 10 are the copy-in, the riskiest part, last so that everything they land on already exists. Each story is shippable alone: the app works after each one.

| # | Story | Size | Needs | Server |
|---|---|---|---|---|
| 1 | Share beside the family name | M | – | No |
| 2 | Opening a tree lands on its home family page | S | – | No |
| 3 | Home with "Related families" | S | 2 | No |
| 4 | The welcome page, once per tree per phone | M | 2 | No |
| 5 | A tree has a starter: name shown, number kept safe | M | – | Yes |
| 6 | Start the tree on one screen | M | 5 | No |
| 7 | Find your family: this phone first, then all of Veedu | M | 5 | No |
| 8 | Type the code, or ask the starter for the link | S | 7 | No |
| 9 | Start the Gomez family tree with its people copied in | L | 6, 7 | No |
| 10 | The copied people's photos | M | 9 | Maybe (spec 7) |
| 11 | Every new tree must have a starter | XS | 6 live for one release | Setting only |

Sizes: XS under an hour, S half a day, M a day, L two days, for the build tier, tests and screenshots included.

**For every story.** Copy is checked against `design/veedu/UX-COPY.md` before the build. Screenshots use the sample families (Parambil, Gomez, Thomas; Elsa, Jacob, Ben, Tom) from an e2e fixture, at 375 px, 320 px and 200% text, saved under `e2e/artifacts/`. The wrap and accessibility e2e checks cover every new screen. vitest and the type check pass. Tests run on the local server only.

---

## 1. Share beside the family name

Spec 3.1. Screen only. Tom opens the Parambil family page, taps a quiet "Share" beside the name and sends the tree on WhatsApp.

**Done when**
- Every family page shows "Share" (icon and word, teal, 48 px target) to the right of the family name. It shares the whole tree. (Owner update, 29 Dec 2026: which family is home depends on who is looking and is an open question, so story 1 has no home-family logic.)
- It opens a sheet: "Share the Parambil tree", "Family code 48213", black "Send on WhatsApp", outlined "Copy the link". A tree with no code shows no code line.
- Home's top-bar Share opens the same sheet. `/t/<key>/share` stays as it is today ("Share the family tree"); `?new=1` keeps "Your family tree is ready" until story 6.
- The WhatsApp message is the three lines of spec 3.1 with a blank line between, the site read from the page's address; until story 7, line 2 says "tap Join a family tree" (spec 3.1, fix round). Under the code, the sheet keeps "Anyone with the link or the code can see and change this tree."
- A long family name wraps and is never cut. At 150% text and up (and under 280 wide), Share sits on its own line.
- `RULES.md` 1.1 (Share row) and `DESIGN.md` say the same.

**Tests.** vitest: `shareMessage` with and without a code, and with another site address. e2e `29-share-sheet`: open the sheet from the family page and from Home; the WhatsApp link holds the message; "Copy the link" copies; Share on another family's page shares the whole tree; `/t/<key>/share` unchanged; one black button in the sheet.
**Screenshots.** Family page with Share; the sheet; the family page with a long family name at 320 px and at 200%.

## 2. Opening a tree lands on its home family page

Spec 3.2. Screen only. "Open the tree" shows the family's people at once; Home is one tap back.

**Done when**
- Opening `/t/<key>` fresh (a link, the Start page's tree list, "Open the tree" after a code) shows the home family page. Home is not painted first.
- The back arrow and the browser's Back go to Home. From Home, neither Back nor a reload bounces to the family page again.
- People who use Veedu today get the same: each new visit lands on their home family page (owner decision D6).
- The Families tab shows Home.
- The home family is the one named like the tree, else the first family. A tree with no family stays on Home.
- A deep link to a person or family page opens that page.
- An empty home family shows its black "Add the first person", as today.

**Tests.** vitest: `entryStep` (every row of its table) and `homeFamily` (named like the tree; renamed; removed; none). e2e `30-open-lands-on-family`: a fresh open lands on the family page; Back reaches Home and stays; reload on Home stays on Home; a new tab lands on the family page; reload on the family page; the Families tab; a deep link.
**Screenshots.** The family page as the first screen; Home after Back.

## 3. Home with "Related families"

Spec 3.3. Screen only. Home shows the home family large and tucks the others behind one row.

**Done when**
- Home shows the home family's card, then one quiet row "Related families" with the names on its second line ("Gomez and Thomas"; "Gomez, Thomas and 2 others").
- A tree with one family shows no row.
- The row opens "Related families": the line "Added to this tree by Parambil family members." and one card per family with "6 people in this tree".
- The beta notice, search, "Add a family", "No family yet" (when it has people) and "Other family trees" stay on Home.
- No black button on either page. The row's two lines each fit one line at 375 px.

**Tests.** vitest: the second line for 1, 2, 3 and 5 other families; no row for none. e2e `31-related-families`: the row, the page, a card opens its family page, Back returns; adding a family makes the row appear.
**Screenshots.** Home with the row; Related families; Home with one family only.

## 4. The welcome page, once per tree per phone

Spec 3.4. Screen only. Elsa opens Tom's link for the first time and sees what it is before she is in it.

**Done when**
- A tree opened for the first time on a phone shows: "Parambil family tree", "11 people", black "Open the Parambil tree", quiet row "Find the family you were born in". With a starter, "Started by …" shows too.
- "Open the Parambil tree" lands on the home family page (story 2). The quiet row opens `/join?from=<key>`.
- After either tap, the page does not show again for that tree on that phone.
- **People who already use a tree never see it:** a tree already in "Your family trees" when the page loads skips the welcome. So does a tree just started or joined by code.
- A deep link to a person or family page shows no welcome.

**Tests.** vitest: `entryStep` with `inMyTrees` and `welcomed`; `noteMyTree` reports a tree new to the phone once only. e2e `32-welcome`: first open shows it; second open does not; a phone with the tree in its list never sees it; the quiet row opens Find.
**Screenshots.** Welcome for Parambil; welcome for Gomez with "Started by Jacob Gomez"; both at 200%.

## 5. A tree has a starter: name shown, number kept safe

Spec 1.1, 1.2, 1.3, 2.1, 2.2. Server only; no screen changes.

**Done when**
- `POST /api/trees` takes `starter: {name, phone}` with a code. A bad name answers `400 bad-starter-name`; a bad number `400 bad-phone`; both before any storage call and before the address is counted.
- The tree file and the snapshot have `startedBy`. The snapshot has `findId`.
- The number is written only to the keeper file, encrypted and bound to its tree, with `phoneConfirmed: false`. If that write fails, the tree is taken back and the answer is `503`.
- A starter with no code answers `400 bad-request`. `copyIn: true` is counted in the log and changes nothing else.
- **The number is in no answer and no log line.** The name is in no log line.
- `GET /api/find` results carry `startedBy`. Entries written before still parse. A rename keeps the starter. A delete removes the keeper file.
- A create with a code and no starter still works (until story 11) and is counted in the log.
- The mock server follows the same rules.
- **For the UI story that shows the starter:** the phone must keep `startedBy` and `findId`. Today `snapshotFromWire` (`app/src/remote/api.ts:37-49`) and the find results mapper (`api.ts:150`) drop both. Update both mappers, with mock server parity tests.

**Tests.** vitest in `api/__tests__/starter.test.ts`: seal and open; a wrong key cannot open; one tree's keeper file does not open as another's; number forms ("+91 98765 43210", "9876543210", too short, too long, letters); name forms (digits, a link, 61 characters, another script, "K. J. Thomas"); create writes 5 files; take-back; the whole answer and every log line searched for the number; find with `startedBy`; both entry shapes; rename; delete. `fuzzyFind.test.ts`: `startedBy` passes through all three match kinds. e2e `10-api`: one create with a starter, read back.
**Screenshots.** None.

## 6. Start the tree on one screen

Spec 3.6 (without the copy-in). Elsa types her full name, her mobile number and a family code, and lands on her new family page.

**Done when**
- One screen, "Start the Gomez family tree": "Your full name" with "So your family knows who started it."; "Your mobile number" with "So Veedu can reach you about this tree. It isn't shown to anyone."; "Family code" with "5 numbers your family will remember."; black "Start the tree".
- Each field shows its own message when wrong ("Type your full name.", "Use letters only in your name.", "Check your mobile number.", today's two for the code); the first wrong field is brought into view. Nothing is sent until all three pass.
- The phone notes that it started the tree (`veedu/started`, the key only).
- After "Start the tree" she is on the new family page with the status line "The Gomez family tree is ready." and "6 people · Started by Elsa Gomez" style line under the name (count, then starter).
- The number is not in the address, not kept on the phone, and cleared from memory after the answer.
- The server's refusals (tree cap, too many today, switched off) show today's words.
- "Step 1 of 2", "Choose a code" and the "Your family tree is ready" page are gone. `RULES.md` 1.1 Start rows are updated.

**Tests.** vitest: field messages; the create body. e2e `33-start-one-screen`: start a tree; land on the family page with the status line and "Started by"; storage and the address searched for the number; each field's error; Share works from the new page.
**Screenshots.** The start screen empty, filled, and with errors; the new family page with the status line; the start screen at 320 px and 200% with the keyboard open.

## 7. Find your family: this phone first, then all of Veedu

Spec 3.5. One screen that ends in the tree, or in "No Gomez family tree yet."

**Done when**
- Title "Find your family", hint "Type your family name, like Gomez." No headings in the results.
- From the first letter, with no request: trees on this phone (a tap opens the tree) and families inside the `from` tree (a tap fills in the name and searches).
- From 4 letters, or a shorter name submitted: the server search with `fuzzy=1`. A tree already on this phone is not listed twice.
- A found tree is a card: "Gomez family", "Started by Jacob Gomez" (or the month, for a tree with no starter whose name is shared). Under the cards: quiet row "Start a new Gomez family tree · If this is not your family".
- Nothing found: "No Gomez family tree yet." and black "Start the Gomez family tree", which opens story 6 with the name filled in.
- The Start page follows owner decision D1 (default: one black button, "Find your family").
- "Too many searches" and offline show today's words. `RULES.md` 1.1 (Start and Join rows) is updated.

**Tests.** vitest: the search steps (1 letter local only; 4 letters fetch; local rows first; the same `findId` dropped; a short name submitted). e2e `34-find-your-family`: no request under 4 letters (requests counted); "Gome" finds Gomez; "Gomes" finds Gomez as a close spelling; found shows the card and the quiet row; not found shows the black button; a tree on this phone opens without a code.
**Screenshots.** Empty; one letter with this phone's rows; found; not found; found with two Gomez trees.

## 8. Type the code, or ask the starter for the link

Spec 3.7. Elsa has no code, so Veedu writes her message to Jacob and she sends it from her own WhatsApp.

**Done when**
- Code screen: "Gomez family tree · Started by Jacob Gomez" above "Type the family code"; "No code? Ask Jacob for the link" under the field; black "Open the tree".
- A wrong code: "That code doesn't match. Check the numbers or ask your family."
- Ask screen: "Ask Jacob Gomez for the link"; "Jacob Gomez started this tree. Send him a message on WhatsApp."; black "Ask on WhatsApp"; quiet "I have the code", which goes back.
- "Ask on WhatsApp" opens WhatsApp with "Hi Jacob, please send me the Gomez family tree link on Veedu." and **no number**.
- A tree with no starter uses the fallback words of spec 3.7.
- A right code lands on the family page (story 2) with no welcome page.

**Tests.** vitest: the ask message; the first name ("Jacob Gomez", "K. J. Thomas", one word); the fallback. e2e `35-ask-for-the-link`: the code screen's lines; the ask screen; the WhatsApp address holds the message and no digits; "I have the code"; a wrong code's words; a tree with no starter.
**Screenshots.** Code screen; wrong code; ask screen; ask screen for a tree with no starter; ask screen with a long name at 320 px.

## 9. Start the Gomez family tree with its people copied in

Spec 2.3, 3.6. The Gomez people Tom added in the Parambil tree are in Elsa's new tree when she lands. Nothing leaves the Parambil tree.

**Done when**
- When she came from a family's row in Find, or the source tree has a family of exactly this name, the start screen says who comes: "Peter, Rosa and 7 others are already in the Parambil tree. They'll be in your new tree too." With one or two people it names them and counts nobody.
- After "Start the tree" the new family page shows the copied people with their details and how they are related.
- **Who:** everyone on the source family page, the people in its Children rows, and "Name not added" parents of anyone copied, whatever is folded on screen. A link to someone outside is dropped.
- A family whose name is only a close spelling is not copied.
- **Everything** is copied except `updatedAt` and the photo (story 10). Each copy has a new id and `copiedFrom`.
- A husband's or wife's own family is added by name, so he reads "Elsa's husband · Parambil family".
- **The Parambil tree is not changed:** its version is the same before and after.
- **Running it again adds nobody,** with the job record or without it.
- If the save fails, or the server refuses some of the people, she still lands, with "Couldn't bring everyone over yet. Veedu will try again.", and the copy finishes when the tree is next opened.
- A family of more than 200 edits is copied in two passes and ends the same.

**Tests.** vitest `copyIn.test.ts`: the set for the sample family (9 of 11); links remapped and dropped; families mapped; extra fields kept; `copiedFrom` set; no source key, code or photo in any edit; a second plan against the result is empty; a second plan with the job record lost is empty; a save with a refused edit leaves the job open; a close spelling plans nothing; 250 people split and complete; a copy deleted in the new tree is not added again while the job is open. e2e `36-copy-in`: J2-B end to end with the sample trees; the Parambil tree's version unchanged; reload mid-copy and finish; counts on both family pages.
**Screenshots.** The start screen with the line; the new Gomez family page; Joseph's page in the Gomez tree; the Parambil tree's Gomez page, unchanged.

## 10. The copied people's photos

Spec 2.3 (photos), 7 (first risk). Photos arrive after she has landed.

**Done when**
- Each copied person who had a photo has it in the new tree, as files in the new tree's own folder. No address in the new tree points into the Parambil tree's folder.
- She lands first; photos fill in behind through the photo queue, and survive a reload.
- Running it again uploads nothing twice.
- Past 200 photos the rest are left out and the people stay. A photo still waiting to upload in the Parambil tree is skipped.
- **First task:** check that the phone can read a photo file from the storage address. If it cannot, build the fallback in spec 7 instead and say so in the handover.

**Tests.** vitest: photo jobs made from the plan; a photo already set is skipped; the limit. e2e `37-copy-in-photos` (local, in the photo suite): two people with photos copied; both files under the new folder; a second run makes no upload; deleting the photo in one tree leaves the other.
**Screenshots.** The new family page while photos load and after.

## 11. Every new tree must have a starter

Spec 2.1. A setting, after story 6 has been live for one release.

**Done when**
- The log shows no create with a code and no starter for a week.
- `REQUIRE_STARTER=1` is set; such a create answers `400 starter-needed`, and the phone says "Veedu has changed. Close this page and open it again."
- The e2e helpers pass a starter.

**Tests.** vitest: the setting on and off. One live smoke run, after the budget check.
**Screenshots.** The message on the start screen.

---

## Not in these stories

See spec section 5. The OTP by SMS is in the backlog for after the beta; story 5 leaves it what it needs (the number and the "not yet confirmed" mark).

## Owner's decisions (29 Dec 2026)

| # | Decision |
|---|---|
| D1 | No link: one black button "Find your family"; "Start the <name> family tree" is offered at the end of a search that finds nothing |
| D2 | Home's other items stay, under the "Related families" row (default) |
| D3 | Trees made before have no starter and are **not asked in the app**. The owner fills starters in from the backend; for the owner's own tree, the owner's details, written once after story 5 ships (read the tree before and after; the owner approves the exact command first). Families inside a tree stay families inside that tree; they have no tree of their own yet |
| D4 | The number is kept as typed; no country guess (default) |
| D5 | Share beside the name on the home family's page only; Home keeps Share in its top bar (default) |
| D6 | Everyone lands on their home family page on every visit; Home is one tap back |
| D7 | The limit stays at 50 trees; storage is checked before each release, and the owner is told when there are more than 35 trees |

## Paused (owner, 29 Dec 2026): who is looking, and which families are theirs

A person who married in belongs to two families: the one they were born into and the one they married into. Each needs to see both, move between them freely, and add or change people in both. Two married-in people in the same tree each need a different pair. The owner asked for this to be thought through afresh, with options drawn, before anything that depends on "whose home family" or "which tree holds whom" is built.

| Story | State | Why |
|---|---|---|
| 1 Share beside the family name | **Continue**, with no home-family logic: Share sits beside the name on every family page | Sharing the tree doesn't depend on who is looking |
| 5 A tree has a starter (backend: starter name and encrypted number, kept outside the tree) | **Continue, backend only**; the "Started by" line on screen waits | Useful under every option |
| 2, 3, 4 Landing on the home family, Related families, welcome page | **Paused** | "Home family" depends on who is looking |
| 6, 7, 8, 9, 10, 11 Start a tree, find, ask, copy-in, photos, starter required | **Paused** | Depend on whether families live in one tree or in separate trees |
