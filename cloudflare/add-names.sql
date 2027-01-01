-- Run once, only if PRAGMA table_info(wr_scores) lacks the name column.
ALTER TABLE wr_scores ADD COLUMN name TEXT NOT NULL DEFAULT '';
