# Code review: fuzzy family-name search (commit 4fecc34)

29 Dec 2026 · read-only review of `GET /api/find?fuzzy=1` against `fuzzy-family-search.md` (section 4, section 5, R1–R7).

**Checks:** `npx vitest run` gives 54 files and 1241 tests, all passing. `npx tsc --noEmit` and `npx tsc -p api --noEmit` are both clean. `familyCode.ts`, `findJoin.ts` and `src/beta/model/names.ts` also load under plain Node 22.23 type stripping with the dev server's resolve hook, and the probes below were run that way.

**Verdict:** No regressions and no blocker. Two cheap fixes should go in before fuzzy goes live (F2, F3). F1 must be fixed before the duplicate check (R7) ships. Everything else can wait.

## Findings, most severe first

### F1 (medium, fix before the R7 duplicate check ships; not needed for search alone): a query longer than the stored name never matches
`app/api/_lib/familyCode.ts:125-148` (`closeHits`). The code compares the folded query as one unit against the stored name and against each word of the stored name. It never splits the query into words. Fuzzy start only covers stored names that are *longer* than the query. Probes against a stored "Parambil":
- "Parambil House" finds nothing.
- "Thekke Parambil" finds nothing.
- "Parambil Tharavad" finds nothing.

R7 says the duplicate check sends the new tree's full name. So the case it exists for, a second tree called "Parambil House" for the "Parambil" family, is missed.

**Fix:** remove generic words (R5 list, plus "the" and "family") from the query too. Then also compare each remaining query word of 5 or more folded letters against `whole` and `words`, using the same R1 and R2 rules. Each word gets its own allowed edits. Keep the cap of 3. Add the three probes above to the examples table.

### F2 (low–medium privacy, fix before live, about 1 line): digits get past the 4-letter gate
`findJoin.ts:46` and `familyCode.ts:90` check the length on `normaliseName`, which keeps digits. `foldHouseName` then drops the digits. So "ab12" passes the 4-letter prefix gate but folds to "ab". In fuzzy mode it then lists every name that has the word "ab" (probe: "ab12" found "Abraham Ab" as close). Plain search with "ab12" finds nothing.

This is narrow, because it needs the whole folded word to be equal. But it breaks the spec's promise in 4.4 that "a query under 5 letters behaves exactly as today".

**Fix:** at the top of `closeHits`, change `if (!fq) return [];` to `if (fq.length < LIMITS.findPrefixLetters) return [];`

### F3 (low privacy, fix before live, a few lines): common house-name words still list families by their second word
`familyCode.ts:107` (`GENERIC_WORDS`). Matching on any word lets a single query list up to 3 families by a word that is *not* at the start of their name. Plain prefix search cannot do this. Probes:
- "Veettil" found "Gomez Veettil" and "Parambil Veettil".
- "തറവാട്" found every "… തറവാട്".
- "Family" found "Gomez Family House", because "family" is only removed at the end of a name.

Section 4.4 says "nothing new is exposed", but that is only true for words at the start of a name. Every query still counts against the shared limit of 30 per 10 minutes, and joining still needs the code, so the risk is low.

**Fix:** add these to the list:
- `veettil`, `veetil`, `the`, `family`
- the Malayalam forms വീട്, തറവാട്, ഭവനം, ഭവൻ (compare them through `fuzzyKey`, as the list already does)

Later, check the list against the calibration report (4.7) for other common last words.

### F4 (low, can wait): slower than the spec claims
`familyCode.ts:133-138`. `fuzzyKey` (normaliseName plus about 15 regex replaces) runs on every name and every word of it, on every request. Nothing is cached. Measured over 500 invented names, a third with two words:
- fuzzy: about 4.3 ms per query
- plain: 0.33 ms per query

So "a few thousand names well under 5 ms" (4.5) is not met: a few thousand would take about 25–40 ms. `findTrees` can also run the matcher twice when it re-lists. At `maxTrees: 50` this does not matter.

**Fix, when the directory grows:** keep a per-name cache of `{ whole, words }`, like `foldName`'s 5000-entry map. Optionally group names by their first folded letter (R1).

### F5 (info, can wait): Malayalam vowel signs are dropped, not counted
`fuzzyKey = foldHouseName(normaliseName(s))`. `normaliseName` already strips every `\p{M}`, so Malayalam vowel signs and the virama are gone before folding. This is not new: plain search already returns "കര" as `exact` for "കിര". In fuzzy mode, names that differ only in vowel signs are therefore fold-equal and come back as close with rank 0. Section 4.6 ("vowel signs count as letters") describes the opposite. The old and new chillu spellings do meet, as intended. Either update 4.6 to match, or decide before Malayalam names become common. Nothing needs to change in the code for the MVP.

### F6 (info, can wait): spec drift
- Section 4.1 asked for a mirrored `familyFuzzy.ts` with a parity test. The commit instead moves `foldName` and `withinOneLetter` into `api/_lib/nameFold.ts`, and `names.ts` re-exports them. That is better: one source, and the test checks the two are the very same function. This follows an existing pattern, since `mockServer`, `manyTrees` and `edits` already import from `api/_lib`. Update 4.1 to match.
- Section 4.4 says "logs record counts per match type". Nothing logs these counts yet, and the success measures depend on them. Add a counts-only log line (no query text) before turn-on.
- Pre-existing: `findMinLetters` is 2, but the 400 message says "first 4 letters".

## What checked out
- **No regression without `fuzzy=1`.** `more` is now `hits.length > findResults`, where before it was `hits.length > shown.length`. These are the same when nothing is added, because `shown = hits.slice(0, 5)`. `match` is only added when it is set. The keys come out in the same order (id, name, started). The commit's byte-for-byte test against the old function, over 4 sets and 18 queries, passes.
- **Person search is unchanged.** `lettersOf` and `latinFold` do exactly the steps of the old `foldName`, and the cache and `withinOneLetter` are copied as they were. The house-only rules (kh, gh, bh, dh; chillu; virama; dropping "the" and "family") live only in `foldHouseName`, which `names.ts` never imports.
- **The privacy rules hold.**
  - R1, R2, R3 and R6 are as written.
  - Close matching runs only when the normalised query has 4 or more letters (apart from F2).
  - There are at most 3 close results inside the 5, and `more` counts exact and start results only.
  - Each result has only id, name, started and match: no score, key or code.
  - Fuzzy and plain search share the same per-address limiter.
  - The query is never logged; the only log line is the error string, and a test checks this.
- **editDistance (OSA) is correct, including the early exit.** A swap value in row i+1 is at least an entry in row i, so stopping once a row's minimum is over max is safe. `prev2` is set correctly from i = 2. The length check comes first.
- **Edge cases are handled.**
  - An empty `terms` list gives `Infinity`, which falls through cleanly.
  - A name that is only a generic word ("Villa", "Bhavan") can still be found through its whole name, as intended.
  - A query that is only a generic word ("House") does not match "… House".
  - The skeleton rule only applies to Latin names and needs 4 letters or more.
- **Ranking and twins work.** Results are ordered exact, start, then close by rank (0, 1, 2, then skeleton), then by name. `started` is computed over every result shown; a close result can never share `norm` with an exact or start one.
- **The owner's example, three spellings of one house name, all find each other as close.**
- **No TS-only syntax.** There are no enums, namespaces or parameter properties; only erasable annotations, `as const` and a method `private`. The files load under Node type stripping.
