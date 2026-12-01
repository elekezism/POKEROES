// Where the online leaderboard lives (round 22): a Cloudflare Worker, source in server/leaderboard/.
// ?lb=<url> overrides it for checks against a local Worker (`wrangler dev`).
import { params } from './hook';

/** The leaderboard Worker's address, without a trailing slash. */
export const LEADERBOARD_URL = (params.get('lb') || 'https://pokeroes-leaderboard.pilutym.workers.dev').replace(/\/$/, '');

/** Why the leaderboard refused a run, in words for the player. */
export const POST_WHY: Record<string, string> = {
  name: 'That name is not allowed. Use up to 16 letters, numbers and spaces.',
  version: 'This run was played on an older version of the game and could not be checked.',
  dup: 'This run is already on the leaderboard.',
  slow: 'Too many posts from here. Try again in a few minutes.',
  daily: 'A Daily Run can only be posted on its own day.',
  unfinished: 'Only a finished run can be posted.',
  bad: 'This run could not be checked.',
  notwin: 'Only a won run can go on the leaderboard.',
  low: 'Someone beat this score while you were typing: it is no longer in the top 10.',
};
