// The online leaderboard: a Cloudflare Worker over a D1 database.
//
//   POST /submit   a finished run ({ name, origin, log, score }); replayed before it is stored
//   GET  /top?board=normal|brutal|hell|daily&limit=15   the best runs on a board
//
// Deploy: `npm run lb:deploy`. Delete an entry from your own machine:
//   npx wrangler d1 execute pokeroes-leaderboard --remote --config server/leaderboard/wrangler.toml --command "DELETE FROM scores WHERE id = 123"
// Design: docs/designs/rulebreaker-phone-overhaul.md, round 22.
import config from '../../data/config.json';
import type { Tune } from '../../src/game/engine';
import { dateKey, verifyRun, type Submission } from './verify';

interface Env { DB: D1Database }

const tune: Tune = Object.fromEntries(Object.entries(config).filter(([, v]) => typeof v === 'object' && v !== null).map(([k, v]) => [k, (v as { value: number }).value]));

/** Submissions allowed from one address in RATE_WINDOW_MS. */
const RATE_MAX = 12, RATE_WINDOW_MS = 10 * 60 * 1000, BODY_MAX = 200_000;

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

async function sha(text: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** The board a request names; 'daily' means today's (UTC) Daily Run. */
function boardOf(q: string | null): string | null {
  if (q === 'normal' || q === 'brutal' || q === 'hell') return q;
  if (q === 'daily') return `daily-${dateKey(Date.now())}`;
  if (q && /^daily-\d{8}$/.test(q)) return q;
  return null;
}

async function submit(req: Request, env: Env): Promise<Response> {
  const text = await req.text();
  if (text.length > BODY_MAX) return json({ ok: false, why: 'bad' }, 413);
  let sub: Submission;
  try { sub = JSON.parse(text); } catch { return json({ ok: false, why: 'bad' }, 400); }
  // Rate limit by a hash of the address (the address itself is never stored).
  const who = await sha(`pokeroes:${req.headers.get('CF-Connecting-IP') || 'unknown'}`);
  const since = Date.now() - RATE_WINDOW_MS;
  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM scores WHERE who = ? AND created > ?').bind(who, since).first<{ n: number }>();
  if (recent && recent.n >= RATE_MAX) return json({ ok: false, why: 'slow' }, 429);
  const res = verifyRun(tune, sub, Date.now());
  if (!res.ok) return json(res, res.why === 'version' ? 409 : 422);
  const r = res.run, runHash = await sha(JSON.stringify([sub.origin, sub.log]));
  const dup = await env.DB.prepare('SELECT id FROM scores WHERE run = ?').bind(runHash).first();
  if (dup) return json({ ok: false, why: 'dup' }, 409);
  await env.DB.prepare('INSERT INTO scores (name, score, rank, hero, mode, oath, won, map, board, created, who, run) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(r.name, r.score, r.rank, r.hero, r.mode, r.oath, r.won ? 1 : 0, r.map, r.board, Date.now(), who, runHash).run();
  const above = await env.DB.prepare('SELECT COUNT(*) AS n FROM scores WHERE board = ? AND score > ?').bind(r.board, r.score).first<{ n: number }>();
  return json({ ok: true, place: (above ? above.n : 0) + 1, board: r.board, score: r.score, rank: r.rank });
}

async function top(url: URL, env: Env): Promise<Response> {
  const board = boardOf(url.searchParams.get('board'));
  if (!board) return json({ ok: false, why: 'board' }, 400);
  const limit = Math.max(1, Math.min(50, Number(url.searchParams.get('limit')) || 15));
  const rows = await env.DB.prepare('SELECT name, score, rank, hero, mode, oath, won, map, created FROM scores WHERE board = ? ORDER BY score DESC, created ASC LIMIT ?').bind(board, limit).all();
  return json({ ok: true, board, rows: rows.results });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    try {
      if (req.method === 'POST' && url.pathname === '/submit') return await submit(req, env);
      if (req.method === 'GET' && url.pathname === '/top') return await top(url, env);
      return json({ ok: false, why: 'path' }, 404);
    } catch (e) {
      console.error(e);
      return json({ ok: false, why: 'server' }, 500);
    }
  },
};
