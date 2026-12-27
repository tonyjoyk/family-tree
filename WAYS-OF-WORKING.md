# Ways of working: quality without wasted tokens

How Veedu work is split between models and agents, and how to keep token use low without cutting quality. Every session and every agent follows this. Model tiers are named by role, not by product name:

- **Strategy tier:** product thinking, design decisions, UX audits, rules.
- **Build tier:** building, drawing wireframes, code review, fixes.
- **Fast tier:** mechanical edits, QA walkthroughs, log checks.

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

- **Agents share one checkout and one git index.** Commit only your own files with an explicit pathspec (`git commit -m "…" -- <paths>`), never `git add` then a bare `git commit`, which sweeps in another agent's staged work.
- **Deploy only a tested commit, from a clean checkout** (`git worktree add <dir> <commit>`, copy `.vercel/`, deploy from there). Never deploy the shared working folder: another agent's unfinished work may be in it.
- **Live tests use the real storage quota.** The production Blob store is on the free plan; on 27 Dec repeated full live e2e runs (each creates and deletes many trees and photos) exceeded its monthly operation limit and Vercel suspended the store, taking every tree offline, the owner's included. Run the full live suite at most once per release; during fix rounds run only the affected suites; prefer local e2e for everything else; never run live photo suites repeatedly.
- **Never run `e2e/cleanup.js` while another live test run is going.** It deletes every open tree in the shared ledger, including trees a running suite still needs. QA agents clean up only after all other runs have finished.

## 4. Process per feature (unchanged)

Strategy tier writes the spec → build tier draws wireframes → Tony sees them → strategy tier audits → build tier builds → independent code review (build tier) and built-screens UX audit (strategy tier) → the builder fixes both → fast tier QA on the live site → videos → live. Nothing goes live until the audit passes and the live tests pass.

## 5. Watch list

- Token use per feature is reported by each agent when it finishes. Batch 1 used about 2.2M tokens across 11 agents, of which about 1.06M went on wireframes and their two audit rounds. Aim to bring a feature of that size under 1.5M.
- If a phase needs a third round, stop and ask why before running it.
