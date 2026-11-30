# Stage 6: Comprehension Test

*   **Target:** `docs/designs/rulebreaker-phone-overhaul.md` (FeatureRange 1..552, DetailedRange 553..997)
*   **Reviewer:** `egm-comprehension`, fresh context, no document standard

## What this proposes

The design turns the single-file Rulebreaker Bosses browser prototype, a poker-hand roguelite, into a
TypeScript/Vite web game. It is hosted on GitHub Pages, installable as a PWA, playable offline, and
laid out for portrait phones.

The first change pulls all game rules into a pure `core/` module, driven by `newRun`,
`legalActions` and `step(state, action) -> {state, events}`. A separate view layer plays the returned
events as effects. This split makes three things possible:

*   saving at "settled" points;
*   one seed per run, with six separate random streams;
*   a Node bot that plays hundreds of seeded runs and reports win rates against fixed difficulty
    targets, on 300 held-out seeds per mode.

Later rounds, each measured by the bot, add:

*   booster packs with a rarity reveal and a pity counter;
*   four "shiny" card finishes;
*   about 10 named build families;
*   three modes (Normal, Brutal, Hell) and a hero/mode unlock chain;
*   transitions and effects on every event.

There are six rounds, 0 to 5. Round 5 is conditional.

## How the existing system works, per this document

The prototype is a single HTML file plus `config.js` under `prototypes/rulebreaker-bosses/`. It draws
with Canvas 2D: Pixelwright sprites, a CRT overlay and dithered torch light. The layout is landscape
640x360, and the controls are mouse-first.

You throw poker hands at monsters. A throw scores points times the hand's Mult, and only the cards
that form the hand score. Each monster breaks one poker rule and attacks on a countdown. A run crosses
three branching maps, with fights, a shop, the Reliquary, a campfire, treasure and Card Altar rooms.

Scoring, the monster turn and kills all run inside delayed animation callbacks (`doThrow`,
`finishThrow` and `monsterTurn`, chained through `after()`). So the game cannot be simulated faster
than it draws, and it cannot be saved. `reset()` reuses the one seed in `config.js`, so every run is
identical. Some tuning values are hardcoded instead of living in config. There is no save and no
difficulty measurement.

## Findings

1.  **Major.** Goal 5 (lines 82-85), Build families (350-352), Rounds row 5 (410), Open Questions
    (137-138).
    *   Goal 5 needs 8 or more families to reach 5% on Normal. Round 3 builds only 5 to 8, and
        round 5 adds the rest only "if the round 4 report shows too few ways to win".
    *   If round 4 passes with 5 to 7 families, round 5 is skipped and Goal 5 can't hold.
    *   Round 5's own "Done when" is "Goal 5 holds", which suggests round 5 is required.
    *   **Fix:** say whether Goal 5 is firm or depends on round 4, or define "too few ways to win" in
        terms of Goal 5.
2.  **Major.** Unlock chain, "15 wins in all, about 25 Normal runs" (135); unlock rules (107-108,
    282-286); the "full 15-win chain" test (933).
    *   The FeatureRange never says how many heroes there are. The number 5 appears only as an asset
        count (869) and in the brief.
    *   With 5 heroes, the chain as written needs 5 Normal wins plus 5 Brutal wins (10) to unlock
        Hell, and nothing is unlocked by a Hell win.
    *   So the source of "15" is unclear, and "about 25 Normal runs at 20%" ignores the Brutal runs.
    *   **Fix:** state the hero count and show how the 15 is reached.
3.  **Major.** Shiny cards and Build families (333-365), "upgrade" (324, 333, 726).
    *   "Upgrade" is used as a card property, and the family conditions name Crystal, Gilded and
        Serrated cards. The document never says these are the prototype's existing upgrades
        (Serrated, Runed, Crystal, Gilded) or what they do.
    *   Family 7 mixes an upgrade with a finish (Crystal or Prism), and family 9 does too (Serrated
        or Gleam).
    *   A reader can't tell upgrades from finishes, or that a card can carry one of each.
    *   **Fix:** define the upgrades, and say a card holds one upgrade and one finish.
4.  **Major.** Finish "Echo" (341). The prototype already has a monster rule shown as "Echo"
    (`noRepeat`: repeating your last hand type deals 0). The names are checked against Balatro's but
    not against the game's own. **Fix:** rename the finish.
5.  **Major.** Pack rarity (327-330) against item rarity.
    *   Packs roll Common, Rare, Epic or Legendary, but the game's item rarity (Common, Uncommon,
        Rare) is never described.
    *   The document doesn't say how pack tiers map to item rarity, what rarity means for a Rune
        pack, or how a Relic pack's items differ by tier.
    *   **Fix:** give the mapping for each pack kind.
6.  **Major.** Per-run seeds, "a hash of a base value and that counter" (258-259, 678).
    *   "Base value" is undefined.
    *   If it is a constant, every device plays the same run sequence, and clearing storage replays
        it.
    *   If it is random per profile, say where it comes from and that it is stored in `rb.profile`.
    *   This decides whether Goal 3 holds across players.
7.  **Nit.** Build families (350-352).
    *   "Already work" has no stated meaning, since all the key items exist.
    *   Family 7 depends on the new Prism finish yet is on the "already works" list.
    *   Families 4 and 6 are left off with no reason given.
    *   The table covers about 20 of the 30 items, not all 30.
8.  **Nit.** Item interactions (301); fight rules (746).
    *   Hourglass, Spite, Leech, Fog, Cramped, Clumsy and Chaos are used without definition.
    *   Spite and Leech are monster rules, not items.
    *   "Chaos" is the internal ID of the rule players see as "Rulebreaker".
9.  **Nit.** "The reviewers found hardcoded" (253, 668), "reviewer finding" (713). It doesn't say who
    the reviewers are, and the "ten or so" values are listed only in part. **Fix:** link
    `concepts_brief_review.md` and list the values.
10. **Nit.** Studio-process references are used without definition or link: `/setup-engine`, "the
    code root for the Web engine", the CI/CD rules, "the coding standard", "minimal tier",
    "iteration 1".
11. **Nit.** Proper nouns are left undefined:
    *   Pixelwright is never said to be the pixel-art tool the art came from.
    *   The Reliquary is not said to be the free-item room until Alternative E.
    *   The Gatewarden is not said to be a boss.
    *   Seals are never defined, though round 5 commits to them.
12. **Nit.** `scoreThrow` preview (729, 892-894); the family bot's throw choice (387).
    *   The preview "never draws from a stream", but some effects are chance-based: Gambler's Die,
        Loaded Dice, Crystal shatter.
    *   It doesn't say whether a preview uses the expected value, the worst case, or ignores them.
        The bot's choice depends on that answer.

Files reviewed: the design (1-997), `design/game-brief.md`, `prototypes/rulebreaker-bosses/index.html`
(lines 505-584). The review is complete: every file it needed could be read.
