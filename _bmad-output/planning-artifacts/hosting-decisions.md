# Veedu hosting: decisions and how it is set up

The record of where Veedu runs, why, and what to revisit before production. Plain language first, settings after. No secrets in this file.

## In plain words
- **The website** (the screens you see) runs on **Vercel**, free plan. Unchanged.
- **The family trees and photos** are saved in **Supabase Storage**, free plan, since 28 Dec 2026. Before that they were saved in Vercel's own storage (Vercel Blob).
- **The code** is in GitHub (`tonyjoyk/family-tree`, public). **The real family data file** for the demo is in a separate private GitHub repo (`tonyjoyk/veedu-family-data`) and never goes in the public one.
- The website and the storage are two separate services. The website's server talks to the storage with a secret key that only lives in Vercel's settings.

## What happened and what we decided (timeline)
| Date | What | Decision |
|---|---|---|
| 27 Dec 2026 | Vercel suspended its free storage ("limits exceeded"). Cause: our own live test runs, each creating and deleting many test trees and photos, used up the month's storage actions. Every tree went offline, Tony's included. No data was deleted. | Stop testing against the live site except one short smoke check per release (`WAYS-OF-WORKING.md`, "Free plan budget"). |
| 28 Dec 2026 | Tony wants to stay on free plans and see the live app now. Options compared: Vercel Pro (paid), waiting for Vercel's monthly reset, Cloudflare R2 (free, needs a card), Supabase (free, no card). | **Supabase Storage, free plan.** The old trees stay locked in the suspended Vercel store; Tony does not need them. Only the new demo tree is loaded. |
| 28 Dec 2026 | Supabase project created by Tony: `veedu`, region **East US (North Virginia), us-east-1**, chosen to sit next to Vercel's servers (Washington, iad1) so each save is fast. Public bucket `veedu`. | Database features are not used. Safe defaults: new tables not exposed automatically; row-level security on for new tables. |

## Why Supabase for the beta
- **No cap on storage actions** (the limit that broke Vercel). Free plan limits are size (1 GB) and downloads (5 GB a month); a tree is a few KB and a photo about 50 KB.
- No card needed; Tony already had an account.
- Easy to switch back: one setting.
- **Known catch:** free Supabase projects **pause after 7 days with no activity**. Any family opening the app counts as activity. If it pauses, open the Supabase dashboard and click **Restore** (about 1 to 2 minutes).

## How it is set up (settings)
**Vercel project `veedu-family` → Settings → Environment Variables** (names only):
| Name | What it is | Secret? |
|---|---|---|
| `STORE_BACKEND` | `supabase` (switch back to Vercel storage by setting `vercel`) | No |
| `SUPABASE_URL` | `https://vkwktiswokiudigrxhzz.supabase.co` | No |
| `SUPABASE_BUCKET` | `veedu` | No |
| `BLOB_PUBLIC_BASE` | `https://vkwktiswokiudigrxhzz.supabase.co/storage/v1/object/public/veedu/` (photo links) | No |
| `SUPERBASE_SERVICE_KEY` | Supabase secret key (saved with this spelling; the code also reads `SUPABASE_SERVICE_KEY`) | **Yes**, Sensitive |
| `TREE_KEY_SECRET` | Makes each tree's private link; **changing it breaks every tree link and photo folder** | **Yes** |
| `ALLOW_TREE_CREATE` | `0` normally; `1` only while we test or load a tree | No |
| `BLOB_READ_WRITE_TOKEN` | The old Vercel storage key (unused while `STORE_BACKEND=supabase`) | Yes |

**Code:** the app saves through one small connector. `app/api/_lib/supabaseStore.ts` talks to Supabase; `app/api/_lib/blobStore.ts` talks to Vercel; `app/api/_lib/env.ts` picks one from `STORE_BACKEND`. Every tree version is saved as a new file that is never changed, and "two saves at the same moment" is settled safely (one wins, the other retries; nothing is lost; covered by `app/api/__tests__/supabaseStore.test.ts`).

**Privacy model (beta):** the bucket is public, and every tree and photo sits behind a long, unguessable path made from the tree's private link. Same model Tony chose for Vercel ("public store, secret links").

**This session's network allowlist** (Claude Code environment, not the app): `vkwktiswokiudigrxhzz.supabase.co` and the old Vercel store host were added so tests can load photos.

**Many family trees (28 Dec 2026, built, not live; `multi-tree-mvp-plan.md`):**
- New files in the same bucket, all under folders named from `TREE_KEY_SECRET`: `find/<secret>/` (one tiny file per findable tree; its name holds the tree name, base64), `find-ids/` (search id to tree key) and `guard/<secret per tree>/` (wrong family codes, at most 20 per tree per hour, cleared after an hour). An unauthenticated list of the bucket answered 400 on 28 Dec 2026 (status only checked); keep it that way (no public "list" policy on `storage.objects`).
- New setting `MAX_TREES` (default 50): findable trees allowed. Two new functions, `api/find.ts` and `api/join.ts` (6 of the free plan's 12).
- **Every new tree counts toward `MAX_TREES`,** with a code or not (a mark file per tree under `tree-marks/<secret>/`). Trees made without a code are still accepted (the app always sends one now; tests use none). Trees made before this release are not counted.
- Rate limits are in-function and per instance (best effort); the per-tree pause is the one that holds across instances. Vercel's Hobby plan allows one WAF rate-limit rule per project (fixed window, 10 s to 10 min, by IP): use it on `/api/join`.

## Before production (decide then)
- **Private storage:** move trees and photos to a private bucket and serve them only through our server after checking access.
- **Plan:** Supabase Pro (no pausing, daily backups) or stay free with a weekly "keep awake" visit; or Cloudflare R2 (never pauses, needs a card).
- **Backups outside storage:** today the backups are every 50th saved version inside the same bucket.
- **The old Vercel store:** once its allowance resets, its trees can be read again. Copy or delete them, then remove `BLOB_READ_WRITE_TOKEN` and the old store.
- **Rename the key** to the standard `SUPABASE_SERVICE_KEY` (optional; both work).
- See also `production-readiness.md`.

## Many family trees: live 28 Dec 2026
- Live at https://veeduapp.vercel.app (commit b263485). veedu-family.vercel.app now redirects there (308, path kept).
- `ALLOW_TREE_CREATE=1` in production (Tony approved). It stays the kill switch: set it to `0` and redeploy to stop new trees; links, search and codes keep working.
- `MAX_TREES` not set, so the cap is 50.
- Vercel Firewall: one rate-limit rule "Join by code: rate limit", `/api/join`, 10 per minute per IP (Hobby allows one rule).
- Live smoke passed: create with code, find, wrong and right code, owner set-code, `DELETE /code` refused (405), delete with search cleanup (a deleted tree can show in search for up to a minute on a warm instance; joining it then says it is no longer here).
- The owner's family tree has a family code set through the owner-only endpoint (value kept outside the repo).

## Website: getveedu.vercel.app (28 Dec 2026)
- Separate Vercel project `getveedu` (Tony's choice: its own address, not inside the app). Static files from `website/` (commit b968ba2); `website/.vercelignore` keeps out `review/`, `tools/` and `COPY.md`.
- Deploy: copy `website/` from a tested commit (git archive) to a scratch folder, `vercel link --project getveedu`, then `vercel deploy --prod`. No environment variables; nothing touches the app or its data.
- The page links to the app at https://veeduapp.vercel.app and to the public repo. Clips use sample data only.
