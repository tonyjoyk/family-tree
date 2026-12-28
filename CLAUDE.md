# Veedu

Before planning or delegating work, read `WAYS-OF-WORKING.md`: how work is split between model tiers and agents, and how to switch between them without wasting tokens. Design rules are in `design/veedu/RULES.md` and `design/veedu/DESIGN.md`; **all screen copy follows `design/veedu/UX-COPY.md`** (short, plain, result-first; check its list before drawing, building or auditing); the app's own notes are in `app/AGENTS.md`.

**Never run tests against https://veedu-family.vercel.app except a smoke run after `node app/scripts/blob-budget.js`.** The free plan's storage allowance is shared by every family; see "Free plan budget" in `WAYS-OF-WORKING.md`.
