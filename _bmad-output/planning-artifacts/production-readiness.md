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
- [ ] **Photo originals.** The beta keeps only compressed photos. Decide whether production keeps originals, for printing or zooming, at a cost.

## Limits and cost
- [ ] **Vercel Hobby plan limits.** Blob operations, data transfer and functions are capped on the free plan. Each tree is set to read-only at 1,500 saves a month.
  - Production needs a paid plan or another store, and usage alerts.
- [ ] **Photo upload limits.** Server-side size and type checks exist for the beta. Production should also re-encode on the server, or scan uploads, and rate-limit per tree.
- [ ] **Tree creation.** It is switched off (`ALLOW_TREE_CREATE=0`). Production needs sign-up and abuse protection before turning it on.

## Measures
- [ ] **Counting kinds of change.** The beta server counts, per tree and per month, how many saves added a new person, linked someone already in the tree, or undid a link (search-first plan, answer 7; audit B-req 27). No names, ids or text are stored: three numbers per month, kept for 24 months, inside the tree's own file.
  - Read it with the tree's admin token: `GET /api/trees/<key>?stats=1` with `Authorization: Bearer <adminToken>`. The family never sees it; it is not in the snapshot.
  - The share of Undo is the measure of wrong taps on the find screen.
  - A phone counts its own saves; an Undo of a link that never left the phone (offline) is not counted.
  - Production needs a proper place for measures (an analytics store with consent wording), not the tree file.

## Product
- [ ] **Malayalam kinship words.** They need a "me", or a chosen viewpoint, and are not in the beta.
- [ ] **Native apps.** The beta is a web app. Use `expo-image-manipulator` for photos if we ship native.
