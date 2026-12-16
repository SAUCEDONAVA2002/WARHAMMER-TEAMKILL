DROP TABLE entries;
--> statement-breakpoint
DROP TABLE entry_details;
--> statement-breakpoint
CREATE TABLE game_state (
  id INTEGER PRIMARY KEY,
  victory_points INTEGER NOT NULL DEFAULT 0,
  damage TEXT NOT NULL DEFAULT '{}',
  names TEXT NOT NULL DEFAULT '{}',
  updated_at INTEGER NOT NULL DEFAULT 0
);
