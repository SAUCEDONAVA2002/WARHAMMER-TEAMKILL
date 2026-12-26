import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const MIGRATIONS = new URL("../../supabase/migrations/", import.meta.url);
const [USER_A, USER_B] = ["00000000-0000-4000-8000-00000000000a", "00000000-0000-4000-8000-00000000000b"];

test("la iniciativa es de quien elige el ganador: cobra 1 PM, el rival 2, y la ronda siguiente lo recuerda", async () => {
  const db = new PGlite();
  await db.exec(`
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT '${USER_A}'::uuid $$;
    CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$ SELECT 'authenticated'::text $$;
  `);
  for (const name of readdirSync(MIGRATIONS).filter((file) => file.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(new URL(name, MIGRATIONS), "utf-8"));
  }
  const one = async <T>(sql: string, params: unknown[] = []): Promise<T> => {
    const { rows } = await db.query<T>(sql, params);
    assert.ok(rows[0]);
    return rows[0];
  };
  const room = await one<{ id: string }>(`INSERT INTO public.rooms (code, host_user_id, status) VALUES ('REGLAS', $1, 'playing') RETURNING id`, [USER_A]);
  const player = (user: string, slot: number) =>
    one<{ id: string }>(
      `INSERT INTO public.players (room_id, user_id, display_name, team_slot, command_points) VALUES ($1, $2, $3, $4, 3) RETURNING id`,
      [room.id, user, `J${slot}`, slot],
    );
  const [a, b] = [await player(USER_A, 1), await player(USER_B, 2)];
  const pm = async (id: string) => (await one<{ cp: number }>(`SELECT command_points AS cp FROM public.players WHERE id = $1`, [id])).cp;

  await db.query(`SELECT public.advance_turning_point($1, $2)`, [room.id, a.id]);
  await db.query(`UPDATE public.rooms SET initiative_player_id = $1 WHERE id = $2`, [a.id, room.id]);
  await db.query(`SELECT public.grant_round_cp($1, $2)`, [room.id, b.id]);
  assert.deepEqual([await pm(a.id), await pm(b.id)], [5, 4]);
  await db.query(`SELECT public.grant_round_cp($1, $2)`, [room.id, b.id]);
  assert.deepEqual([await pm(a.id), await pm(b.id)], [5, 4]);

  await db.query(`SELECT public.advance_turning_point($1, $2)`, [room.id, a.id]);
  const start = await one<{ had: string }>(
    `SELECT payload->>'hadInitiative' AS had FROM public.action_logs WHERE room_id = $1 AND kind = 'round' AND round = 3`,
    [room.id],
  );
  assert.equal(start.had, b.id);
  await db.close();
});
