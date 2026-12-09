CREATE TABLE profiles (id TEXT PRIMARY KEY, label TEXT, save TEXT, save_rev INTEGER NOT NULL DEFAULT 0, run TEXT, run_id TEXT, run_round INTEGER NOT NULL DEFAULT 0, last_move INTEGER NOT NULL DEFAULT 0, best_points INTEGER, best_wins INTEGER, best_at INTEGER);
CREATE INDEX ranks_by_score ON profiles (best_points DESC, best_wins DESC, best_at ASC) WHERE best_points IS NOT NULL AND label IS NOT NULL;
CREATE TABLE profile_limits (bucket TEXT PRIMARY KEY, day INTEGER NOT NULL, count INTEGER NOT NULL);
CREATE TABLE arena_config (key TEXT PRIMARY KEY, value TEXT NOT NULL);
