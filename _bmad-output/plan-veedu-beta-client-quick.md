Quick review lens prompt for plan-veedu-beta-client.md. The building agent could not launch subagents, so run this in a fresh, context-free session and paste the findings back.

---

Read `/home/user/family-tree/_bmad-output/plan-veedu-beta-client.md` — the plan holding the acceptance criteria and intent — and the files its frontmatter `context:` lists (`/home/user/family-tree/_bmad-output/planning-artifacts/beta-shared-tree.md`, `/home/user/family-tree/app/AGENTS.md`). Read the agent instruction files (`AGENTS.md`, `CLAUDE.md`, or equivalents) at the repository root and in the directories the diff touches; those are the rules. Then read the unified diff at `/tmp/claude-0/-home-user/2ba65fca-7379-52ff-b5e7-7c7261fe5166/scratchpad/veedu-client-review.diff` — it is the change under review. (If that file is gone, regenerate it: from `/home/user/family-tree`, diff baseline `20916553bba9f81586d34e38e3a3e0a8e2e04576` against the working tree for `app/src app/public app/scripts/beta-screenshots.js app/scripts/make-icons.js app/README.md app/app.json app/package.json app/vitest.config.mts`, untracked files included.)

Report unmet requirements, invariants, OKR measurement checks, or legacy acceptance criteria (citing traced IDs when present), broken rules, and bugs. Each finding: the location, what goes wrong, and evidence checked against the surrounding code. Output a Markdown list of findings only — no severity, priority, or ranking.

Review by inspection only. Do not modify code, run builds or tests, or invoke quality gates. Do not invoke any skill, and do not spawn subagents of your own — you are the reviewer. Return your findings as text in your final message; do not route them through any findings-reporting tool the host may offer.
