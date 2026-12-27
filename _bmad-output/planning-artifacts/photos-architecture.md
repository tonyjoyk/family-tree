# Profile photos: architecture note (beta)

Winston, 27 Dec 2026. Expands Step 1 of the approved plan and `photos-plan.md`. Status: approved for build. No code yet.

**Tony's decisions (27 Dec 2026):**
- Storage for the beta is the public Blob store with secret, unguessable links. Private storage stays on `production-readiness.md`.
- No wireframes (Tony: the flow is simple). Build straight from the design system. A UX audit checks the built screens (screenshots at 375px, 320px and 200% text) before anything goes live. Tony gets a video.
- Our call on the cache question below: 30 days, so a removed photo stops being reachable sooner. File names stay permanent.

## Where this departs from the approved outline
Four changes. Each fixes a real problem found in the code.

1. **One request uploads both files and updates the person.** The outline had two raw uploads, then an ordinary edit. Photo files use the same Blob "advanced operations" as tree saves: 2,000 a month for the whole store, and going over locks Blob for 30 days. Uploads that no edit follows would be uncounted, so a retry bug could lock every tree. In one request the server counts exactly, and a photo reference can only enter the tree together with its files.
2. **Photo files do not live under `trees/<key>/`.** Browsers load photo links directly, and people copy image links. A link holding the tree key would hand over edit access to the whole tree. The folder name is derived from the key and cannot be turned back into it.
3. **The person stores a photo id, not two URLs.** The snapshot carries one `photoBase`. Checking is one pattern, the server can never be tricked into deleting another tree's file, and a later move to private storage changes one value, not every person.
4. **Deleting a tree calls `list()` once.** Nothing else finds files that were uploaded but never linked.

## 1. Data
- Person: `photo?: { id, hash, w }`.
  - `id`: 22 characters, `[A-Za-z0-9_-]`, made on the phone with `crypto.getRandomValues`.
  - `hash`: thumbhash as base64, 40 characters or less.
  - `w`: side of the profile file in pixels, 128 to 512. Small crops are not enlarged.
- Snapshot: `photoBase`, for example `https://<store>.public.blob.vercel-storage.com/photos/<dir>/`. Profile is `<id>.webp`, list image is `<id>.t.webp`.
- `<dir>` is the first 22 characters of base64url HMAC-SHA256(`TREE_KEY_SECRET`, `photos:<key>`).
- Files are square. The circle is drawn by the avatar, so the square `Avatar` still works.
- **Edits endpoint:** `putPerson` accepts `photo: null` only, which removes the photo. Any other `photo` value, and any other photo-like key, is still refused. Only the photo endpoint sets a photo.
- **Merge:** `photo` is replaced whole. Last save wins. `null` deletes the field (the existing rule).
- **Old clients and old snapshots:** edits carry only changed fields, so an old client never sends `photo` and never wipes one. It shows initials. A person with no `photo` shows initials.

## 2. Upload
`POST /api/trees/:key/photos`, rewritten to `/api/photos?key=:key`. Body is `multipart/form-data`: files `photo` and `thumb`, text fields `person`, `id`, `hash`, `w`.

| Check, in order | Refusal |
|---|---|
| Key passes `verifyKey` (no storage call otherwise) | 404 |
| Body 256 KB or less (the existing `maxBodyBytes`; Vercel's own limit is 4.5 MB) | 413 |
| Each file is simple lossy WebP: `RIFF`, a length that matches, `WEBP`, `VP8 `. This format has no room for location data or animation | 415 |
| Profile 200 KB or less, square, side equals `w`. Thumb 20 KB or less, 128 × 128 (read from the header) | 415 |
| Fresh read of the tree: person exists and was not removed | 409 |
| Month's saves + 3 would pass 1,500 | 423 |
| Month's photos at 200 | 429 `photo-limit` |

Then:
1. Put both files: public, `image/webp`, cache one year, never overwrite. "Already exists" counts as success, so a retry is safe.
2. Save the tree with the same compare-and-swap loop as edits: set `photo`, add 3 to `stats.writes`, add 1 to `stats.photos`. If the person already has this `id`, save nothing.
3. Answer like the edits endpoint: `{ snapshot, overwritten, rejected }` and the ETag.

**Who may upload:** anyone with the tree key, the same as edits today. Any relative with the link can add, change or remove anyone's photo. We also host whatever image they upload at a public address. We check the format, not what the picture shows.

## 3. Delete
- After a tree save succeeds (edits or photos), the server compares photo ids before and after. Ids that no person uses any more are deleted, both files, after the response. Failures are logged.
- This one rule covers Change, Remove and removing a person.
- **Two phones change one photo at once:** saves go one after the other. The second save sees the first photo and deletes it. No file is orphaned. A file still in use is never deleted, because the list is worked out from the save that won.
- **Orphans:** files are put, then the tree save fails five times. Rare. No sweep in the beta.
- **Tree delete:** `list()` on `photos/<dir>/`, then delete everything. One advanced operation per tree delete, test trees included. `blobStore.ts` says "never calls list()"; that stays true for normal use.
- **Tests:** `e2e/cleanup.js` already deletes test trees, so photo folders go with them. The delete answer adds a `photos` count to check.

## 4. Limits
| What | Value | Why |
|---|---|---|
| Cost of one photo | 3 saves (2 files + 1 tree save) | Counted in the existing 1,500 a month, then read-only |
| `monthlyPhotoCap` | 200 a month per tree | At most 600 of the 1,500 |
| Body | 256 KB | Existing limit |
| Removing a photo | 1 save | Blob deletes are free |

## 5. Client
- **Lazy load:** the cropper, `pica` and the WebP encoder load only when someone taps "Add photo". The encoder WASM is roughly 300 KB (measure in Step 3). A build script copies it to `public/wasm/`, so it comes from our own site, with no CDN. Lists need only the tiny thumbhash decoder.
- **Pipeline:**
  1. Pick with `<input type="file" accept="image/*">`.
  2. Decode in the browser with the photo's rotation applied. iPhones handle HEIC themselves.
  3. Shrink to 2,048 px on the long side first. iPhones fail on very large canvases.
  4. Crop (square, circle mask on screen).
  5. Resize with `pica` to 512 and 128, on a white background.
  6. Encode WebP at quality 70 (tuned in Step 3).
  7. Make the thumbhash from the small image.
- **Offline queue:** one photo job per person in IndexedDB, holding both files and the id. Jobs run only when the edit queue is empty, so a person added offline exists on the server first. A newer photo replaces a waiting job. "Remove photo" cancels it. The job is deleted only after the server says yes.
- **While waiting:** the avatar shows the local picture. Files are about 50 KB, so the ring spins without a percentage.

| Case | What the person sees |
|---|---|
| Offline, or the server is busy | "Photo will upload when you're back online." Kept and retried |
| Photo can't be opened or prepared | "This photo couldn't be opened. Try another one." |
| 413 or 415 | "This photo couldn't be saved. Try another one." Job dropped |
| 409 | "This person was removed, so the photo was not saved." |
| 423 | The existing read-only message |
| 429 | "This month's photo limit is reached. Add more next month." |

## 6. Risks and open questions
- Metro may not bundle WASM or split the lazy chunk cleanly. Prove this first.
- Some Android phones can't open HEIC. They get the "couldn't be opened" message.
- The encoder must write plain `VP8 ` files. Check in the Step 3 script.
- A removed photo can stay reachable by its direct link until caches expire, up to a year. Is that acceptable, or should the cache be 30 days?
- A lost reply, then a change on another phone, then a retry within seconds can leave a link to a deleted file. The person shows initials. Never a wrong face.
- The server needs the store's public address (`BLOB_PUBLIC_BASE`). Confirm it against one real upload.
- Still public storage. Private storage and a sweep for orphans stay on `production-readiness.md`.
- Sally: no percentage on the ring, and photos wait behind unsaved edits.

## Build checklist
**Server**
- `app/api/photos.ts` (new) and a rewrite in `app/vercel.json`, placed before `/api/trees/:key`. Add a long cache header for `/wasm/(.*)`.
- `app/api/_lib/service.ts`: `postPhoto`; share the compare-and-swap loop with `postEdits`; delete unused photo ids after a save; `deleteTree` empties the photo folder; `toSnapshot` adds `photoBase`.
- `app/api/_lib/validate.ts`: `photo` may be `null` only; checks for the photo fields.
- `app/api/_lib/applyEdits.ts`: `setPhoto(doc, personId, photo, now)` and `photoIds(doc)`.
- `app/api/_lib/webp.ts` (new): header checks and size reading.
- `app/api/_lib/keys.ts`: `photoDir`.
- `app/api/_lib/limits.ts`: `monthlyPhotoCap`, `photoMaxBytes`, `thumbMaxBytes`.
- `app/api/_lib/types.ts`: `Person.photo`, `TreeStats.photos`, `Snapshot.photoBase`.
- `app/api/_lib/store.ts`, `blobStore.ts`, `memoryStore.ts`, `fileStore.ts`: put bytes with a content type, list by prefix, public base address.
- `app/api/_lib/env.ts`: `BLOB_PUBLIC_BASE`.
- `app/scripts/dev-server.js`: serve photo files.

**Client**
- `app/src/beta/model/types.ts` and `app/src/remote/api.ts`: `photo`, `photoBase`, `postPhoto`; `snapshotFromWire` must keep both.
- `app/src/remote/RemoteTreeStore.ts` and new `app/src/remote/photoJobs.ts`: the IndexedDB queue and the local picture.
- `app/src/beta/photo/` (new): `crop.tsx`, `encode.ts`, `upload.ts`.
- `app/src/beta/ui/kit.tsx`: `Avatar` and `PersonRow` take a photo.
- `PersonScreen.tsx`: Add, Change, Remove.
- `app/scripts/copy-wasm.js` (new) and `package.json`.

**Tests and docs**
- vitest: WebP checks, counting, both caps, the retry that saves nothing, delete on replace, two phones, tree delete, queue order.
- `app/e2e/12-photos.test.js`; `cleanup.js` reports the photo count.
- `production-readiness.md`: add the orphan sweep.
