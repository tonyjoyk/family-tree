# Privacy and sharing v3 (beta): architecture

29 Dec 2026. Winston (architect), BMAD `bmad-agent-architect`, headless. **Status: for the owner to review. Nothing is built.**
Decided inputs: the round 3 UX audit (final map of 24 screens, owner's decisions 1 to 11, "Owner's answers before the build"), kept in the private repo. Design rules: `design/veedu/RULES.md`, `DESIGN.md`, `UX-COPY.md`. Round-table: [`sharing-v3-party-round.md`](sharing-v3-party-round.md). Stories: [`sharing-v3-stories.md`](sharing-v3-stories.md). Review: [`sharing-v3-spec-review.md`](sharing-v3-spec-review.md).
Sample names: Parambil (the tree Elsa is sent), Gomez (the family she was born in), Elsa, Jacob, Ben, Tom.

**In one paragraph.** A tree gets a starter: a full name that is shown ("Started by Jacob Gomez") and a mobile number that is never shown. The name lives in the tree file and in the tree's search entry. The number lives encrypted in a file of its own. Starting a tree from a family inside another tree copies its people in from the phone, through the edit and photo calls that exist today. Everything else is on the phone: where a tree opens, the welcome page, Home, search, Share and the ask screen. **No new endpoint, no new service, no account.**

## 0. What exists today (read from the code)

- **Create:** `POST /api/trees {name, familyName, code?}` writes `trees/<key>/tree.json`, a count mark, and with a code a search entry and a search-id file (`api/_lib/service.ts`). 3 creates a day per address; 50 trees.
- **Open:** `GET /api/trees/:key` returns the snapshot: tree, families, people, `findable`, `code`. The key in the link is the only gate.
- **Search and join:** `GET /api/find?q=&fuzzy=1` answers from one folder listing, with close spellings; `POST /api/join {id, code}` returns the key. The phone searches from 4 letters (`JoinTreeScreen.tsx`), without `fuzzy=1` today.
- **Storage:** one Supabase bucket, **public by path**. Every folder name comes from `TREE_KEY_SECRET`. Tree files are versioned and cached.
- **Phone:** `/t/<key>` is Home (all families as cards). Share is a page, `/t/<key>/share`. "Your family trees" (`veedu/myTrees`) and the last tree are kept on the phone.

## 1. Data

### 1.1 The starter's number: a keeper file, encrypted, outside the tree

| | |
|---|---|
| Path | `keepers/<32 chars of HMAC(secret, "keeper:<key>")>.json`. Create-only at create; the admin route (below) rewrites it. Always written with no cache lifetime (`cacheMaxAge: 0`), so a correction or a delete leaves no older sealed copy readable |
| Body | `{v: 1, iv, data}`: AES-256-GCM of `{fullName, phone, phoneConfirmed: false, createdAt}`, a fresh random `iv` each time, with the tree key as the extra checked data, so one tree's file cannot be put in place of another's |
| Key | 32 bytes of HMAC-SHA256(`TREE_KEY_SECRET`, `"keeper-key-v1"`), `node:crypto` only |
| Written | In `createTree`, with the count mark, before the answer. If it fails, the tree is taken back, as for the other marks; the take-back deletes the keeper on its own first, so it is never left with no tree. Also by the admin route `POST /api/trees/:key/starter`, which always rewrites it (never compares against a read, which could be a cached copy) |
| Read | By nothing in the beta. The later OTP reads it. `deleteTree` deletes it |
| The mark | `phoneConfirmed: false` is the "number not yet confirmed" mark. A tree with a starter and no confirmation is unconfirmed; the tree file needs no flag now |

- **Why encrypted:** the bucket is public by path. A secret folder name hides the file; encryption means a leaked listing or storage key still shows no numbers.
- **Why not a private bucket:** it needs a second bucket and a new setting on the live project. Noted as a later hardening step.
- **The number as stored:** spaces, dashes and brackets dropped; a leading `00` written as `+`; one leading `+` kept (never `+0`); 8 to 15 digits. No country is guessed (owner decision D4).
- New file: `api/_lib/keeper.ts` (path, seal, open, phone and name checks). Pure functions, so the browser mock server uses the same checks.

### 1.2 The starter's name: shown, so it travels with the tree

- `TreeDoc.startedBy?: string` beside `code` and `findId`. `Snapshot.startedBy?` carries it to people who hold the key.
- **Search shows it to anyone who types 4 letters** (owner's decision 5: the found card says "Started by Jacob Gomez"). It rides in the search entry's file name as a last part: `<name>.<YYYYMM>.<findId>.<base64url startedBy>`. Old three-part entries still parse. If the server is rolled back, old code does not match four-part names, so new trees drop out of search until it rolls forward; nothing wrong is shown.
- **Name rule:** trimmed, spaces collapsed, 2 to 60 characters, letters and marks of any script plus space, dot, hyphen and apostrophe, with at least 2 letters. **No digits**, so the field cannot carry a number. **A dot between two letters only for initials** ("C. T. Mary", "C.T. Mary"; not "scamsite.com", "bit.ly"), so it cannot carry a link. At most 4 combining marks in a row. ZWNJ and ZWJ only straight after a letter or mark (Malayalam chillus and conjunct breaks: `അവന്‍`, `ശ്രീ‌കുമാർ`).
- **Changing it:** there is no edit op in the app. The owner can set or correct a tree's starter with the admin route `POST /api/trees/:key/starter {starter: {name, phone}}` and the tree's admin token (owner decision D3). It works on any tree, **with a code or without one** (trees made before codes); create still needs a code with a starter. It rewrites the keeper file, sets `startedBy` (people and families untouched), and rewrites the search entry when the tree is findable. The same starter again changes only the keeper file.
- A rename removes every search entry with the tree's search id, not only the one it expects, so a half-failed update never shows a tree twice.

### 1.3 What the snapshot gains

`startedBy?` and `findId?` (the opaque search id, already in the tree file). `findId` lets the phone drop a server result that is a tree already on this phone. **Never in any answer: the number, the keeper path, `phoneConfirmed`.**

## 2. API changes

### 2.1 `POST /api/trees` takes the starter

Body: `{name, familyName, code, starter: {name, phone}}`.

- Checked before the address is counted and before any storage call. `400 bad-starter-name` | `400 bad-phone`.
- `starter` goes with `code`. A starter with no code is `400 bad-request`. A call with neither is as today (the test helpers use it).
- Optional `copyIn: true` says the phone will copy people in. It is only counted in the log (`{starter: true, copyIn: true}`), so the owner can see whether the copy is used.
- **Old phones:** a page loaded before the release sends no `starter`. For one release the server takes that and makes a tree with no starter. Then `REQUIRE_STARTER=1` turns it into `400 starter-needed` ("Veedu has changed. Close this page and open it again.").
- The answer is as today. Its snapshot has `startedBy`. The number is not echoed.
- `renameTree` rewrites the search entry with the starter kept. `setTreeCode` and `deleteTree` find entries by `findId` through the new parser.

### 2.2 `GET /api/find`: `startedBy` on each result

`FoundTree.startedBy?`. `started` (the month) is still sent only when two results share a name. Limits, fuzzy rules and the counts-only log do not change. The mock server (`src/remote/mockServer.ts`) follows.

### 2.3 Copy-in for "Start the Gomez family tree": no new call

The phone holds both trees, so it does the copy: `POST /api/trees` for the new tree, then `POST /api/trees/<new key>/edits`, then `POST /api/trees/<new key>/photos`. The Parambil tree gets no call at all: **copy, never move.**

- **Which family:** the phone carries the source family's id from the row she tapped in Find. If she typed the name instead, the family in the source tree whose name is the same under `normaliseName`. A close spelling is not enough: nothing is copied, and she adds people by hand.
- **Who is copied,** worked out from the data, not from what is folded on screen: everyone on the Gomez family page of the Parambil tree (`pagePeople(...).ids`: people born in the family and those married in); the sons and daughters of people born in the family who belong to another family (the names in the page's Children rows); and any "Name not added" father or mother of someone copied. In the drawn example: 6 on the page and 3 children, 9 people.
- **What is copied (owner's answer: everything):** every field of the person, extra fields included, and the photo. Not copied: `updatedAt` and `photo` (the server sets both). The server keeps 20 extra fields a person; the two markers below come first and any surplus is left out.
- **Ids:** each copy gets a new id and `copiedFrom: <source person id>`. When the source tree is findable, also `copiedFromTree: <source findId>`: which tree a copy came from cannot be worked out later, and a search id opens nothing without the code. Never the source key, code or a photo link.
- **Links:** father, mother, extra fathers and mothers, husbands and wives are remapped. A link to someone outside the set is dropped.
- **Families:** the source Gomez family maps to the new tree's first family. Any other family in a copied person's `familyId` or `joinedFamilyId` (her husband's Parambil family) is added with `putFamily` under a new id, so he reads "Elsa's husband · Parambil family".
- **One save when it fits:** `putFamily` and `putPerson` edits in one request of up to 200 edits: one write, with links between the new people checked at the end of the save. More than 200: first everyone without links, then the links (`putPerson` patches and `linkParent`), each in requests of 200.
- **The server may refuse single edits** and still save the rest; it lists them in `rejected`. The job is done only when a save comes back with none. A refused person stays in the job and is tried once more; after that the job ends and the count is logged on the phone's console, never the names.
- **Photos:** for each copied person with a photo, the phone downloads the two files from the source tree's `photoBase` and uploads them with the same photo id, hash and width. They go through the existing photo queue, after she has landed on her family page. Each costs 3 saves, counted on the new tree only. A photo still waiting to upload in the source tree, or one whose file is gone, is skipped.
- **Running it again makes no doubles.** A job record on the phone, `veedu/copyIn/<new key>`, holds the source key, family id, id map and what is done. A second run reads the new tree first: a source person already there (matched by `copiedFrom`) keeps that id and is not added again; a photo already set (same photo id) is skipped by the server's own retry rule. With the job record lost, `copiedFrom` alone is enough.
- **Limits met on the way:** 200 photos a month and 200 per tree. Photos past the limit are left out; the people stay.
- No `counts` are reported for a copy-in: the monthly counts stay about people added by hand.

## 3. Client

### 3.1 Share beside the family name (story 1)

- On **the home family's page only** (3.2): "Share" with its icon, teal, to the right of the family name, 48 px target. A related family's page has none, because Share sends the whole tree.
- It opens a **sheet**: "Share the Parambil tree", "Family code 48213", black "Send on WhatsApp", outlined "Copy the link". Home's top-bar Share opens the same sheet. `/t/<key>/share` redirects to the home family page with the sheet open (to Home, in a tree with no home family).
- When the name and Share do not fit on one line, the name wraps and is never cut (RULES 6.6). At 150% text and up, Share moves to its own line under the count.
- The message, from `shareMessage()`: "This is our Parambil family tree on Veedu. Open it and add the people you know: <link>" / "If the link doesn't open: go to <site>, find Parambil and type the code 48213." / "Please share it only with family." The site is read from the page's address, never written into the code. A tree with no code has no second line.
- **Owner update (29 Dec 2026), as built:** which family is home depends on who is looking and is an open question. So Share shows beside the name on **every** family page and shares the whole tree, and `/t/<key>/share` stays as it is today (no redirect). Story 1 has no home-family logic. **Fix round:** the message's second line names today's Start page until story 7 ships: "If the link doesn't open, go to <site>, tap Join a family tree, find Parambil and type the code 48213." (the shorter "find Parambil" line arrives with story 7); the three lines have a blank line between them; the sheet keeps the quiet line "Anyone with the link or the code can see and change this tree."

### 3.2 Opening a tree lands on the home family page (story 2)

- **Home family:** the family whose name is the tree's name (compared with `normaliseName`), else the first family. None: stay on Home.
- **The address does not change.** `/t/<key>` stays Home, so every link already sent works. One pure function decides what `/t/<key>` shows: `entryStep({inMyTrees, welcomed, enteredThisVisit, homeFamilyId})` returns `welcome`, `family` or `home`.
- `family`: Home pushes the family page, so the back arrow and the browser's Back both reach Home. Nothing of Home is painted first.
- `enteredThisVisit` is kept per tree in `sessionStorage`, so a reload on Home stays on Home and a new tab starts fresh. "Open the tree" buttons (welcome, code, Your family trees, a new tree) clear it, so each of them lands on the family page. The Families tab and Back show Home.
- **This changes every visit for people who use Veedu today:** opening the app lands on their home family page, not Home (owner decision D6).
- A deep link to a person or family page opens that page, as today.

### 3.3 Home with Related families (story 3)

- The home family as one large card. Under it, when the tree has other families, one quiet row: "Related families" with their names on the second line ("Gomez and Thomas"; "Gomez, Thomas and 2 others").
- The row opens a page: title "Related families", line "Added to this tree by Parambil family members.", one card per family with "6 people in this tree".
- **Kept on Home (owner decision D2):** the beta notice, search, outlined "Add a family", the "No family yet" card when it has people, "Other family trees".

### 3.4 The welcome page, once per tree per phone (story 4)

- Shown at `/t/<key>` when the tree is new to this phone and not in `veedu/welcomed`. "New to this phone" comes from the one place that knows: `noteMyTree` already looks for the tree's old row, so it reports whether there was one, and `useTree` keeps that answer for the visit. No second read of storage, so no race with the note itself. People who already use a tree never see the page. Whoever starts a tree or joins by code is noted before the tree opens and does not see it.
- "Parambil family tree", "11 people" (the home family's count), "Started by …" when the tree has a starter. Black "Open the Parambil tree". Quiet row "Find the family you were born in", which opens Find with `from=<key>`.
- Either tap adds the key to `veedu/welcomed`. Closing the page without a tap shows it again next time.

### 3.5 Find your family (story 7)

- One screen at `/join`, hint "Type your family name, like Gomez." No headings.
- **From the first letter, this phone only, no request:** trees in `veedu/myTrees` whose name starts with what is typed (a tap opens the tree), and families inside the source tree (a tap fills in the full name, searches, and carries the family's id for the copy). The source tree is the `from` tree, else the last tree opened, read from the copy kept on the phone.
- **From 4 letters (or a shorter name submitted):** `GET /api/find?q=&fuzzy=1`, as live. Results that are trees on this phone (same `findId`, which the phone notes with each tree from now on) are dropped; the phone's own rows stay first. A tree not opened since the release has no `findId` noted and may show twice; its card asks for the code and opens the same tree.
- Found: a card, "Gomez family", "Started by Jacob Gomez". Under the cards a quiet row, "Start a new Gomez family tree · If this is not your family". Nothing found: "No Gomez family tree yet." and black "Start the Gomez family tree".
- **People with no link (owner decision D1):** the Start page's doors both lead here, so nobody starts a tree without seeing the ones that exist.

### 3.6 Start the tree (story 6) and copy-in (stories 9 and 10)

- One screen: "Your full name", "Your mobile number", "Family code", black "Start the tree". The two-step start goes. The number field: `type="tel"`, `autocomplete="tel"`; the number is never put in an address, in storage on the phone or in a log.
- Messages by the fields: "Type your full name.", "Use letters only in your name.", "Check your mobile number.", and today's two for the code.
- The phone notes that it started this tree (`veedu/started`, keys only), so the later OTP knows where to ask.
- When there is a source family (2.3), the line above the fields says who comes: "Peter, Rosa and 7 others are already in the Parambil tree. They'll be in your new tree too." and "Start the tree" runs 2.3.
- After create: the new tree is noted, the people are saved, and she lands on the new family page with the status line "The Gomez family tree is ready." Photos fill in behind.
- If the people could not be saved: she still lands, with "Couldn't bring everyone over yet. Veedu will try again." The job runs again when the tree is next opened.

### 3.7 Type the code, and "Ask Jacob Gomez for the link" (story 8)

- Code screen: "Gomez family tree · Started by Jacob Gomez" above "Type the family code"; under the field, "No code? Ask Jacob for the link". A wrong code: "That code doesn't match. Check the numbers or ask your family."
- Ask screen: title "Ask Jacob Gomez for the link", line "Jacob Gomez started this tree. Send him a message on WhatsApp.", black "Ask on WhatsApp", quiet "I have the code".
- The button opens `https://wa.me/?text=…` with "Hi Jacob, please send me the Gomez family tree link on Veedu." **No number is in the link:** she picks Jacob in her own WhatsApp. "Jacob" is the first word of the name with 2 letters or more, else the whole name.
- **A tree with no starter** (every tree made before): "No code? Ask your family for the link"; title "Ask your family for the link"; line "Send someone in the family a message on WhatsApp."; message "Hi, please send me the Gomez family tree link on Veedu." (owner decision D3).

## 4. Constraints

### 4.1 Privacy

- The number: only in the create request's body, over HTTPS, and in the keeper file, encrypted. Never in a snapshot, a search result, an address, an error message or a log. Logs say `{starter: true}`.
- The starter's name is public in search by the owner's decision. It is letters only, 60 characters at most.
- Search does not get wider: same limits per address (30 searches in 10 minutes), same 4-letter rule, same 5 results. Families inside trees are matched on the phone only and never reach the server's search.
- Create keeps its limits: 3 a day per address, 50 trees. Join keeps the per-address and per-tree pauses.
- A copy holds everything the source held, photos and birthdays included (owner's answer). People in the Gomez tree can see them. Nothing links the two trees except `copiedFrom` ids, which open nothing.
- Old phones never receive the number, because no answer carries it.

### 4.2 Backward compatibility

- Trees made before open unchanged: every new field is optional, and `parseDoc` is not changed. No starter means no "Started by" line and the fallback words in 3.7.
- Links already sent keep working (`/t/<key>`, `/t/<key>/share`, `/join`).
- Old pages ignore `startedBy` and `findId` in answers. Old search entries still parse.
- `design/veedu/RULES.md` 1.1 (Start, Share, Join rows) and `DESIGN.md` are updated in the story that changes each screen.

### 4.3 Free plan budget

| Action | Files written | Note |
|---|---|---|
| Start a tree | 5 (was 4): tree, count mark, search id, search entry, keeper | The keeper file is under 1 KB |
| Copy 9 people in | 1 save | Up to 200 edits a save |
| Copy a photo | 3 saves, about 75 KB | Kept twice: once per tree. Inside the 200 photos per tree the 1 GB plan was sized for |
| Search, welcome, Home, Share, ask | 0 | Phone-first search sends fewer requests than today |

No new service and no new setting except `REQUIRE_STARTER`. Tests run locally; a live run stays a smoke run after the budget check (`WAYS-OF-WORKING.md`).

### 4.4 Tests

- **vitest, API:** keeper seal and open; number and name checks; create with a starter (the files written, take-back when the keeper write fails, a keeper file moved to another tree does not open, no number in the answer or in any log line); find returns `startedBy`; entries of both shapes parse; rename keeps the starter; delete removes the keeper file.
- **vitest, phone:** `entryStep`; `homeFamily`; the Related families line; `shareMessage`; the copy plan (who, links dropped, families mapped, a second run adds nobody, a refused edit keeps the job open, the 200-edit split); phone-first search steps; the ask message and first name.
- **e2e (local server):** one file per journey, J1 to J4, with the sample families; wrap and accessibility checks at 375 px, 320 px and 200% text on every new screen.

## 5. What we are NOT building in the beta

- An OTP, SMS, Twilio, or any check of the number. Any message sent by Veedu. A WhatsApp business account.
- A request to join, an inbox, "Let Ben in".
- Accounts, an admin role, a second keeper, changing the starter's name or number **in the app** (the owner's admin route can, section 1.2).
- Moving people between trees, keeping two trees in step, or one profile shared by trees. A copy is a copy on the day it is made.
- Names-only copies, hidden details or locks. The line "Only Joseph's name is in this tree" is not built: the owner's answer replaced it.
- A copy-in into a tree that already exists.
- The personal "For Elsa" link from a person's page.
- A starter for trees made before (owner decision D3).
- Families inside trees in the server's search.

## 6. Decisions for the owner (defaults are what the stories assume)

| # | Question | Default |
|---|---|---|
| D1 | Someone arrives with no link. Does the Start page keep two doors? | Both lead to "Find your family". The Start page shows one black button, "Find your family"; a tree is started from "No … family tree yet." |
| D2 | Home: where do "Add a family", "Other family trees" and "No family yet" go? | They stay on Home, under the "Related families" row |
| D3 | Trees made before have no starter, the owner's included | No "Started by" line; "Ask your family for the link". No backfill in the beta |
| D4 | The number: guess +91 for 10 digits? | No. Kept as typed; the later OTP asks for the country if it is missing |
| D5 | Share on which family pages? | The home family's page only; Home keeps Share in its top bar |
| D6 | People who use Veedu today will land on their home family page each visit, not Home | Yes, the same for everyone |
| D7 | Each married-in person can now start a tree, and copied photos are stored twice. Raise the 50-tree limit? | Stay at 50. Watch the "tree cap reached" log line and check storage before raising it |

## 7. Risks

- **Reading photo files from the phone.** The copy downloads photo files from the storage address, which is another origin. If the browser refuses (CORS), story 10 falls back to one small server call that copies the two files from one tree's folder to the other's, for a caller holding both keys. Check first, on the local server and once on the live one.
- **The starter's name is typed, not checked** (the audit's open question 6), so anyone can start a tree as "Jacob Gomez". Accepted for the beta. What limits the harm: asking for the link goes through her own WhatsApp contacts, so the real Jacob answers, and "Start a new Gomez family tree" is always offered beside a tree that is not hers.
- **The 50-tree limit may be reached sooner** (owner decision D7).
- **A stale page** may start a tree with no starter during the first release. Counted in the log; `REQUIRE_STARTER=1` ends it.
- **Carrier addresses.** Many phones share one address on mobile networks, so "3 new trees a day" can refuse a real family. As today; watch the log.
- **The quiet Share may be missed** (the audit's open question 3). Home keeps Share in the top bar; watch one elder before the page loses the old one.
