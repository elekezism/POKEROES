// PROTOTYPE - NOT FOR PRODUCTION
// Question: Does reading a monster's rule and countdown, then building the right poker hand under that pressure, stay fun over a full three-map run?
// Date: 2026-11-30
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1, // every gameplay random call reads rng(), seeded from this (or ?seed= in the address)
  volume: { value: 0.5, min: 0, max: 1, step: 0.05 },

  // ---- Turn and hand
  handSize: { value: 8, min: 5, max: 10, step: 1 },          // cards held
  discardsPerTurn: { value: 3, min: 0, max: 6, step: 1 },    // discards each turn, before hero bonus
  throwMax: { value: 5, min: 1, max: 5, step: 1 },           // most cards raised, thrown or discarded at once

  // ---- Economy (gold)
  startGold: { value: 4, min: 0, max: 30, step: 1 },
  goldFight: { value: 4, min: 0, max: 20, step: 1 },         // gold for a normal kill
  goldElite: { value: 8, min: 0, max: 30, step: 1 },
  goldBoss: { value: 15, min: 0, max: 50, step: 1 },
  interestPer: { value: 5, min: 1, max: 20, step: 1 },       // +1 gold per this much held, after a kill
  interestMax: { value: 3, min: 0, max: 10, step: 1 },
  rerollCost: { value: 2, min: 0, max: 10, step: 1 },        // first shop reroll
  rerollStep: { value: 1, min: 0, max: 5, step: 1 },         // added per reroll in one shop
  healCost: { value: 4, min: 0, max: 20, step: 1 },          // first heal bought in one shop
  healStep: { value: 2, min: 0, max: 10, step: 1 },
  healAmount: { value: 15, min: 1, max: 60, step: 1 },       // HP per heal bought
  costCommon: { value: 4, min: 1, max: 20, step: 1 },        // item prices by rarity
  costUncommon: { value: 6, min: 1, max: 20, step: 1 },
  costRare: { value: 9, min: 1, max: 30, step: 1 },
  sellPct: { value: 50, min: 0, max: 100, step: 5 },         // % of price back when selling
  itemSlots: { value: 4, min: 1, max: 8, step: 1 },

  // ---- Rooms
  restHealPct: { value: 35, min: 0, max: 100, step: 5 },     // campfire rest, % of max HP
  mapHealPct: { value: 30, min: 0, max: 100, step: 5 },      // healed when a new map starts
  goldRoomMin: { value: 8, min: 0, max: 40, step: 1 },
  goldRoomMax: { value: 14, min: 0, max: 60, step: 1 },
  altarAddCost: { value: 3, min: 0, max: 20, step: 1 },
  altarEnhanceCost: { value: 4, min: 0, max: 20, step: 1 },
  altarRemoveCost: { value: 3, min: 0, max: 20, step: 1 },
  altarEnhChance: { value: 50, min: 0, max: 100, step: 5 },  // % an added card comes enhanced
  minDeck: { value: 20, min: 5, max: 52, step: 1 },          // removal stops at this deck size

  // ---- Map
  mapRows: { value: 9, min: 4, max: 9, step: 1 },            // rooms before the boss
  mapCount: { value: 3, min: 1, max: 3, step: 1 },           // maps in a run
  pElite: { value: 15, min: 0, max: 60, step: 1 },           // room weights (%), the rest are fights
  pHeal: { value: 11, min: 0, max: 60, step: 1 },
  pArtifact: { value: 9, min: 0, max: 60, step: 1 },
  pGold: { value: 10, min: 0, max: 60, step: 1 },
  pAltar: { value: 10, min: 0, max: 60, step: 1 },

  // ---- Monster scaling (the challenge ramp)
  rowHpGrowth: { value: 10, min: 0, max: 50, step: 1 },      // % monster HP per room deeper
  rowAtkGrowth: { value: 4, min: 0, max: 30, step: 1 },      // % monster attack per room deeper
  map2Hp: { value: 260, min: 100, max: 1000, step: 10 },     // % HP on map 2
  map3Hp: { value: 640, min: 100, max: 2000, step: 10 },
  map2Atk: { value: 150, min: 100, max: 400, step: 10 },     // % attack on map 2
  map3Atk: { value: 215, min: 100, max: 600, step: 10 },
  armorBase: { value: 12, min: 0, max: 100, step: 1 },       // Armored rule, map 1
  armorPerMap: { value: 18, min: 0, max: 200, step: 1 },
  spiteGain: { value: 2, min: 0, max: 10, step: 1 },         // Spite: attack gained per failed throw
  leechPct: { value: 100, min: 0, max: 300, step: 10 },      // Leech: heals this % of its attack
  thornsCost: { value: 2, min: 0, max: 10, step: 1 },        // Thorned: HP per discard
  fogCount: { value: 2, min: 1, max: 5, step: 1 },           // Fog: cards dealt face down

  // ---- Hands: base Mult, and what each level adds (points, Mult)
  h_high_mult: { value: 1, min: 0, max: 20, step: 1 }, h_high_lvpts: { value: 10, min: 0, max: 100, step: 5 }, h_high_lvmult: { value: 1, min: 0, max: 10, step: 1 },
  h_pair_mult: { value: 2, min: 0, max: 20, step: 1 }, h_pair_lvpts: { value: 15, min: 0, max: 100, step: 5 }, h_pair_lvmult: { value: 1, min: 0, max: 10, step: 1 },
  h_twopair_mult: { value: 2, min: 0, max: 20, step: 1 }, h_twopair_lvpts: { value: 20, min: 0, max: 100, step: 5 }, h_twopair_lvmult: { value: 1, min: 0, max: 10, step: 1 },
  h_three_mult: { value: 3, min: 0, max: 20, step: 1 }, h_three_lvpts: { value: 20, min: 0, max: 100, step: 5 }, h_three_lvmult: { value: 2, min: 0, max: 10, step: 1 },
  h_straight_mult: { value: 4, min: 0, max: 20, step: 1 }, h_straight_lvpts: { value: 30, min: 0, max: 100, step: 5 }, h_straight_lvmult: { value: 2, min: 0, max: 10, step: 1 },
  h_flush_mult: { value: 4, min: 0, max: 20, step: 1 }, h_flush_lvpts: { value: 25, min: 0, max: 100, step: 5 }, h_flush_lvmult: { value: 2, min: 0, max: 10, step: 1 },
  h_full_mult: { value: 4, min: 0, max: 20, step: 1 }, h_full_lvpts: { value: 25, min: 0, max: 100, step: 5 }, h_full_lvmult: { value: 2, min: 0, max: 10, step: 1 },
  h_four_mult: { value: 7, min: 0, max: 30, step: 1 }, h_four_lvpts: { value: 30, min: 0, max: 100, step: 5 }, h_four_lvmult: { value: 3, min: 0, max: 10, step: 1 },
  h_sflush_mult: { value: 8, min: 0, max: 30, step: 1 }, h_sflush_lvpts: { value: 40, min: 0, max: 100, step: 5 }, h_sflush_lvmult: { value: 3, min: 0, max: 10, step: 1 },
  h_five_mult: { value: 12, min: 0, max: 40, step: 1 }, h_five_lvpts: { value: 40, min: 0, max: 100, step: 5 }, h_five_lvmult: { value: 3, min: 0, max: 10, step: 1 },

  // ---- Card enhancements (altar)
  enh_serrated: { value: 20, min: 0, max: 100, step: 5 },    // +points when scored
  enh_runed: { value: 4, min: 0, max: 20, step: 1 },         // +Mult when scored
  enh_crystal: { value: 2, min: 1, max: 4, step: 0.5 },      // xMult when scored
  enh_crystalBreak: { value: 25, min: 0, max: 100, step: 5 },// % it shatters after scoring
  enh_gilded: { value: 2, min: 0, max: 10, step: 1 },        // gold when scored

  // ---- Heroes: HP, extra discards, hand Mult bonuses, ability values
  knight_hp: { value: 70, min: 10, max: 200, step: 5 }, knight_disc: { value: 0, min: -3, max: 3, step: 1 },
  knight_pair: { value: 1, min: 0, max: 10, step: 1 }, knight_twopair: { value: 1, min: 0, max: 10, step: 1 },
  knight_block: { value: 25, min: 0, max: 90, step: 5 },     // % less damage taken
  rogue_hp: { value: 50, min: 10, max: 200, step: 5 }, rogue_disc: { value: 1, min: -3, max: 3, step: 1 },
  rogue_straight: { value: 2, min: 0, max: 10, step: 1 },
  rogue_ambush: { value: 2, min: 1, max: 5, step: 0.5 },     // first throw's damage multiplier
  witch_hp: { value: 45, min: 10, max: 200, step: 5 }, witch_disc: { value: 0, min: -3, max: 3, step: 1 },
  witch_flush: { value: 2, min: 0, max: 10, step: 1 },
  witch_hex: { value: 6, min: 0, max: 40, step: 1 },         // points per discard, on the next throw
  brute_hp: { value: 90, min: 10, max: 200, step: 5 }, brute_disc: { value: -1, min: -3, max: 3, step: 1 },
  brute_three: { value: 2, min: 0, max: 10, step: 1 }, brute_four: { value: 2, min: 0, max: 10, step: 1 },
  brute_rage: { value: 10, min: 1, max: 50, step: 1 },       // HP missing per +1 Mult
  gambler_hp: { value: 55, min: 10, max: 200, step: 5 }, gambler_disc: { value: 0, min: -3, max: 3, step: 1 },
  gambler_high: { value: 2, min: 0, max: 10, step: 1 }, gambler_full: { value: 1, min: 0, max: 10, step: 1 },
  gambler_chance: { value: 25, min: 0, max: 100, step: 5 }, gambler_x: { value: 2, min: 1, max: 5, step: 0.5 },

  // ---- Monsters: HP, attack, turns between attacks (map-1 values; maps scale them)
  gnawer_hp: { value: 45, min: 5, max: 500, step: 5 }, gnawer_atk: { value: 5, min: 1, max: 60, step: 1 }, gnawer_cd: { value: 1, min: 1, max: 5, step: 1 },
  bat_hp: { value: 35, min: 5, max: 500, step: 5 }, bat_atk: { value: 4, min: 1, max: 60, step: 1 }, bat_cd: { value: 1, min: 1, max: 5, step: 1 },
  slime_hp: { value: 75, min: 5, max: 500, step: 5 }, slime_atk: { value: 8, min: 1, max: 60, step: 1 }, slime_cd: { value: 2, min: 1, max: 5, step: 1 },
  skeleton_hp: { value: 60, min: 5, max: 500, step: 5 }, skeleton_atk: { value: 9, min: 1, max: 60, step: 1 }, skeleton_cd: { value: 2, min: 1, max: 5, step: 1 },
  spider_hp: { value: 70, min: 5, max: 500, step: 5 }, spider_atk: { value: 6, min: 1, max: 60, step: 1 }, spider_cd: { value: 1, min: 1, max: 5, step: 1 },
  ghoul_hp: { value: 105, min: 5, max: 500, step: 5 }, ghoul_atk: { value: 13, min: 1, max: 60, step: 1 }, ghoul_cd: { value: 2, min: 1, max: 5, step: 1 },
  wraith_hp: { value: 110, min: 5, max: 500, step: 5 }, wraith_atk: { value: 11, min: 1, max: 60, step: 1 }, wraith_cd: { value: 2, min: 1, max: 5, step: 1 },
  hound_hp: { value: 85, min: 5, max: 500, step: 5 }, hound_atk: { value: 8, min: 1, max: 60, step: 1 }, hound_cd: { value: 1, min: 1, max: 5, step: 1 },
  ogre_hp: { value: 170, min: 5, max: 900, step: 5 }, ogre_atk: { value: 17, min: 1, max: 80, step: 1 }, ogre_cd: { value: 3, min: 1, max: 5, step: 1 },
  golem_hp: { value: 220, min: 5, max: 900, step: 5 }, golem_atk: { value: 21, min: 1, max: 80, step: 1 }, golem_cd: { value: 3, min: 1, max: 5, step: 1 },
  warden_hp: { value: 480, min: 50, max: 3000, step: 10 }, warden_atk: { value: 16, min: 1, max: 100, step: 1 }, warden_cd: { value: 2, min: 1, max: 5, step: 1 },
  matron_hp: { value: 1400, min: 50, max: 8000, step: 50 }, matron_atk: { value: 25, min: 1, max: 150, step: 1 }, matron_cd: { value: 2, min: 1, max: 5, step: 1 },
  wyrm_hp: { value: 3800, min: 50, max: 20000, step: 100 }, wyrm_atk: { value: 34, min: 1, max: 200, step: 1 }, wyrm_cd: { value: 2, min: 1, max: 5, step: 1 },

  // ---- Items (Joker-like): their numbers
  it_whetstone: { value: 4, min: 0, max: 30, step: 1 }, it_fangs: { value: 6, min: 0, max: 30, step: 1 }, it_twin: { value: 10, min: 0, max: 40, step: 1 },
  it_trinity: { value: 2, min: 1, max: 5, step: 0.5 }, it_ladder: { value: 2, min: 1, max: 5, step: 0.5 }, it_tide: { value: 2, min: 1, max: 5, step: 0.5 },
  it_face: { value: 10, min: 0, max: 50, step: 1 }, it_acePts: { value: 20, min: 0, max: 80, step: 5 }, it_aceMult: { value: 4, min: 0, max: 20, step: 1 },
  it_ring: { value: 3, min: 0, max: 20, step: 1 }, it_purse: { value: 3, min: 0, max: 20, step: 1 }, it_hoard: { value: 5, min: 1, max: 20, step: 1 },
  it_vamp: { value: 10, min: 0, max: 100, step: 5 }, it_vampMax: { value: 10, min: 0, max: 50, step: 1 }, it_iron: { value: 3, min: 0, max: 20, step: 1 },
  it_last: { value: 3, min: 1, max: 6, step: 0.5 }, it_lastPct: { value: 30, min: 5, max: 90, step: 5 }, it_eye: { value: 1.5, min: 1, max: 4, step: 0.5 },
  it_hunter: { value: 1, min: 0, max: 5, step: 1 }, it_grudge: { value: 1, min: 0, max: 5, step: 1 },
  it_dieChance: { value: 33, min: 0, max: 100, step: 1 }, it_dieX: { value: 3, min: 1, max: 6, step: 0.5 },
  it_thorn: { value: 15, min: 0, max: 100, step: 5 },        // damage back per hit, times the map number

  // ---- Feel (seconds)
  arcHang: { value: 0.35, min: 0, max: 1.5, step: 0.05 },    // cards hang in the arc before flying
  cardFly: { value: 0.2, min: 0.05, max: 1, step: 0.05 },
  stepTime: { value: 0.15, min: 0.03, max: 0.6, step: 0.01 },// per score step as it counts up
  shakeMax: { value: 9, min: 0, max: 20, step: 1 },          // screen shake cap, pixels
};
