# Before Veedu leaves beta: production list

These are things we chose to accept for the family beta and must revisit before a wider launch. Add to this list whenever a beta shortcut is taken.

## Privacy and access
- [ ] **Private storage.** The tree data and photos (from when photos ship) sit in a public Vercel Blob store with unguessable paths. For production, move both to a private store, or serve them only through our API after checking access.
  - Photos especially: family photos are more personal than names.
- [ ] **Logins and roles.** Today anyone with the link can see and change everything. Production needs accounts, invitations, and at least viewer, editor and owner roles.
- [ ] **Revoking a leaked link.** Today a leaked link can't be changed. Add a way to rotate the tree key and re-share.
- [ ] **Who owns the data.** Agree on an export, a "delete our family's data" request, and consent for photos of living people and children.
- [ ] **Headers on 304 replies.** Vercel's edge removes the privacy headers from 304 replies (QA BUG-6). Check this again on any new host or CDN.

## Data safety
- [ ] **Backups outside Blob.** Today the backups are old snapshot versions inside the same store. Add scheduled exports somewhere else.
- [ ] **Edit history and undo.** Show who changed what and allow undo. This matters more once many relatives edit.
  - Since the search-first build, a link to someone already in the tree has Undo on the status line until the person leaves the page or makes another change. Nothing else can be undone yet, and there is no history.
- [ ] **Server-side link guards.** The rule "never replace a real father or mother" and "no second husband or wife" is checked on the phone only. Two phones linking at the same moment can still overwrite each other (last save wins). Add the same checks to the server's edit merge.
- [ ] **One "not linked" family per person.** `joinedFamilyId` holds one family, so "Not now" in a second family moves her off the first family's "Not linked yet" list without a word. Rare in a beta; revisit if families report it.
- [ ] **Orphan photo sweep.** An upload puts its two files before the tree save; if that save then fails five times (or a delete after Change or Remove fails, which is only logged), the files stay in the tree's photo folder with nothing pointing at them. Rare in the beta, and there is no sweep. Production: a scheduled job that lists each photo folder and deletes ids no person holds (older than a day, so an upload in flight is never touched).
- [ ] **Photo originals.** The beta keeps only compressed photos. Decide whether production keeps originals, for printing or zooming, at a cost.

## Limits and cost
- [ ] **Vercel Hobby plan limits.** Blob operations, data transfer and functions are capped on the free plan. Each tree is set to read-only at 1,500 saves a month. **27 Dec 2026: test runs against production used up the monthly Blob operations and Vercel suspended the store (all trees offline until the reset).** Beta decision: stay on the free plan, test locally, live smoke runs only (see `WAYS-OF-WORKING.md`, Free plan budget). Before opening Veedu to many families, decide on Pro or another store. **28 Dec 2026: storage moved to Supabase Storage (free); see `hosting-decisions.md` for the setup, the reasons and the production to-do list.**
  - Production needs a paid plan or another store, and usage alerts.
- [ ] **Photo upload limits.** Server-side size and type checks exist for the beta. Production should also re-encode on the server, or scan uploads, and rate-limit per tree.
- [ ] **Tree creation.** It is switched off (`ALLOW_TREE_CREATE=0`). Production needs sign-up and abuse protection before turning it on.

## Measures
- [ ] **Counting kinds of change.** The beta server counts, per tree and per month, how many saves added a new person, linked someone already in the tree, or undid a link (search-first plan, answer 7; audit B-req 27). No names, ids or text are stored: three numbers per month, kept for 24 months, inside the tree's own file.
  - Read it with the tree's admin token: `GET /api/trees/<key>?stats=1` with `Authorization: Bearer <adminToken>`. The family never sees it; it is not in the snapshot.
  - The share of Undo is the measure of wrong taps on the find screen.
  - A phone counts its own saves; an Undo of a link that never left the phone (offline) is not counted.
  - A save retried after a lost reply is counted twice: the request carries no save id to tell a retry apart. Each kind is capped at the number of edits in the save (search-first code review, minor 5). Production measures should send a save id and count each once.
  - Production needs a proper place for measures (an analytics store with consent wording), not the tree file.

## Product
- [ ] **The find screen's keyboard on real phones** (search-first built-screens audit M3). Not seen on a phone yet; hold the release to families if step 1 or 3 fails. One pass on iPhone Safari and one on Android Chrome, on the sample family:
  1. Tony's page, "Add a brother or sister": the keyboard is open, or one tap on the field opens it. Kuttan and "Add a new person" are both in view.
  2. Scroll the list by hand: the keyboard closes, and no row is tapped by the scroll.
  3. Type "Babu": the outlined "Add Babu as a new person" is above the keyboard.
  4. Larger text (150% or more), same screen: no keyboard until the field is tapped.
  5. Tap Kuttan: the line with Undo is under the top bar and Kuttan's row is in view.
  - Fallbacks that hold whatever the phone does: where the browser does not report the keyboard's height (or at 150% text and up, or under 420 high), "Add a new person" is simply the last row of the list; the outlined "Add Babu as a new person" is in the page itself, right under the field, never held or hidden. The keyboard closes only on a drag, touch move or wheel, never on a scroll the page makes itself.
- [ ] **The Search tab's keyboard on real phones** (Tony, 27 Dec 2026). The tab's tap focuses a tiny invisible stand-in field so iPhone Safari opens the keyboard inside the tap, and the Search field takes the focus on arrival (`app/src/beta/ui/keyboard.ts`). Checked in desktop Chromium only (e2e 05). Same pass as the find screen, iPhone Safari and Android Chrome:
  1. Family page, tap Search: the cursor is in the field and the keyboard is open; typing goes straight in.
  2. From Dates, tap Search: the same. Open a Search link directly: the cursor is in the field (the keyboard may wait for one tap; that is the accepted fallback).
  3. Scroll the results by hand: the keyboard closes.
  4. No page zoom when the keyboard opens, and nothing flashes at the top left.
  5. Open a result, then go back: the typed word and the results are still there, and the keyboard does not cover the first result (built-screens audit fix 3).
  - If iPhone Safari still needs a tap, accept "cursor in the field, one tap opens it" and say so in the release note; no hint line.
  - Fallback whatever the phone does: the cursor is in the field and one tap opens the keyboard.
- [ ] **Malayalam kinship words.** They need a "me", or a chosen viewpoint, and are not in the beta.
- [ ] **Native apps.** The beta is a web app. Use `expo-image-manipulator` for photos if we ship native.
