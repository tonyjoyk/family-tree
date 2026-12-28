# Veedu

Veedu is a family tree app for phones. A family records everyone and how they are related in one shared tree that the whole family can open and update. It is built for people aged 10 to 80 and over: large text, plain words, simple steps.

- **Use it:** https://veeduapp.vercel.app. Start a new family tree, or join your family's tree with its name and family code (5 numbers). It is free while it is in beta.
- **Who can see a tree:** anyone with the tree's link, or its name and family code, can see and change it. There are no logins and no passwords, so share the link and the code only with family.
- **Website:** a one-page introduction with short clips of the app is in [`website/`](website/) (copy and section plan in [`website/COPY.md`](website/COPY.md)).
- **Licence:** MIT, see [`LICENSE`](LICENSE). The licence covers the code. It does not cover the Veedu name or logo (the files in `brand/`): please give your own copy a different name and mark.

## Run it on your computer

This builds the web app, then serves it with the API on http://localhost:8787, storing trees as files in `app/.data/`:

```bash
cd app && npm install && npx expo export --platform web && npm run dev:api
```

Tests, run from `app/`. The end-to-end tests need the local server running and Playwright installed:

```bash
npx vitest run
npm run test:e2e
```

## Run your own Veedu

The hosted Veedu runs on two free plans: **Vercel** serves the app and its small API (`app/api/`), and **Supabase Storage** keeps the trees and photos. You can do the same with your own accounts.

1. **Supabase:** create a project, then a **public** storage bucket (Veedu uses the name `veedu`). Every tree and photo is stored under a long secret path, so the bucket must not allow listing. Copy the project URL and its secret (service) key.
2. **Vercel:** import this repository as a new project and set its Root Directory to `app` (`app/vercel.json` holds the build settings).
3. **Environment variables** in the Vercel project (names only here; never commit the values):

| Name | What it is |
|---|---|
| `STORE_BACKEND` | `supabase` |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Your Supabase secret key. Mark it as sensitive |
| `SUPABASE_BUCKET` | The bucket name (default `veedu`) |
| `BLOB_PUBLIC_BASE` | The bucket's public address, ending in `/`: `<SUPABASE_URL>/storage/v1/object/public/<bucket>/`. Photos stay off without it |
| `TREE_KEY_SECRET` | A long random secret that makes each tree's private link. Changing it later breaks every link and photo |
| `ALLOW_TREE_CREATE` | `1` to let people start new trees, `0` to stop new trees |
| `MAX_TREES` | Optional: how many family trees can be found by name (default 50) |

4. Deploy (`npx vercel deploy --prod` from the repo root, or push to the branch Vercel watches), then open your address and start a tree.

`app/api/_lib/env.ts` lists every setting the API reads. Free plans have limits (Supabase free projects pause after 7 days with no visits); see `_bmad-output/planning-artifacts/hosting-decisions.md` for how the hosted Veedu is set up and what to check before relying on it.

## Docs

- Spec: `_bmad-output/planning-artifacts/beta-shared-tree.md`
- Decision record: `_bmad-output/planning-artifacts/decision-beta-shared-tree.md`
- Design: `design/veedu/DESIGN.md`, rules `design/veedu/RULES.md`, screen copy `design/veedu/UX-COPY.md`
- QA report: `_bmad-output/qa-report-veedu-beta.md`

- **Design board (Miro):** https://miro.com/app/board/uXjVEGfATO4=/
  - Round 1 holds the concepts, journeys, scenarios and requirements.
  - Round 2 starts at the "Round 2" title. It holds the kickoff, the information hierarchy, the flows and the kit.
- **Chosen direction before the beta:** Concept A, "Circles of closeness" (the Veedu beta does not centre on a viewer). Tap a person and the view re-centres on their family. Everything scrolls vertically, and there are no carousels.

## Where things are

| What | Where |
|---|---|
| Product kickoff (BMAD: PM, UX, architect) | `_bmad-output/planning-artifacts/kickoff-meeting.md`, `kickoff-brief.md`, the two `kickoff-position-*.md` files |
| UX design specification (the hierarchy, rules and screen inventory) | `_bmad-output/planning-artifacts/ux-design-specification.md` |
| Usability scenarios S1 to S12 and personas | `_bmad-output/planning-artifacts/usability-scenarios.md` |
| Walkthroughs, audit and decision record | `usability-walkthrough-round2.md`, `ux-audit-round2.md`, `decision-record-round2-usability.md`, `usability-walkthrough-round3.md` |
| Black and white wireframes (HTML source) | `design/wireframes/round2/html/` |
| Rendered screens (framed for Miro, and raw 375 px at 2x) | `design/wireframes/round2/png/`, `design/wireframes/round2/png/raw/` |
| Component kit (CSS, and notes for designers) | `design/wireframes/round2/kit.css`, `design/wireframes/round2/KIT-NOTES.md`, `html/00-kit.html` |
| Miro hand-off (what is on the board, what is left) | `design/miro-manifest.md` |

## Screen flows

These are the Round 2 wireframe flows. The beta's screens are in its spec.

| Flow | Screens |
|---|---|
| A. Deep path: "What is my cousin's son called?" | A1 to A8 |
| Other viewers (grandmother at 200%, married-in son-in-law) | A9 to A11, F1 |
| B. Search | B1 to B6 |
| C. People who marry in | C1 to C5 |
| D. Add and edit | D1 to D11 |
| E. States (name not added, in memory, dates) | E1 to E4 |
| G. Large text (200%) | G1 to G4 |

## Working on the wireframes

Render the screens and check they are black and white:

```bash
node design/render.js
```

```bash
python3 design/check_grayscale.py
```

`node design/render.js A5` renders only the screens whose name contains "A5". Each screen sets its title, caption and height in `<meta>` tags. See the header of `design/render.js`.

BMAD Method v7 is installed. Its agents live under `.claude/skills/` (Sally for UX, John for product, Winston for architecture), and its outputs go to `_bmad-output/`.
