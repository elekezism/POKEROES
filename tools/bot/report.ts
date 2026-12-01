// Turns bot run records into a summary: win rate with a 95% range, run length, deaths, picks.
// Design: docs/designs/rulebreaker-phone-overhaul.md (round 1, measurement).

/** What one bot run produced. */
export interface RunRecord {
  policy: string; seed: number; hero: string; won: boolean; stuck: boolean;
  map: number; row: number; kills: number; throws: number; discards: number; best: number;
  levels: Record<string, number>; items: string[]; picks: Record<string, number>; families: string[]; bossDeath?: boolean; bossLeft?: number; score?: number; rank?: string;
}

/** The Wilson 95% range for k wins in n runs, as fractions. */
export function wilson(k: number, n: number): [number, number] {
  if (!n) return [0, 0];
  const z = 1.96, p = k / n, d = 1 + z * z / n;
  const c = (p + z * z / (2 * n)) / d, h = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}

const median = (xs: number[]) => { if (!xs.length) return 0; const a = xs.slice().sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

/** The round's targets (Goal 4): the best-plan bot's win rate on Normal, and the random bot's ceiling. */
const TARGETS: Record<string, [number, number]> = { normal: [0.15, 0.25], brutal: [0.07, 0.13], hell: [0.01, 0.04] };
const TARGET = { normalBest: [0.15, 0.25], randomMax: 0.01 };

/** Builds the summary and a Markdown page. */
export function report(records: RunRecord[], meta: { seeds: string; seconds: number; tune: Record<string, number>; mode?: string }) {
  const byPolicy: Record<string, RunRecord[]> = {};
  records.forEach(r => { (byPolicy[r.policy] = byPolicy[r.policy] || []).push(r); });
  const summary: Record<string, unknown> = {};
  const lines: string[] = [];
  lines.push('# Bot report', '');
  lines.push(`Seeds ${meta.seeds} · ${records.length} runs in ${meta.seconds.toFixed(1)} s · mode ${meta.mode ?? 'normal'} · heroes round-robin · map rows ${meta.tune.mapRows}`, '');
  for (const [policy, rs] of Object.entries(byPolicy)) {
    const n = rs.length, wins = rs.filter(r => r.won).length, [lo, hi] = wilson(wins, n);
    const turns = rs.map(r => r.throws + r.discards);
    const deaths: Record<string, number> = {};
    rs.filter(r => !r.won).forEach(r => { const k = `map ${r.map} row ${r.row}`; deaths[k] = (deaths[k] || 0) + 1; });
    const byHero: Record<string, [number, number]> = {};
    rs.forEach(r => { const h = byHero[r.hero] || (byHero[r.hero] = [0, 0]); h[1]++; if (r.won) h[0]++; });
    const picks: Record<string, number> = {};
    rs.forEach(r => Object.entries(r.picks).forEach(([k, v]) => { picks[k] = (picks[k] || 0) + v; }));
    const reachedMap = [1, 2, 3].map(m => rs.filter(r => r.map >= m).length / n);
    summary[policy] = { n, wins, winRate: wins / n, range: [lo, hi], medianTurns: median(turns), stuck: rs.filter(r => r.stuck).length, byHero, deaths, reachedMap, picks };
    lines.push(`## Policy: ${policy}`, '');
    lines.push(`| Runs | Wins | Win rate | 95% range | Median turns (throws + discards) | Reached map 2 | Reached map 3 | Runs that never ended |`);
    lines.push('| ---: | ---: | ---: | :--- | ---: | ---: | ---: | ---: |');
    lines.push(`| ${n} | ${wins} | ${pct(wins / n)} | ${pct(lo)} to ${pct(hi)} | ${median(turns)} | ${pct(reachedMap[1])} | ${pct(reachedMap[2])} | ${rs.filter(r => r.stuck).length} |`, '');
    lines.push('Win rate by hero: ' + Object.entries(byHero).map(([h, [w, t]]) => `${h} ${w}/${t}`).join(', '), '');
    const lost = rs.filter(r => !r.won), atBoss = lost.filter(r => r.bossDeath), close = atBoss.filter(r => (r.bossLeft ?? 1) <= 0.25);
    if (lost.length) lines.push(`Deaths at a boss: ${pct(atBoss.length / lost.length)} (target 50% or less). Boss deaths with the boss at 25% HP or less: ${atBoss.length ? pct(close.length / atBoss.length) : '-'}`, '');
    const sc = rs.map(r => r.score ?? 0).sort((a, b) => a - b), q = (f: number) => sc[Math.min(sc.length - 1, Math.floor(f * sc.length))];
    const wsc = rs.filter(r => r.won).map(r => r.score ?? 0).sort((a, b) => a - b);
    const rk: Record<string, number> = {}; rs.forEach(r => { if (r.rank) rk[r.rank] = (rk[r.rank] || 0) + 1; });
    lines.push(`Run score: median ${q(0.5)}, 25th ${q(0.25)}, 75th ${q(0.75)}, 90th ${q(0.9)}, best ${sc[sc.length - 1]}` + (wsc.length ? `; wins: lowest ${wsc[0]}, median ${wsc[Math.floor(wsc.length / 2)]}` : ''), '');
    lines.push('Ranks: ' + ['D', 'C', 'B', 'A', 'S', 'SS'].map(k => `${k} ${pct((rk[k] || 0) / n)}`).join(', '), '');
    const topDeaths = Object.entries(deaths).sort((a, b) => b[1] - a[1]).slice(0, 6);
    lines.push('Where runs died (top 6): ' + topDeaths.map(([k, v]) => `${k}: ${v}`).join(', '), '');
    const fam: Record<string, number> = {};
    rs.forEach(r => r.families.forEach(f => { fam[f] = (fam[f] || 0) + 1; }));
    const wonDual = rs.filter(r => r.won && r.families.length >= 2).length;
    if (wins) lines.push(`Wins with two or more families put together: ${wonDual} of ${wins} (${pct(wonDual / wins)})`, '');
    if (Object.keys(fam).length) lines.push('Families put together by the end (share of runs): ' + Object.entries(fam).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v / n)}`).join(', '), '');
    const topPicks = Object.entries(picks).sort((a, b) => b[1] - a[1]).slice(0, 8);
    if (topPicks.length) lines.push('Most taken items: ' + topPicks.map(([k, v]) => `${k} ${v}`).join(', '), '');
  }
  lines.push('## Against the targets', '');
  const best = Object.entries(summary).filter(([p]) => p.startsWith('family:') || (p === 'greedy' && !Object.keys(summary).some(q => q.startsWith('family:')))).map(([, v]) => v as { winRate: number; range: number[] });
  const rand = summary.random as { winRate: number; range: number[] } | undefined;
  TARGET.normalBest = TARGETS[(meta.mode ?? 'normal').split(' ')[0]];
  const modeName = (meta.mode ?? 'normal').replace(/^./, c => c.toUpperCase());
  const oathRun = (meta.mode ?? '').includes('oath');
  if (best.length && oathRun) { const b = best.reduce((a, c) => (c.winRate > a.winRate ? c : a)); lines.push(`- Best planned bot: ${pct(b.winRate)} (range ${pct(b.range[0])} to ${pct(b.range[1])}). Oath runs have no target band; the Normal band does not apply.`); }
  else if (best.length) {
    const b = best.reduce((a, c) => (c.winRate > a.winRate ? c : a));
    const inBand = b.range[1] >= TARGET.normalBest[0] && b.range[0] <= TARGET.normalBest[1];
    lines.push(`- Best planned bot on ${modeName}: ${pct(b.winRate)} (range ${pct(b.range[0])} to ${pct(b.range[1])}); target ${pct(TARGET.normalBest[0])} to ${pct(TARGET.normalBest[1])}: ${inBand ? 'within range' : b.winRate > TARGET.normalBest[1] ? 'MISSED, too easy' : 'MISSED, too hard'}`);
  }
  if (rand) lines.push(`- Random bot on ${modeName}: ${pct(rand.winRate)}; target at most ${pct(TARGET.randomMax)}: ${rand.range[0] <= TARGET.randomMax ? 'within range' : 'MISSED, too easy'}`);
  const fams = Object.entries(summary).filter(([p]) => p.startsWith('family:')) as [string, { winRate: number }][];
  if (fams.length) {
    const at5 = fams.filter(([, v]) => v.winRate >= 0.05).length;
    const sorted = fams.map(([, v]) => v.winRate).sort((a, b) => b - a);
    lines.push(`- Families at 5% or better on ${modeName}: ${at5} of ${fams.length} (Goal 5 wants 8 of about 10 once all are built)`);
    lines.push(`- Best family against the second best: ${pct(sorted[0])} vs ${pct(sorted[1] ?? 0)}; target no more than 2x: ${sorted[1] !== undefined && sorted[0] > 2 * sorted[1] ? 'MISSED' : 'within range'}`);
    lines.push('', 'Per family: ' + fams.map(([p, v]) => `${p.slice(7)} ${pct(v.winRate)}`).join(', '));
  } else lines.push('', 'The planned bot here is the greedy bot (no build plan).');
  return { summary, markdown: lines.join('\n') + '\n' };
}
