# Backlog batch 1: built-screens UX audit

**Date:** 27 Dec 2026
**By:** Sally (UX)
**Audited:** the build at commits `dbd07ba..7874053`: `app/screenshots/beta-49` to `beta-56`, every re-shot `beta-*` with avatars, and the code for the Remove sheet, the avatar and the phrase rule.
**Against:** `design/wireframes/backlog-batch-1/png/`, `backlog-batch-1-spec.md`, the wireframe audit (rounds 1 and 2), `design/veedu/RULES.md` and `DESIGN.md`.

How it was checked. Screenshots were read at true size (the 2x PNGs scaled to 1x), and the family page again with a 1.2 px blur and in greyscale. The 320 and 200% shots were read where they exist (`beta-13`, `-28`, `-29`, `-50`, `-53`). Nothing was run by me and nothing was tested with elders. Two things could not be seen in any screenshot and were read from code only: the "Name not added" placeholder avatar, and the screen-reader labels.

---

## 1. Verdict

**PASS WITH FIXES.** The fixes are small: two wrapping fixes in one component, one missing screenshot, and three one-line code changes. No screen needs a redesign. Release is allowed once M1 and M2 are fixed and m1 is shot.

| Item | Verdict | In one line |
|---|---|---|
| 1 Figures in avatars | **PASS** (placeholder not seen: m1) | Man and woman read at 48, blurred and in grey, on every list |
| 2 Household label | **PASS** | Label, hairlines, count and hint are as drawn, at 375, 320 and 200% |
| 3 Remove sheet | **PASS** (one edge case: m3) | All eight bodies are in `removeSheetText`; the built sheet matches `3a` |
| 4 Same-family couple | **PASS** (one spacing point: m4) | Case A and case B are as drawn; every person shows once |
| The page after removing Joy | **PASS** | The split fix asked for in round 2 is built: Ouseph stays on top |
| Phrase-wrap rule on the web | **PASS WITH FIXES** | Works for short phrases. A long phrase leaves one word stranded (M1) |

**Still open, not a build fix:** the "Open Thomas" check on a page of four brothers is the release gate for item 1 (spec section 1). It needs elders and has not been run. Tony decides whether the figures ship before it.

---

## 2. Must fix before release

### M1. A long phrase strands the one before it: "Wife ·" alone on a line

Seen in `beta-54` and `beta-10` (Joy's page, `WIFE`), and `beta-56` (Mini under `NOT LINKED YET`):

```
Mini                              Mini
Wife ·                            Tony's mother ·
from the Chempakamattom           from the Chempakamattom
family                            family
```

Three lines, the first a single word with a hanging dot. An elder reads "Wife" and then a separate note. Before this build the same row was two lines.

Cause: `Phrases` in `app/src/beta/ui/kit.tsx` (line 86) makes every phrase an inline block. A phrase too long for the line cannot share a line, so the whole block drops and then wraps inside itself.

*Fix:* a phrase of **four words or more** is not an inline block. It flows inline, with its first two words and its last two words each joined by a no-break space ("from the" + "Chempakamattom family"). Phrases of three words or fewer stay as built. Result:

```
Mini                              Rosamma
Wife · from the                   from the
Chempakamattom family             Chempakamattom family
```

Do the same in `keepPhrases` (`labels.ts`) for native, so both platforms give the same lines. Add both rows to `phrases.test.ts`. Re-shoot `beta-10`, `-34`, `-49`, `-54`, `-56`. Update the "Person row" entry in DESIGN.md: "a phrase of four or more words flows with the line and keeps its last two words together".

### M2. A family name is cut mid-word with no hyphen: "Puthenpurak / kal family"

Seen in `beta-50` and `beta-53` (200% text at 320), in the "Children: Bibin" row. On the same page "Maria-kutty" and "Chempaka-mattom" break between syllables with a hyphen, so the rule exists and this row is missed.

Cause: `ChildrenRow` in `kit.tsx` (lines 521 to 529) prints `names` and `family` as plain text. Person rows go through `Breakable` and `Phrases`.

*Fix:* wrap both `{names}` and `{family}` in `Breakable`, with the same `hyphenate` flag the person rows on that page get. Expected at 200%: "Puthen-pura-kkal / family", or the whole name on its own line when it fits. Add the row to the 200% check in e2e `03-family-order`.

---

## 3. Small fixes

**m1. The "Name not added" avatar is in no screenshot.** I could not check its look. The code matches the spec: white ground, dashed 1.5 px ring, faint solid figure in `border`, "?" with no gender (`Avatar` in `kit.tsx`, `avatarMark` in `avatar.ts`). It is used in one place, the family page row "Father of Joy and Jojy".
*Fix:* add one shot to `beta-screenshots.js`: a family page with a "Name not added" father above two children, at 375. Compare it with `1d-placeholder.png` at true size before release. If the faint cap reads as a grey smear at 1x (round 2, B3), raise it.

**m2. A real person saved with no name shows a solid figure.** In `e2e/artifacts/local-fail-remove-no-name.png` the heading reads "Name not added" beside a solid man on the mint tint. The spec's state table gives "Name not added" the dashed ring. `PersonScreen.tsx` line 187 never passes `placeholder`.
*Fix:* pass `placeholder={!p.calledName.trim()}` to the heading `Avatar`, and the same test where a `PersonRow` is given the "Name not added" name. One rule: no name, dashed ring.

**m3. Remove sheet: a stranded person with no name.** `removeSheetText` (`model/removeSheet.ts`) builds the "stays in the Kokkad family, not linked yet" sentence from `x.person.calledName` alone. If that wife, husband or parent has no name, the sentence opens with a space and no subject. Every other case reads right and matches the spec table, with straight apostrophes.
*Fix:* when the name is empty, use the role: "Joy's wife stays in the Kokkad family, not linked yet." Add one unit test to `remove-sheet.test.ts`.

**m4. Case B at 200%: the extra line reads as more of the same wrap.** In `beta-53` Thomas's row is five lines: "Ouseph's / son · / age 59 / Annie's / husband". The 4 gap above "Annie's husband" is lost beside 44 px line spacing. At 375 (`beta-52`) it is clear.
*Fix:* at 150% text and over, 8 above the extra line (on the 4.1 scale). Keep 4 below 150%. Update RULES 5.5, case B, which says "4 above at every text size".

**m5. The backlog line for one tint per person says the wrong thing.** `backlog.md` line 64 is about brothers looking alike. The finding (1-m3) is that Mariakutty is mint on the family page (`beta-49`) and slate on Joy's page and on Dates (`beta-54`, `beta-20`). With figures this shows more.
*Fix (lead):* reword the line: "One tint per person on every screen: Mariakutty is mint on the family page and slate on Joy's page."

**m6. The facts line on the person page still breaks inside a date at 200%.** "Birthday 26 / December 1990 ·" (`beta-28`). It was there before this batch and is not a row's second line.
*Fix (backlog, not this release):* build the facts lines from phrases too.

---

## 4. What passes, screen by screen

**Figures (item 1).**
- Family page, 375 and 320 (`beta-12`, `-13`, `-49`): the man is a head with a dark cap, the woman a head inside a ring of hair. Blurred 1.2 px and in greyscale the two still differ by outline. No new colour; the tint still shows the birth family (Mini slate, Saji yellow).
- Person page (`beta-54`, `-10`, `-39`): 72 in the heading, 48 in the rows; the stroke does not thicken at 72. Family squares keep their letter ("K", "C").
- Search, Dates, picker, children sheet, find screen (`beta-19`, `-20`, `-33`, `-37`, `-41` to `-48`): the same figure, the same size, on every list. The dimmed "can't be linked" rows in `beta-43` still read as man and woman.
- 200% (`beta-28`, `-29`, `-50`): avatars stay 48 beside text twice the size, as the rule says. They look small but the figures hold.
- "In memory" keeps the figure and the tag; nothing is greyed. Add rows keep the plus and no avatar.
- Accepted, as in round 1: brothers have identical avatars (Jojy and Kiran, Tony and Kuttan). The name carries it until photos. This is what the gate tests.

**Household label (item 2), `beta-49`, `-50`, `-56`.**
- "Jojy, Jaya and Kiran" in `ink`, at the gutter, 16 under the hint. It does not read as a second hint.
- Full-width hairline between households; none inside one at 375. Rosamma and Kuttan, each alone, have no label.
- The count sits beside the header at 375 and on its own line at 200%. The hint is "Tap a person to link them."
- At 200% the label wraps as "Jojy, Jaya and / Kiran", uncut.
- "Mini, Tony and 2 more" in `beta-56` is the four-or-more form, and all four are rows below it.

**Remove sheet (item 3), `beta-55` and code.**
- Title, body, black "Keep Joy", red "Remove Joy" last. Body: "Mini, Tony and Tina stay in the tree, not linked to the rest of the family. Removing Joy can't be undone." Word for word as `3a`.
- In code: nobody stays; one to three named; roles for more than three or an unnamed one ("Joy's wife and 4 children"); the stranded sentence; plain sentence first when both kinds occur; no name ("This removes them for everyone and can't be undone."). Nobody is named twice.

**The page after removing Joy, `beta-56`.**
- Status line: "Removed Joy from the tree."
- Ouseph and Mariakutty stay under `ELDEST FIRST`. Mini, Tony, Tina and Saji are one labelled household under `NOT LINKED YET`, with a full-width hairline above it. The count, 9, equals the rows.
- The sheet said "not linked to the rest of the family", and the page shows exactly that. The three things that read wrong in `3a-after` are gone.
- Tony and Tina now say "Mini's son" and "Mini's daughter". Correct: their father is gone.
- Accepted: the sheet names three people and the household holds four (Saji, Tina's husband, moves with her). The sheet names only Joy's wife and children, as agreed in round 2.

**Same-family couple (item 4).**
- Case A (`beta-51`): Annie sits under Thomas on the teal thread, "Thomas's wife", same tint. It is the picture every other couple uses.
- Case B (`beta-52`): Thomas under Ouseph, "Ouseph's son · age 59" then "Annie's husband"; Annie under Mathew, "Mathew's daughter · age 55" then "Thomas's wife". No thread, the age kept, no chevron on the extra line. 15 people, each once.
- Case B at 200% and 320 (`beta-53`): breaks fall only between phrases. See m4 for the gap.

**Phrase rule on the web.**
- DESIGN.md "Person row" describes what is built: each phrase is an inline block ending with its dot; native uses no-break spaces.
- It works where phrases are short: "Joy's daughter · / age 33" at 320 (`beta-13`), "Birthday · 26 December · / turns 36" on Dates (`beta-20`; before, "turns / 36"), "Tina's son · / Puthenpurakkal family" (`beta-37`). No "age / 34" anywhere.
- A dot left at the end of a line is by the rule and reads fine.
- At 200% a phrase wider than the line wraps at its own spaces: "Joy's / daughter · / age 33" (`beta-29`). Three lines where there were two, but no dot starts a line now. Accept.
- It fails only for the long "from the … family" phrase: M1.

---

## 5. For a 70-year-old

- Nothing new to learn: no new control, colour or gesture. The figures are plain and the names are still the largest thing in each row.
- The one place an elder could misread a row is M1, where "Wife" stands alone above a family name.
- The one place a word looks broken is M2.
- The page after a removal now keeps the grandfather on top. That was the biggest risk in round 2, and it is fixed.

---

## 6. Fix list for the builder

| # | Where | Change |
|---|---|---|
| M1 | `kit.tsx` `Phrases`, `labels.ts` `keepPhrases`, DESIGN.md | Phrases of four or more words flow inline; first two and last two words kept together |
| M2 | `kit.tsx` `ChildrenRow` | `names` and `family` through `Breakable` with the page's `hyphenate` flag |
| m1 | `beta-screenshots.js` | One shot of a "Name not added" row; compare with `1d-placeholder` |
| m2 | `PersonScreen.tsx` line 187, `PersonRow` callers | Dashed placeholder avatar when the name is empty |
| m3 | `removeSheet.ts` | Role in place of an empty name in the stranded sentence; one test |
| m4 | `FamilyScreen.tsx` or `PersonRow`, RULES 5.5 | 8 above the case B extra line at 150% and over |
| m5 | `backlog.md` line 64 (lead) | Reword to the tint mismatch |
| m6 | backlog | Facts lines built from phrases |

After M1, M2 and m1: re-shoot the named screenshots. I will read them at true size; no full re-audit is needed.
