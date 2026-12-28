# Show the real name, not only the pet name

These are wireframes for the backlog item from 28 Dec 2026. Overview: `png/real-names-overview.png`. Build it with `node design/wireframes/real-names/build.js`, which reuses the remove-link helpers: the B2 avatars and the batch 1 kit. Its checks are that nothing is too wide and that every target is at least 48. The build also reports which names wrap.

## Options

1. **Recommended:** the real given name after the pet name, in regular-weight inkMuted: "Peramachi Monamma".
2. The real name in brackets: "Peramachi (Monamma)".
3. The real name first on the second line: "Monamma · Achachen's wife · age 80".
4. A "Show real names" switch that swaps the names.

Each option shows the family page, long names at 375 px, 320 px and 200% text, the person heading, and a Search row.

## Rules for every option

- Show the real name only when it differs from the pet name. Rows where the real name is the same, or not added, don't change.
- Use the given name only, because the house name is already the family.
- Screen readers hear "Peramachi, Monamma".
- A long pair moves the real name to its own line. It is never cut.

## Chosen: option 3 (Tony, 28 Dec 2026)

"Option 3 is the least busy; option 1 increases cognitive load." Built as audited (`_bmad-output/planning-artifacts/real-names-header-audit.md`), with one change: the real name keeps the quiet grey regular style of the rest of the line (no extra weight).

- The given name: the first word of `legalName` with two or more letters, skipping leading initials ("C T Varkey" gives "Varkey"). Left out when it matches any word of the pet name (case and accents ignored), and when there is no full name. Never shortened.
- It is line 2's first phrase and wraps by the row rule (`labels.lineBreaks`), not as drawn: "Sebastian ·" / "Baby's husband · age 54" at 320.
- Shown on family page rows, person page relation rows, Search and the find screen. Not on Dates, and not in the person heading (the "Full name" fact shows it).
- Screen readers: "Peramachi, Monamma. Achachen's wife, age 80."
