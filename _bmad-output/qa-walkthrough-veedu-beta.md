# Veedu beta: usability QA walkthrough

- **Date:** 26 December 2026 (UTC), 27 December in India
- **Build tested:** live at https://veedu-family.vercel.app
- **Tester:** independent QA pass (UX lens), did not build the app
- **How:** Playwright, Chromium, phone emulation with touch. iPhone 13 (390 x 664 visible) for most scenarios; a 360 x 640 Android profile with `?textScale=2` for the large-text scenario. Timezone Asia/Kolkata.
- **Data:** one throwaway tree "Kokkad" made through the app's own Start flow, 13 people, two families. It was deleted at the end (`DELETE` returned 200, a later `GET` returned 404).
- **Spec:** `_bmad-output/planning-artifacts/beta-shared-tree.md`
- **Screenshots:** `_bmad-output/qa-walk-shots/`

## Verdict: ready to share, with three things to know first

**Yes, share it with the family.** All eight scenarios worked end to end. No data was lost, no screen asked who the user was, nothing scrolled sideways, and two people editing at once did not overwrite each other.

Nothing found blocks the beta. Three major issues are worth fixing or working around before the link goes to the elders:

1. **Large text needs a special link.** The app has no text-size control. 200% text only happens with `?textScale=2` on the link, and it is not remembered. Workaround for the morning: send the elders the link with `?textScale=2` on the end.
2. **A weak connection can give a blank white screen.** Opening a screen for the first time with no signal shows nothing at all, with no message and no way back.
3. **Backing out of an edit throws the changes away silently**, and the old "Saved Tina's details." line is still showing, so it looks as if the change was saved.

## Not tested

- **WhatsApp hand-off.** The button opens `wa.me` with the share message, but that host is blocked from the test environment, so the message was not seen arriving in WhatsApp. The message text in the source matches the spec.
- **Real phones.** Everything ran in emulated Chromium. Safari on a real iPhone, the on-screen keyboard covering fields, and the phone's own text-size setting were not tested.
- **Screen readers.** Control names were read from the page (they are good: "Edit Joy's details", "Birthday: day"), but no screen reader was run.
- **Failed save and retry** (server error while online), **renaming a family**, and **removing a family** were not exercised.

## Scenario results

| # | Scenario | Result |
|---|---|---|
| 1 | Tony, first time | Pass with friction |
| 2 | Mariakutty, 84, large text | Pass with friction |
| 3 | Cousin Bibin adds his family | Pass with friction |
| 4 | Tina fixes her birthday | Pass with friction |
| 5 | Two people at once | Pass |
| 6 | Duplicate "Tonny", then remove | Pass |
| 7 | By seniority vs By age | Pass |
| 8 | Dates this month | Pass |

### 1. Tony, first time: pass with friction

Steps walked:
1. Opened `/`. Start screen loaded in about 2.4 seconds.
2. Tapped **Start a family tree**, then **Start** with nothing typed: "Please type the family name." showed.
3. Typed "Kokkad", tapped **Start**. "Your family tree is ready" with the link, **Copy link** (turned to "Link copied"), **Share on WhatsApp**, **Open the tree**.
4. **Open the tree** went to the empty Kokkad family page. **Add the first person**: Joy, Joseph Ouseph Kokkad, Man, 14 August 1964. The echo line "14 August 1964" appeared. Saved: "Added Joy.", card showed "age 62" and a NEW tag.
5. On Joy: **Add a relative**, **Wife**: Mini, 5 January 1967. Family picker, **Add a family**, typed "Chempakamattom", **Add family**. Saved: "Added Mini as Joy's wife.", card reads "Wife · from the Chempakamattom family".
6. **Add a relative**, **Son**: Tony, 9 March 1993. Saved: "Son · age 33". Family defaulted to Kokkad, and Mini was linked as mother without asking.
7. **Families** tab, then the share icon: the share screen opened again with the same link.

Friction:
- The line "Anyone with this link can see and change this tree." is cut off after "this" on the share screen (issue 5).
- Share on the home screen is an icon with no word (issue 6).
- In the month list, October to December are below the fold with no hint that the list scrolls (issue 9).
- "Added Tony as Joy's son." was still showing on the home screen after leaving Joy's page (issue 4).

### 2. Mariakutty, 84, large text: pass with friction

Steps walked at 360 px wide, `?textScale=2`:
1. Opened the link. Home showed "Kokkad family tree", the beta banner and the family cards in large text.
2. Tapped **Kokkad family**. Scrolled to Generation 3 and tapped **Tony**.
3. Tony's page read "Birthday: 9 March 1993 · age 33".
4. Also tried **Search**, typed "tony": one result, "Joy's son · Kokkad family".
5. Opened **Dates**: "Tony · Birthday · 9 March · turns 34" under March 2027.

What held up: no sideways scroll on any screen, every target 48 px or taller except one link, the trail collapsed to "Families › 1 more › Tony", and the large text stayed on while moving between screens.

Friction:
- She only gets large text if the link she is sent has `?textScale=2` on it (issue 1).
- At 200% the beta banner fills most of the first screen, so the family cards start below the fold.
- Mariakutty herself is filed under "No family yet", because a mother added from her child's page defaults to "Not sure yet" (issue 8).
- The "Kokkad family" link in the person header is 42 px tall at 200%, under the 48 px floor (issue 12).

### 3. Cousin Bibin adds his family: pass with friction

Steps walked:
1. Opened the link, tapped **Search for a person**, typed "Lisy" (a typo): "No one called "Lisy" yet." Retyped "Lissy": found.
2. On Lissy: **Add a relative**, **Son**: Bibin, 21 October 1990. Saved: "Added Bibin as Lissy's son."
3. Tapped Bibin's card. **Add a relative**, **Wife**: Anu. **Son**: Ryan, 29 December 2018. **Daughter**: Sara, 3 June with no year.
4. Opened Ryan: Parents showed Bibin as Father and Anu as Mother, and Sara as Sister.
5. **Back** went to Bibin, system back went to Lissy.

Friction:
- Bibin had to work out that he must add himself as Lissy's son before he could add his wife and children. Nothing says so, but the sheet "Add to Lissy's family" made it findable.
- Bibin, Ryan and Sara were all filed in the **Kokkad family**, their mother's family, without Bibin being asked. The family field is the last one on the form, below the fold (issue 7).
- Anu went to "No family yet" (issue 8).
- Search does not forgive a one-letter typo, although the duplicate check does (issue 10).

### 4. Tina fixes her birthday: pass with friction

Steps walked:
1. **Search**, "tina", tapped her card. **Edit Tina's details**.
2. The form opened filled in, Woman selected, 2 February 2010. Changed the day to 12, **Save**.
3. Back on her page: "Saved Tina's details.", "12 February 2010 · age 16".
4. Wrong dates were refused: 31 February gave "This day is not in that month.", year 2030 gave "This date is in the future."

Friction:
- Changing the name to "Tinamol" and tapping **Back** dropped the change with no question, and the page still said "Saved Tina's details." from the earlier save (issue 3).

### 5. Two people at once: pass

Steps walked with two separate browsers:
1. Joy edited Mini's full name while Tony edited Tina's full name. Both tapped **Save** at the same moment. Both saved, both showed "Saved … details.", and both changes were on the server.
2. Both then opened **Edit Lissy's details**. Joy set her birthday to 3 May 1968 and saved. Tony, whose form was opened before that, added the full name "Elizabeth Ouseph" and saved.
3. Tony saw: "Someone else changed Lissy while you were editing. Your changes were saved over theirs." Lissy kept **both** the birthday and the full name.
4. Joy's screen picked up Tony's change by itself after 18 seconds.

Friction:
- The warning says the other person's changes were saved over, but they were kept. The behaviour is better than the message (issue 11).

### 6. Duplicate "Tonny", then remove: pass

Steps walked:
1. On Joy: **Add a relative**, **Son**, typed "Tonny" and moved to the next field. The panel appeared: "Already in the tree? We found Tony, Joy's son, Kokkad family." with **Yes, it's the same Tony** and **No, add a new Tonny**.
2. Chose **No, add a new Tonny**, saved. Tonny appeared under Children.
3. Opened Tonny, **Remove Tonny from the tree**. Sheet: "This removes Tonny for everyone. It cannot be undone." **Remove Tonny** / **Keep Tonny**.
4. **Remove Tonny**: back on Joy with "Removed Tonny from the tree.", Tonny gone.
5. Also checked the other branch: adding "joy" as Lissy's brother and choosing **Yes, it's the same Joy** gave "Linked Joy as Lissy's brother." and added no one. Linking Appachan as Ouseph's father the same way worked.
6. Removing Joy (not confirmed) showed "Joy's wife and 2 children stay in the tree, but will no longer be linked to Joy. It cannot be undone."
7. Tapping **Save** twice quickly added one person, not two.

Friction: none that matters. The red "Remove … from the tree" link sits directly under **Add a relative**, but the confirm sheet catches a slip.

### 7. By seniority vs By age: pass

Steps walked on the Kokkad family page (12 people at that point):
- **By seniority:** Generation 1 · the eldest: Ouseph, Mariakutty. Generation 2: Joy, Mini (directly under Joy, "from the Chempakamattom family"), Lissy. Generation 3: Bibin, Anu, Tony, Tina. Generation 4: Ryan, Sara. Not linked yet: Appachan, with "Add a parent, husband, wife or child to place them."
- **By age:** "Oldest first": Ouseph (about 88), Mariakutty (about 84), Joy 62, Mini 59, Lissy 58, Bibin 36, Tony 33, Tina 16, Ryan 7. Then "Age not added": Anu, Appachan, Sara.
- The choice was remembered after a reload.

Friction: Appachan, the family's eldest ancestor, sat last under "Not linked yet" until someone linked him as Ouseph's father. That is the spec, and the hint line says what to do.

### 8. Dates this month: pass

Steps walked:
- **Dates** tab: "December 2026: Appachan · In memory · Ormma · 28 December · 11 years", "Ryan · Birthday · 29 December · turns 8". Then January 2027 (Mini turns 60) onwards, soonest first.
- Sara, with no birth year, showed "Birthday · 3 June" with no "turns".
- After changing Sara's birthday to 27 December, she appeared first under a **Today** heading on a phone set to India time, and under December on a phone set to US Pacific time (where it was still the 26th). Today follows the phone's own date, which is right.

Friction: Ouseph and Mariakutty have only a rough age, so they have no row in Dates. Correct, but the grandparents' birthdays are the ones the family most wants; a nudge on their pages ("Add a birthday") would help.

## Issues

No critical issues.

### Major

| # | Issue | Evidence | Suggested fix |
|---|---|---|---|
| 1 | **No way to get large text inside the app.** 200% text only happens with `?textScale=2` in the link. It is read once at start and not stored, so reopening the app from `/` or from a plain link is back to normal size. | `qa-walk-shots/30-mk-home.png`, `qa-walk-shots/33-mk-tony.png` (how it looks when on) | Add a "Bigger text" switch on the home screen and remember it on the phone. Until then, send elders the link ending in `?textScale=2`, and have **Copy link** offer a "large text" version. |
| 2 | **Blank white screen when a screen is opened for the first time with no connection.** Home was loaded, the phone went offline, tapping **Kokkad family** gave an empty white page: no header, no message, no tabs. Screens are downloaded on first use and the failure is not caught. Screens already visited keep working offline, and an offline edit there was held and sent on reconnect. | `qa-walk-shots/96-offline-cold-family.png` (blank), `qa-walk-shots/97-offline-saved.png` (the good case) | Load all the beta screens up front instead of on first use (there are only about eight), or catch the load failure and show "You're offline. Try again." with a **Try again** button. |
| 3 | **Leaving an edit drops the changes silently, under a "Saved" line.** Typing a change and tapping **Back** returns to the person page with no question. The line "Saved Tina's details." from an earlier save is still there, so it reads as if this change was saved. | `qa-walk-shots/55-tina-back-unsaved.png` | If the form has changed, ask "Leave without saving?" with **Save** and **Leave**. Clear the status line when a form is opened. |

### Minor

| # | Issue | Evidence | Suggested fix |
|---|---|---|---|
| 4 | **Status line outlives its screen.** "Added Tony as Joy's son." shows on the home screen, "Added Sara as Bibin's daughter." on Ryan's page, "Saved Sara's details." on Dates. The spec says it stays until the user leaves the screen. | `qa-walk-shots/16-home.png`, `qa-walk-shots/93-dates-today.png` | Clear the line on navigation. |
| 5 | **The privacy warning is cut off on the share screen.** "Anyone with this link can see and change this" and the last word is clipped, on both "Your family tree is ready" and "Share the family tree". | `qa-walk-shots/03-ready.png`, `qa-walk-shots/17-share.png` | Let the line wrap to two lines (remove the fixed height or the line limit). |
| 6 | **Share on home is an icon only.** The spec asks for the word "Share". Elders are unlikely to read the box-and-arrow icon. | `qa-walk-shots/05-home.png` | Show "Share" as text, or add a full-width "Share this tree with family" button under the family cards. |
| 7 | **Children default to the family of whoever they were added from.** Bibin, added as Lissy's son, and then his children, were all filed under Kokkad, their mother's and grandmother's family. The family field is last on the form, below the fold, so it goes unnoticed. Kokkad's count grows with people the family would not call Kokkad. | `qa-walk-shots/42-bibin-filled.png`, `qa-walk-shots/45b-bibin-done2.png` | When the child is added from a mother, default to the father's family if known, else "Not sure yet", and move the family field up, under the name. |
| 8 | **Wives and mothers land in "No family yet".** Mother, Husband and Wife default to "Not sure yet" (as the spec says), so Mariakutty and Anu ended up in a "No family yet" card on the home screen. | `qa-walk-shots/97-offline-saved.png` ("Family not added"), `qa-walk-shots/16-home.png` | Rename the card "Birth family not added yet", and on the form add the hint "The family she was born in, before marriage." |
| 9 | **Month list hides October to December.** The sheet shows January to September; nothing shows that it scrolls. | `qa-walk-shots/07-joy-month.png` | Make the sheet taller, or use a 3 x 4 grid of months so all twelve show at once. |
| 10 | **Search has no typo tolerance.** "Lisy" finds no one, and the only offer is **Add a person**. The duplicate check on the form then catches it, so no duplicate is made, but it is a detour. | `qa-walk-shots/40-search-lisy.png` | Reuse the duplicate matcher (one letter different) in Search and show "Did you mean Lissy?" |
| 11 | **Conflict message says more than what happened.** "Your changes were saved over theirs." showed, but both people's changes were kept. | `qa-walk-shots/61-B-lissy-conflict.png` | When nothing was lost, say "Someone else also changed Lissy. Both changes were saved." |
| 12 | **One target under 48 px at 200% text.** The "Kokkad family" link in the person header is 42 px tall (21 px at normal size). | `qa-walk-shots/33-mk-tony.png` | Give the link a 48 px minimum height. |
| 13 | **A wrong link offers only "Start a family tree".** A relative whose link was cut short in a message sees "We couldn't find this family tree…" and one button, which makes a second, empty tree. | `qa-walk-shots/95-bad-link.png` | Make the button secondary and add "Ask the person who sent it for the link again." as the main line. |
| 14 | **After a background refresh the line says "Saved"**, not "Updated just now." as in the spec. | none taken | Use the spec copy for refreshes. |
| 15 | **Closing and reopening the tab with no signal shows the browser's own offline page.** The tree is stored on the phone but cannot be shown without the app loading. | none taken (browser error page) | Later: add a service worker so the app shell opens offline. |

## What worked well

- Start to shared link in three taps plus typing, as the acceptance checklist asks.
- Copy throughout is plain and matches the spec's voice: "Joy's son", "from the Chempakamattom family", "In memory", "Ormma".
- Every relative type tried (father, mother, wife, son, daughter, brother, sister) landed in the right section on both people's pages. Adding a sister before any parent made a "Name not added" father, which was replaced cleanly when Ouseph was added.
- The duplicate panel caught both a one-letter difference and a lower-case match, on leaving the field and on Save.
- Date checks: impossible days and future years are refused in plain words.
- Remove always asks first and says what happens to the wife and children.
- No page errors while online. No sideways scroll at 200% on a 360 px screen.
