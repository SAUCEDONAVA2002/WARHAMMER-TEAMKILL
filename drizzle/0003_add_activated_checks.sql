ALTER TABLE game_state ADD COLUMN activated TEXT NOT NULL DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE game_state ADD COLUMN round INTEGER NOT NULL DEFAULT 1;
