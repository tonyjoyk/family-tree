# Plan: four brand mood boards, then the first working app

Status: running from 26 Dec 2026. Tony is away from the laptop, so everything runs locally with no Miro uploads. The boards go up on Miro, or on the Obsidian board, later.

## Goal

Four mood boards that Tony can compare. Each one shows:
- the brand: name, mark, palette, type, illustration and voice;
- the five key screens in colour.

All four are simple, calm and minimal, with the touch of playfulness from Tony's two reference screenshots (`reference/`). He should be able to open them from a local folder.

## Where to look

| What | Path |
|---|---|
| Compare all four routes | `design/moodboards/index.html` (open in a browser) or `design/moodboards/png/index.png` |
| One route | `design/moodboards/route-a-thread/index.html` (likewise b-veedu, c-circles, d-canopy) or `png/route-*.png` |
| The strategy behind them | `design/moodboards/brand-strategy.md` |

## Steps and who does them

The strongest agent is used only for strategy. A second agent does the review and the final QA. A lighter agent does the build work.

| # | Step | Agent | Output |
|---|---|---|---|
| 1 | Brand strategy: foundation, naming, four routes, board spec | **Strategy agent** (done) | `brand-strategy.md` |
| 2 | Review the strategy against Tony's brief and the tested UX rules, and write this plan | **Review agent** (done) | this file |
| 3 | Shared foundation: local fonts (@fontsource, so it works offline), `shared/board.css`, `shared/phone.css` with the five screens driven by CSS variables, a contrast checker and a render script. Build route A end to end as the reference | **Build agent** | `shared/`, `route-a-thread/`, `render-moodboards.js`, `check-contrast.js` |
| 4 | Routes B, C and D in parallel, each copying route A's structure | **Build agent** x3 | `route-b-veedu/`, `route-c-circles/`, `route-d-canopy/` |
| 5 | Comparison page, PNG exports (2x), screens exported one by one for Miro | **Build agent** | `index.html`, `png/` |
| 6 | Visual QA of every board PNG against the spec and section 0 rules, with targeted fixes | **Review agent** | fixes, and the QA notes appended here |

## Review notes from step 2 (review agent)

- The strategy keeps the tested layout frozen (section 0), so the routes change only the brand layer. That is right: usability tested on the wireframes carries over.
- The four routes really are different: Thread is close to the references, Veedu is Kerala-home warm, Circles is the concept as brand, Canopy is botanical. Each stays inside "calm, white space, black button, a wink".
- The contrast bar is 7:1 for text, per the UX spec. The builders verify every quoted ratio with `check-contrast.js` instead of trusting the document.
- Religious imagery is limited to a plain candle or lamp, and that choice is an open question for Tony (ormma symbol).
- The names (Bandham, Nammal, Thanal) and their Malayalam spellings need an elder's check. The boards label them as working names.

## Questions for Tony, when he is back

1. Ormma symbol: candle (A), lit lamp (B), a ring with a dot (C), jasmine (D), or words only?
2. A Malayalam name, or "Kokkad Family" on every route?
3. Is a non-black centre block OK (cream in B, forest green in D), or should the tested black block stay?
4. Is 7:1 still the text contrast bar? It rules out the lighter grey subtext seen in the references.

## Then: first working app (v1)

Built in `app/`, following kickoff decision D18: React Native + Expo + TypeScript, with one TypeScript kinship engine.

- **v1 scope.** Runs locally with seeded sample data (the wireframe family), and no server yet. It covers:
  - Home "My family";
  - re-centring on any relative (the deep path);
  - person details;
  - search;
  - add a relative;
  - Dates;
  - the "Who is using" viewer switch.
- **Styling.** The B&W kit tokens, kept in one theme file, so the chosen mood board route can be applied later by swapping tokens.
- **Kinship engine.** Unit-tested: viewer-relative "You call" terms, side, relationship line and married-in.
- **Verification.** Tests pass. The Expo web build renders each main screen in Playwright, and the PNGs are compared with the wireframes.
- **Agent use.** A **senior build agent** builds the data model, the kinship engine and the app skeleton (correctness-critical). A **build agent** builds the screens from the wireframes. A **review agent** reviews.
- **Later, not in v1:** PowerSync / Supabase sync, sign-in, and photo upload to a server.

## QA notes from step 6 (review agent, 26 Dec)

All four boards and the comparison page are built, and I checked each one section by section in the renders.

| Route | Verdict | Watch |
|---|---|---|
| A Thread (Bandham) | Polished; the thread illustrations are charming | Closest to the references, so it may feel least "ours" |
| B Veedu (Kokkad Family) | The warmest and most Malayali; the house and lamp illustrations are strong | Serif titles need a check at 200% with elders. The 28 px Malayalam row wraps |
| C Circles (nammal) | The cleanest; the brand is the concept | Abstract. The ormma illustration (a ring with a dot) is very quiet |
| D Canopy (Thanal) | Fresh and gentle | The mark reads a bit like a table lamp or mushroom at large size. Jasmine can look like berries |

Builders changed some tokens, each to meet the 7:1 text bar. All changes are listed in each route's README:
- **All four routes:** muted text darkened slightly.
- **Route B:** laterite darkened, and a separate gold for the NEW tag.

Two contrast "fails" in the shared checker (B: NEW tag, D: accent 2) are false alarms. The checker assumes a different accent mapping from the one those routes use. Each route's `contrast.json` checks the real pairs, and they pass.
