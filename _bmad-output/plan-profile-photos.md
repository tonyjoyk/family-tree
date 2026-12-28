---
title: 'Profile photos (beta)'
type: feature
ticket: ''
created: '2026-12-27'
status: built
baseline_revision: 'c2abfb9a06068a4c9944890393c4cbc57464e2a5'
route: full
route_source: auto
risk: high
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/planning-artifacts/photos-architecture.md
  - _bmad-output/planning-artifacts/photos-plan.md
  - design/veedu/RULES.md
  - design/veedu/DESIGN.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** People in the tree show only a figure or a letter. Elders recognise faces faster than names, and the plan agreed with Tony (27 Dec 2026) adds WhatsApp-light profile photos.

**Approach:** As `photos-architecture.md` (approved for build; Tony's decisions at its top): the phone crops and encodes two small WebP files, one multipart request uploads both and sets `photo: {id, hash, w}` on the person; the snapshot carries `photoBase`; unused files are deleted after every save and on tree delete.

**Success signal:** On a local server, adding a photo on a person page shows it on the page and in every row, survives a reload, and Change and Remove work; the server refuses anything that is not a small plain WebP.

## Boundaries & Constraints

**Always:** public Blob store with unguessable folder (`photos/<hmac(key)>/`), never the tree key in a photo URL; 30-day cache on photo files; photo actions are links or outlined, never the black button; Remove uses the safe-first sheet (Keep first, red link last); avatar order photo > figure > letter, with the photo path independent of the figure styling (avatar v2 comes later); every photo costs 3 saves and counts against `monthlyPhotoCap`; heavy code (cropper, resizer, WebP encoder) loads only when the cropper opens.

**Never:** URLs in the person record (the id design replaces them); a deploy, the production URL, Vercel settings or a cloud store; real photos of people in fixtures; private storage or an orphan sweep (on `production-readiness.md`).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| P1 | Upload | valid 512 + 128 WebP, person exists | 200 snapshot with `photo`, `photoBase`; stats.writes +3, photos +1 | — |
| P2 | Not WebP / animated / lossless / wrong size | bytes | 415 | job dropped, "couldn't be saved" |
| P3 | Too big | body > 256 KB, profile > 200 KB, thumb > 20 KB | 413 / 415 | job dropped |
| P4 | Person removed | tombstone or missing | 409 | "This person was removed…" |
| P5 | Read only | writes + 3 > 1500 | 423 | read-only line |
| P6 | Photo cap | 200 this month | 429 `photo-limit` | "This month's photo limit…" |
| P7 | Retry with the same id | person already has id | 200, no tree write | — |
| P8 | Replace / remove / delete person | edits or photo save | old files deleted after response, logged on failure | best effort |
| P9 | putPerson with photo value or photo-like key | `photo: {…}`, `avatarUrl` | rejected | — |
| P10 | Offline | no network | job kept in IndexedDB, sent after the edit queue empties | "Photo will upload when you're back online." |

</frozen-after-approval>

## Code Map

- `app/api/_lib/service.ts` -- add `postPhoto`; share the CAS loop with `postEdits`; delete unused photo ids after saves; `deleteTree` lists and empties the photo folder; `toSnapshot` adds `photoBase`.
- `app/api/_lib/store.ts` -- add a `FileStore` port (`putFile`, `list`, `publicBase`); Blob/Memory/File stores implement it. `blobStore.ts` keeps "list() only on tree delete".
- `app/api/_lib/validate.ts` -- `photo: null` only in putPerson; `checkPhotoFields` for the upload.
- `app/api/_lib/webp.ts` (new), `keys.ts` (`photoDir`), `limits.ts`, `types.ts`, `env.ts` (`BLOB_PUBLIC_BASE`).
- `app/api/photos.ts` (new) + `vercel.json` rewrite before `/api/trees/:key`; `scripts/dev-server.js` routes `/photos` and serves `/_blob/`.
- Client: `src/beta/model/types.ts`, `src/remote/api.ts` (`postPhoto`, `photoBase`), `src/remote/photoJobs.ts` (IndexedDB), `src/remote/RemoteTreeStore.ts` (photo queue after edits; local preview), `src/beta/photo/*` (cropper, encoder, loader), `src/beta/ui/kit.tsx` (`Avatar`/`PersonRow` photo), `PersonScreen.tsx` (Add, Change, Remove), `src/remote/mockServer.ts` (refuses photos: no files in the mock).
- `app/scripts/copy-wasm.js` (new): copies the encoder to `public/wasm/` so it is served by our site and never bundled.

## Tasks & Acceptance

**Execution:**
- [x] Server: types, limits, keys, webp, validate, store port, service, endpoint, rewrite, dev server -- architecture sections 1–4
- [x] vitest: validation, magic bytes, caps, limit, retry, delete on replace, tree delete
- [x] Client: wire types and api, photo jobs queue, store ordering, avatar/row photo, cropper + encoder, person page actions, status lines
- [x] vitest: queue ordering (edits first, then photo; newer replaces; remove cancels)
- [x] e2e `13-photos.test.js`; `record-flows.js` flow `11-add-photo`; screenshot script photo screens
- [x] Checks: tsc (app, api), vitest, wrap + a11y e2e, screenshots 375/320/200%, full local e2e on 8797

**Acceptance Criteria:**
- WHEN a valid photo is uploaded, the system shall show it in the person heading and every person row after a reload.
- WHEN a photo is changed or removed, the system shall delete the old files after the save.
- WHEN the image fails to load, the system shall show the figure or letter.

## Implementation Notes

- **Production setup:** `BLOB_PUBLIC_BASE` (new; the store's public https base, for example `https://<store>.public.blob.vercel-storage.com/`). Unset, photos are off: the snapshot has no `photoBase`, the upload answers 503 `photos-off` and the phone says "Photos can't be added right now." `BLOB_READ_WRITE_TOKEN` is already used for the tree data. `TREE_KEY_SECRET` names the photo folder (HMAC), so changing it orphans every photo.
- **Id design, not URLs:** the person holds `photo: {id, hash, w}`; edits accept only `photo: null`; any other photo value or photo-like key is refused. A file URL is `photoBase + photos/<dir>/<id>.webp` (`.t.webp` for the 128 thumbnail).
- **One save loop:** `casSave` serves edits and photos; a photo costs 3 writes (two files and the tree), counts in `stats.photos` for `monthlyPhotoCap` (200), and is refused as read-only when writes + 3 > 1500. Unused files are deleted after the response (`afterResponse`), best effort, logged.
- **Phone:** photo jobs live in IndexedDB (`veedu-photos`), one per person, newest wins; a job is sent only when no edits are pending or in flight, and an edit waits for a photo in flight. The phone shows its own picture (object URL) until the server's arrives.
- **Heavy code:** the cropper (react-easy-crop) is a separate 89 KB chunk loaded when the cropper opens; pica rides in it (the small thumbhash decoder for the blur is in the main bundle); the WebP encoder (WASM) is served from `/wasm/webp/` (copied by `scripts/copy-wasm.js`, committed, cached a year) and imported natively, never bundled.
- **Packages:** react-easy-crop, pica and thumbhash are dependencies (code review M2); `@jsquash/webp` stays a dev dependency, since its files are copied into `public/wasm/webp/<version>/` and committed. fake-indexeddb is a dev dependency for the job store tests.
- **Cropper's main button:** "Use this photo" is the black button. It is the one main action on that screen; the rule "never the black button" is read as applying to the person page.
- **Mock API:** photos are off in the in-page mock (no file host). The screenshot script's photo screens run only with `BASE_URL`.
- **Native:** web only (`canAddPhotos`); native shows no photo actions yet (`expo-image-manipulator` on production-readiness).

## Plan Change Log

- 28 Dec 2026 (Tony): WhatsApp's pattern. "Edit photo" (was "Change photo") and "Add photo" open one sheet: Take photo (camera), Choose photo, and Delete photo in red, last, with the safe-first confirm. Tapping the heading photo enlarges it (the 512 file on a dark backdrop; ×, backdrop or Escape closes; focus returns). UI only: no new storage reads beyond the 512 file the heading already loads.

## Review Triage Log

Round 1 (27 Dec 2026): code review (no criticals) and the built-screens UX audit (`photos-built-ux-audit.md`, pass with fixes). All fixed in one round:

- **M1 parallel uploads:** the two puts run together and are counted on every path after they happen: in the photo's save, or in a save of the counts alone when the photo is refused (409, 423, 429, or the same photo already saved) or its save loses every try (503). Files of an upload that is refused or not saved are deleted after the response unless a person uses the id. Uploads for one tree queue on an instance. Left: if even the counts-only save loses every try, two puts go uncounted (logged "photo puts not counted"); with the real jitter, 20 uploads at once from 20 instances all saved and counted in a test run.
- **M2 packages:** pica and thumbhash moved to dependencies.
- **Minors:** 1 photo actions only with `photoBase`, not read-only, not a placeholder; 2 no photo in Undo edits; 3 a `BLOB_PUBLIC_BASE` that names another store, and 11 a private store, turn photos off (503 photos-off, not retried); 4 tree delete removes photos first and keeps the tree (503 photos-not-deleted) if that fails; 5 a retry after a lost reply that finds another phone's newer photo saves over it (last save wins, as for edits; commented in `postPhoto`); 6 `readWebp` checks the first partition's size and says it reads the header only; 7 the encoder is served from `/wasm/webp/<version>/`; 8 decode at 2,048 px with `createImageBitmap` resize, JPEG 0.92 preview; 9 "Try a JPEG photo instead" for HEIC; 10 `Promise.all` for the puts.
- **UX audit:** Musts 1 to 3 and Shoulds 4 to 10 done; Later 11 (wording) and 14 (plan wording) done; 12 and 13 on the backlog.

## Verification

**Commands:**
- `cd app && npx vitest run` -- all pass
- `cd app && npx tsc --noEmit && npx tsc -p api --noEmit` -- no errors
- full local e2e on port 8797 with export dir `dist-ph` -- all pass
