# Kickoff position paper: Architecture (Winston)

**For:** Tony, John, Mary, Sally. **Date:** 6 Dec 2026. **Status:** position for debate, not a decision record.

**My stance in one paragraph:** this is a small graph (3,000 people fits in memory on any phone) with a hard language problem (kinship terms) and a hard social problem (many editors, one truth). Keep the data model tiny and explicit, compute everything else on device, make the kinship engine a pure, tested library, and keep AI as an optional helper that turns words into paths. Boring tech wins here.

---

## 1. Domain model

Three stored record types plus reference tables. Everything else is computed.

**Person**
| Field | Notes |
|---|---|
| `id` | ULID, generated on device (offline-safe) |
| `legal_name`, `called_name`, `aliases[]` | aliases hold spelling variants and pet names (Kunjumol, Kunjumole) |
| `name_ml` | optional Malayalam script |
| `gender` | `male`, `female`, `unknown`. Required for kinship terms; `unknown` degrades the term, never blocks saving |
| `birth` | `{date?, year?, age_recorded?, age_recorded_on?}`. Same as Simple's "Age or DOB": store the age plus the date it was recorded so it keeps ageing correctly |
| `life_status` | `living`, `in_memory`, `unknown` |
| `death` | `{date?, year?}`. "Ormma" date is derived from this, not stored twice |
| `photo_id` | pointer to a media record (thumb + full) |
| `house_id` | family-of-origin label, see below |
| `is_placeholder` | true for "Name not added" people |
| `version`, `updated_at`, `updated_by`, `deleted_at` | sync and audit |

**ParentOf** `{parent_id, child_id, kind: birth|adopted|step, sibling_rank?}`
- `sibling_rank` is a sparse integer (10, 20, 30) so a sibling can be inserted without renumbering.
- Elder/younger is resolved in this order: exact dates, then birth years, then estimated age, then `sibling_rank`, else **unknown**.
- Invariants checked on device and server: no cycles, at most two `birth` parents, a parent is not younger than the child (when known).
- **Rule:** siblings only exist through a shared parent. If we know two brothers but not their father, we create a placeholder father. No separate SiblingOf edge, so there is one source of truth.

**Union** (my upgrade of SpouseOf) `{id, partner_a, partner_b, start_date?, order?, end: none|divorce|death, end_date?}`
- A Union is an edge with its own identity, because a household, a divorce and a remarriage all hang off it.
- Remarriage is simply a second Union. `order` or `start_date` sorts them; the current one shows first.

**House** `{id, name, aliases[]}` (Kokkad, Chiramel, Vadakkel, Puthenpurakkal)
- Stored explicitly on each Person as `house_id`. Prefilled from the father when adding a child, always editable.
- Not derived at read time: real families have exceptions (adoption, mother's house kept, renamed houses).
- A table, not free text, so "Chiramel" groups and searches cleanly and spelling variants collapse to one label.

**"Married in" is derived, viewer-relative, never stored.**
- A person is "married in" for the viewer when they share **no common ancestor** with the viewer, and the path to them crosses a Union with a blood relative.
- Why not "has no parents recorded": Lissy has her father Ouseph and brother Shaju recorded, so that test breaks the moment someone adds a birth family.
- Why not a separate linked graph per family: two graphs means two sync scopes, duplicate people at the seams, and cross-graph queries. One graph, with `house_id` for labels, is simpler. Her birth family are ordinary nodes reached through her.
- **Scope rule for birth families:** store an in-law's parents and siblings (one hop). Deeper birth-family branches are allowed but not encouraged in the UI.

**Unknown people: two kinds, keep them distinct.**
- **Virtual slot** (not stored): the UI shows "Add Dad's mother" where a parent edge is missing. Costs nothing.
- **Stored placeholder** (`is_placeholder = true`): we know she existed and have something to say (in memory, a kinship term, a child linked to her). Ammachi is this kind. Renders as "Name not added" with the inline "Add her name" action.

## 2. Relationship computation

**Path:** shortest path from viewer to person over ParentOf (both directions) and Union. Cost is lexicographic: fewest Union hops first, then fewest total hops. That prefers blood paths and avoids "my cousin's wife's brother's ..." routes when a blood route exists. On 3,000 nodes this is a single BFS in a few milliseconds.

**Canonicalise the path into a kin code** using standard notation: `Fa Mo Br Si So Da Hu Wi`, with `e`/`y` for elder/younger.
- Reduction rule: `Fa.So` (where So is not the previous node) becomes `Br`, and so on.
- Tony to Annu: `Fa.Fa.So.Da` becomes `Fa.eBr.Da`, eldest of four.

**Two renderers, both table-driven over the kin code:**
| Output | Built from | Example |
|---|---|---|
| English role | generation distance + side (paternal/maternal = first step) + kin code read aloud + rank words (eldest/youngest when the parent has 3 or more siblings) | "Cousin, Dad's eldest brother's daughter" |
| Malayalam term | lookup on kin code + relative age + viewer gender where it matters | `Fa.eBr` = Achachan, `Fa.yBr` = Kochachan, `Fa.ySi` = Ammayi, `Mo.Br` = Ammachan |

**Relative age has two different anchors, and the engine must know which:**
- For parents' siblings it compares to the **parent** (Achachan vs Kochachan).
- For cousins and siblings it compares to the **viewer** (Annu Chechi because Annu is older than Tony).
- For younger people below the viewer's generation the "term" is the called name (Kunjoottan).

**When elder/younger is unknown:**
- Do not guess. Return the term as `ambiguous` with both candidates: "Achachan or Kochachan?"
- The English role drops the rank word ("Dad's brother").
- The UI offers "Add birth order". This turns missing data into a gentle prompt, not a wrong answer at a wedding.

**Family overrides, in precedence order:**
1. per-person override ("everyone calls Josekutty Valiyappachan")
2. family-wide kin-code override ("in our family `Fa` is Appa, not Achan")
3. community default table (Syrian Christian Kerala to start)
4. English role plus called name as the last fallback

**Multiple paths** (cousin marriages, people related twice): show the primary path; keep the second as "Also: ..." on the detail view.

**Performance:**
- Load the whole graph into memory at app start from SQLite: about 2 MB at 3,000 people.
- On every sync or edit, recompute one table per signed-in viewer: `viewer_relation(person_id, path, kin_code, role_en, term_ml, ambiguous)`. A full recompute is tens of milliseconds, so skip incremental cleverness.
- This cache is the offline index used by cards, sections and kinship search. Re-centring never needs a long path search, only 1 to 2 hops from the centre.

## 3. Re-centre view composition

One pure function: `buildCentredView(centreId, viewerId) -> Section[]`. It returns a typed view model and is unit-testable without UI.

| Section | Query (from centre C) | Order |
|---|---|---|
| Focus | C plus viewer relation | |
| Spouse(s) | Unions of C | current first, then by `order`/start; ended ones labelled |
| Children | ParentOf children of C, **grouped by Union** when there is more than one | birth order |
| Parents | ParentOf parents of C (birth first, then step/adopted) | father, mother |
| Siblings | other children of C's parents; half-siblings flagged | birth order, C shown in place |
| Grandparents | parents of parents | paternal then maternal |
| Birth family | only if C is married in for the viewer: C's parents, siblings, House label | "From the Chiramel family" |

**Household definition:** `Household(U) = {U.partner_a, U.partner_b} + children whose birth parents are both partners, or whose other parent is unknown`. Children of an earlier Union form their own household. A single parent with children and no Union is a household of one adult.

**Ask that pays off for the wedding flow:** in the Children section, render each **married child as a household strip** (child + spouse + their kids). From Achachan you then see Kunjoottan and Chikku without opening Annu. Tony's five-step path becomes four. Re-centre results for the last 20 centres sit in an LRU cache, so Back and Undo are instant.

## 4. Search

All three modes run offline against local indexes. AI is never required.

1. **Name search (fuzzy, Manglish-aware)**
   - Index called name, legal name, aliases and House name.
   - Normalise to a "skeleton key": lowercase, collapse doubled letters, drop a trailing `e`, merge `oo/u`, `th/t`, `zh/l`, `kk/k`, `ee/i`.
   - Then trigram plus edit-distance ranking (SQLite FTS5 trigram, or an in-memory index at this size).
   - Kunjumole, Kunjumol and Kunjumoll all hit the same key.
2. **Kinship term search:** "Ammayi" goes to the term table plus overrides, then to kin codes, then to people via `viewer_relation`. Exact and instant.
3. **Relationship phrase search:** a small **deterministic grammar** handles dad/father/appa, mom/amma, brother, sister, son, daughter, husband, wife, 's, of, elder/eldest/younger. "dad's sister's daughter" becomes `Fa.Si.Da` and evaluates to a set of people. I expect this to cover the large majority of real queries.

**Where AI fits:**
- **Use AI only as a fallback translator.** Free-form or messy voice input ("the one who married Annu", "Appu's sister") goes to an LLM that must return `{"path": ["Fa","Si","Da"]}` or `{"anchor_name": "Annu", "path": ["Hu"]}`, validated against the grammar. The deterministic engine then resolves people.
- **What the model sees:** the phrase, and optionally a short list of called names to resolve. It never sees the graph and never returns people directly.
- **Options:**
  - cloud LLM when online
  - on-device models where the OS provides them (Apple Foundation Models, Android AICore/Gemini Nano on supported phones; verify coverage)
  - platform speech-to-text for the mic
- **Offline fallback:** grammar parser plus "Did you mean" chips. Keep AI out of the critical path so the wedding-hall case never depends on signal or a model.

## 5. Offline-first sync and multi-user editing

**Recommendation: SQLite on device + PowerSync + Postgres (Supabase), with a thin server write handler.**
- Reads are fully local. Writes go into a local queue and upload when online.
- **Attribute edits:** merged per field, last writer wins per field. Two people editing different fields of the same person both succeed.
- **Structural edits** (add parent, add Union, delete, merge duplicates): sent as idempotent operations and validated on the server by the **same kinship/invariant library** the app uses. A rejected operation comes back to the device as a plain message ("Your change to Lissy could not be saved: she already has a father recorded").
- **Deletes:** soft deletes only.
- **Audit:** an append-only `change_log` (who, when, entity, before, after) written server-side. It powers a "History" view per person and admin revert.
- **Duplicates:** a "Merge people" admin operation that re-points edges and keeps aliases. Search-before-create (the Simple pattern) prevents most duplicates.

**Roles:**
- `admin`: two or three family keepers. They invite, approve, merge, revert and manage overrides.
- `member`: signed in, linked to their own Person node, can add and edit.
- A per-family invite code plus admin approval. Phone OTP sign-in.

**Privacy:**
- One family = one data scope; nothing is public.
- Photos sit in a private bucket behind signed URLs.
- Living minors: no photo upload without a parent/admin flag. Optional hiding of exact birth dates.
- Removing a member (for example after a divorce) revokes sync and wipes local data at next launch.
- Design for India's DPDP Act: a deletion request path and consent at sign-up.

**Photos:**
- Resize on device to about 1024px plus a 256px thumbnail, uploaded through a queue.
- Thumbnails for the whole family pre-download (3,000 x ~20 KB, about 60 MB). Full size loads on demand.
- A "Get ready for an event" sync button.

| Option | One-line trade-off |
|---|---|
| PowerSync + Postgres (pick) | Mature SQLite sync for RN and Flutter; server keeps authority and audit; a paid service, or self-host |
| Custom op log + REST sync | Full control and cheap to run; we own the hard parts (retries, partial sync, schema migration) |
| Firestore offline | Fastest start; weak local querying for a graph, vendor lock-in, security rules get complex |
| CRDT (Automerge, cr-sqlite) | Automatic merges; graph invariants (two fathers, cycles) and moderation get harder; overkill at this write volume |
| WatermelonDB + own backend | Fast RN local DB; RN-only, and we still build the sync server |

## 6. Stack recommendation

**Pick: React Native with Expo (dev builds, EAS), TypeScript end to end.** This is from memory; verify current SDK versions before committing.

Rationale:
- **One TypeScript kinship engine** runs on the phone, in the server write validator, and in the LLM tool wrapper. Kinship rules are the core IP, and having one copy prevents drift.
- **Accessibility:** RN renders real native views, so TalkBack and VoiceOver get platform semantics, and system font scaling flows through.
  - We must test 200% text on both platforms.
  - Ban `allowFontScaling={false}`.
- **Lists:** FlashList for the vertical virtualised list, with short non-virtualised horizontal household rows inside.
- **Images:** expo-image (disk cache, placeholders).
- **Fonts:** bundle Noto Sans Malayalam.
- **Offline DB:** PowerSync's RN SDK over SQLite (op-sqlite or expo-sqlite), or Drizzle on SQLite if we go custom.

| Option | Verdict |
|---|---|
| React Native + Expo | Recommended: shared TS engine, native a11y tree, large hiring pool |
| Flutter + Drift/PowerSync | Equally viable. **Choose it if the team already writes Dart.** Strong rendering; accessibility is via its own semantics layer, which is good now but needs the same 200% testing |
| Native Kotlin + Swift | Best platform fidelity at double the cost; not justified for one family app |

**Team skills decide ties.** If the builders know Flutter, take Flutter and port the engine to Dart, keeping the server validator in Dart or duplicating it with shared test vectors.

## 7. What architecture needs from UX, and what is expensive

**Asks of Sally and John:**
- **Every label is relative to the signed-in viewer.** When re-centred on Achachan, is Annu "Cousin" (to Tony) or "Daughter" (to the centre)? I propose: section headers relative to the centre ("Children"), card roles relative to the viewer ("Cousin"). Please confirm.
- **Adds start from a slot** ("Add Dad's mother", "Add a child to Achachan"), never from a free-floating person. That keeps the graph connected and the edge type unambiguous.
- **Search before create** on every add.
- Capture **gender** and **birth order** in the add flow: an age-or-DOB toggle, and a "where does she come among her brothers and sisters?" ordering step.
- **Design the ambiguous-term state** ("Achachan or Kochachan? Add birth order").
- A visible **sync state** ("Updated 2 days ago", "3 changes waiting to send") and a pattern for "change could not be saved".
- **Bounded sections:** "See all (14)" beyond about 8 items, so views have predictable size at 200% text.

**Expensive UX choices (cost driver, then cheaper alternative):**
- **Open-ended path search over any phrase.** Cheap if bound to the grammar; expensive and flaky if every phrasing must work. Ship the grammar first and add AI later.
- **Horizontal strips inside a virtualised vertical list.**
  - Cost: nested scrolling, TalkBack/VoiceOver focus order, swipe traps, and layout at 200% text.
  - Cheaper alternative: keep strips to households (8 people or fewer), make them non-virtualised, and **fall back to a vertical stack when font scale is above about 150%**.
- **Malayalam terms for every edge case** (in-laws of in-laws, step and half relations, spouses of cousins, regional variants). Cover a core table of about 60 kin codes and fall back to English role plus called name. Overrides cover the rest.
- **Two relation labels on every card** (to viewer and to centre): doubles text height at 200% type.
- **A zoomable tree or graph canvas:** large accessibility and layout cost. Concept A rightly avoids it.
- **Undo:** undo of a re-centre is cheap (navigation stack). Undo of an edit is a new reverse operation, so treat it as a separate, explicit feature.

## 8. Risks and open questions for Tony

**Risks**
1. **Data entry burden.** 500 to 3,000 people will not be typed in on phones. We need a seed path: spreadsheet/CSV import, GEDCOM import, or an admin web screen. Highest delivery risk in my view.
2. **Kinship term variation.** Terms vary by community, region and household. For example, some Syrian Christian families use "Achachan" for father. If overrides are not easy, people will distrust the app.
3. **Wrong answers in public.** A confidently wrong term at a wedding is worse than "not sure". The engine must prefer `ambiguous` over guessing.
4. **Sensitive structures:** divorce, remarriage, adoption, estrangement. Wrong display hurts people. We need a policy and admin tools before launch.
5. **Duplicates and contested edits** from many editors. This is a governance problem as much as a technical one.

**Open questions**
1. Which team skills do we have, Dart or TypeScript? This settles section 6.
2. Who are the admins, and can any member edit anyone, or only their own branch?
3. Do children around age 10 get their own accounts, or use a parent's device?
4. How deep do in-law birth families go: parents and siblings only, or more?
5. Are adoption and step relations in v1?
6. Is Malayalam script in v1 or later?
7. Is cloud AI acceptable for privacy, given family names may appear in phrases? Is there a budget for it?
8. Hosting budget, and data residency in India?
9. One family per app install, or could other families sign up later? This changes tenancy design now.
