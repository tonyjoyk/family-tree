# Fuzzy family-name search: plan

29 Dec 2026 · planning only, nothing built yet · backend first, screens after the owner finalises the UI.
Sample names only (Parambil, Gomez and invented misspellings), per `design/veedu/UX-COPY.md`.

## 1. Problem

`GET /api/find?q=` finds a family only when its stored name **starts with** what was typed (4 letters or more; shorter only as a whole name). House names have no fixed English spelling, so "Parampil" or "Parembil" finds nothing when the tree is called "Parambil". The person then starts a second tree for the same family. Every duplicate splits a family's work and is hard to merge later.

## 2. Product

**Users.** (a) A relative told "we are on Veedu, search for Parambil", often over 70, on a phone, spelling from memory. (b) Someone about to start a tree who does not know one exists.

**Goals**
1. A small spelling difference still finds the family.
2. Before a new tree is started, the person sees families with a similar name.
3. Search stays as private as it is today: names only, never a key or a code; joining still needs the 5-number family code.

**Non-goals (MVP)**
- Matching across scripts (Malayalam typed, English stored). Same-script matching works; see 4.6.
- "Also spelled" names that a family adds to its own tree (good next step; see open question 7).
- Searching by place, person or anything other than the family name.
- Blocking a new tree because a similar one exists. Two real families can share a name.
- A search service, database or new dependency.

**Success measures** (from logs that hold counts only, never the text typed)
- Share of searches with no result goes down.
- Share of joins that follow a `close` result (shows the feature is used).
- New trees whose name is a close match of an older tree: counted monthly with the same matcher; should fall.
- Wrong suggestions: the owner reviews the calibration report (4.7) before turn-on; target is fewer than 1 in 5 `close` results being plainly another family.

## 3. UX

Four result states. All copy is draft for the owner's UI pass; it follows UX-COPY (result first, one idea per element, buttons of 1 to 3 words, one line at 375 px).

| State | When | Draft copy |
|---|---|---|
| Exact or start | Name is, or starts with, what was typed | Rows as today: "Parambil family" |
| Did you mean | Only `close` results, or `close` below the others | Label: "Did you mean" · rows: "Parambil family" |
| Similar families, starting a tree | Any result for the new tree's name | Title: "Is one of these your family?" · rows · buttons "Join Parambil" / "Start a new tree" |
| Nothing found | No result | "No family called Parembil yet." · button "Start a new tree" |

Rules for every option: a `close` row always shows the stored spelling in full; nothing is ever joined without the family code; when two results share a name the existing "Started 2025" line still tells them apart; no body text explaining how matching works.

**Option A: one list, close matches under a label** (default; least to learn)
```
+-----------------------------------+
| Find your family                  |
| [ Parembil                      ] |
|                                   |
| Did you mean                      |
| Parambil family                 > |
| Parambil House family           > |
|                                   |
| Start a new tree                  |
+-----------------------------------+
```

**Option B: one suggestion line that fixes the search box** (familiar from web search; one more tap)
```
+-----------------------------------+
| [ Parembil                      ] |
| No family called Parembil yet.    |
|                                   |
| Did you mean Parambil?            |
| [ Search Parambil ]               |
+-----------------------------------+
```

**Option C: similar families only when starting a tree** (search screen unchanged; the check sits in the start flow)
```
+-----------------------------------+
| Is one of these your family?      |
| Parambil family · Started 2025  > |
| Parambil House family           > |
|                                   |
| [ Start a new tree ]              |
+-----------------------------------+
```
A and C can ship together: A for search, C for the start flow. B replaces A.

## 4. Architecture

### 4.1 Matcher (pure functions, no Node imports, shared with the browser mock server)

One shared module, `app/api/_lib/nameFold.ts` (no copy): `foldName` and `withinOneLetter` moved there from `app/src/beta/model/names.ts`, which re-exports them, so person search runs the very same functions (a test checks they are identical). It adds `foldHouseName`, `skeleton`, `editDistance`, `autoFuzziness` and `allowedEdits`. The app already imports from `app/api/_lib` (mock server, `manyTrees.ts`), so nothing is mirrored. `matchEntries` in `familyCode.ts` gains an optional fuzzy mode (`{ fuzzy, typed }`; `typed` is the query as typed, so each of its words can be compared too).

1. **Fold** each name and the query: the elders' rules (ph→f, th→t, ck/c/q→k, w→v, z→s, y/ee→i, oo→u, doubled→single, accents dropped, any script kept) plus kh/gh/bh/dh→k/g/b/d. **Order matters:** the kh/gh/bh/dh rule runs before c→k, or "ch" turns into "k".
2. **Compare** with Damerau-Levenshtein (the "optimal string alignment" form Lucene and Elasticsearch use: insert, delete, change, swap of two neighbours = 1 edit each) against the whole folded name, each word of it, and the name's start while typing.
3. **Allowed edits** follow Elasticsearch `AUTO`, tightened at the short end (see 4.4): folded query under 5 letters = 0 edits, 5 = 1, 6 or more = 2.
4. **Skeleton** (first letter, then consonants only): a match when both skeletons are equal, at least 4 letters, and the folded lengths differ by 2 or less.
5. **Match** = today's rules, OR fold-equal, OR within the allowed edits, OR same skeleton.
6. **Label**: `exact` and `start` are judged by today's rules on today's normalised name, so the top of a fuzzy answer is exactly today's answer. Everything found only through the fold, edits or skeleton is `close`, including "Gomes" for "Gomez". `close` means "spelled differently from what you typed", which is what the screen needs to know.
7. **Rank**: exact > start > close; within close: 0 edits (fold-equal), 1, 2, skeleton-only; then name, month, id as today.

Why this is the standard choice: edit distance with `AUTO` fuzziness and a fixed first letter (`prefix_length`) is the Lucene/Elasticsearch default used by most search products. Soundex and Metaphone are tuned to English sounds; the fold is the same idea (a sound key) tuned to how Malayalam names are written in English, and is already proven in person search. Trigram search needs a database we do not have. About 80 lines of TypeScript, no dependency.

### 4.2 Refinements to the approved approach

| # | Change | Why |
|---|---|---|
| R1 | `close` needs the same first folded letter (ES `prefix_length=1`) | Cuts wrong families ("Darambil" for "Parambil") and makes sweeping the directory much harder. Cost: a wrong first letter is not forgiven. |
| R2 | No edits under 5 folded letters (plain AUTO allows 1 from 3 letters) | One edit on a 4-letter name matches a large share of all 4-letter names. Fold-equal still works at any length. |
| R3 | Fuzzy on the name's start while typing: only from 6 letters, 1 edit at most | A fuzzy prefix is the widest net in the design; it is where enumeration would get cheaper. |
| R4 | Skeleton tightened: 4 or more letters, lengths within 2, ranked last | With 3 letters "Gomez" (g-m-s) would match "Gamus". Skeleton adds little beyond 2 edits, so it must not add noise. |
| R5 | Per-word matching ignores generic words: house, veedu, tharavad, tharavadu, bhavan, bhavanam, villa, nivas, mandiram (and "the", "family" as today) | Otherwise "House" is a close match for every "… House". |
| R6 | At most 3 `close` results inside the cap of 5; `more` counts exact and start only | Does not reveal how many similar names exist. |
| R7 | The duplicate check is advice only and uses the same endpoint | No second code path; never blocks a real second family. |

### 4.3 API contract

```
GET /api/find?q=<name>&fuzzy=1
200 { results: [{ id, name, started?, match: 'exact'|'start'|'close' }], more }
400 too-short | 429 find-limit | 503 busy            (all as today)
```
- Without `fuzzy=1` the response is byte-for-byte today's (no `match` field), so the live screen is untouched.
- `id` is the opaque search id, as today. No score, no edit count, no folded form is returned.
- Minimum length is checked on the typed (normalised) name as today; edit thresholds use the folded length.
- Duplicate check before starting a tree: the client calls the same URL with the new tree's full name and shows any result (state 3). No new endpoint in the MVP.

### 4.4 Privacy: fuzzy must not make listing other families easier

Kept: 4-letter minimum for starts-with, cap of 5, 30 searches per 10 minutes per address (fuzzy and plain share one counter), names only, join needs the code with its own wrong-try limits.
Added for `close`: R1, R2, R3 and R6 above. Net effect: a query under 5 letters behaves exactly as today; a longer query can return at most 3 extra names, all starting with the same letter as the query. Logs record counts per match type, never the query.
Accepted: a `close` result shows a family name the person did not type exactly. The name is already findable from its first 4 letters, so nothing new is exposed.

### 4.5 Performance

Names come from the listing already cached for 60 s. Per query: fold (cached per name, as `foldName` does), skip names whose length differs by more than the allowed edits, stop each distance early once past the limit. A few thousand names take well under 5 ms; no index is needed below roughly 20,000 trees. Past that, bucket by first folded letter (R1 already makes that exact).

### 4.6 Other scripts

The fold keeps Malayalam and other scripts, and edit distance works on them, so a small slip inside one script is still found. A Malayalam query never matches an English name. Malayalam vowel signs, the virama and other marks are already dropped by `normaliseName` before folding (plain search does the same today), so names that differ only in vowel signs are fold-equal and come back as `close` with 0 edits; the old and new chillu spellings meet too. Thresholds are therefore looser in Malayalam; acceptable for MVP, to revisit before Malayalam names become common.

### 4.7 Tests and calibration

- The table in section 5 becomes the unit-test table. Person search and family search share one `foldName` (no mirror to keep in step).
- Before turn-on, a local script runs every stored name against every other and prints the pairs that would be `close`. The owner reads it privately; it decides open questions 2 and 3. It is never committed with names.

## 5. Examples

Checked against a throwaway prototype of the rules above. "Stored" is the tree's name. Names other than Parambil and Gomez are invented.

| Typed | Stored | Result | Why |
|---|---|---|---|
| Parambil | Parambil | exact | |
| Param | Parambil | start | 4+ letters, as today |
| Parambil | Parambil House | start | as today |
| Parambill | Parambil | close | fold-equal (doubled letter) |
| Parambeel | Parambil | close | fold-equal (ee→i) |
| Gomes, Gomezz, Ghomes | Gomez | close | fold-equal (z→s, doubled, gh→g) |
| Parampil, Parembil, Prambil | Parambil | close | 1 edit |
| Paramibl | Parambil | close | 1 edit (two letters swapped) |
| Gomaz | Gomez | close | 1 edit at 5 letters |
| Paremb (still typing) | Parambil | close | start within 1 edit, 6 letters (R3) |
| Parambil | Thekke Parambil | close | a whole word matches |
| Parem (still typing) | Parambil | **no match** | under 6 letters, no fuzzy start (R3) |
| Gomz | Gomez | **no match** | under 5 letters, no edits (R2); the price of R2 |
| Barambil, Darambil | Parambil | **no match** | first letter differs (R1) |
| Comes | Gomez | **no match** | folds to "komes"; first letter differs (R1) |
| Gamus | Gomez | **no match** | 2 edits at 5 letters; skeleton too short (R4) |
| House | Parambil House | **no match** | generic word (R5) |
| Parambil | Pulimbil | **no match** | 3 edits, different skeleton |

**Known false-positive risks that still match (ranked last, shown as "Did you mean"):**

| Typed | Stored (invented) | Result | Note |
|---|---|---|---|
| Gomez | Games, Gomer | close, 1 edit | Any 5-letter name one letter away. Inherent to AUTO; R1 and ranking limit it. |
| Parambil | Paramel, Purambol | close, 2 edits | Two edits on 8 letters can be another house. See open question 2. |
| Parambil | Perumbal | close, skeleton only | Three vowels differ. See open question 3. |

## 6. Party-mode notes

`bmad-party-mode`, one non-interactive round in session mode (the skill is not registered for direct invocation in this session, so its SKILL.md rules were followed by hand). In the room: John (PM), Sally (UX), Winston (Architect).

**Agreed**
- Fold first, then edit distance: the fold removes the differences that are not mistakes at all, so the edit budget is spent on real slips.
- `exact`/`start` keep today's meaning; everything else is `close`. One label is enough for the screen.
- Same first letter for `close`, and no edits on short names. All three preferred a missed match to a wrong family on a 4-letter name.
- The duplicate check advises and never blocks.
- Run the calibration report on real names before turn-on.

**Disagreed, left open**
- **Skeleton.** Winston: "It earns almost nothing once you allow two edits, and it is the one rule I cannot explain in a sentence. Rank-only, or cut it." John: "A family that spells with three different vowels is exactly who we lose today. Keep it, last in the list." Kept as R4; decided by the calibration report (question 3).
- **Short names.** John wanted plain AUTO (1 edit from 3 letters): "Gomz should find Gomez." Sally and Winston held R2: a wrong family shown to a 75-year-old costs more than a retry. John did not concede; question 1.
- **Wording.** Sally: "'Did you mean' is web-search language; an elder may read it as a correction. 'Similar names' is plainer." John: the owner asked for "Did you mean" and people know it. Owner decides with the wireframes (question 5).
- **Where the duplicate check lives.** Winston would put it inside the create call so no client can skip it. Sally: a surprise after the last button is the worst moment. Stays client-called before the code step (R7).

## 7. Open questions, with defaults

| # | Question | Default if no answer |
|---|---|---|
| 1 | Allow 1 edit on 4-letter names (finds "Gomz", more wrong families)? | No (R2). |
| 2 | Limit 2-edit matches, for example to names of 8+ letters or to one consonant change at most? | No limit beyond AUTO; revisit after the calibration report. |
| 3 | Skeleton as a match, or only to order `close` results? | A match, tightened as R4; drop to order-only if the report shows wrong families. |
| 4 | Extra fold rules for family names: "zh"→"l" (today "zh" becomes "sh" through z→s) and "sh"→"s"? | Not in MVP; test both in the calibration report. |
| 5 | Wireframe and wording: A, B or C; "Did you mean" or "Similar names"? | A for search plus C for starting a tree; "Did you mean". |
| 6 | Is `match` returned without `fuzzy=1`? | No; today's response stays unchanged until the new screen ships. |
| 7 | "Also spelled" names a family can add (also solves Malayalam-to-English)? | After MVP, once real misses are known. |
| 8 | Forgive a wrong first vowel (treat a/e/i/o/u at the start as one letter)? | No; R1 stays strict. |
