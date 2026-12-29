# Overnight batch 1: code review before going live

Date: 29 Dec 2026. Read-only review of 297a673, e13cf5c, 856f115, 305a7d6, 4b03cd7, edc1ba1.

Checks, run on the current working tree (another agent has uncommitted changes in it, under api/ and e2e/): `npx vitest run` passed 1177 of 1177 tests in 53 files; `npx tsc --noEmit` and `npx tsc -p api --noEmit` were clean. The e2e suites were not run because they need a live server.

## Verdict

Opening Edit on an existing person and saving without touching the age or date of birth changes nothing for any stored shape. Two small fixes should land before this goes live: M1, a birth year can be lost, and M2, the Back guard asks on the wrong page. The rest can wait.

## Must fix before live

### M1. Typing in the Age box deletes a known birth year, even when the same age is typed back
- Where: `app/src/beta/model/ageBirth.ts:69-74` (`typeAge`), called on every keystroke from `PersonFormScreen.tsx` (`onAgeChange`).
- How it fails: Edit someone born `1956-08-14`. The Age box shows 70. The user taps it, deletes the 0 and types 0 again. The first keystroke has already set the year to ''. Save then writes `birthDate: '--08-14', ageRecorded: 70`. Because the birth date differs from its starting value, the field-level diff sends it to the server, and the real year is gone.
- People in memory are worse off. For them `shownAge` returns '' when a year exists, so the Age box looks empty and invites someone to type an age (for example, the age they died at). Doing so deletes the birth year.
- Related: if the stored date is year and month only (`1956-08`), typing an age leaves a month with no day. Save is then blocked with "Please type the day.", which makes no sense to someone who only typed an age.
- Fix (small, pure function, add unit tests):
  1. Do not clear the year while typing. Decide at save (or on blur): drop the year only if the typed age differs from the age the year gives.
  2. If the year is dropped and no day is left, drop the lone month as well, or keep the year.
  3. For people in memory, never let the Age box clear a year. Either disable or hide the box while a year exists, or ignore the typed age.

### M2. The Back guard asks on the wrong page when its screen is underneath another one
- Where: `app/src/beta/ui/backGuard.ts:51`. It uses `guards[guards.length - 1]` without checking that the screen is focused.
- The web Stack keeps earlier screens mounted, so a guard stays registered under pages opened on top of it.
  - Find screen: type a name, tap "Open X's page" (`FindRelativeScreen.tsx:241`, `router.push`). On the person page, the phone or browser Back asks "Discard the name you typed?". Closing the tab asks too.
  - Edit form: make a change, tap "In the tree twice?" (`PersonFormScreen.tsx:641`, also `:562`). On the Same Person page, Back asks "Discard your changes to Joy?". "Keep editing" leaves the user on the Same Person page, and every further phone Back asks again until they find the top-bar Back. "Discard" sets `leaving.current = true`, so when they get back to the form their typed changes are still there but no longer guarded.
- This is not a hard trap, because Discard always gets out. For an elder on Android, though, it reads as a loop.
- Fix: make each guard active only while its screen is focused. For example, `useBackGuard(() => navigation.isFocused() && dirtyRef.current && !leaving.current, …)` in both screens, or pass `navigation` into the hook. Add an e2e test: type on Find, open a person, press `page.goBack()`, and expect no sheet.

## Fix later

| # | Where | Issue | Fix |
|---|---|---|---|
| L1 | `app/public/index.html:6` (`interactive-widget=resizes-content`) and `FindRelativeScreen.tsx:41-62,162` | On Android Chrome 108+ the page now resizes for the keyboard, so the Find screen's `useKeyboardHeight` returns null. The "add a new person" row is no longer held above the keyboard there (B-req 12): it falls back to being the last row in the list. Nothing breaks, but it quietly changes a feature that was designed on purpose. | Decide whether that is acceptable. If not, keep holding the row on Android by working from the `innerHeight` change. |
| L2 | `ui/keyboard.ts` `useKeyboardInset`, `ui/overlay.tsx:41` | Every `Sheet` adds its own visualViewport listeners, including hidden ones (the form has 6 or more), and each re-renders on every visual-viewport scroll while the keyboard is open on iOS. Pinch-zoom (scale > 1) can also lift an open sheet when no keyboard is showing. | Subscribe only while `visible`, and ignore readings when `vv.scale > 1.05`. Test on a real iPhone in Safari: e2e suite 23 only simulates Android by shrinking the viewport. |
| L3 | `backGuard.ts:51-58` | The browser's Forward button is also intercepted. The guard then calls `history.forward()`, which goes one entry further instead of back, so the URL and the router get out of step. It only happens on desktop, with a forward entry, on a form with changes. | Store a per-entry index in `history.state`, or compare `history.state.id` to tell Back from Forward, and only intercept Back. |
| L4 | `backGuard.ts:56-58` | `released` stays true if `history.back()` leaves the document. If that page then comes back from the bfcache, the next Back goes through once without asking. | Reset `released` on `pageshow`. |
| L5 | `familyPage.ts` `partnerFold` (folded state) | When the person under a married son or daughter is the other parent but not a spouse (`kind: 'parent'`), or when there is a second spouse, and there are children, the folded row reads only "Children: Jose and Mary". The other parent appears on screen nowhere: they are only in the screen-reader label, Search and the count. | Name that partner in the folded line, for example "With Elsa · Children: Jose and Mary". |
| L6 | `FamilyScreen.tsx` folded lines and `pending` | Married lines start folded on every page. Someone just added under a married son shows (through `pending`), but after that window, or after a reload, folds away again. An elder may think the person was lost. | Write an "open" fold choice for that line when someone is added into it. |
| L7 | `ageBirth.ts` `applyBirth` | Clearing the year in the date sheet keeps the age it worked out, so the person is saved as "about 70". That is reasonable, but the user is never told. | Optional: say so in the sheet's line. |
| L8 | `SearchDatesScreens.tsx` | The quiet "Add a new person" row after results does not pass the typed name. Before anything is typed, Search no longer offers any way to add someone (RULES 5.8 wants this). | Pass `{ name: q.trim() }`. |
| L9 | `PersonFormScreen.tsx` (existing before this batch) | A stored birth year earlier than 1800, or a future date, blocks every Edit save with an error on the date the user never touched. The old form did the same. | Accept stored values as they are, and only check dates the user has edited. |

## What is fine

**Age / date of birth (e13cf5c)**
- Every stored shape opens and saves unchanged when the field is left alone: full dates, `YYYY-MM`, year only, `--MM-DD`, a rough age, a rough age with `--MM-DD`, a malformed date, and a year with a stale `ageRecorded`.
- This holds because `updatePersonEdits` sends only the fields that differ from `fieldsOf(initial)`, and `ageRecordedOn` goes with `ageRecorded` only when the age changed.
- The form opens clean: it is not marked as changed until something changes.
- An age with a day and month saves as `--MM-DD` plus `ageRecorded`, with `ageRecordedOn` set to today, and server validation accepts it.
- This also fixes an older bug: the old form threw away a `--MM-DD` birthday when a rough age was set.
- The person page and Upcoming handle rough age plus day and month ("Birthday 14 August · about 70"; no "turns").
- The sheet works on a copy: Close changes nothing, and Done checks the date first.

**Back guard (4b03cd7)**
- Expo Router's own Back goes through `window.history.go` (`expo-router/build/global-state/browserHistoryAdapter.js`), which the guard patches, so in-app navigation is never caught.
- The capture-phase listener runs before the router's.
- A form with no changes is never caught.
- Pressing Back repeatedly re-opens the same sheet, never two sheets.
- Discard goes back exactly one step.
- Deep links and pushState are untouched.
- On native the hook does nothing, and beforeRemove still handles the hardware Back.
- No case was found where a user cannot leave.

**Keyboard (edc1ba1)**
- On desktop the inset is 0 (below the 80 px threshold), and it returns to 0 when the keyboard closes.
- The sheet's `maxHeight: 90%` works from the padded height, so its content scrolls within the space left.
- `KeyboardAvoidingView` is turned off on web.

**Family page 2A (856f115)**
- Nobody drops off the page. Folded partners and children are still reported through `onPath`, so Search and the opening of folds after an add still work. The top couple is unchanged, and the "not linked yet" section is unchanged.
- Fold choices are still keyed by the line key, so the phone's saved choices carry over.
- `aria-expanded` and the full spoken labels are present.

**Search (305a7d6)**
- `NobodyYet` is shared between Search and the find screen.
- `autoCapitalize="words"` only affects the keyboard's Shift: nothing typed is rewritten.
