# Getting POKEROES onto the App Store

Design: `docs/designs/iphone-app.md`. Checked against Apple's and GitHub's pages on 2026-12-19.

## Your steps

1. **Join the Apple Developer Program** at https://developer.apple.com/programs/ (US$99 a year).
2. **Create the app** in App Store Connect: Apps, +, New App. Platform iOS, bundle ID
   `com.elekezism.pokeroes` (register it first under Certificates, Identifiers & Profiles), SKU `pokeroes`.
   The name POKEROES must not be taken.
3. **Create an API key** in App Store Connect: Users and Access, Integrations, App Store Connect API.
   Give it the Admin role, which lets the build make the signing certificate. The `.p8` file downloads once only.
4. **Add four secrets** on GitHub: the POKEROES repository, Settings, Secrets and variables, Actions.
   Never paste them in a chat or commit them.

   | Secret | Value |
   |---|---|
   | `APPLE_TEAM_ID` | Your 10-character team ID, from the membership page |
   | `ASC_KEY_ID` | The API key's ID |
   | `ASC_ISSUER_ID` | The issuer ID shown above the keys |
   | `ASC_KEY_P8` | The whole text of the `.p8` file |

5. **Send a build to TestFlight** by pushing a tag, for example `ios-1.0-1`.
6. **Play it on your iPhone** through TestFlight, using the checklist below.
7. **Fill in the store page** with the text below, then press Submit for Review yourself.

For a later version, raise `MARKETING_VERSION` (two places) in `ios/App/App.xcodeproj/project.pbxproj`.
The build number goes up by itself.

## Check on a real iPhone

- The launch screen changes to the title with no white flash.
- Nothing is under the notch, the Dynamic Island or the home bar.
- Sound plays, the silent switch behaves as you want, and sound returns after a phone call.
- Hits vibrate.
- Close the app in the middle of a fight and reopen it: Continue run is there.
- Turn on airplane mode: a whole run still plays.
- Win a run and post a name. Then open the online board.

## Store text

**Name** (30 at most): POKEROES

**Subtitle** (30 at most): Poker hands vs. monsters

**Category**: Games, then Card and Role Playing

**Keywords** (100 at most): roguelike,deckbuilder,cards,dungeon,rpg,pixel,boss,solo,offline,strategy,turn based,run,hero

**Promotional text** (170 at most): Ten heroes, ten dungeon areas, and monsters that each break a rule of poker. Pick your path, build your deck and throw your best hand.

**Description**

> Throw poker hands at monsters that break the rules.
>
> Raise up to five cards, make a hand and throw it. A better hand hits harder, but every monster bends poker its own way: some hide your cards, some punish discards, some ignore weak hits. Read the rule, change your plan and throw before its countdown ends.
>
> - Ten heroes, each with an ability of their own. Win runs to unlock them.
> - A branching dungeon: climb straight to the top, or take a detour for more rewards and tougher fights.
> - Items that combine into builds, cards you can upgrade and fuse, and charms that shape each run.
> - Normal, Brutal and Hell, with Oaths for an even harder climb.
> - A Daily Run that gives everyone the same dungeon.
> - Plays offline, one-handed, in portrait. Your run is saved as you go.
>
> No ads. No purchases. No accounts. The online leaderboard is optional.

**Privacy policy URL**: https://elekezism.github.io/POKEROES/privacy.html (live after the next website deploy)

**Support URL**: https://github.com/elekezism/POKEROES/issues

**Copyright**: the year and your legal or trading name.

**Screenshots** (6.9-inch, 1320 x 2868): `docs/app-store/screenshots/`, in number order. Retake them with
`tools/app-store-shots.mjs`.

## Review notes to paste

> POKEROES is a single-player card battler. Poker hands are used only to work out damage. There is no betting, no wagering, no real or virtual money to buy, and no prizes. All game content is in the app and works offline; only the optional leaderboard uses the network. No sign-in is needed. Tap Begin, pick the hero, a charm and an area, tap cards to raise them, then tap Throw.

## App privacy answers (draft)

- Data collected: **User ID** (the leaderboard name) and **Gameplay Content** (the posted run).
- Purpose: App Functionality only. Used for tracking: No.
- Linked to the user: Yes. This is the cautious answer, because the run is stored with the name.

## Age rating answers (draft; you sign for these)

- Cartoon or fantasy violence: yes, pixel-art fights with no blood or gore.
- Horror or fear themes: mild (undead monsters, a dark dungeon).
- Gambling for money, contests, loot boxes to buy: no.
- User-generated content: yes, leaderboard names.
- **Simulated gambling: your call.** Nothing is ever bet. But the game uses poker hands, has casino-themed
  characters (Lucky Sal the Gambler, the Pit Boss, the Croupier) and chance items (dice, a coin flip).
  "None" fits how the game plays; "Infrequent" is the cautious answer and would raise the age rating.
  If unsure, ask Apple before submitting.

## Known review risks

- **Guideline 4.2, minimum functionality.** Apple may see a wrapped website. The app is offline, with
  vibration, native saves and its own layout. Game Center would be the next thing to add.
- **Guideline 1.2, user content.** The server blocks a short list of words, and names can be reported
  through the policy page. Apple often wants a report button next to the content. The app has none yet.
