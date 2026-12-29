# Overnight batch 2: code review

Commits reviewed: f43fe2a, 35d525e, 0baea90, bf260c5, 789e90d, cec628e, 434733c, da36afc, 1656afe, 5f1e4a9, 6d12b23. This was a read-only review. Nothing was changed or committed, and production was not called.

Checks: `npx vitest run` gave **1184/1184 passed** (53 files). `npx tsc --noEmit` and `npx tsc -p api --noEmit` were both **clean**. The e2e tests were not run, because they need a live server.

## Verdict

**No must-fix issues before going live.** Opening a person and saving without changes leaves their stored data as it was. That covers names, `mainIsFull`, dates, rough ages and photos. Neither an older cached client nor an existing record can get an edit rejected by the server. There are two small fixes worth making before or soon after going live (S1, S2). Everything else can wait.

## 1. Data safety (checked first)

- **Untouched save sends nothing for the form's fields.** `updatePersonEdits` (app/src/beta/model/edits.ts:780-803) compares `formFields(fields)` with `formFields(initial)` and sends only what changed. It then puts `{...p, ...patch}`, which carries every stored field, including `mainIsFull` and `photo`.
- **Names.** The form opens with `calledName`/`legalName` as saved, and `mainIsFull: !!editing.mainIsFull`. When the flag is missing it counts as false, so the tile shows "Called name" and the second box is "Full name (if you know it)", the same as before. `sameNameTwice` runs on both sides of the diff in `formFields` (edits.ts:94). A legacy record with the same name in both boxes therefore keeps its `legalName` unless the user changes the names.
- **`mainIsFull` on the server.** validate.ts:55 treats it as `'bool'`, and `checkField` accepts `null` (validate.ts:79). A `null` value deletes the key (applyEdits.ts:315-318). Older clients never send the field. The server code that was live before this batch already kept it as a small unknown primitive (validate.ts:129-138). A rollback or deploy skew therefore loses nothing. Merges do not copy it (`NO_FILL`, applyEdits.ts:84).
- **Dates and ages.** `ageBirthStart` and `settleAge` use the same `ageFromYear`. An untouched alive person with a year gets the same age back, so the year is kept. For someone in memory the age box starts as `''`, so the year is kept. A rough age with no year is counted up to today on both sides of the diff, so nothing is sent. A year that fails `dateProblem` gives `fromYear == null`, so it is kept. The Ormma day is not changed unless the sheet's Done is pressed.
- **Photos.** Nothing in the form touches `photo`.

## 2. "From the date" locked age box

`ageBoxLocked = inMemory && !!birth.year` (ageBirth.ts:82). **It cannot block a legitimate edit.** The year can always be changed or cleared in the date sheet. Once there is no year the box can be typed in again. Switching back to "With us" fills the age in again (PersonFormScreen "Alive or in memory" onChange). Save runs `settleAge` with in memory, which returns `age: ''`, so a hidden age is never saved next to a year. Edit v2 with `field=birth` focuses the date box when the age box is locked. Low, and older than this batch: if someone goes from "With us" to In memory and then clears the year, the old age state comes back and is saved as a rough age for a person in memory.

## Findings, most severe first

### S1. Should fix soon (low risk, 5 minutes): "Take again" or "Choose another" can briefly crop the previous photo
app/src/beta/photo/PhotoCropper.tsx:40-73. When the new file arrives, the effect re-runs, but `src`, `area`, `crop` and `zoom` are not reset. Until the new image has loaded and `onCropComplete` fires, "Use this photo" is still enabled with the **old** canvas and area. A quick tap saves the photo that was being replaced. Nothing is lost, but it is the wrong photo.
**Fix:** give the cropper a key per file (`<Cropper key={…per file…} />` in PhotoFlow.tsx:152), or start the effect with `setSrc(null); setArea(null); setZoom(1); setCrop({x:0,y:0}); setFailed(false)`.

### S2. Should fix soon (UX safety): a different age silently drops the year, and the month too when there is no day
ageBirth.ts:90-96 and PersonFormScreen `onAgeBlur`. This is much better than clearing on every keystroke (M1 is fixed). But a slip, such as typing "7" for "72" and tapping elsewhere, still removes "1956" or "Aug 1956" from the date box. The only sign is the date box going empty, and there is no undo. For an older user this is the remaining way to lose a known birth year.
**Fix (later is acceptable):** show a grey line under the field, for example "1956 removed: the age you typed doesn't match. Undo", or clear only on Save. At least add the year to the Save toast.

### L1. Later: older cached clients show the swapped names with the old labels
An old bundle shows a `mainIsFull` person's `legalName`, which holds the called name, as "Full name", and its `realName` reads the boxes the old way. This affects display only. Saving keeps `mainIsFull`, because the full record is spread. It goes away when the client updates. If cache life is long, consider forcing a reload.

### L2. Later: a merge copies `legalName` but not `mainIsFull`
`NO_FILL` correctly keeps the flag (applyEdits.ts:84). But if the source has `mainIsFull` and the target has no `legalName`, the target gets the source's called name in `legalName`, labelled "Full name". Rare. Fix: when the flags differ, copy the name in the right direction, or skip it.

### L3. Later: changing "Which name is this?" on an existing person only renames the labels
For "Rosa" / "Rosa Maria Gomez", choosing "Full name" saves Rosa as the full name, and the page then reads "Called name Rosa Maria Gomez". It can be undone and no data is lost. Consider swapping the two boxes when the tile changes in Edit and a second name is present, or adding a hint.

### L4. Later (a11y): the Edit button can be focused while hidden, and the bar's Edit can disappear while focused
PersonScreen `InlineEdit` gets `aria-hidden` and `tabIndex=-1` while it may still hold focus once the sticky name shows. Scrolling back up unmounts the bar's Edit while it is focused, and focus falls to `<body>`. Fix: hide the inline Edit only when it is not focused, and when the bar's Edit unmounts while focused, move focus to the inline Edit.

### L5. Later: the name is a tap target that is not announced
PersonScreen (the `onPress` on the `display` Txt). It stays a heading for screen readers. Double-tapping or tapping the name to select or copy it now opens the form. The inline Edit covers keyboard and screen-reader users, so this is acceptable. Watch for accidental opens in the family test.

### L6. Later: restoring `document.title` depends on the order of focus and blur
chrome.tsx `useDocumentTitle`. If the new screen's focus runs before the old screen's blur cleanup, the old screen sets the title back to "Veedu" over the new one. Fix: set the title on focus only, with no restore, or keep a stack.

### L7. Later: minor items
- PhotoFlow `cameraTipDue` returns false when storage throws, so the tip never shows. The comment in `noteCameraTip` says it would show again. The behaviour is acceptable; fix the comment. The counter goes up when the tip is shown, even if it is cancelled, which matches "first two times".
- On a computer, "Take photo" opens the file picker (`capture` is ignored), but the tip says the phone's camera will open. This only affects desktop users.
- Search "Add a new person" (SearchDatesScreens.tsx:109) carries a typed family name such as "Kunnel" in as the person's name. This is a small thing; she can delete it.
- With the sticky name showing, the title is slightly off centre: the empty left slot is 48 wide and the Edit slot is at least 72. This is cosmetic.

## What is fine

- **Back guard M2** (backGuard.ts, the newest active guard, plus `navigation.isFocused()` in both screens): correct. `beforeunload` uses the same check.
- **Sheet focus ring** (overlay.tsx, -6 margin and +6 padding): the content width is unchanged. **Month box** height and capped chevron: fine.
- **Select box** `breakable()` only changes the text that is displayed. The value and the label are untouched.
- **Ormma day sheet**: the draft counts as unsaved for the back guard. Close throws the draft away, Done checks it, and errors show on the box. The existing `deathDate` is untouched unless Done is pressed.
- **Sticky name**: the hooks run before the early return. `setShown` re-renders only when the value flips. The bar title is `aria-hidden`, and the H1 stays in the page. With no layout yet, the value is `Infinity`, so the inline Edit shows. **The Edit entry point is always present**: inline when the name is in view, in the bar when it is not. The family page keeps its own Edit.
- **Edit v2**: the field focus uses only visible elements, runs once, and works when the age box is locked. Fact rows are 48 px and announce "…, value. Change".
- **Photo flow**: the camera input opens synchronously inside the tap, from the tip's "Open the camera", so the browser allows it. If she cancels "Take again", the current crop is kept. Cropper errors show Close, and nothing is uploaded. The badge is 32 px #005F59 with a white ring and a 48 px target. Its overlap with the name column is about 2 px, which does not matter.
