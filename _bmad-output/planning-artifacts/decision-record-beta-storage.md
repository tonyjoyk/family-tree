---
title: "Decision record: the beta stores each shared tree as one Vercel Blob snapshot with conditional writes"
template: decision-record
version: 1.4.0
category: decisions
description: "Storage and API for the Veedu beta: one shared tree behind a private link, with no accounts, on the Vercel Hobby plan."
status: accepted
created: "2026-12-26"
updated: "2026-12-26"
---

# Decision record: the beta stores each shared tree as one Vercel Blob snapshot with conditional writes

## Status
Accepted on 26 Dec 2026 by Winston (architect) for the overnight beta. A later record will supersede it when accounts arrive.

## Context
- The owner wants one shared family tree at a private link by morning. There are no logins and no "me". Everyone with the link edits the same data.
- Expected scale: 10 to 30 testers, 50 to 300 people, a few hundred edits in month 1.
- The only storage set up is the Vercel Blob store `veedu-beta` (public, iad1) on a Hobby team. Hobby includes 2,000 advanced and 10,000 simple Blob operations a month. If the team goes over a limit, Blob is locked for 30 days.
- Vercel Blob now supports `ifMatch` conditional writes and `ifNoneMatch` conditional reads (`@vercel/blob` 3.x).
- This sandbox cannot reach `blob.vercel-storage.com`. An Upstash install from the CLI was blocked here.

## Decision drivers
1. Correct under concurrent edits.
2. Stays inside the Hobby free limits, with a hard stop before the 30-day lockout.
3. Buildable tonight with the services already provisioned.
4. Keeps the existing in-memory `FamilyRepository` model and the kinship engine unchanged.

## Options considered
| Option | Verdict |
|---|---|
| One snapshot per tree, overwritten with `ifMatch` (CAS) | **Chosen.** One read and one write per batch, atomic, no index needed |
| Versioned snapshot paths plus a "latest" pointer | Rejected. Finding the latest version needs `list()` or `head()` probes, and CAS already removes the need |
| One blob per record | Rejected. Loading takes many operations, and a batch cannot be atomic |
| Upstash Redis (free) through the Marketplace | Deferred. It needs a browser terms step and was blocked here. It is the first upgrade |
| Edge Config | Rejected. It allows about 100 writes a month |

## Decision
We will store each tree as `trees/<key>/tree.json` in Blob and change it only through three Node functions.
- Each edit batch does a fresh read, applies merge rules with last-writer-wins per field, and writes with `ifMatch`. It retries on a precondition failure.
- Reads use the CDN-cached blob (`cacheControlMaxAge` 60). Polling is gated so that cache misses stay at about one a minute while anyone is active.
- Keys carry an HMAC so that forged keys cost no Blob operations.
- The server refuses writes after 1,500 a month.
- Details are in `architecture-beta-shared-tree.md`.

## Consequences
- Good: no new vendor; concurrent batches never lose each other's records; month-1 budget estimate is about 33% of advanced and about 44% of simple operations.
- Cost: other viewers see a change within about 60 to 90 seconds, not the 30 seconds in UX acceptance check 14. Two people editing the same field at once: the last save wins.
- Cost: anyone with the link can edit or delete. Backups every 50 versions and a limit of 10 deletes per batch reduce the damage.
- Cost: the Blob path can only be tested on a Vercel preview deploy, not from this sandbox.
- Risk: heavy, unusual use (more than about 155 active hours a month) could reach the simple-operation limit. The owner checks Blob Observability on day 3.

## Confirmation
- vitest covers `applyEdits` (merge, symmetric spouses, delete clean-up, tombstones, cycles), key mint and verify, and the client diff and adapter.
- On the preview deploy: two parallel edit batches both land; a stale-ETag write retries; a forged key returns 404 without any Blob operation.
- Blob Observability stays under 50% of both operation limits after week 1.

## Links
- `architecture-beta-shared-tree.md` (solution design)
- `beta-shared-tree.md` (UX spine)
- `app/src/store/repository.ts` (the `FamilyRepository` interface)
- Vercel docs: Blob pricing and limits; conditional writes (both checked 26 Dec 2026)
