# Code review: sharing v3 story 1, "Share beside the family name" (cc1eec2, 19a483b)

Read-only review, 29 Dec 2026. vitest: 55 files, 1267 tests pass. `tsc --noEmit` and `tsc -p api --noEmit`: clean. e2e was not run (local server only).

## Findings, most severe first

### 1. HIGH, fix before live: the "If the link doesn't open" line sends people to a step the live app doesn't have
- **Where:** `app/src/beta/model/share.ts:17`. It is used by the sheet and by the `/t/<key>/share` and `?new=1` pages.
- **What goes wrong:** The line says "go to veeduapp.vercel.app, find Parambil and type the code 48213." The live landing page (`StartScreen.tsx:62-63`) has no way to find a family. Its black button is **"Start a family tree"** and "Join a family tree" is the outlined one. The old line said "tap Join a family tree". A relative over 70 is likely to tap the black button and type "Parambil". That creates a duplicate tree, and each duplicate counts against the 50-tree limit. The new line assumes story 7 ("Find your family" as the landing page), which is paused.
- **Fix:** Until story 7 ships, use: "If the link doesn't open: go to <site>, tap Join a family tree, find Parambil and type the code 48213." Update `share.test.ts`, e2e 01 and e2e 29, and add a note to spec 3.1 that the shorter line arrives with story 7.

### 2. MEDIUM, should fix: the backup copy runs outside the sheet, which pulls focus back, so the sheet can say "Link copied" when nothing was copied
- **Where:** `app/src/beta/screens/ShareScreen.tsx:23-46` (`copy`), called from the sheet at `:178`.
- **What goes wrong:** When `navigator.clipboard` is missing or refuses (an `http` address, an old in-app browser, iOS before 13.4), the backup adds a textarea to `document.body`. That is outside the sheet. The sheet is a react-native-web 0.21.4 Modal, and its `ModalFocusTrap` listens for focus anywhere on the page and moves focus back into the sheet. If `select()` moves focus to the textarea, the sheet takes it back, so `execCommand('copy')` copies an empty selection. It can still return `true`, and the sheet then shows "Link copied". clipboard.js has a `container` option because of exactly this problem in modals. The `/share` page was not a modal, so this is new. e2e 29 grants clipboard permission, so it never takes this path.
- **Fix:** Add the textarea inside the open dialog (`document.querySelector('[aria-modal="true"]') ?? document.body`). Also call `setSelectionRange(0, text.length)` for iOS, and put focus back on the button afterwards. A simpler option inside the sheet: when the clipboard API is missing, skip `execCommand` and show the selectable link straight away (the `'no'` state).

### 3. MEDIUM (a11y), should fix: screen readers may not read the code one number at a time
- **Where:** `ShareScreen.tsx:163` (sheet). The same pattern was already on the page at `:126`.
- **What goes wrong:** react-native-web ignores `accessible`, so this renders as a `<div aria-label="Family code: 4 8 2 1 3">` with no role. ARIA does not allow a label on a plain div. NVDA, TalkBack and VoiceOver in reading mode usually read the visible text instead, so they say "Family code forty-eight thousand two hundred thirteen". The e2e `getByLabel` check passes anyway. Also, the code can't be selected in the sheet, though it can be on the page.
- **Fix:** Show the code with `aria-hidden` and add a visually hidden span "Family code: 4 8 2 1 3", using the `srOnly` pattern from `Breakable` (`ui/kit.tsx:56-75`). Make the code `selectable`.

### 4. MEDIUM, owner decision: the phone's Back no longer returns from Share to Home
- **Where:** `HomeScreen.tsx:39`.
- **What goes wrong:** Home's Share used to open a page, so the phone's or browser's Back returned to Home. Now it opens a sheet. Sheets don't respond to Back (`backGuard` covers forms only), so Back with the sheet open leaves Home, for example back to the Start page or out of the browser. Every other sheet works this way, but older Android users are used to Back closing Share.
- **Fix:** Optional. While a sheet is open, add a history entry (possibly reusing `ui/backGuard.ts`) so Back closes the sheet. Ask the owner. Not blocking.

### 5. LOW, existed before this change: the site name in the message comes from the page's address
- **Where:** `ShareScreen.tsx:17` (`treeLink`) and `share.ts:9` (`siteOf`).
- **veeduapp.vercel.app:** correct.
- **veedu-family.vercel.app:** the 308 redirect means the browser is on veeduapp before the app runs, so the link and the site are veeduapp. Links already sent with the old address keep working through the redirect. Correct.
- **Preview deploy:** both the link and "go to …" show the preview address (for example `veedu-git-branch-owner.vercel.app`). That address is long, may be behind Vercel Deployment Protection (relatives get a Vercel login page), and stops working when the preview is removed. This also happened before the change. Only testers would be affected, but a relative could receive such a link.
- **Fix:** Set an `EXPO_PUBLIC_SITE_ORIGIN` variable for Production. On any other host, leave out line 2, or use the production address in the link. This keeps "never write the address into the code". Not blocking.

### 6. LOW, owner decision: the warning is gone
Home's Share page said "Anyone with the link, or the name and code, can change this tree." The sheet and the new message say only "Please share it only with family." This follows spec 3.1, but it changes what every family is told about privacy. Confirm with the owner.

### 7. LOW, checked and no regression: the sheet title change (`ui/overlay.tsx:72`) affects every sheet
- All 21 places that open a sheet pass a plain text title, including remove confirms, the date sheet, the photo sheet, merge sheets and empty `''` titles. `aria-label={title}` on the dialog stays plain, so the dialog's spoken name doesn't change. At 150% text and up, words of 8 or more letters get soft hyphens. On the web, screen readers read a hidden plain copy.
- **Focus:** no change. When a sheet opens, the Modal trap puts focus on the first thing it can, which is the full-screen "Close" backdrop. That backdrop sits outside `role=dialog`, so the dialog's name isn't announced. This was already true for every sheet; worth a separate fix. When a sheet closes, focus returns to the button that opened it (the trap remembers it when it opens), and that works for both Share buttons.
- **Risk:** at 200% text, an e2e that finds a sheet title with exact `getByText` now matches the 1 px hidden span, so visibility checks may fail. Run the 200% suites (09, 23, 29) before live.

### 8. LOW: small items
- `ui/chrome.tsx:266`: when Share sits beside the name, `onHeadingLayout` measures the row (the name plus Share's 48 px target, minus 5) instead of the name. The sticky name in the top bar can appear a few px later for a name on one line. This doesn't matter in use.
- `ui/chrome.tsx:244`: the comment still says "on the home family's page". Share now shows on every family page.

### 9. Missing tests (e2e 29)
None of these are tested: focus going back to Share after Close or Escape, the backup copy, Back with the sheet open, other sheets' titles at 200%, or the line-2 wording against the live Start page.

## Checked and fine
- **Share button:** its label "Share the Parambil tree" begins with the visible word "Share" (WCAG 2.5.3), so voice control works. The target is 48 high and at least 72 wide. Screen readers reach the name, then Share. At 150% text and up, or under 280 px wide, Share moves under the count. The 320 px screenshot wraps cleanly.
- **WhatsApp link:** `encodeURIComponent` handles new lines (`%0A`), `&`, `#` and non-English letters. `Linking.openURL` runs straight from the tap, so pop-up blockers allow it, and it opens with `noopener`.
- **Copy:** "Copy the link" copies the link only. Close, the backdrop and Escape all reset the "copied" state.
- **Addresses:** `/t/<key>/share` and `?new=1` are unchanged apart from the message (see finding 1). Deep links are unaffected. The Home Share label "Share" is unchanged, so e2e 09's Tab check still passes.
