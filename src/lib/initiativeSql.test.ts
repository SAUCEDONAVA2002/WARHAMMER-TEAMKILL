import assert from "node:assert/strict";
import { test } from "node:test";
import { openTestDb, testUser } from "./testDb";

const [USER_A, USER_B] = [testUser(1), testUser(2)];

async function duel(round: number) {
  const { db, one, signIn } = await openTestDb();
  await signIn(USER_A);
  const room = await one<{ id: string }>(`INSERT INTO public.rooms (code, host_user_id) VALUES ('REGLAS', $1) RETURNING id`, [USER_A]);
  const player = (user: string, slot: number) =>
    one<{ id: string }>(
      `INSERT INTO public.players (room_id, user_id, display_name, team_slot, command_points) VALUES ($1, $2, $3, $4, 3) RETURNING id`,
      [room.id, user, `J${slot}`, slot],
    );
  const [a, b] = [await player(USER_A, 1), await player(USER_B, 2)];
  await db.query(`UPDATE public.rooms SET status = 'playing', round = $1 WHERE id = $2`, [round, room.id]);
  const pm = async (id: string) => (await one<{ cp: number }>(`SELECT command_points AS cp FROM public.players WHERE id = $1`, [id])).cp;
  return { db, one, room, a, b, pm };
}

test("la iniciativa es de quien elige el ganador: cobra 1 PM, el rival 2, y la ronda siguiente lo recuerda", async () => {
  const { db, one, room, a, b, pm } = await duel(1);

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

test("ronda 1: el segundo sorteo espera a todos, cambia la iniciativa y no vuelve a dar PM", async () => {
  const { db, one, room, a, b, pm } = await duel(1);
  const roll = async (id: string) =>
    (await one<{ result: { pending: number } }>(`SELECT public.roll_kill_team_initiative($1, $2) AS result`, [room.id, id])).result;
  const holder = async () =>
    (await one<{ id: string | null }>(`SELECT initiative_player_id AS id FROM public.rooms WHERE id = $1`, [room.id])).id;

  await roll(a.id);
  await roll(b.id);
  await db.query(`SELECT public.grant_round_cp($1, $2)`, [room.id, a.id]);
  assert.equal(await holder(), a.id);

  assert.equal((await roll(b.id)).pending, 1);
  assert.equal((await roll(a.id)).pending, 0);
  await db.query(`SELECT public.grant_round_cp($1, $2)`, [room.id, b.id]);
  assert.equal(await holder(), b.id);
  assert.deepEqual([await pm(a.id), await pm(b.id)], [3, 3]);

  await db.query(`SELECT public.advance_turning_point($1, $2)`, [room.id, a.id]);
  const start = await one<{ had: string }>(
    `SELECT payload->>'hadInitiative' AS had FROM public.action_logs WHERE room_id = $1 AND kind = 'round' AND round = 2`,
    [room.id],
  );
  assert.equal(start.had, b.id);
  await db.close();
});
