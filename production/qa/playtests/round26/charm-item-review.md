# Round 26 draft review: charms and 30 new items

Reviewer: a game-designer agent working in a fresh context, with no memory of this conversation.
Read-only. Date: 2026-12-01.
Target: `docs/designs/charms-legendaries-achievements.md` (first draft).

**Verdict: critical issues.** Every finding below was applied to the draft. The resolution
column says how.

| ID | Sev | Item/Charm | Problem | Resolution in the draft |
|---|---|---|---|---|
| F1 | Blocker | Mimic, Echo Stone | "Copy" and "trigger twice" are undefined for card-loop and passive items (Big Hands, Hourglass, rings, Mirror) | Section 4 lists what can be copied: only items that act in the left-to-right pass. Mimic next to Mimic copies nothing |
| F2 | Blocker | Echo Stone + Mimic + Worldeater | Multiplies to about x43 | Worldeater is capped at x3 and counts kills since it was taken. Echo Stone can't repeat a Mimic |
| F3 | Blocker | Prism | Made every hand a Flush; lost to Dead Suit | Counts for items only, never for hand evaluation or rules |
| F4 | Blocker | Broken Crown | "Rules that weaken your throw" was not a defined set | An explicit rule list, x1.5 each, at most 3 |
| F5 | Blocker | Rulebender | 50 kills in one run is impossible | 15 in one run |
| F6 | Major | Crown of Thorns | Too weak for a Legendary | Replaced by Martyr's Crown |
| F7 | Major | Rearguard | Glass Eye with no real constraint | Replaced by Vanguard (scales with the items to its left) |
| F8 | Major | Overflow Cup | Unclear with phase floors and Armor | The next non-boss monster starts with HP removed; no family |
| F9 | Major | Worldeater | Counted kills from before it was bought; duplicate unlock | Counts kills since taken, capped at x3; unlock is 500 kills lifetime |
| F10 | Major | Echoing Bell | Crystal multiplied on every scoring | +1 scoring per card; Crystal applies once per card |
| F11 | Major | Blood Pact | Could kill; unclear whether its cost counts as a hit | Never below 1 HP; not a hit |
| F12 | Major | Field Dressing / Bandage Roll | Same effect | Both replaced (Bulwark, Iron Will) |
| F13 | Major | War Drum | Strictly worse than Glass Eye | x2.5 |
| F14 | Major | Twin Moon | Strictly worse than Mirror Shard | Replaced by Understudy |
| F15 | Major | Deep Pockets / Big Fan | Beat every other charm | Each now has a drawback |
| F16 | Minor | Leech Fang, Tally Stick, Scholar's Quill | Numbers too small to matter | Leech Fang replaced by Pair Fang; Tally +3; Quill +2 |
| F17 | Minor | Four Winds, Journeyman's Ring, Wax Seal | Wrong families | Moved |
| F18 | Minor | Bone Dice | Whetstone with extra variance | +0 to +15 |
| F19 | Minor | Rule Key | Which rule is removed was unclear | The first rule listed |
| F20 | Minor | Planner | Can be farmed | Kept as a tutorial unlock, on purpose |
| F21 | Minor | Silver Tide | Weaker copy of Gilded Ladder | +$3 |
| F22 | Minor | Bloodied Banner unlock | Near-duplicate of Close Call | Take 5 hits in one fight |

Gaps the reviewer raised:
- **No new damage blocker:** added Bulwark and the Iron Will charm.
- **Thin families:** Ladder, Fangs and Hoard get new items.
- **Position:** with only three position items, the order is mostly "+Mult left, xMult right". Vanguard, Mimic and Echo Stone now each reward a different place in the row.
