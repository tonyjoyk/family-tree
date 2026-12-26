---
title: 'Veedu beta client: one shared family tree at a private link'
type: feature
ticket: ''
created: '2026-12-26'
status: built
baseline_revision: '20916553bba9f81586d34e38e3a3e0a8e2e04576'
route: oneshot
route_source: pinned
risk: high
review: quick
review_source: pinned
lenses_ran: []  # quick lens prompt written to plan-veedu-beta-client-quick.md; no subagent tool in this run
review_loop_iteration: 0
context:
  - _bmad-output/planning-artifacts/beta-shared-tree.md
  - app/AGENTS.md
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The app is built around a "me" viewer with local-only data. The owner shares one private link with family in the morning; everyone must see and edit the same tree (Kokkad family) with no viewer, no accounts.

**Approach:** Build the client half of the Veedu beta exactly to `beta-shared-tree.md` (S0 to S7 and its acceptance checklist): Expo Router routes under `/t/[key]`, a `RemoteTreeStore` talking to the wire contract (`POST /api/trees`, `GET /api/trees/:key`, `POST /api/trees/:key/edits`) with an optimistic AsyncStorage cache, a retrying edit queue and 30 s refresh, pure unit-tested derived views (generation rule, age sort, siblings, relative labels, duplicates, upcoming dates), a single theme tokens module (Route A palette and Hanken Grotesk as interim values, to be swapped for `design/veedu/tokens.ts`), and hide the old viewer routes under `src/legacy/`. Client only: never touch `app/api/`, `vercel.json` or `scripts/dev-server.js`. Do not commit.

</frozen-after-approval>

## Implementation Notes

Oneshot route: the spec is final and detailed, the owner is asleep and the deadline is hours; the coordinator integrates and commits. Risk high: it is the build family members use tomorrow.

Built:
- Routes `/`, `/t/[key]` (+ `share`, `family/[id]`, `person/[id]`, `add`, `edit/[id]`, `search`, `dates`), thin files re-exporting `src/beta/screens/*`. Old viewer routes moved (git mv) to `src/legacy/app/`, not routed.
- `src/beta/model/`: pure views (generations by BFS over the whole tree, by age, siblings, labels, duplicates within one letter, upcoming dates, search) and edit builders that match the server's merge rules. 30 tests.
- `src/remote/`: API client (ETag/304, wrapped or bare snapshot), `RemoteTreeStore` (optimistic, pending saves in storage, 1 s debounce, 10 s retry, focus refresh, 30 s poll only while visible and touched in the last 5 minutes, accept only higher versions, 423 read-only, per-request limits of 200 edits and 10 removals, a refused save is isolated and dropped alone), in-page mock server for local runs. 12 tests.
- `src/theme/veedu.ts` + `veeduTokens.ts` (copy of `design/veedu/tokens.ts`); `src/beta/ui/` kit matched to the comps; Hanken Grotesk; icons from `app-icon.svg`; `public/index.html` with noindex, manifest, focus ring.
- `scripts/beta-screenshots.js` walks S0 to S7 with checks; it also runs against the real server (`BASE_URL`), where it passed in full against `scripts/dev-server.js`.

Deviations from the spec are listed in the hand-back report.

## Review Triage Log

- Quick lens: could not launch a reviewer subagent (no subagent tool in this headless run). Prompt written to `plan-veedu-beta-client-quick.md` for the coordinator.
- Self-review against the server code found and fixed: (patch) the store sent every pending save in one request, so a long offline session over 200 edits or 10 removals would be refused (400) or have removals silently rejected, and the 4xx path then dropped every pending save. Now chunked to the limits; on a 4xx with several saves it sends them one at a time and drops only the refused one. Tests added.
- Comps side by side: fixed the S1 banner wording (the BETA tag replaces "Beta."), the S2 subtitle gap, "Add the first person" without the icon, "Oldest first" heading on By age, the yellow "Today" tag on Dates, a one-line link on S0c. Form errors now clear as soon as the field is fixed. Family-name search matches word starts only ("to" no longer finds the Chempakamattom family).

## Verification

**Commands:**
- `cd app && npx vitest run` -- expected: all tests pass (old and new)
- `cd app && npx tsc --noEmit` -- expected: no errors
- `cd app && EXPO_PUBLIC_BETA=1 npx expo export --platform web` -- expected: export succeeds
- `cd app && node scripts/beta-screenshots.js` -- expected: `screenshots/beta-*.png` covering S0 to S7 and 200% text, each inspected
