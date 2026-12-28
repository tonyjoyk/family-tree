# Many family trees: MVP plan

28 Dec 2026. Strategy-tier plan. Status: for Tony's review; nothing is built yet.
Goal: Tony's friends, each with a different family, can start their own tree, and their relatives can join it without the link. Simple but polished. Light security is accepted for the beta.

## 1. Recommendation

1. **Every tree gets a 9-number family code** (shown as `482 913 557`; numbers only, Tony's decision). Typing it on the Join screen opens the tree. The code is a short way to get the tree's private link; nothing else about access changes.
2. **The Start screen gets two buttons:** "Start a family tree" (black, as today) and "Join a family tree" (outlined).
3. **Name search finds a tree but never opens it.** After 4 letters it shows matching family names only; tapping one asks for the code. So a stranger learns at most "a Kokkad family tree exists".
4. **The phone keeps a short "Your family trees" list,** so one person can be in several trees. No accounts, no passwords, no roles.
5. **The backend adds two small secret-path files per tree** (a code lookup and a search entry), a cap on the number of trees, and rate limits. Then `ALLOW_TREE_CREATE` goes on.

Why this shape: the code does the real work (elders can hear it on a call and type it on a number pad). Search is a helper for people who have no code yet, and making it code-gated answers Tony's worry that families will feel exposed. Creating a tree already works, so the build is small.

## 2. User flows

### Who sees what
| Person | What happens |
|---|---|
| New, opens the site with no link | Start screen: two buttons |
| New, taps a WhatsApp link | Straight into the tree (unchanged). The tree is added to their list |
| Returning, one or more trees on this phone | `/` reopens the tree they last opened (unchanged for one tree) |
| In a tree, wants another | Home: underlined link "Other family trees" at the foot. Opens the Start screen, which now lists their trees above the two buttons |

"Your family trees" is cheap: today the phone remembers one tree key; it will remember a list (key, tree name, last opened). It lives on the phone only. A new phone starts empty; the link or code brings a tree back.

### Screens and copy drafts
Fixed words reused where they exist. All copy follows `design/veedu/UX-COPY.md` and RULES section 6; buttons follow RULES 1 and 2 (one black button, full width, stacked).

**S0 Start** (changed). Hero, "Veedu", and the line "One family tree that your whole family builds together." stay. The second point changes to match the code:
- "One link for everyone" / "The whole family sees the same tree."
- "Nothing to sign up for" / "Open the link or type the family code."
- Dock: black **Start a family tree**, outlined **Join a family tree**.
- With trees on this phone: heading "Your family trees" and one row per tree ("Kokkad family"), most recent first. Tapping a row opens it. The hero is dropped in this state so the list is above the fold.

**S0b Start your family tree** (unchanged): "What is your family called?", hint "For example, Kokkad. You can add more families later.", black **Start**.

**S0c Your family tree is ready / Share the family tree** (changed):
- Body line: "Send the link or the code to your family."
- New block under the link box: label "Family code", the code in large numerals `482 913 557` (selectable; screen readers hear it one number at a time).
- New switch under it: **Let family find this tree by name**, hint "They still need the code to open it." The selected state shows a tick (RULES 7.2).
- Caution line in the dock becomes: "Anyone with the link or code can change this tree."
- Buttons unchanged: black **Copy link**, outlined **Share on WhatsApp**, text **Open the tree**.
- The WhatsApp message gains one sentence: "Or open veeduapp.vercel.app, tap Join a family tree and type the code 482 913 557."

**J1 Join a family tree** (new, a form):
- Field "Family code", hint "9 numbers. Ask your family for it." Details in section 3.
- Black **Open the tree**.
- Underlined link: **Find your family by name**.
- On success: straight into the tree's Home with the status line "You're in the Kokkad family tree." No confirm step in between.

**J2 Find your family** (new, a search page, no black button):
- Field "Family name", hint "Type the first 4 letters."
- Rows: "Kokkad family" with a chevron. If two results have the same name, each gets a second line "Started Dec 2026". At most 5 rows; with more: "Type more of the name."
- Tapping a row opens J3.

**J3 Join the Kokkad family tree** (J1 with the family named): field "Family code", hint "Ask someone in the family for it.", black **Open the tree**.

### States
| Moment | Copy |
|---|---|
| J1, fewer than 9 numbers | "Type all 9 numbers." |
| J1, wrong code | "No family tree has this code. Check the numbers and try again." |
| J3, code is for another tree | "This isn't the Kokkad family's code. Check the numbers and try again." |
| J1/J3, too many wrong tries | "Too many tries. Wait 15 minutes and try again." |
| J2, under 4 letters | Hint only. No list, no "nothing found" |
| J2, no match | "No family tree found with this name." / "It may not be listed. Ask your family for the code." Then outlined **Start a new family tree** and the link **Join with a code** |
| Any, offline or server down | "Couldn't reach Veedu. Check your connection and try again." (existing words) |
| S0b, create switched off | Existing: "New family trees are switched off for now. Ask your family for the link." |
| S0b, tree cap reached | "Veedu can't take new family trees right now. Try again later." |
| S0, empty list | No heading, no empty message: just the hero and two buttons |
| Share, code not ready (old tree, offline) | Code block hidden; the link works as today |
| Tree deleted, still in the list | Existing bad-link screen, and the row is removed from the list |

Rules to add when wireframes are drawn (RULES 1.1 table): Start keeps "Start a family tree" as its black button; Join = "Open the tree"; Find = none, tapping a row chooses.

## 3. The family code (numbers only)

**Length: 9 numbers.** The choice is between ease of typing and ease of guessing. Guessing here means hitting *any* tree, so more trees make it easier.

| Length | Shown as | Codes | Tries to hit one of 50 trees (average) | Verdict |
|---|---|---|---|---|
| 6 | `482 913` | 1 million | about 10,000 | Too weak. A script gets in within hours even with limits; only safe with strict lockouts that would also lock out real families |
| **9** | `482 913 557` | 900 million | about 18 million | **Recommended.** Three groups of three; shorter than a phone number. With the limits below, years from one address |
| 12 | `482 913 557 204` | 900 billion | about 18 billion | Safest, but four groups is where elders start to lose their place. Keep as the upgrade |

A 6-number code would be fine only as a second step after picking the family by name (then it guards one tree, not all). We do not rely on that, because the code must also work alone on J1.

**Reading and typing**
- Always shown and spoken in **three groups of three**: "four eight two, nine one three, five five seven". The first number is never 0. Codes with an obvious pattern (all the same number, a straight run) are not issued.
- One field, not nine boxes. Number keypad on phones (`inputMode="numeric"`, `pattern="[0-9 ]*"`, autocomplete off). The spaces appear by themselves while typing. Pasted codes with spaces or dashes are accepted; anything that is not a number is ignored.
- Large numerals (title size), never under 16 px (RULES 7.3). Numbers read the same in any language and have no capitals or look-alikes, which is why Tony's numbers-only choice suits calls with grandparents.

**Made by Veedu, at random, not chosen by the family.** Chosen number codes get guessed (birth years, 123 456 789) and two families can pick the same one.

**How it maps to the tree:** on create, the server writes a small lookup file whose path is derived from the code with the server secret (the same idea as the photo folder in `keys.ts`), containing the tree key. The file is saved create-only, so if two trees ever draw the same code the second save fails and the server draws another. The tree's own file also holds its code, so Share can show it and a join can double-check it. Joining is: code in, tree key out; the phone remembers the key and opens `/t/<key>` exactly as if the link had been tapped.

**Wrong tries and lockouts** (a numbers-only code is a smaller space, so limits matter more than they would with letters)
- **Per address: 5 wrong codes, then a 15-minute wait.** Right codes never count. A real person mistypes once or twice; a script is stopped at 20 tries an hour.
- **Never lock a tree.** A lockout on the tree would let a stranger shut a family out, and it does not help anyway: guessers try random codes, not one tree's.
- **For everyone together: if wrong codes pass 300 in an hour, join-by-code pauses for an hour** with "Joining by code is paused for a while. Open your family's link instead." Links and trees already on phones keep working. This is the backstop when an attacker spreads across many addresses. Wrong tries are also logged so Tony can see an attack.
- Even with every limit bypassed at 20 tries a second, hitting one of 50 trees takes about 10 days of non-stop traffic that would show on Vercel's usage page first.

**Shown on:** the Share screen only (both "ready" and later "Share"). Everyone in the tree can see it; they already hold the link, so this exposes nothing new.

**Existing trees** get a code the first time someone opens Share after release (one small request). Their links do not change.

**Change or reset: not in the MVP.** A new code would not shut out anyone who already joined (their phone holds the link), so it buys little. The design allows it later: write a new lookup, update the tree, delete the old lookup. Going to 12 numbers later works the same way; old 9-number codes keep working.

## 4. Search by name

- **Searchable: the tree's name only** ("Kokkad"). Never people's names, places, counts or photos.
- **The 4-letter rule:** nothing is returned until 4 letters are typed. Matching is from the start of the name, ignoring capitals, spaces and punctuation ("kokk" finds "Kokkad"). A name shorter than 4 letters is found only when typed in full. No "sounds like" matching in the MVP: Kokkad and Kokkatt are different names.
- **A result shows:** the family name, and the month it was started only when two share a name. Nothing else. The server sends the phone an opaque id for each result, never the tree key or code.
- **Tapping a result needs the code.** Recommended, firmly. Without it, anyone who types "Thom" could open and edit a stranger's tree, which is exactly what Tony fears. With it, search can only say "this tree exists; ask your family for the code".
- **Opt-in switch: "Let family find this tree by name".** Recommended default: **on for new trees,** shown plainly on the "ready" screen with "They still need the code to open it." Anyone in the tree can switch it off on Share. **Off for trees that exist today,** because nobody was asked. Reason for on: off by default leaves search empty and the feature dead, and what is exposed is only a family name the creator typed. If Tony prefers caution, flip the default to off; nothing else changes (open question 1).
- **Honest note:** with the code required, search is a convenience, not a second door. It is the last build slice and can be dropped without touching the rest.

## 5. Backend changes (minimal)

**Stays unchanged:** tree keys and `/t/<key>` links, the edit and photo model, "anyone with the link can view and change", the admin token for delete, the versioned create-only tree files, the public bucket with secret paths.

**New data**
| What | Where | Concurrency |
|---|---|---|
| `code`, `findable` | Two fields in the tree file, returned in the snapshot | The tree's existing compare-and-swap save |
| Code lookup | `codes/<secret-derived name>.json` → `{key}` | Create-only save; a clash means "draw another code" |
| Search entry | `find/<secret folder>/<encoded name>.<opaque id>`, an empty file | Create-only put; deleted on switch-off or tree delete. No shared index file, so no two-writer problem |
| Wrong-try count | One small file per hour in a secret folder | Compare-and-swap, written in batches (every 10th wrong try per server instance); an approximate count is enough |

There is deliberately **no single index file** that every create must rewrite. Search is one `list` of the secret folder (`FileStore.list` already exists), filtered on the server and held in memory for a minute. Folder and file names are derived with `TREE_KEY_SECRET`, so the public bucket leaks nothing by path. Check once that Supabase does not allow public listing of the bucket.

**New endpoints** (two new functions; Vercel's free plan allows 12, four are used)
- `POST /api/join` `{code, id?}` → `{key}`; 404 wrong code; 409 the code belongs to another tree (when `id` from search is sent); 429 too many tries; 503 paused. A badly formed code is refused before any storage call.
- `GET /api/find?q=` → up to 5 `{id, name, started?}`. Under 4 letters → 400, no storage call.
- `POST /api/trees/:key/code` → gives an old tree its code (safe to repeat).
- `POST /api/trees/:key/findable` `{on}` → updates the tree and adds or removes the search entry.
- `createTree` now also draws the code and saves the lookup and the search entry. `deleteTree` removes both.

**Limits** (in `limits.ts`; the tree cap is also an environment setting so Tony can change it without a deploy)
- **Total trees: 50** for the beta, counted by listing the lookup folder at create time. Over the cap: 403 with the copy above. The cap also keeps the code hard to guess (section 3's table assumes 50).
- **Photos per tree: 200 in total** (today only a monthly cap exists). Worst case 50 trees × 200 photos × about 70 KB ≈ 700 MB, inside the 1 GB free space. People and families per tree are already capped.
- **Rate limits,** in layers because free serverless functions share no memory:
  1. One Vercel Firewall rate rule on `/api/join`, `/api/find` and `POST /api/trees` (confirm the free plan's allowance on the Firewall page). This is the only per-address limit that holds across server instances.
  2. Per-address counters inside the function, best effort: join as in section 3; find 30 per 10 minutes; create 3 per day.
  3. The hourly pause from the stored wrong-try count (section 3).
  4. The size of the code space, which protects even if 1 to 3 fail.
- **Budget script:** extend `scripts/blob-budget.js` to print the tree count and the space used.

**Turning create on safely:** set `ALLOW_TREE_CREATE=1` only in the release that contains the cap and limits. It stays the kill switch: back to `0` and no new trees can start, while links, codes and search keep working.

**Tests** (same pattern as `service.test.ts` and the fake Supabase server in `supabaseStore.test.ts`): create writes lookup and entry; a code clash redraws; codes are 9 numbers, never start with 0, never a pattern; join with good, wrong, malformed, spaced and other-tree codes; a malformed code and a short query make zero storage calls; the sixth wrong try gets 429 and a right code never counts; the pause trips and clears; find respects 4 letters, the switch and the 5-row cap, and never returns a key or code; delete cleans up; the cap refuses tree 51; an old tree gets a code once.

## 6. Risks and what we do not do

| Risk | How the MVP handles it |
|---|---|
| Someone guesses a code | 900 million codes, the limits and pause in section 3, backups every 50 saves. Accepted for beta |
| A prankster trips the hourly pause on purpose | Joining by code stops for an hour; links and saved trees keep working. Accepted |
| A code or link reaches the wrong person | Same as today's link. Cannot be revoked in the MVP |
| A rude or fake family name shows in search | No moderation. Tony can delete a tree with the server secret. Small friends beta |
| One family starts two trees by mistake | Search helps them find the first. A "this tree already exists" hint at create is a later upgrade |
| Free space, or a paused Supabase project | Tree cap, photo cap, budget script; more families means fewer idle weeks. The pause fix in `hosting-decisions.md` still applies |
| Test trees eat the cap | Live runs stay smoke-only; delete now cleans the lookup and entry |
| Lost phone | The list is gone; the link or code restores each tree |

**Not in the MVP:** accounts, sign-in, passwords, phone or email checks, roles or read-only access, family-chosen codes, changing or resetting a code, opening a tree from search without the code, browsing a list of all trees, searching people across trees, "sounds like" search, moderation or reporting, merging trees, a private bucket.

**Cheapest later upgrades, in order:** (1) the creator can change the code; (2) "a Kokkad family tree already exists, join it?" at create; (3) a second, view-only code; (4) 12-number codes once there are more than about 50 trees; (5) a private bucket served through our server (already on the pre-production list); (6) phone sign-in.

## 7. Build plan

Tiers per `WAYS-OF-WORKING.md`. Hand over in files, keep one agent through one job, fresh eyes only for reviews.

| # | Slice | Tier | Output | Notes |
|---|---|---|---|---|
| 0 | This plan; Tony answers section 8 | Strategy | this file | Done when Tony agrees or the defaults stand |
| 1 | Wireframes: S0 (both states), S0c, J1, J2, J3 and every state in section 2, at 375, 320 and 200% text | Build | `design/wireframes/multi-tree/README.md` | Copy checked against UX-COPY.md before drawing |
| 2 | Server part A: code, lookup, join, lockouts, caps, old-tree code, tests | Build | code + vitest | **Runs in parallel with 1**: its API is fixed by sections 3 and 5 and needs no drawing |
| 3 | Wireframe UX audit | Strategy, new agent | `multi-tree-wireframe-audit.md` | Numbered findings with exact fixes; one round |
| 4 | Screens: Start, Join, Share changes, "Your family trees", RULES 1.1 rows | Build, **the same agent as 1 and 2** | code + vitest + local e2e | No handover cost. The builder checks its own screenshots before handing over |
| 5 | Search: find endpoint, entry files, switch, J2 and J3 | Same builder | code + tests | Last on purpose: droppable |
| 6 | Code review, and built-screens UX audit | Build (new agent) and strategy (new agent) | two short reports | **In parallel.** The reviewer looks hardest at anything that could leak a key, code or name |
| 7 | One fix round for both lists | Same builder | commits | Short re-audit of the changed screens only |
| 8 | QA walkthrough on a local server, with an elder script (a code read aloud, typed on a phone keypad) | Fast | QA note | Full e2e suite locally, once |
| 9 | Deploy from a clean checkout of the tested commit; set the firewall rule and `ALLOW_TREE_CREATE=1`; budget check; one smoke run (create, join by code, find, delete) | Build | live | Smoke only; no looping live tests |

One build agent for slices 1, 2, 4, 5 and 7 is cheaper than splitting drawing from building here: the feature is small and the screens reuse existing components. Another agent is working in the same checkout, so commits use explicit paths. Target: under 800k tokens for the whole feature.

## 8. Open questions for Tony

Each has a default, so work can start without an answer.

1. **Should new trees be findable by name unless switched off?** Default: yes, shown on the "ready" screen, and the code is still needed to open. Alternative: off until the family switches it on.
2. **Code length: 9 numbers?** Default: 9, as `482 913 557`. 6 is easier but too easy to guess; 12 is safer but harder for elders.
3. **How many trees for the beta?** Default: 50, changeable in settings without a new release.
4. **Trees that exist today:** Default: each gets a code automatically, and stays out of search until someone in the family switches it on.
5. **Which Start button is black?** Default: "Start a family tree" (today's rule). Joiners mostly arrive by link and never see this screen.
