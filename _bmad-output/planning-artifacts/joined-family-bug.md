# Bug: a husband gets his removed wife's family as `joinedFamilyId`

Status: investigated 29 Dec 2026, not fixed. Read-only investigation; reproduced in a scratch vitest.

## What really happened

Adding Test Wife did **not** touch Joy. `addPersonEdits` (src/beta/model/edits.ts:686) with relation `wife` only puts her and sends `linkSpouse`; no add, "Add a family" (PersonFormScreen.tsx:1042) or server rule (applyEdits.ts) writes the anchor's `joinedFamilyId`. While she was in the tree, Joy was on family T's page by rule 2 (husband of someone born there), not under "Not linked yet".

The write happens when she is **removed**:

- `removePersonEdits`, src/beta/model/edits.ts:887: `for (const s of strandedByRemoval(snapshot, id)) b.update(s.person.id, { joinedFamilyId: s.familyId });`
- `strandedByRemoval` (edits.ts:844) checks the removed person's spouses and parents. `strandedBy` (edits.ts:856) marks anyone whose `otherFamilies().linked` loses a family. Joy's linked list was [M, T]; after the removal it is [M]. So `lost = T`, `now.notLinked` is empty, and Joy gets `joinedFamilyId = T`.
- Condition: the removed person was born in a family other than the survivor's own. It is not tied to a man, to Mini, or to a second wife. It happens with one wife too.

This is a known half-fix. QA of batch 1 changed only the sheet copy (removeSheet.ts:44 filters `birthFamilyId(...) === null`), and the remove-link flow filters the same way (removeLink.ts:205-207, "the owner, born a Rivera, is not kept on Rosamma's family's page"). `removePersonEdits` never got the filter. A test locks the bug in: remove-sheet.test.ts:115-117, "The data is as before: Joy is still kept on her family page… `toBe('che')`".

## Q2: does removal clean up others' `joinedFamilyId`?

No. It **sets** them, as above. It never clears them. The server's `deletePerson` leaves others' `joinedFamilyId` alone; only `deleteFamily` clears it (applyEdits.ts:474-478). The client blocks `deleteFamily` while anyone shows on the page, "Not linked yet" included (familyPage.ts:156, `familyCount` -> `pagePeople`). So family T is stuck.

## Q3: blast radius in normal use

- Mom removes a wrongly added daughter-in-law born in family X. Her son, born a Rivera, gets `joinedFamilyId = X`. His page then shows "Also in the X family", plus a grey panel "Link him to the X family". Family X shows him under "Not linked yet" and can't be removed. This is the common case, because removing is mostly how a wrong entry gets fixed.
- Removing a husband: his wife born elsewhere stays on his family page as "Not linked yet". The spec asks for this (beta-married-in-flow.md:98), but the sheet copy no longer says so ("Mini stays in the tree").
- Removing a child: a parent born elsewhere, tied to the child's family only through that child, gets the child's family.
- Live data: anyone already hit has `familyId` set plus an unlinked `joinedFamilyId`. That pattern can't be told apart from a real S4b "Not now", so don't clear it in bulk.

## Q4: fix (minimal)

1. In `strandedByRemoval` (or in `removePersonEdits`), keep only people with no birth family of their own: `.filter((s) => !birthFamilyId(index, s.person))`. This matches removeSheet.ts:44 and removeLink.ts:206. The copy and the data then agree, and removeSheet's own filter becomes redundant.
2. No change to add or link flows. `joinedFamilyId` is gender-neutral in this model: it means "added from this page, not linked", not "the wife". `joinLinkEdits`/`clearJoinIfShownEdits` already clear it once a link places the person. So no "married into" direction rule is needed.
3. Update the spec row in beta-married-in-flow.md:98: kept only when they have no birth family. **Owner call:** a widow born elsewhere whose husband is removed then drops off his family page.
4. UI undo already exists, so nothing new is needed for the beta. Open Joy's page and tap "Link Joy to the T family" (PersonScreen.tsx:374). On S4b, choose "He is not in the T family" (JoinScreens.tsx:90 `notIn`), which clears it. Then family T can be removed. Tell the owner this path now. Optional later: let `familyRemoval` allow removal when only "Not linked yet" people remain, since the server's `deleteFamily` already clears them.

## Tests to add or change

- New (edits/married-in): Joy (K) with Mini (M). `addFamilyEdit('T')`, then `addPersonEdits(..., 'joy', 'wife')` with familyId T. Expect Joy to have no `joinedFamilyId`. Then `removePersonEdits(testWife)`: expect no `putPerson` for Joy, Joy absent from `pagePeople(T)`, and `familyRemoval(familyCount(T), n) === 'remove'`.
- Change remove-sheet.test.ts:116-117: Joy's `joinedFamilyId` should be undefined after removing Mini.
- Change married-in.test.ts:322-331: Mini born `che`, Joy removed -> `strandedByRemoval` is `[]`. Add a twin with Mini `familyId: null`, which is still kept in `kok` (the spec case).
- Child case: removing Tina (born K), whose mother was born C with no husband, does not set the mother's `joinedFamilyId`. A mother with no birth family still is (remove-sheet.test.ts:~103 covers this).
- Invariant: for each person in the beta12 fixture, the people named in `removeSheetText`'s "stays in the X family" sentence are exactly the `putPerson joinedFamilyId` edits in `removePersonEdits`.
