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

## For the build (option 1)

- Take the real name from `legalName`: its first word, compared with `calledName` ignoring case.
- Use the same span in the person heading, at display size, regular weight, inkMuted.
- Search already matches `legalName`.

## Next

Tony chooses, then the UX audit.
