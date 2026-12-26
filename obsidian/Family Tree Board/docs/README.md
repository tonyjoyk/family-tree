# Family app (working name)

A family tree app for phones. It shows the people in a family and, for each
person, what *you* call them ("You call him Achachan") and how they are related
to you ("Dad's eldest brother"). Anyone can use it for any family. The app
name is a placeholder until the brand is decided.

A fresh install starts empty and opens the first run: you, your father, your
mother, and the words your family uses for them, then Home. Family names,
people and words for relatives are all data, not code.

There is also an example family for development and screenshots: Tony's Dad's
side (the Kokkad house) and his Mom's side (the Chempakamattom house). It lives
in `src/model/seed.ts` and is a test and demo fixture only; no phone gets it
unless you ask for it (see "First run or the example family" below).

Built with Expo SDK 58, React Native 0.88, Expo Router and TypeScript. It runs
on Android, iOS and the web.

## Run it

You need Node 22 and npm 10.

```sh
cd app
npm install
```

**Web** (fastest way to look at it):

```sh
npm run web
```

Then open the address it prints (usually http://localhost:8081).

**Android phone, with Expo Go:**

1. Install **Expo Go** from the Play Store.
2. Put the phone and the computer on the same Wi-Fi.
3. Run `npm start` and scan the QR code with Expo Go.

If the phone cannot reach the computer, use `npx expo start --tunnel`.

**Pin "today"** so the ages match the wireframes (6 December 2026):

```sh
EXPO_PUBLIC_TODAY=2026-12-06 npm run web
```

## First run or the example family

**First run.** A phone (or browser) with no family opens on "Your family, by
name" (O1). The steps are: First, you (O2); Your father (O3, with "He is in our
memory", O3b); Your mother (O4, with "Is this the same family?", O4b, when her
family name matches his); What do you call them? (O5); Your family has started
(O6); then Home on day one (O7) with up to three "add next" prompts. Each Next
saves, so closing the app mid-way reopens it at the same step. Once finished,
the first run never shows again on that phone.

**Example family.** Open `/demo` (for example http://localhost:8081/demo). It
loads the example family with Tony as the viewer and goes Home. It works in
development (`npm run web`, `npm start`) and in any build made with
`EXPO_PUBLIC_DEMO=1`; other builds ignore it. If the phone already has a
family, it asks before replacing it.

**Start again:** the app saves to the phone (or to the browser's local
storage on the web). To see the first run again, clear the app's storage, or
clear site data in the browser.

**Large text on the web:** phones scale text from their own text-size
setting. The web has no such setting, so add `?textScale=2` to the address to
see 200% text (for example http://localhost:8081/?textScale=2).

## Test it

```sh
npm test            # unit tests (vitest): kinship engine, model, store, first run
npm run typecheck   # TypeScript
```

**Web build and screenshots:**

```sh
EXPO_OFFLINE=1 EXPO_PUBLIC_TODAY=2026-12-06 EXPO_PUBLIC_DEMO=1 npx expo export --platform web
npm run screenshots
```

The first command builds the site into `dist/` (`EXPO_PUBLIC_DEMO=1` turns on
`/demo`, which the second half of the screenshots needs). The second serves
`dist/` and saves 375 × 812 phone screenshots to `screenshots/` with
Playwright:

- `onboarding-01-*.png` to `onboarding-24-*.png`: a fresh install walks the
  first run as Tony (Joy, Kokkad; Mini, Chempakamattom; "Appa and Amma"),
  including the missing-name error, "in our memory", the same-family question,
  Home on day one, the family words sheet, adding Joy's father from a prompt,
  and the steps again at 200% text. It also checks that no step scrolls
  sideways at 200% browser zoom.
- `01-*.png` to `15-*.png`: the example family (Home, then Appachan,
  Achachan, Annu Chechi and her son, "How you got here", details, switching
  viewer and switching to English words).

`ONLY=onboarding npm run screenshots` or `ONLY=demo npm run screenshots` runs
one half. It uses the Playwright already on the machine and does not download
browsers.

`EXPO_OFFLINE=1` stops the Expo CLI from calling Expo's servers. Use it when
the network blocks them.

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/model/` | Types, the example family (a fixture), date helpers, the graph index, add/edit/remove, houses |
| `src/kinship/` | The kinship engine: paths, kin codes, "You call" words, English lines, screen models |
| `src/kinship/packs/` | Words for relatives, one file per language (English, Malayalam) |
| `src/store/` | The repository (saved on the phone), phone settings, React provider |
| `src/onboarding/` | The first run: each step as a pure function, the controller that saves it, the O6 model |
| `src/theme/` | Design tokens; swap these for a brand route |
| `src/components/` | Cards, buttons, top bar, trail, tab bar |
| `src/navigation/` | The breadcrumb trail |
| `src/app/` | Screens (Expo Router: every file is a route) |

See [ARCHITECTURE.md](ARCHITECTURE.md) for how it fits together, how to add a
screen, how to add a language, and what is still a stub.
