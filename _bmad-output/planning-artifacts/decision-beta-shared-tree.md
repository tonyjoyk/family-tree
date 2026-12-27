# Decision: the family beta is one shared tree, with no "me"

Date: 27 Dec 2026

## Context
The family needs something they can open and fill in now. The earlier design centres every screen on the viewer, so each person must first say who they are. That is too much for a first test.

## Decision
- Drop the "me" or viewer concept for the family beta.
- Everyone with one private link sees and edits the same tree. You open it, see the families (Kokkad first), and tap through to anyone, including yourself.
- A family can be sorted by seniority (generation) or by age. (Superseded 27 Dec 2026: one fixed order, eldest generation at the top, with thin lines from parent to children; the switch is gone. design/veedu/RULES.md 5.5.)
- Labels are relative to the person shown, such as "Joy's son". There are no Malayalam kinship words in the beta, because they need a viewer.
- Name: Veedu. It is Malayalam for home and is easy for English speakers to say.
- Design: Plaid-inspired white, ink and teal (`design/veedu/DESIGN.md`).
- Hosting: Tony's Vercel account. Storage is Vercel Blob, as versioned snapshots. See [the storage decision](decision-record-beta-storage.md) and [the architecture](architecture-beta-shared-tree.md). The architecture records the move to versioned files.

## Privacy
- Access is by link. There are no logins.
- The link key is unguessable and signed.
- Pages are marked noindex.
- Creating new trees is switched off in production (`ALLOW_TREE_CREATE=0`).

## Deferred
- Logins and data ownership.
- Photos.
- Kinship words.
- The earlier first-run flow, O1 to O10. It stays in the repo and is replaced for the beta.

## Consequences and risks
- Anyone with the link can edit or delete, so it should be shared only with family.
- The Vercel Blob free tier limits the number of operations. Going over a limit can lock storage for 30 days.
- Changes reach other phones in about a minute.
