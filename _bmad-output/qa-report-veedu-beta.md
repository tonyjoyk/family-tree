---
title: "Veedu beta: automated end-to-end QA report"
author: BMAD QA (bmad-qa-generate-e2e-tests, headless run)
date: 2026-12-26
covers: beta-shared-tree.md (acceptance checklist 1 to 15), architecture-beta-shared-tree.md (wire contract)
---

# Veedu beta: automated end-to-end QA report

## Result in one paragraph

90 automated tests in 10 suites cover every item on the acceptance checklist plus the API contract. On the current code (commit `b8a8799`, deployed to https://veedu-family.vercel.app at 21:14:42 UTC), **no critical bugs**. **One major bug** is still open: at 200% text, a long family name in the person header is cut off. It is new in `b8a8799`. Four minor bugs are also open. Locally, 86 tests pass and the 4 known bugs fail as expected, the same in two runs in a row. On production, every flow works end to end: create, share, add every relative, edit, remove, duplicates, search, dates, two phones at once, offline and back, deep links, bad links. The live run used 15 throwaway trees, and **all 15 were deleted** (each now answers 404).

The one major bug from the original build (BUG-1: a blank screen when you open the edit form for the first time while offline) **is fixed** in `b8a8799`.

## What was tested, and how

- **Runner:** `node:test` with the Playwright library (`require('playwright')`). No new dependency, and no browser download. Chromium runs headless at phone size.
- **Files:** `app/e2e/01-start.test.js` to `app/e2e/10-api.test.js`, the shared helpers in `app/e2e/helpers.js`, and the clean-up tool `app/e2e/cleanup.js`.
- **Run:** `cd app && npm run test:e2e`. `BASE_URL` defaults to `http://127.0.0.1:8787` (`npm run dev:api` after `npx expo export --platform web`). For production: `BASE_URL=https://veedu-family.vercel.app npm run test:e2e`.
- **Data:** each suite makes its own throwaway tree. Most suites seed it with one `POST /edits` batch. The tree is deleted after the file runs (`DELETE /api/trees/:key` with the admin token). Every tree is written to `app/e2e/artifacts/tree-ledger.jsonl`, which is gitignored because it holds the tokens. After an interrupted run, `npm run test:e2e:cleanup` deletes anything left behind, and `node e2e/cleanup.js --check` lists it.
- **Known bugs** are marked with `todo` (node:test's expected failure). They run and report, but they don't fail the run. When a bug is fixed, the test starts passing.
- **Product code touched for the harness:** none. Repo changes: two npm scripts in `app/package.json` (`test:e2e`, `test:e2e:cleanup`) and one line in `app/.gitignore`.

**Environments.** During this run, another session was changing the app and redeploying it. To get stable results, local runs used a clean export of a commit (`git archive`), built into a separate folder and served by `scripts/dev-server.js` on its own port.

| Run | Code | Where |
|---|---|---|
| Local, original | `111f79d` (= `b042e6c` for app code) | dev server, file storage |
| Local, final | `b8a8799` (fix commit) | dev server, file storage |
| Live, final | production, last-modified 21:14:42 UTC (deployment of `b8a8799`, `dpl_8YJwgc7X6CVeNhQifnmgpmkaJC91`). The deploy was the same before and after the run (21:34 to 21:39 UTC) | https://veedu-family.vercel.app |

An earlier live run started at 21:12 and was stopped after 2 suites, because production was redeployed mid-run (21:14:42). Its 2 trees are deleted and are counted in the 15.

## Pass/fail per suite

Counts are pass / expected failure (known bug) / unexpected failure.

| # | Suite | Tests | Local `111f79d` | Local `b8a8799` (2 runs) | Live `b8a8799` |
|---|---|---|---|---|---|
| 1 | Start a tree, link page, copy link, WhatsApp, S1, add, rename and remove a family, empty Search and Dates | 9 | 9/0/0 | 9/0/0 | 9/0/0 |
| 2 | First person; father, mother, wife, husband, son, daughter, brother, sister; brother for someone with no parents ("Name not added"); edit every field; remove with children; form checks | 15 | 15/0/0 | 15/0/0 | 14/0/1, then 15/0/0 on rerun (a test timing bug, fixed in the test) |
| 3 | Seniority (3 generations, married-in wife, unlinked person, contradictory link); By age (rough age, unknown last); S1 counts | 7 | 7/0/0 | 7/0/0 | 7/0/0 |
| 4 | Duplicate panel: "same person" links, "new" adds, checked on Save, full-name match | 6 | 6/0/0 | 6/0/0 | 6/0/0 |
| 5 | Search by called name, full name and family; Dates: today first, months, ormmas, no birthday for people in memory | 8 | 8/0/0 | 8/0/0 | 8/0/0 |
| 6 | Two phones: parallel edits to different people both survive; reload; poll ("Updated just now."); same person, "Someone else changed…" | 6 | 6/0/0 | 6/0/0 | 6/0/0 |
| 7 | Offline edit synced on reconnect; status line: Opening, Saving…, Saved, offline, "Couldn't save" with Try again; kept across a reload | 6 | 5/1/0 (BUG-1) | 6/0/0 (**BUG-1 fixed**) | 6/0/0 |
| 8 | Every route as a deep link and after a reload; trail in the address; remembered tree on `/`; bad, forged and malformed links; removed person or family; robots and headers; forbidden copy | 6 | 6/0/0 | 6/0/0 | 6/0/0 |
| 9 | 200% text at 360px, 320px reflow, 200% zoom, iPhone SE, Pixel 7: no sideways scroll, 48px targets, no console errors; keyboard focus ring; names; state | 11 | 7/3/0 (BUG-2, 3, 4)* | 7/4/0 (BUG-2, 3, 4, 5) | 7/4/0 (BUG-2, 3, 4, 5) |
| 10 | API: 201, 200, 304, 400, 404, 405, 413, 403; noindex and no-referrer; merge; spouse symmetry; loops; tombstones; 10-delete limit; deleteFamily; overwritten; 8 parallel batches; DELETE | 16 | 15/0/0* | 16/0/0 | 15/1/0 (BUG-6, live only) |
| | **Total** | **90** | **84 pass, 4 known bugs** (88 tests then) | **86 pass, 4 known bugs** | **85 pass, 5 known bugs** (after the suite 2 rerun) |

\* The BUG-5 test and the split of the 304-header test were added after the original-build runs.

Timings seen on production: a change from one phone appeared on the other phone, with no reload, after **58 seconds** (polls are now every 60 s). 8 parallel edit batches all landed with no 503s and nothing lost.

## Bugs

### Still open on `b8a8799` (production)

**BUG-5: at 200% text, a long family name in the person header is cut off.** Severity: **major**. Status: **fixed in the final round** (deployed as `dpl_BxnjXYaQ53o4xULFze69WhTmipHn`); it was new in `b8a8799`.
- Repro: open any person born in a family with a long name (for example "Chempakamattom") at `/t/<key>/person/<id>?textScale=2` on a 360 × 780 screen.
- Expected: "Chempakamattom family" wraps inside the screen (acceptance 15: "no sideways scroll, no cut text").
- Actual: the link runs to x = 376px on a 360px screen. "Chempakamattom" is cut off at the right edge, and the 200% zoom check shows the same. Chempakamattom is one of the owner's own family names.
- Screenshots: `app/e2e/artifacts/local-bug-5-s3-header-200.png`, `app/e2e/artifacts/live-bug-5-s3-header-200.png`.
- Test: `09-a11y-phones.test.js`, "a long family name in the person header wraps instead of being cut off (BUG-5)".

**BUG-2: choices don't tell screen readers which option is selected.** Severity: minor (WCAG 4.1.2). Status: **fixed in the final round**.
- Repro: open a family page, the edit form or Dates, and inspect the "By seniority / By age" radios, the "Man / Woman" and "With us / In memory" radios, and the bottom tabs.
- Expected: the selected radio has `aria-checked="true"` and the current tab has `aria-selected="true"`.
- Actual: neither attribute is set (`accessibilityState` is not mapped to ARIA on web). The choice is visible (a black fill and a tick), but a screen reader can't tell which one is chosen.
- Screenshot: none (the bug is in the markup). Test: `09-a11y-phones.test.js` (BUG-2).

**BUG-3: "Add his name" on a "Name not added" father doesn't work from the keyboard and is announced as disabled.** Severity: minor. Status: **fixed in the final round**.
- Repro: add a brother to someone with no parents, open that person, press Tab until "Add the name of X's father" has focus, then press Enter.
- Expected: the form "X's father" opens.
- Actual: nothing happens. The link sits inside the row, and the row is a disabled Pressable (`aria-disabled="true"`). A mouse or touch tap works.
- Screenshots: `app/e2e/artifacts/local-bug-3-add-his-name-keyboard.png`, `app/e2e/artifacts/live-bug-3-add-his-name-keyboard.png`. Test: `09-a11y-phones.test.js` (BUG-3).

**BUG-4: at 200% browser zoom on a phone (a page 188px wide), some content is cut off.** Severity: minor. This is narrower than the WCAG reflow width; 320px passes. Status: **fixed in the final round**.
- Repro: use a 188 × 406 viewport, or zoom a 375px phone page to 200%. Open `/?new=1`, `/t/<key>/add?anchor=<id>&relation=daughter`, or `/t/<key>/edit/<id>`.
- Expected: nothing wider than the screen.
- Actual: the Start illustration is 224px wide. The Day / Month / Year row ends at 208px, and "With us / In memory" at 209px, so the Year field and "In memory" are cut off. On `b8a8799` the S3 header overflows too (BUG-5).
- Screenshots: `app/e2e/artifacts/local-fail-zoom200-start.png`, `local-fail-zoom200-s4.png`, `local-fail-zoom200-s5.png`, `local-fail-zoom200-s3.png`. Test: `09-a11y-phones.test.js` (BUG-4).

**BUG-6: on production, the API's 304 answer has no privacy headers.** Severity: minor (a 304 has no body to index). Status: production only; the local server sends the headers. **Won't fix for the beta:** Vercel's edge strips every non-cache header from a 304 (even its own Strict-Transport-Security), so nothing the function sets survives. The only workaround changes the API contract.
- Repro: `GET /api/trees/<key>` and read the ETag (it comes back as `W/"s1"`). Then `GET` again with `If-None-Match: W/"s1"`.
- Expected: the 304 has `X-Robots-Tag: noindex, nofollow` and `Referrer-Policy: no-referrer`, as every API answer should.
- Actual: the 200 has both. The 304 has `X-Robots-Tag: null`, `Referrer-Policy: null` and `X-Content-Type-Options: null`; only `Cache-Control: private, no-cache` and `ETag: "s1"` are present.
- Screenshot: not applicable (seen with a fetch probe on a live test tree). Test: `10-api.test.js`, "The 304 answer carries the same privacy headers (BUG-6 on production)". It is marked expected-to-fail only when `BASE_URL` is production.

### Fixed by the `b8a8799` deploy

**BUG-1: opening a screen for the first time while offline gives a blank page, which stays blank after reconnecting.** Severity: **major**. Status: **fixed in `b8a8799`** (passes locally and live).
- Repro on `111f79d`: open a person while online, turn the network off, then tap "Edit Joy's details".
- Expected: the edit form opens, and the save is sent when back online.
- Actual on `111f79d`: the route's code chunk (`[id]-….js`) can't load, so the page is completely white. Turning the network back on doesn't help; only a reload does.
- Screenshot: `app/e2e/artifacts/bug-1-offline-edit-blank-111f79d.png`. Test: `07-offline.test.js` (BUG-1). It is now a normal regression test.

## Observations (not bugs, for the product owner)

- **Acceptance 14 says "within 30 seconds".** On production, a change reached the other phone in 58 seconds, because polls are now every 60 s. The architecture proposed "within a minute". Opening the page or reloading it shows changes at once.
- **Two people editing the same person:** the details are merged field by field. Phone B's full name survived phone A's later save of a different field. The spec said "last save wins, for the whole person". The new copy ("Both changes were kept; where you both changed the same detail, yours was saved") matches what the app does.
- **Copy that changed from the spec in `b8a8799`**, all deliberate:
  - The bad-link screen now says "We couldn't find this family tree." with "Ask the person who sent you the link to send it again…", and the button is **Start a new family tree**.
  - The wife and mother form asks "Her family before she married", with the row "A new family".
  - The tests follow the new copy.
- **The forbidden-copy check passes on every route:** no "your cousin", "You call", "My family", "Using as" or "Who is using".
- **The original build passed every functional flow.** Its only failures were BUG-1 to BUG-4.

## Live test trees

- **15 trees** were made on production: 2 in the stopped run, 12 in the final run, and 1 in the rerun of suite 2. The limit was about 15.
- Every one has a "deleted" entry in `app/e2e/artifacts/tree-ledger.jsonl`, `node e2e/cleanup.js --check` reports `0 tree(s) still present`, and a direct `GET /api/trees/<key>` returns **404 for all 15**.
- The parallel-stress tests (suite 6 and suite 10's parallel batches) ran once each in the final live run.

## Commands

```sh
cd app
npx expo export --platform web && npm run dev:api        # local server on :8787
npm run test:e2e                                          # all 10 suites against BASE_URL (default :8787)
BASE_URL=https://veedu-family.vercel.app npm run test:e2e # production (makes ~12 throwaway trees, deletes them)
npm run test:e2e:cleanup                                  # delete trees an interrupted run left behind
node --test e2e/06-two-phones.test.js                     # one suite
```


## Final round (after `8eb148d`)

BUG-2, 3, 4 and 5 are fixed. Enter now opens every link in the app, not only "Add his name". Results: vitest 461/461; e2e locally 90/90 pass; e2e on production 89 pass, 0 fail, 1 expected failure (BUG-6). All 12 live test trees were deleted.
