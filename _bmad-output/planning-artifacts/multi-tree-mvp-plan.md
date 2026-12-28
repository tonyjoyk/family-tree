# Many family trees: MVP plan

28 Dec 2026. Status: **v2, Tony's answers applied** (5-number code chosen by the creator; every new tree findable; up to 50 trees; existing trees get no code; "Start a family tree" stays black). Nothing is built yet.
Goal: Tony's friends, each with a different family, can start their own tree, and their relatives can join it without the link. Simple but polished. Light security is accepted for the beta.
Rules followed: `design/veedu/RULES.md`, `DESIGN.md`, `UX-COPY.md`, and the brand playbook `brand/playbook/Veedu-Brand-Playbook-v1.0.pdf` (p.7: say what is true, never imply account-level protection; p.21: no family names in link previews).

## 1. Recommendation

1. **Join = find your family by name, then type its 5-number family code.** The person who starts the tree chooses the code, with a tip to make it memorable.
2. **A code only opens the one tree picked by name.** Two families may choose the same code; that is fine. This is what lets the code be only 5 numbers.
3. **The Start screen gets two buttons:** "Start a family tree" (black, as today) and "Join a family tree" (outlined).
4. **Every new tree can be found by name** (no switch). Search shows the family name only, after 4 letters; it never opens a tree without the code.
5. **The phone keeps a short "Your family trees" list.** No accounts, no passwords, no roles.
6. **Backend:** a code and a search entry per tree, a cap of 50 trees, wrong-code limits. Then `ALLOW_TREE_CREATE` goes on.

Why this shape: one way in (name, then code) is easy to explain on a phone call: "find Kokkad, the code is 48291". Creating a tree already works, so the build is small.

## 2. User flows

### Who sees what
| Person | What happens |
|---|---|
| New, opens the site with no link | Start screen: two buttons |
| New, taps a WhatsApp link | Straight into the tree (unchanged). The tree is added to their list |
| Returning, trees on this phone | `/` reopens the tree they last opened (unchanged) |
| In a tree, wants another | Home: underlined link "Other family trees" at the foot. Opens the Start screen with their trees listed above the two buttons |

"Your family trees" lives on the phone only (key, tree name, last opened). A new phone starts empty; the link, or name and code, brings a tree back.

### Screens and copy drafts
All copy follows `UX-COPY.md` and RULES section 6; buttons follow RULES 1 and 2 (one black button, full width, stacked).

**S0 Start** (changed). Hero, "Veedu" and "One family tree that your whole family builds together." stay.
- Points: "One link for everyone" / "The whole family sees the same tree." and "Nothing to sign up for" / "Open the link, or find your family and type its code."
- Dock: black **Start a family tree**, outlined **Join a family tree**.
- With trees on this phone: heading "Your family trees", one row per tree ("Kokkad family"), most recent first; the hero is dropped so the list is above the fold.

**S0b Start your family tree** (one new field).
- "What is your family called?", hint "For example, Kokkad. You can add more families later."
- New field **"Family code"**, hint "5 numbers your family will remember. They type it to join." Number keypad.
- Line under the field: "Anyone who finds your family name and types this code can open and change the tree." (says what is true, playbook p.7)
- Black **Start**.
- Checked on Start: exactly 5 numbers ("Type all 5 numbers."); not all one number ("11111") or a straight run ("12345", "54321"): "Pick numbers that are harder to guess." Nothing else is refused.

**S0c Your family tree is ready / Share the family tree** (changed):
- Body line: "Send the link to your family. Or tell them to find Kokkad and type the code."
- New block under the link box: label "Family code", the code in large numerals `48291` (screen readers hear it one number at a time). Everyone in the tree sees it here; never in links or previews.
- Caution line in the dock: "Anyone with the link, or the name and code, can change this tree."
- Buttons unchanged: black **Copy link**, outlined **Share on WhatsApp**, text **Open the tree**.
- WhatsApp message gains: "Or open veeduapp.vercel.app, tap Join a family tree, find Kokkad and type the code 48291."

**J1 Join a family tree** (new, a search page, no black button):
- Field "Family name", hint "Type the first 4 letters."
- Rows: "Kokkad family" with a chevron. Two results with the same name: each gets a second line "Started Dec 2026". At most 5 rows; with more: "Type more of the name."

**J2 Join the Kokkad family tree** (new, a form):
- Field "Family code", hint "5 numbers. Ask someone in the family."
- Black **Open the tree**.
- On success: straight into Home with the status line "You're in the Kokkad family tree."

### States
| Moment | Copy |
|---|---|
| J1, under 4 letters | Hint only. No list, no "nothing found" |
| J1, no match | "No family tree found with this name." / "Check the spelling, or ask your family for the link." Then outlined **Start a family tree** |
| J2, fewer than 5 numbers | "Type all 5 numbers." |
| J2, wrong code | "That code doesn't match. Check the numbers and try again." |
| J2, too many wrong tries (this phone) | "Too many tries. Wait 15 minutes and try again." |
| J2, this tree paused | "Joining by code is paused for an hour. Ask your family for the link." |
| Any, offline or server down | "Couldn't reach Veedu. Check your connection and try again." (existing words) |
| S0b, create switched off | Existing: "New family trees are switched off for now. Ask your family for the link." |
| S0b, tree cap reached | "Veedu can't take new family trees right now. Try again later." |
| S0, empty list | No heading: just the hero and two buttons |
| Share, tree made before this release | Code block hidden; the link works as today |
| Tree deleted, still in the list | Existing bad-link screen; the row is removed from the list |

RULES 1.1 rows to add when wireframes are drawn: Start = "Start a family tree" black; S0b = "Start"; J1 = none (tapping a row chooses); J2 = "Open the tree".

## 3. The family code

- **5 numbers, chosen by the creator.** Shown and typed as one group, `48291`. One field, number keypad (`inputMode="numeric"`, `pattern="[0-9]*"`, autocomplete off); pasted spaces and dashes ignored. Large numerals, never under 16 px (RULES 7.3).
- **It guards one tree, not all trees,** because the person first picks the family by name. 100,000 possible codes is enough with the limits below.
- **Stored in the tree file and shown on Share to everyone in the tree.** They already hold the link, so this exposes nothing new, and it makes passing the code on easy. Never in the snapshot sent to search or in any link.
- **Existing trees get no code.** They are not in search and are joined by link, as today.
- **Change or reset: not in the MVP.** Later: "Change family code" on Share.

**Wrong tries** (a short chosen code needs limits)
- **Per phone address: 5 wrong codes, then a 15-minute wait.** Right codes never count.
- **Per tree: 20 wrong codes in an hour pauses joining that tree by code for an hour.** Links and phones already in the tree keep working. Without this, many addresses together could guess one tree's code; with it, guessing takes months. A prankster can at most pause code-joining for an hour; accepted for beta.
- Wrong tries are logged so Tony can see an attack.

## 4. Search by name

- **Searchable: the tree's name only** ("Kokkad"). Never people's names, places, counts or photos.
- **4-letter rule:** nothing returns until 4 letters. Matches from the start of the name, ignoring capitals, spaces and punctuation ("kokk" finds "Kokkad"). A name shorter than 4 letters is found only when typed in full. No "sounds like" matching.
- **A result shows** the family name, plus the month started only when two share a name. The server sends an opaque id, never the tree key or code.
- **Every new tree is findable; no switch.** Revisit later.
- **Honest note:** someone typing a common name learns that a tree with that name exists, nothing more.

## 5. Backend changes (minimal)

**Unchanged:** tree keys and `/t/<key>` links, edits and photos, "anyone with the link can view and change", admin token for delete, versioned create-only tree files, the public bucket with secret paths.

**New data**
| What | Where | Concurrency |
|---|---|---|
| `code`, `findId` | Two fields in the tree file | The tree's existing compare-and-swap save |
| Search entry | `find/<secret folder>/<normalised name>.<findId>`, an empty file | Create-only put; deleted with the tree. No shared index file, so no two-writer problem |
| findId → key | `find-ids/<secret-derived name>.json` → `{key}` | Create-only |
| Wrong-try counts | Per tree: a small hourly counter in a secret folder. Per address: in-function, best effort | Compare-and-swap, batched; approximate is fine |

Search is one `list` of the secret folder (`FileStore.list` exists), filtered on the server and cached for a minute. Paths are derived with `TREE_KEY_SECRET`, so the public bucket leaks nothing by path. **Check once that Supabase does not allow public listing of the bucket.**

**Endpoints** (two new functions; Vercel's free plan allows 12)
- `GET /api/find?q=` → up to 5 `{id, name, started?}`. Under 4 letters → 400, no storage call.
- `POST /api/join` `{id, code}` → `{key}`; 404 no such tree; 403 wrong code; 429 too many tries; 503 tree paused. A badly formed code is refused before any storage call.
- `createTree` now takes `{name, code}`, refuses weak codes, and writes the code, the search entry and the findId file. `deleteTree` removes them.

**Limits** (`limits.ts`; the tree cap is also an environment setting, changeable without a release)
- **Total trees: 50** for the beta, counted by listing the search folder at create time. Over: 403 with the copy above.
- **Photos per tree: 200 in total.** Worst case 50 × 200 × ~70 KB ≈ 700 MB, inside the 1 GB free space.
- **Rate limits in layers:** (1) a Vercel Firewall rate rule on `/api/join`, `/api/find`, `POST /api/trees` (**confirm the free plan allows it**); (2) in-function per-address counters (join as above; find 30 per 10 minutes; create 3 per day); (3) the per-tree pause.
- **Budget script:** `scripts/blob-budget.js` also prints the tree count.

**Turning create on:** `ALLOW_TREE_CREATE=1` only in the release with the cap and limits. It stays the kill switch: back to `0` and no new trees start; links, search and codes keep working.

**As built (28 Dec 2026), where it differs from the above:**
- Wrong-try counts per tree are one create-only file per wrong try, counted with one list, not a compare-and-swap counter: the Supabase store has no compare-and-swap for plain files.
- A search entry's file name holds the tree's display name (base64) and month started, so one list answers search with no reads; the normalised name is worked out on the server.
- Queries of 2 or 3 letters are allowed but match only a whole name (a short name must be findable "typed in full"); under 2 letters is 400 with no storage call.
- Search ignores a leading "the" and a trailing "family" ("The Kokkad family" is found by "kokk").
- The cap counts **every** tree made since this release, with a code or not: each gets a small mark file in a secret folder, and one list counts them. Trees made before the release have no mark and are not counted (a handful). (Backend review item 2.)
- Parallel requests (review items 1 and 3): the address is counted before any storage call and given back for a right code or a refused create; a join writes its try down before comparing, then lists, and is compared only if the hour holds 20 or fewer; a create checks the cap again once its tree is counted and takes the tree back if over.
- A cached search that finds nothing lists once more; a name with under 2 letters or numbers is made without a code or search entry (findable false); deleting a tree that cannot be read still clears its search entry (the mark holds the search id); unknown search ids count toward the address limit; `POST /api/trees?check=1` (step 1) uses the cached count and counts as a search.
- Accepted for the beta (review items 6, 8, 9, 11, 13): two quick renames can leave a stale search entry; per-address limits are per instance and IPv6 /64 rotation is not grouped; anyone can pause code-joining of a tree for an hour (links keep working); names past 60 characters can lose matches; only repeats and straight runs are refused as codes.

**Tests** (pattern of `service.test.ts` and the fake Supabase server): create stores the code; weak codes refused; the same code on two trees works for each; join right, wrong, malformed, spaced; a malformed code and a short query make zero storage calls; the 6th wrong try from one address gets 429 and a right code never counts; the per-tree pause trips at 20 and clears; find respects 4 letters and 5 rows and never returns a key or code; delete cleans up; tree 51 refused; old trees have no code and are not found.

## 6. Risks and what we do not do

| Risk | How the MVP handles it |
|---|---|
| Someone guesses a code | One tree at a time, 5 tries per 15 min per address, 20 per hour per tree. Accepted for beta |
| A prankster pauses a tree's code-joining | One hour; links keep working. Accepted |
| Code or link reaches the wrong person | Same as today's link; no revoke in the MVP |
| Rude or fake family name in search | No moderation; Tony can delete a tree. Small friends beta |
| One family starts two trees | Search shows both; "already exists, join it?" is a later upgrade |
| Free space or a paused Supabase project | Tree and photo caps, budget script; the pause fix in `hosting-decisions.md` still applies |
| Test trees eat the cap | Live runs smoke-only; the smoke deletes its tree |
| Lost phone | The list is gone; the link, or name and code, restores each tree |

**Not in the MVP:** accounts, sign-in, passwords, roles or read-only access, changing a code, a findability switch, opening a tree from search without the code, browsing all trees, searching people across trees, "sounds like" search, moderation, merging trees, a private bucket.

**Cheapest later upgrades:** (1) change the code on Share; (2) give an existing tree a code; (3) "a Kokkad tree already exists, join it?" at create; (4) a findability switch; (5) a view-only code; (6) a private bucket served through our server; (7) phone sign-in.

## 7. Build plan

Tiers per `WAYS-OF-WORKING.md`. One build agent through drawing, server and screens (no handover cost); fresh agents only for audits and review.

| # | Slice | Tier | Output | Notes |
|---|---|---|---|---|
| 0 | This plan, v2 | Strategy | this file | Done: Tony answered v1's questions |
| 1 | Wireframes: S0 (both states), S0b with code, S0c, J1, J2 and every state above, at 375, 320 and 200% text | Build | `design/wireframes/multi-tree/` | Copy checked against UX-COPY.md before drawing. Screenshots to Tony |
| 2 | Server: code, find, join, limits, cap, tests | Build, same agent | code + vitest | **In parallel with 1** (the API is fixed by sections 3 and 5) |
| 3 | Wireframe UX audit | Strategy, new agent | `multi-tree-wireframe-audit.md` | One round |
| 4 | Screens: Start, S0b code field, Share code block, J1, J2, "Your family trees", RULES 1.1 rows | Build, same agent | code + vitest + local e2e | Builder checks its own screenshots |
| 5 | Code review + built-screens UX audit | Build (new) and strategy (new) | two short reports | **In parallel.** The review looks hardest at anything that could leak a key or code |
| 6 | One fix round | Same builder | commits | Re-audit changed screens only |
| 7 | QA on a local server with an elder script (name and code read aloud on a call, typed on a keypad) | Fast | QA note | Full e2e locally once |
| 8 | Deploy a tested commit from a clean worktree; firewall rule; `ALLOW_TREE_CREATE=1`; budget check; one smoke (create, find, join, delete) | Build | live | Smoke only |

Target: under 700k tokens for the whole feature.

## 8. Decisions

From Tony, 28 Dec 2026: 5-number code set by the creator with a "make it memorable" tip; every new tree findable, no switch (revisit later); up to 50 trees; existing trees get no code; "Start a family tree" is the black button.
Defaults taken in v2 (say if you want otherwise): the code is shown on Share to everyone in the tree; only "11111"-style and "12345"-style codes are refused.
