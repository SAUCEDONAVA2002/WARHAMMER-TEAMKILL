import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Single-row state for the match in progress (id = 1): victory points,
// damage taken per operative, and the editable proper name of each marine.
// `damage` is a JSON object mapping agent id -> damage taken;
// `names` is a JSON object mapping agent id -> chosen name;
// `activated` is a JSON object mapping agent id -> already played this
// turning point; `reactions` maps agent id -> already reacted this turning
// point (one reaction per agent per turning point). Neither clears on its
// own: the «Terminar ronda» button clears both and advances `round`, the
// current turning point number.
export const gameState = sqliteTable("game_state", {
  id: integer("id").primaryKey(),
  victoryPoints: integer("victory_points").notNull().default(0),
  damage: text("damage").notNull().default("{}"),
  names: text("names").notNull().default("{}"),
  activated: text("activated").notNull().default("{}"),
  reactions: text("reactions").notNull().default("{}"),
  round: integer("round").notNull().default(1),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
