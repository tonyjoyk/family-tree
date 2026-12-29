# Ways of working: quality without wasted tokens

How Veedu work is split between models and agents, and how to keep token use low without cutting quality. Every session and every agent follows this. Model tiers are named by role, not by product name:

- **Strategy tier:** product thinking, design decisions, UX audits, rules.
- **Build tier:** building, drawing wireframes, code review, fixes.
- **Fast tier:** mechanical edits, QA walkthroughs, log checks.

## 0. Simple protocol for Tony (read this first)

1. **One main chat, one model.** Pick the main chat's model once (the build tier works well as the coordinator) and don't switch it mid-chat. Switching makes the new model re-read the whole conversation at full price.
2. **Ask for other models as helpers, not by switching.** Say "have the strategy model design this" or "use a cheaper model to test this". The main chat starts a helper that reads only the files it needs, does the job and reports back. The main chat stays small and on one model.
3. **Decisions live in files, not in chat.** Every choice gets written to a file in the repo (plan, audit, backlog, rules). Any chat or helper can pick up from the files alone.
4. **Start a fresh main chat at milestones,** or when the chat feels slow or long. First ask for a short handoff note ("write where we are and what's next"), then open a new chat and point it at that note and `CLAUDE.md`.
5. **Separate chats only for separate projects.** Don't run one chat per model on the same project: you'd be copying context between them by hand, and they'd drift apart.

## 1. What switching really costs

A model or agent knows only what is in its context window. Switching costs tokens in three ways:

| Switch | What happens | Cost |
|---|---|---|
| **Changing the model in a running session** | The conversation is kept, but the new model has no cache for it. Its first turn reads the whole conversation again at full price. In a long session that can be hundreds of thousands of tokens, every time you switch. | High, and grows with the session |
| **A new agent (subagent or fresh session)** | It starts empty. It reads the spec, rules and code it needs from files. | Medium: whatever it has to read |
| **Sending a follow-up to an agent that already did the work** | It keeps everything it read. It only reads the new message and the files that changed. | Low |

**Switching models is right.** Strategy and execution need different strengths. What costs money is switching often inside one long conversation, and making each new agent rediscover what the last one knew.

## 2. The right way to switch

1. **Switch at phase boundaries, not mid-task.** The phases are: decide (strategy) → draw → audit → build → review → fix → test live. Finish a phase, then switch.
2. **Hand over in a file, not in the chat history.** Each phase ends with a short written handoff that the next model reads instead of the whole conversation:
   - decide → `planning-artifacts/<feature>.md` (problem, decision, open questions);
   - draw → `design/wireframes/<feature>/README.md`;
   - audit → `planning-artifacts/<feature>-audit.md` (numbered findings with exact fixes);
   - build → `_bmad-output/plan-<feature>.md` plus commits.
3. **When changing the model in a long session, compact first,** or start a new session that reads the handoff file. Don't switch back and forth in a session that is already large.
4. **Keep one agent through one job.** The builder also does the fix rounds: send it the review findings as a follow-up message instead of starting a new fixer that re-reads everything.
5. **Fresh eyes only where they add quality.** A reviewer or auditor should be a new agent: not having seen the builder's reasoning is the point, and its re-reading is worth paying for. Everywhere else, reuse.

## 3. Building with quality, cheaply

- **Find problems before review, not after going live.** The builder checks its own screenshots at 375 px, 320 px and 200% text, and runs the wrap and accessibility e2e checks, before handing over. (In batch 1, text wrapping was found only on the live site and cost a whole extra round.)
- **One fix round per review cycle.** The code review and the UX audit run in parallel, and one agent fixes both lists together.
- **Short second audits.** If the fixes are small, the auditor re-checks only the changed frames or screens, not the whole set.
- **Smaller live test runs while fixing.** During fix rounds, run only the affected e2e suites plus a smoke test. Run the full suite once, before declaring a feature live.
- **Tight briefs.** Name the exact files and sections to read, say what is already ruled out, and cap the report length. Never paste whole files into a brief.
- **Reports are short and point to files.** Findings live in committed markdown; the chat gets a summary.

- **Strategy-tier helpers don't commit.** Their sessions add their own model name to commit trailers, which breaks the "no model names in the repo" rule. They leave files uncommitted; the main chat commits them.
- **Agents share one checkout and one git index.** Commit only your own files with an explicit pathspec (`git commit -m "…" -- <paths>`), never `git add` then a bare `git commit`, which sweeps in another agent's staged work.
- **A failing test must stop the deploy.** Run checks as separate steps and look at the result (or use `set -e`), never `tests | grep … && deploy`, where grep succeeds even when tests fail.
- **Deploy only a tested commit, from a clean checkout** (`git worktree add <dir> <commit>`, copy `.vercel/`, deploy from there). Never deploy the shared working folder: another agent's unfinished work may be in it.
- **Never run `e2e/cleanup.js` while another live test run is going.** It deletes every open tree in the shared ledger, including trees a running suite still needs. QA agents clean up only after all other runs have finished.

## The owner's family tree: the app wins (Tony, 28 Dec 2026)

Family members are adding people to the owner's tree through the app. What is added in the app always wins.
- **Hold:** never load, swap, wipe, prune or edit that tree from scripts (the private repo's import tool included) until Tony lifts it.
- The private family file stays as the reference and follows the app: fold app edits into the file, never the other way.
- Fix problems in how people are added through the app; don't add people from the backend.
- **Feedback notes** from Tony and the family live only in the private repo (`feedback-notes.md`), never in this public repo.

## Daily backups and restoring a tree (29 Dec 2026)

A Vercel cron (`app/vercel.json`, 21:30 UTC, about 03:00 in India) calls `GET /api/backup` with `Authorization: Bearer <CRON_SECRET>`. It copies the latest file of every tree and every keeper file (already sealed) into the **private** Supabase bucket `veedu-backups` (or `BACKUP_BUCKET`), under `YYYY-MM-DD/trees/<key>.json`, `YYYY-MM-DD/keepers/<name>.json` and `YYYY-MM-DD/manifest.json` (counts only). Photos are not copied. Folders older than 30 days are deleted, but only after a complete run that day, so failing runs never remove the last good backups. A run that is incomplete answers 500, which shows as a failure in Vercel's cron log; check the day's `manifest.json` for the counts. Code: `app/api/_lib/backup.ts`.

**Not backed up:** `find/` (search entries), `find-ids/`, `tree-marks/` (the tree count for MAX_TREES) and `guard/` (wrong-code counts). Restoring one tree, as below, is not affected: those files stay in the live bucket. If the whole live bucket were lost, restored trees would open by their link but could not be found by name until their search entry is made again, the tree count would start from zero, and wrong-code pauses would be reset.

**Restoring one tree is by hand and needs Tony's OK first.** For the owner's tree, the hold above applies too: what is in the app wins, so restore it only if Tony lifts the hold for that restore.
1. In Supabase Storage, open `veedu-backups/<date>/manifest.json` and check the run was `complete` (or that the tree's file is there).
2. Download `veedu-backups/<date>/trees/<key>.json`. Its `version` is the version it had that day.
3. Find the tree's latest live file: the highest `<n>` in `veedu/trees/<key>/s/<n>.json`. Never overwrite or delete a live file.
4. Set `version` in the downloaded file to `<n> + 1` and upload it as `veedu/trees/<key>/s/<n+1>.json`. Phones pick it up on their next poll; anyone who edits after that works on the restored copy. (Retention prunes old version files on later saves; the multiples of 50 stay.)
5. For a lost keeper file, upload `<date>/keepers/<name>.json` back to `veedu/keepers/<name>.json` unchanged.
6. Open the tree in the app and check it, then write what was restored, and why, in the private repo's notes (not here).

## Unattended runs (overnight): token limits

When Tony is away and the work runs on its own, keep quality but cap spend (Tony, 28 Dec 2026):
- **One build agent per queue**, working through items in order: no handover between items. Resume it rather than starting a fresh agent, unless its context is past ~600k tokens; then start a fresh builder with a short brief.
- **One review per batch, not per feature:** one code review and one built-screens UX audit for the whole batch, then one fix round. A second round only for must-fix findings.
- **Tests:** vitest and type checks after each item; the full e2e suite once at the end of the batch, and once more only after fixes.
- **Explorations:** one drawing pass and one audit; no further rounds until Tony has looked.
- **No polling, no "status" agents:** wait for completion notices.
- **Screenshots and images:** send only the frames needed to decide; small images in docs.
- Each agent reports its token use; the morning summary gives the total.

## Free plan budget: read before any live test

**Since 28 Dec 2026 trees and photos are stored in Supabase (free plan), not Vercel Blob; the website stays on Vercel (free). Full record: `_bmad-output/planning-artifacts/hosting-decisions.md`.** Supabase free has no cap on storage actions but limits space (1 GB) and downloads (5 GB a month) and pauses after 7 idle days, so the rules below still apply.

Veedu stays on Vercel's free plan for the beta (Tony's decision, 28 Dec 2026). Production storage (one Blob store) is shared by every family, and its monthly operation allowance is small. **On 27 Dec repeated full live test runs used it all up and Vercel suspended the store: every tree, Tony's included, went offline until the allowance reset.** Real family use is tiny next to the limit; only test traffic can break it, so:

- **Test locally by default.** Unit tests, the full e2e suite, screenshots, recordings and QA walkthroughs all run against a local server.
- **A live run is a smoke run:** `npm run test:e2e:smoke` (a few tests: one tree created and deleted, a handful of reads). No live photo suite.
- **The full live suite or the live photo suite needs Tony's say-so,** at most once per release.
- **Before any live run, check the budget:** `node scripts/blob-budget.js`. Stop if the store is flagged or suspended.
- **Never loop live tests while fixing.** Fix locally, then one smoke run.
- If the store is suspended: nothing can be read or saved until the allowance resets (date on Vercel's Usage page). Data is not deleted.

- **Copy is written to `design/veedu/UX-COPY.md` from the first draft.** Drawers and builders check its list before handing over; the UX audit checks it again.

## 4. Process per feature (unchanged)

Strategy tier writes the spec → build tier draws wireframes → Tony sees them → strategy tier audits → build tier builds → independent code review (build tier) and built-screens UX audit (strategy tier) → the builder fixes both → fast tier QA on the live site → videos → live. Nothing goes live until the audit passes and the live tests pass.

## 5. Watch list

- Token use per feature is reported by each agent when it finishes. Batch 1 used about 2.2M tokens across 11 agents, of which about 1.06M went on wireframes and their two audit rounds. Aim to bring a feature of that size under 1.5M.
- If a phase needs a third round, stop and ask why before running it.
