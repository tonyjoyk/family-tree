# Code review: d0f742b and bec7f32 (impossible links, "Same person as…")

28 Dec 2026. Read-only review of the server rules (`app/api/_lib/applyEdits.ts` rules 8, 14 and 15), `mergePerson`, the client merge screens, the Remove-sheet change and the status-line change. Checked against `design/wireframes/merge-person/README.md`, `merge-person-wireframe-audit.md` and `design/veedu/UX-COPY.md`.

Checks run: `npx vitest run` 1124/1124 pass; `npx tsc --noEmit` and `npx tsc -p api --noEmit` are clean. The scenarios below were reproduced with throwaway vitest probes (scratchpad, not committed) that run the real server `applyEdits` and the client `undoEdits`. Production was never called.

Context from the coordinator: the owner's mother is adding people to the live tree through the app right now. Anything that blocks an ordinary add or edit is weighted as must-fix.

## Verdict

**Not ready to go live yet: 4 must-fix items.** Three are Undo/merge data-loss bugs. The fourth can lock an ordinary edit on older data. The new link rules do not refuse ordinary edits of people already in a "bad" state, except for changing Man or Woman (item 4). The merge is truly all-or-nothing on the server. Undo of a merge is not: it loses photos and parents.

## Must fix before live

### 1. Undo of a merge deletes the copy's photo for good
- **Where:** `app/src/beta/model/undo.ts:95-98` (new) and `:75` (the recreated person gets no photo). Unused photo files are deleted after every save (`app/api/_lib/service.ts:412` `dropUnusedPhotos`).
- **Scenario:** Rosa (copy) has a photo; Rosa chechi (kept) has none. The merge copies the photo onto Rosa chechi, which is correct. On Undo, `undoEdits` sends `putPerson {id: keep, photo: null}` and recreates Rosa without a photo, because the server refuses a photo in an edit. After that save, no one uses the photo id, so both photo files are deleted. Probe S1: photo ids after the merge are `[PHOTO1]`; after the Undo they are `[]`.
- **Fix:** don't clear the photo in `undoEdits`. Leave it on the kept person (drop the new `photo` branch and keep `photo` skipped, as it was before). The recreated copy has no photo, but nothing is lost. A proper fix needs a server way to move an existing photo id back onto the recreated person.

### 2. Undo of a merge drops the copy's parents and reports a false "Couldn't undo"
- **Where:** `app/src/beta/model/undo.ts:70-77`. The recreated person's `rest.fatherId`/`motherId` are not passed through `remap`, and its `extraFatherIds`/`extraMotherIds` are stripped and never linked back. On the server, end-of-batch link checks run after the Undo's all-or-nothing decision (`applyEdits.ts:549-558` vs `:631+`).
- **Scenario A (probe S2):** the kept person has a real mother. The copy has a "Name not added" mother, shared with her brother. The merge re-points the brother to the real mother and removes the placeholder, which is correct. Undo makes the placeholder again with a new id and puts the brother back on it. The recreated copy, though, still points at the *old* placeholder id, which is a tombstone. The server applies the Undo, then the end-of-save check drops the copy's mother and reports `motherId: no such person` at the Undo's index. Result: the copy has no mother and is no longer her brother's sister. The phone says "Couldn't undo. Rosa chechi's family was changed." even though the Undo was applied.
- **Scenario B (probe S14):** the copy had a second mother (`extraMotherIds: [step]`). The merge moves it to the kept person. Undo unlinks it from the kept person (`unlinkParent`), and the recreated copy never gets it back, so that link is lost.
- **Fix (client):** build `remap` for every removed id first. Then map `rest.fatherId`, `rest.motherId` and both extra lists of each recreated person, and add `linkParent` edits for the recreated person's extra parents. **(Server, recommended):** inside `case 'undo'`, resolve the `pending` links its inner edits added before deciding all-or-nothing. A refused link then rolls the whole Undo back instead of leaving it half done.
- Add tests: merge, Undo, then compare with the original tree (ids remapped), with a "Name not added" parent on each side and an extra parent on the copy.

### 3. A merge can make one person both a father and a mother, and then the Edit form can never be saved
- **Where:** `app/api/_lib/applyEdits.ts:604-607` fills `gender` from the copy. The rule check at `:612-620` only looks at people whose *links* changed, so the kept person's own children are not checked again. The gender guard is at `:343`. The form requires a gender (`PersonFormScreen.tsx:290`) and refuses a change under a parent place (`:291-295`).
- **Scenario (probes S11 and BOTH):** the kept person has no Man/Woman set and is Annie's *father* (an older record, or a child added from a page with no gender, which goes to the father place). The copy is Woman (or unknown) and is the *mother* of other children. The server accepts the merge. The kept person is then father of Annie and mother of the copy's children, and their gender is filled as Woman. That breaks rule 15, and the server now refuses both "Man" (`a mother cannot be a man`) and "Woman" (`a father cannot be a woman`). Because the Edit form insists on a choice, that person's name and dates can never be edited again without removing links.
- **Scenario (probe S4):** a child who has the copy as father and the kept person as mother. The merge silently drops the mother link (end-of-save "one person in one place"), with no refusal.
- **Fix:** in `mergePerson`, refuse when one of the two holds any father place and the other holds any mother place, as for "one is a man and one is a woman". The client's `mergeProblem` maps that to the gender sentence. Also refuse when a child has both of them as parents. After the fill, check every child of the kept person, not only re-pointed ones (or don't fill `gender` when it contradicts the places held).

### 4. Ordinary edit refused: a person with no Man/Woman set who holds a father place can't be saved as Woman (and the reverse)
- **Where:** server `applyEdits.ts:343-354` (new); form `PersonFormScreen.tsx:289-295` (new) together with the existing `if (!g) e.gender = 'Please choose one.'`.
- **Scenario (probe NULLG):** a person loaded with no gender (older backend loads) is in a child's father place. A child added from her page while her gender was unknown also goes to the father place (`edits.ts` `linkRelative`: `anchor.gender === 'f' ? 'motherId' : 'fatherId'`). The mother opens Edit to fix her name or birth date. The form makes her choose Man or Woman. She picks Woman and gets "Mary is Annie's father. To change this, remove that link first." The only way to save is to pick Man (wrong) or to remove and re-add every child. Before these commits this save went through.
- **Fix:** refuse only a known Man↔Woman flip. When the stored gender is unknown (null), accept the new value and move the person's father places to mother places (or the reverse), main and extra, where the other main place is empty. Refuse only when that place holds a real person, with a plain message. Mirror this in the form check. Until it is fixed, check the latest *backup* (not production) for named people with `gender` null who hold a parent place. If there are none, this drops to "later".
- **Copy:** "To change this, remove that link first." uses "link" (UX-COPY principle 4) and doesn't say what to tap. Suggested: "Mary is Annie's father in the tree. Remove Mary as Annie's father first." Related, low: "Name not added" people are exempt from the form check (`!editing.isPlaceholder`). The server then silently keeps the old gender and the phone shows the vague "Couldn't save the change to Mary."

## Should fix or decide before live

### 5. Both have photos: the copy's photo is deleted at merge, and nobody is told
`applyEdits.ts:604-607` keeps the kept person's photo, and `dropUnusedPhotos` deletes the copy's files after the save (probe S1b). The confirm sheet says "Rosa's husband and 3 children move to Rosa chechi." and nothing about the photo, and Undo can't bring it back. Either say it in the body line ("Rosa's photo is removed."), keep removed-by-merge photo files for some days so Undo can restore them, or accept it and state it in the README rule 7.

### 6. Unrelated old data blocks a merge, with a reason the user can't act on
`linksProblem` (`applyEdits.ts:185`) checks *every* link of each changed person, not only the new ones. If the kept person's father is recorded as a woman (an old mistake), or a spouse of the copy has such a link, the merge is refused (probe S7: `mergePerson: fatherId: a woman cannot be a father`). The sheet then says the generic "They can't be one person." Fix: refuse only problems that the merge *creates*, by comparing `linksProblem` before and after for each changed person.

## Later

7. **Stale phones and the removed copy id** (`applyEdits.ts` putPerson pending check). After a merge, a phone that is behind and adds a child to the copy makes the child with no mother ("Couldn't link Baby to Rosa: someone removed Rosa.", probe S9). Its edits to the copy are refused, and what was typed is lost. Consider a `mergedInto` map next to the tombstone so the server re-points `fatherId`, `motherId`, `linkParent` and `linkSpouse` that target a merged copy to the kept person.
8. **Old clients that send whole `spouseIds`** (rule 8, older PWA bundles): a stale `putPerson` for the kept person without the moved husband silently drops him (probe S10; it is only marked `overwritten`). This risk existed before; the current client never sends `spouseIds` (`edits.ts:237-244`). Worth checking that no old bundle is still cached.
9. **Undo leaves `joinedFamilyId`** filled on the kept person (`undo.ts:104`), so "two people again" still shows Rosa chechi on Rosa's married family page (probe S5).
10. **Limits:** a merge can remove up to 3 people (the copy plus up to two "Name not added" parents) but counts as 1 delete (`applyEdits.ts` mergePerson; `RemoteTreeStore.takeBatches`). `maxSpouses` and `maxExtraParents` are not enforced on the merged lists.
11. **Speed on old phones:** each `mergeProblem` runs the whole server merge on a full copy of the tree. `SamePersonScreen.tsx:46-63` runs it for every typed match (a one-letter search can be hundreds of runs), and `PersonFormScreen.tsx:585` runs `likelyNamed` on every render of "Add the name", so on every keystroke. Wrap it in `useMemo`, and do cheap checks (gender, lineal, married, parents) before running the full merge.
12. **Double tap** on "Make one person" or the Remove sheet's outlined button: no guard, so `mergeWithUndo` and `landOnKept` can run twice. The second `router.dismiss` reads a stale stack and can pop too far. The server side is safe (a retried merge is a no-op).
13. **Remove sheet offer** is computed offline and in a read-only month (`PersonFormScreen.tsx:202`), unlike the Edit-form row (README rule 5). Frame 16 ("She is Mary Joseph" on a "Name not added" person) is not reachable, because the offer is only computed for non-placeholders. The `unnamed` kind with no children reads "Mary Joseph and this person are one person now."
14. **Back after landing:** if the copy's page sits deeper in the stack than the kept page, Back reaches a "no longer in the tree" page. Undo also recreates the copy with a new id, so old links and recents to Rosa stop working.
15. **Case (a) via `setParent`** also makes Mary the mother of Joseph's *other* motherless children (an existing `family` behaviour). The result line counts only the "Name not added" mother's children.

## Copy (UX-COPY.md)
- Merge confirm, result, Undo, Undo-refused, Remove-sheet offers, "Already in the tree?" panel, "Name not added" row and refused titles all match the README's final copy.
- Gender-block message: see item 4.
- `mergeProblem` kind `other`: the body "They can't be one person." repeats the title ("… can't be one person"), against "nothing said twice". Use the specific reason or the README's lines only.
- After a partially applied Undo (item 2), "Couldn't undo. … was changed." is untrue. This is fixed by item 2.
- The Remove sheet's L1 body ("Annie and 9 others will have no mother. Removing Rosa can't be undone.") matches the UX-COPY row added in d0f742b.

## What is fine
- **The merge is truly all-or-nothing on the server:** `checkpoint`/`restore` covers people, tombstones, delete count, pending links and kept parents. Families and the tree name are untouched by a merge. A refused merge leaves the tree byte-identical.
- **Retries:** a retried `mergePerson` (copy gone, kept present) is a no-op (probe S8). Two phones merging opposite ways: the second is refused cleanly ("Couldn't make … one person. Nothing was changed.").
- **Old "bad" data does not lock out ordinary edits** (probe LEGACY). On a woman in a father place, a brother and sister already married, or a stale-but-equal `fatherId`, these all still save: a name or date edit, re-sending the same `fatherId`, re-sending an existing `spouseIds`, adding a child to the married pair, and `linkParent` as a second father. `putPerson` only checks parent fields that change and spouse links that are new. The one exception is changing Man or Woman (item 4).
- **The new refusals are right** for real mistakes: a husband or wife as father or mother; a brother and sister (shared parent, "Name not added" too) as husband and wife; a parent their husband or wife already has; a woman as father or a man as mother when known; loops, including through `mergePlaceholder`. A "Name not added" placeholder with unknown gender passes.
- **Phone and server agree:** the phone runs the server's own `applyEdits` (`mergeProblem`, `applyEditsResult`), so guesses never include someone refused. `cantLink` and the find screen show "can't be linked" with the usual sheet. `takeBatches` counts `mergePerson` as a delete, and `rejectedMessage` has a merge line.
- **Undo safety:** the guard against concurrent changes is right. It checks before, after and now, and uses conditional `unsetParent`/strict unlinks, so it never clears another phone's change. Only the reconstruction has gaps (items 1 and 2). Spouse links are put back correctly, including a husband both copies shared (probe S13).
- **Navigation:** `landOnKept` pops the copy's page, its Edit form and the pick screen, and lands on the kept page. `claimUndo` moves the Undo line to the new page by its claim; a stale claim param is harmless. `undoLink` waits for the save, withdraws an unsent one, and does nothing after a refusal.
- **Status:** the `fresh` flag on the Edit form hides an old "Saved …" without hiding warnings or the page's own Undo.
- **Validation:** `mergePerson` needs two valid, different ids.
