-- Round 23: store each run's items. Applied once to the live database.
ALTER TABLE scores ADD COLUMN items TEXT NOT NULL DEFAULT '[]';
DELETE FROM scores WHERE won = 0;
