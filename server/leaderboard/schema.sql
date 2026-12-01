-- The online leaderboard's table (round 22). Apply with `npm run lb:schema`.
CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  score INTEGER NOT NULL,
  rank TEXT NOT NULL,
  hero TEXT NOT NULL,
  mode TEXT NOT NULL,
  oath INTEGER NOT NULL,
  won INTEGER NOT NULL,
  map INTEGER NOT NULL,
  board TEXT NOT NULL,       -- normal, brutal, hell, or daily-yyyymmdd
  created INTEGER NOT NULL,  -- ms since 1970
  who TEXT NOT NULL,         -- a hash of the sender's address, for the rate limit only
  run TEXT NOT NULL UNIQUE,  -- a hash of the run, so one run is posted once
  items TEXT NOT NULL DEFAULT '[]'  -- the run's items at the end, as a JSON list (round 23)
);
-- A board keeps only its 10 best runs; the Worker deletes the rest.
CREATE INDEX IF NOT EXISTS scores_board ON scores (board, score DESC);
CREATE INDEX IF NOT EXISTS scores_who ON scores (who, created);
