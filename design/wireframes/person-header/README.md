# Person page header: three layouts

These are wireframes for Tony's question of 28 Dec 2026, "how can we improve the layout of this section?". Overview: `png/person-header-overview.png`. Build it with `node design/wireframes/person-header/build.js`, which reuses the remove-link helpers and the avatar v2 photo stand-in.

## What's wrong with today's header

- The "In memory" chip interrupts the name → relation reading.
- The camera badge and "Add photo" say the same thing twice.
- Ormma and Birthday float apart from the rest of the header.
- The gaps are uneven.

## Three layouts

Each one is drawn for an in-memory person without a photo, a living person with a photo, and the in-memory person at 200% text.

- **H1, compact left (recommended).**
  - The name, then one line: "Memma Antony's husband · Kokkad family".
  - A small "Add photo" or "Edit photo" link in the text column. The camera badge goes.
  - One facts line at the gutter: "[In memory] Ormma 1 October 2001".
- **H2, centred, like WhatsApp.**
  - A 112 avatar, with the photo link right under it.
  - Then the name, relation, family and facts line, all centred.
- **H3, left with a facts list.**
  - The header as in H1.
  - The facts as a two-column list between hairlines.

## Rules kept in every layout

- A tap on a photo enlarges it. There is one named photo control: the link.
- Screen readers hear the name, "in memory", then the relation. The heading's name carries it ("Antony Ittoop, in memory") and the chip is hidden from screen readers, so the chip can sit with the date.
- The fixed words stay as they are: "In memory", "Ormma".
- For each frame, the overview shows how far "Add a relative" is below the top bar.

## Next

Tony chooses, then the UX audit.
