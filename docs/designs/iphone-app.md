# The iPhone app

Date: 2026-12-19. Status: built, not yet run on a Mac or an iPhone.

## What it is

The web game inside a native iPhone app made with Capacitor 9.1.0, app ID `com.elekezism.pokeroes`.
The game's files are in the app, so it starts and plays offline. Only the online board uses the
network. The website keeps working as before and is built from the same source.

## Parts

| Part | Where |
|---|---|
| Xcode project (iPhone only, portrait, iOS 16 and later) | `ios/App/` |
| Capacitor settings | `capacitor.config.json` |
| App build of the game, with no service worker | `npm run build:ios` makes `dist-ios/`; `npm run ios:sync` also copies it into the project |
| App features: saves, vibration, safe area | `src/native.ts` |
| Save copying | `src/saves.ts`, tests in `tests/unit/saves.test.ts` |
| Mac build and TestFlight upload | `.github/workflows/ios.yml` |
| Privacy policy | `privacy.html`, served by the website |
| Store text, screenshots, steps for the owner | `docs/app-store/` |

## Decisions

- **Saves.** iOS may clear a web view's `localStorage`. Every save is also written to native storage
  (Capacitor Preferences), and native storage wins at the next start. A new save key must be added to
  `SAVE_KEYS`; a test fails if one is missing.
- **Screen.** `fit()` leaves out the areas the notch and the home bar cover. The status bar is hidden.
- **Vibration.** A screen shake also vibrates, harder for a stronger shake, at most every 80 ms.
- **No keyboard.** Key hints are hidden. The title screen gets Sound, Music and Privacy buttons.
- **iPhone only.** An iPad runs it in iPhone size, so no iPad layout or screenshots are needed.
- **Capacitor 9.1.0, not 9.2.0**, which was 8 days old; the project pins versions at least two weeks old.
- **See the app view in a browser** with `?app=1`.
