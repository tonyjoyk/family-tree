# Family app (working name)

A family tree app for phones. It shows the people in a family and, for each
person, what *you* call them ("You call him Achachan") and how they are related
to you ("Dad's eldest brother"). Anyone can use it for any family. The app
name is a placeholder until the brand is decided.

The sample data is one real-shaped family: Tony's Dad's side (the Kokkad
house) and his Mom's side (the Chempakamattom house). Family names, people and
words for relatives are all data, not code.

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

**Start again from the sample family:** the app saves to the phone (or to the
browser's local storage on the web). To reset, clear the app's storage, or
clear site data in the browser.

## Test it

```sh
npm test            # unit tests (vitest): kinship engine, model, store
npm run typecheck   # TypeScript
```

**Web build and screenshots:**

```sh
EXPO_OFFLINE=1 EXPO_PUBLIC_TODAY=2026-12-06 npx expo export --platform web
npm run screenshots
```

The first command builds the site into `dist/`. The second serves `dist/`,
clicks through the main flows with Playwright (Home, then Appachan, Achachan,
Annu Chechi and her son, "How you got here", details, switching viewer and
switching to English words) and saves 375 × 812 phone screenshots to
`screenshots/`. It uses the Playwright already on the machine and does not
download browsers.

`EXPO_OFFLINE=1` stops the Expo CLI from calling Expo's servers. Use it when
the network blocks them.

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/model/` | Types, the sample family, date helpers, the graph index, add/edit/remove |
| `src/kinship/` | The kinship engine: paths, kin codes, "You call" words, English lines, screen models |
| `src/kinship/packs/` | Words for relatives, one file per language (English, Malayalam) |
| `src/store/` | The repository (saved on the phone), phone settings, React provider |
| `src/theme/` | Design tokens; swap these for a brand route |
| `src/components/` | Cards, buttons, top bar, trail, tab bar |
| `src/navigation/` | The breadcrumb trail |
| `src/app/` | Screens (Expo Router: every file is a route) |

See [ARCHITECTURE.md](ARCHITECTURE.md) for how it fits together, how to add a
screen, how to add a language, and what is still a stub.
