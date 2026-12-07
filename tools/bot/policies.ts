// Bot policies: how a bot chooses its next action. They call the rules engine directly.
// Design: docs/designs/rulebreaker-phone-overhaul.md (round 1, measurement).
import type { Card, Suit } from '../../src/game/types';
import { forgePrice, itemCost, itemSlots, legalActions, scoreThrow, subsets, throwBlocked, type Action, type RunState, type Tune } from '../../src/game/engine';
import { cardPts } from '../../src/game/hands';
import { FAMILIES, targetSuit, type Family } from '../../src/game/families';
import { ITEM_RARITY, WORLD } from '../../src/game/data';

/** A bot policy: given the run, the next action. rand is the bot's own random source. */
export type Policy = (tune: Tune, s: RunState, rand: () => number) => Action;

/** Picks uniformly among every legal action. */
export const randomPolicy: Policy = (tune, s, rand) => {
  const acts = legalActions(tune, s);
  return acts[Math.floor(rand() * acts.length)];
};

/** Every throwable set of the held cards, with its previewed damage. */
function throwOptions(tune: Tune, s: RunState): { slots: number[]; dmg: number; scoring: number; type: string }[] {
  const F = s.fight!;
  const held = F.slots.map((c, i) => (c === null ? -1 : i)).filter(i => i >= 0);
  return subsets(held, Math.min(5, tune.throwMax))
    .filter(sub => !throwBlocked(s, sub))
    .map(sub => { const r = scoreThrow(tune, s, sub, true); return { slots: sub, dmg: r.dmg, scoring: r.scoring.length, type: r.ev.type }; });
}

/**
 * A plain competent player with no build plan: throws the highest-damage hand, discards weak
 * hands when it can't kill, buys what it can afford, rests when hurt. Its thresholds are bot
 * settings, listed in BOT_SETTINGS, not game tuning.
 */
export const BOT_SETTINGS = { discardIfBelowPct: 35, restBelowPct: 60, healBelowPct: 50, keepGold: 0, detourAbovePct: 80, maxAreas: 7 };

/**
 * Whether to cast a Rite now, and on which cards. value(c) says how much a card is worth to the
 * plan (higher is better); suit is the suit the plan collects, if any; low means the plan wants
 * small cards (so it never raises them). Returns null when no Rite is worth casting.
 */
export function riteAction(tune: Tune, s: RunState, plan: { value: (c: Card) => number; suit?: Suit; low?: boolean }): Action | null {
  const F = s.fight!, rites = s.rites ?? [];
  if (!rites.length || F.mon.rules?.some(r => r.id === 'silence')) return null; // Silence (round 31) refuses Rites.
  const held = F.slots.map((id, i) => ({ i, c: id === null ? null : s.deck.find(d => d.id === id)! })).filter((x): x is { i: number; c: Card } => !!x.c && !x.c.fog);
  if (!held.length) return null;
  const byValue = held.slice().sort((a, b) => plan.value(a.c) - plan.value(b.c));
  for (let k = 0; k < rites.length; k++) {
    switch (rites[k]) {
      case 'surge': {
        const opts = throwOptions(tune, s), best = opts.reduce((a, b) => (b.dmg > a.dmg ? b : a), opts[0]);
        if (best && best.dmg < F.mon.hp && (F.mon.boss || best.dmg * tune.rite_surge >= F.mon.hp)) return { t: 'rite', i: k, slots: [] };
        break;
      }
      case 'sunder': if (s.deck.length - 2 >= tune.minDeck) return { t: 'rite', i: k, slots: byValue.slice(0, 2).map(x => x.i) }; break;
      case 'echo': return { t: 'rite', i: k, slots: [byValue[byValue.length - 1].i] };
      case 'shift': {
        const counts: Record<string, number> = {};
        held.forEach(x => { counts[x.c.s] = (counts[x.c.s] || 0) + 1; });
        const suit = plan.suit ?? (Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0] as Suit);
        const anchor = held.find(x => x.c.s === suit), off = byValue.filter(x => x.c.s !== suit).slice(-2);
        if (anchor && off.length) return { t: 'rite', i: k, slots: [anchor.i, ...off.map(x => x.i)] };
        break;
      }
      case 'raise': if (!plan.low) { const t = byValue.filter(x => x.c.r < 14).slice(-2); if (t.length) return { t: 'rite', i: k, slots: t.map(x => x.i) }; } break;
      case 'gild': case 'rune': { const t = byValue.filter(x => !x.c.enh); if (t.length) return { t: 'rite', i: k, slots: [t[t.length - 1].i] }; break; }
    }
  }
  return null;
}

export const greedyPolicy: Policy = (tune, s, rand) => {
  const acts = legalActions(tune, s);
  const pickT = (t: string) => acts.find(a => a.t === t);
  switch (s.screen) {
    case 'map': {
      const enters = acts.filter((a): a is Extract<Action, { t: 'enter' }> => a.t === 'enter');
      const hurt = s.hp < s.maxHp * BOT_SETTINGS.restBelowPct / 100;
      const score = (a: Extract<Action, { t: 'enter' }>) => {
        const type = s.map.nodes[a.node].type;
        if (hurt && type === 'heal') return 3;
        if (!hurt && type === 'elite') return 2;
        if (type === 'artifact' || type === 'gold') return 2;
        return 1;
      };
      return enters.slice().sort((a, b) => score(b) - score(a))[0];
    }
    case 'fight': {
      const ra = riteAction(tune, s, { value: c => cardPts(c.r) + (c.enh ? 20 : 0) });
      if (ra) return ra;
      const F = s.fight!, opts = throwOptions(tune, s);
      let best = opts.reduce((a, b) => (b.dmg > a.dmg || (b.dmg === a.dmg && b.slots.length < a.slots.length) ? b : a), opts[0]);
      // A finisher bounty: when a kill is possible with the named hand, take that kill instead.
      const B = F.bounty;
      if (B && B.id === 'finisher') { const k = opts.find(o => o.dmg >= F.mon.hp && o.type === B.hand); if (k) best = k; }
      const kills = best && best.dmg >= F.mon.hp;
      if (!kills && F.disc > 0 && (!best || best.dmg < F.mon.maxHp * BOT_SETTINGS.discardIfBelowPct / 100)) {
        // Keep the cards of the best hand; discard up to 5 of the rest, lowest first.
        const keep = new Set(best ? best.slots.slice(0, best.scoring) : []);
        const rest = F.slots.map((c, i) => ({ c, i })).filter(x => x.c !== null && !keep.has(x.i))
          .sort((a, b) => cardPts(s.deck.find(d => d.id === a.c)!.r) - cardPts(s.deck.find(d => d.id === b.c)!.r))
          .slice(0, Math.min(5, tune.throwMax)).map(x => x.i);
        if (rest.length) return { t: 'discard', slots: rest };
      }
      if (best) return { t: 'throw', slots: best.slots };
      return acts[Math.floor(rand() * acts.length)];
    }
    case 'reward': {
      // Level the hand with the highest current Mult among those offered.
      const hands = s.reward!.hands;
      let bi = 0;
      hands.forEach((h, i) => { if (s.levels[h] > s.levels[hands[bi]]) bi = i; });
      return { t: 'reward', i: bi };
    }
    case 'shop': {
      if (s.hp < s.maxHp * BOT_SETTINGS.healBelowPct / 100) { const h = pickT('heal'); if (h) return h; }
      const buys = acts.filter((a): a is Extract<Action, { t: 'buy' }> => a.t === 'buy')
        .sort((a, b) => itemCost(tune, s.shop!.offers[b.i]!) - itemCost(tune, s.shop!.offers[a.i]!));
      if (buys.length) return buys[0];
      if (pickT('buyRite')) return pickT('buyRite')!;
      return pickT('leave')!;
    }
    case 'camp':
      if (pickT('campPick')) return pickT('campPick')!;
      return s.hp < s.maxHp * BOT_SETTINGS.restBelowPct / 100 ? pickT('campRest')! : pickT('campTrain')!;
    case 'relic': return pickT('relicPick') ?? pickT('leave')!;
    case 'altar': {
      const buy = acts.find(a => a.t === 'altarBuy');
      return buy ?? pickT('leave')!;
    }
    case 'forge': {
      // Round 35: take the free fuse only, from the lowest upgraded card into the highest card that can take it.
      if (forgePrice(tune, s) > 0) return pickT('leave')!;
      const fuses = acts.filter((a): a is Extract<Action, { t: 'fuse' }> => a.t === 'fuse');
      const r = (id: number) => s.deck.find(c => c.id === id)!.r;
      fuses.sort((a, b) => r(a.from) - r(b.from) || r(b.to) - r(a.to));
      return fuses[0] ?? pickT('leave')!;
    }
    // Round 36, the world tree: climb toward the top row, but while healthy (and the run is not long
    // yet) take a detour to another area first, for its rewards. Ties are broken at random.
    case 'route': {
      const rows = s.route!.opts.map(id => WORLD.areas.find(a => a.map === id)!.row), hi = Math.max(...rows);
      const detour = s.hp >= s.maxHp * BOT_SETTINGS.detourAbovePct / 100 && (s.cleared?.length ?? 0) + 1 < BOT_SETTINGS.maxAreas && rows.some(r => r < hi);
      const want = acts.filter((a, i) => a.t === 'route' && (detour ? rows[i] < hi : rows[i] === hi));
      return want[Math.floor(rand() * want.length)];
    }
    default: return acts[0];
  }
};

/**
 * A family bot: plays like the greedy bot in fights, but builds toward one family: it buys and
 * keeps the family's items, levels its hands, takes its upgrades from packs and the altar, and
 * (for flushes) thins the deck to one suit.
 */
export function familyPolicy(f: Family): Policy {
  const wantsItem = (id: string) => f.items.includes(id);
  const generic = ['whetstone', 'glasseye', 'hoard', 'lastbreath'];
  return (tune, s, rand) => {
    const acts = legalActions(tune, s);
    const pickT = (t: string) => acts.find(a => a.t === t);
    switch (s.screen) {
      case 'map': {
        const enters = acts.filter((a): a is Extract<Action, { t: 'enter' }> => a.t === 'enter');
        const hurt = s.hp < s.maxHp * BOT_SETTINGS.restBelowPct / 100;
        const deckWork = (!!f.deck || f.id === 'tide' || f.id === 'highroller') && s.gold >= 6;
        const score = (a: Extract<Action, { t: 'enter' }>) => {
          const type = s.map.nodes[a.node].type;
          if (hurt && type === 'heal') return 4;
          if (deckWork && type === 'altar') return 3;
          if (type === 'artifact' || type === 'gold') return 2;
          if (!hurt && type === 'elite') return 2;
          return 1;
        };
        return enters.slice().sort((a, b) => score(b) - score(a))[0];
      }
      case 'fight': {
        const suit = f.id === 'tide' ? targetSuit(s) : undefined;
        const value = (c: Card) => f.id === 'tide' ? (c.s === suit ? 100 : 0) + c.r
          : f.id === 'gutter' ? (c.r <= 5 ? 100 - c.r : 0)
          : f.id === 'aces' ? (c.r === 14 ? 100 : c.r)
          : f.id === 'court' ? (c.r >= 11 && c.r <= 13 ? 100 : c.r)
          : cardPts(c.r) + (c.enh && f.upgrades.includes(c.enh) ? 50 : c.enh ? 10 : 0);
        const ra = riteAction(tune, s, { value, suit, low: f.id === 'gutter' });
        if (ra) return ra;
        if (f.id === 'ladder') {
          // Discard toward a straight: keep the cards that fit the best five-rank window.
          const F = s.fight!, opts = throwOptions(tune, s);
          const best = opts.reduce((a, b) => (b.dmg > a.dmg ? b : a), opts[0]);
          if (best && best.dmg < F.mon.hp && F.disc > 0 && best.type !== 'straight' && best.dmg < F.mon.maxHp * BOT_SETTINGS.discardIfBelowPct / 100) {
            const held = F.slots.map((id, i) => ({ i, c: id === null ? null : s.deck.find(d => d.id === id)! })).filter((x): x is { i: number; c: Card } => !!x.c);
            let win = 2, fit = -1;
            for (let lo = 1; lo <= 10; lo++) { const n = new Set(held.filter(x => (x.c.r >= lo && x.c.r <= lo + 4) || (lo === 1 && x.c.r === 14)).map(x => x.c.r)).size; if (n > fit) { fit = n; win = lo; } }
            const seen = new Set<number>(), keep = new Set<number>();
            held.forEach(x => { const r = x.c.r === 14 && win === 1 ? 1 : x.c.r; if (r >= win && r <= win + 4 && !seen.has(r)) { seen.add(r); keep.add(x.i); } });
            const out = held.filter(x => !keep.has(x.i)).slice(0, 5).map(x => x.i);
            if (out.length) return { t: 'discard', slots: out };
          }
        }
        // Round 33: High Roller keeps its biggest rank group; Tempo spends every discard before it throws.
        if (f.id === 'highroller' || f.id === 'tempo') {
          const F = s.fight!, opts = throwOptions(tune, s);
          const best = opts.reduce((a, b) => (b.dmg > a.dmg ? b : a), opts[0]);
          const canDisc = F.disc > 0 || (s.items.includes('sleight') && (F.discs ?? 0) === 0);
          if (best && best.dmg < F.mon.hp && canDisc && (f.id === 'tempo' || (best.type !== 'four' && best.type !== 'five' && best.dmg < F.mon.maxHp * BOT_SETTINGS.discardIfBelowPct / 100))) {
            const held = F.slots.map((id, i) => ({ i, c: id === null ? null : s.deck.find(d => d.id === id)! })).filter((x): x is { i: number; c: Card } => !!x.c);
            const n: Record<number, number> = {}; held.forEach(x => { n[x.c.r] = (n[x.c.r] || 0) + 1; });
            const keep = f.id === 'highroller' ? new Set(held.filter(x => n[x.c.r] >= 2).map(x => x.i)) : new Set(best.slots.slice(0, best.scoring));
            const out = held.filter(x => !keep.has(x.i)).sort((a, b) => a.c.r - b.c.r).slice(0, 5).map(x => x.i);
            if (out.length) return { t: 'discard', slots: out };
          }
          return greedyPolicy(tune, s, rand);
        }
        if (f.id !== 'tide') return greedyPolicy(tune, s, rand);
        const F = s.fight!, opts = throwOptions(tune, s);
        const best = opts.reduce((a, b) => (b.dmg > a.dmg ? b : a), opts[0]);
        if (best && best.dmg < F.mon.hp && F.disc > 0 && best.dmg < F.mon.maxHp * BOT_SETTINGS.discardIfBelowPct / 100) {
          const suit = targetSuit(s);
          const rest = F.slots.map((c, i) => ({ c, i })).filter(x => x.c !== null && s.deck.find(d => d.id === x.c)!.s !== suit).slice(0, 5).map(x => x.i);
          if (rest.length) return { t: 'discard', slots: rest };
        }
        return greedyPolicy(tune, s, rand);
      }
      case 'reward': {
        // High Roller levels its hands in its own order (three and full house first: they come every fight).
        const hands = s.reward!.hands, rank = (h: string) => f.hands.indexOf(h as never);
        const i = f.id === 'highroller'
          ? hands.map((h, j) => ({ j, r: rank(h) })).filter(x => x.r >= 0).sort((x, y) => x.r - y.r).map(x => x.j)[0] ?? -1
          : hands.findIndex(h => f.hands.includes(h));
        return i >= 0 ? { t: 'reward', i } : greedyPolicy(tune, s, rand);
      }
      case 'camp': {
        if (s.camp!.choices) { const i = s.camp!.choices.findIndex(h => f.hands.includes(h)); return { t: 'campPick', i: Math.max(0, i) }; }
        return s.hp < s.maxHp * BOT_SETTINGS.restBelowPct / 100 ? pickT('campRest')! : pickT('campTrain')!;
      }
      case 'shop': {
        const S = s.shop!;
        if (s.hp < s.maxHp * BOT_SETTINGS.healBelowPct / 100) { const h = pickT('heal'); if (h) return h; }
        const fam = S.offers.map((id, i) => ({ id, i })).filter(x => x.id && wantsItem(x.id) && s.gold >= itemCost(tune, x.id));
        if (fam.length) {
          if (s.items.length < itemSlots(tune, s)) return { t: 'buy', i: fam[0].i };
          const junk = s.items.findIndex(id => !wantsItem(id));
          if (junk >= 0) return { t: 'sell', slot: junk };
        }
        if (pickT('buyPack')) return pickT('buyPack')!;
        if (pickT('buyRite')) return pickT('buyRite')!;
        const gen = S.offers.map((id, i) => ({ id, i })).filter(x => x.id && generic.includes(x.id) && s.gold >= itemCost(tune, x.id) && s.items.length < itemSlots(tune, s));
        if (gen.length) return { t: 'buy', i: gen[0].i };
        const anyBuy = acts.filter((a): a is Extract<Action, { t: 'buy' }> => a.t === 'buy')
          .filter(a => s.items.length < itemSlots(tune, s) - 1 && ITEM_RARITY[S.offers[a.i]!] >= 1);
        if (anyBuy.length) return anyBuy[0];
        return pickT('leave')!;
      }
      case 'pack': {
        const suit = targetSuit(s);
        const cards = s.pack!.cards;
        let i = cards.findIndex(c => c.enh && f.upgrades.includes(c.enh) && (f.id !== 'tide' || c.s === suit));
        if (i < 0 && f.id === 'tide') i = cards.findIndex(c => c.s === suit);
        if (i < 0 && f.id === 'gutter') i = cards.findIndex(c => c.r <= 5);
        if (i < 0 && f.id === 'aces') i = cards.findIndex(c => c.r === 14);
        if (i < 0 && f.id !== 'tide') i = cards.findIndex(c => c.enh);
        return i >= 0 ? { t: 'packPick', i } : { t: 'packSkip' };
      }
      case 'relic': {
        const i = s.relic!.offers.findIndex(id => wantsItem(id));
        if (i >= 0 && s.items.length < itemSlots(tune, s)) return { t: 'relicPick', i };
        if (i >= 0) { const junk = s.items.findIndex(id => !wantsItem(id)); if (junk >= 0) return { t: 'sell', slot: junk }; }
        return pickT('relicPick') ?? pickT('leave')!;
      }
      case 'altar': {
        const A = s.altar!;
        if (f.id === 'tide') {
          const suit = targetSuit(s);
          const rm = A.offers.find(o => o.kind === 'remove');
          if (rm && !rm.done && s.gold >= rm.cost && s.deck.length > tune.minDeck) {
            const off = s.deck.filter(c => c.s !== suit).sort((a, b) => a.r - b.r)[0];
            if (off) return { t: 'altarRemove', cardId: off.id };
          }
          const add = A.offers.findIndex(o => o.kind === 'add' && !o.done && o.card!.s === suit && s.gold >= o.cost);
          if (add >= 0) return { t: 'altarBuy', i: add };
        }
        if (f.id === 'gutter') {
          const rm = A.offers.find(o => o.kind === 'remove');
          if (rm && !rm.done && s.gold >= rm.cost && s.deck.length > tune.minDeck) {
            const high = s.deck.filter(c => c.r > 5 && !c.enh).sort((a, b) => b.r - a.r)[0];
            if (high) return { t: 'altarRemove', cardId: high.id };
          }
          const add = A.offers.findIndex(o => o.kind === 'add' && !o.done && o.card!.r <= 5 && s.gold >= o.cost);
          if (add >= 0) return { t: 'altarBuy', i: add };
        }
        if (f.id === 'graveyard') {
          const rm = A.offers.find(o => o.kind === 'remove');
          if (rm && !rm.done && s.gold >= rm.cost && s.deck.length > tune.minDeck) {
            const low = s.deck.filter(c => !c.enh).sort((a, b) => a.r - b.r)[0];
            if (low) return { t: 'altarRemove', cardId: low.id };
          }
        }
        if (f.id === 'highroller') {
          const n: Record<number, number> = {}; s.deck.forEach(c => { n[c.r] = (n[c.r] || 0) + 1; });
          const add = A.offers.findIndex(o => o.kind === 'add' && !o.done && (n[o.card!.r] || 0) >= 4 && s.gold >= o.cost);
          if (add >= 0) return { t: 'altarBuy', i: add };
        }
        const enh = acts.find(a => {
          if (a.t !== 'altarBuy') return false;
          const o = A.offers[a.i];
          return o.kind === 'enh' && f.upgrades.includes(o.enh!);
        });
        if (enh) return enh;
        return pickT('leave')!;
      }
      default: return greedyPolicy(tune, s, rand);
    }
  };
}

/** The policies by name: random, greedy, and one family bot per build family (family:<id>). */
export const POLICIES: Record<string, Policy> = {
  random: randomPolicy, greedy: greedyPolicy,
  ...Object.fromEntries(FAMILIES.map(f => [`family:${f.id}`, familyPolicy(f)])),
};

