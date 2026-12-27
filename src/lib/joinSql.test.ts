import assert from "node:assert/strict";
import { test } from "node:test";
import { joinErrorOf } from "./joinErrors";
import { openTestDb, testUser } from "./testDb";

type TestDb = Awaited<ReturnType<typeof openTestDb>>;

interface Joined {
  roomId: string;
  playerId: string;
  isSpectator?: boolean;
}

async function createRoom({ one, signIn }: TestDb, code: string, format: string): Promise<Joined> {
  await signIn(testUser(1));
  const { result } = await one<{ result: Joined }>(
    `SELECT public.create_kill_team_room($1, 'complete', $2, 'simple', 0, 'J1', '', 'kasrkin', '#c93a08') AS result`,
    [code, format],
  );
  return result;
}

async function join({ one, signIn }: TestDb, code: string, user: number, asSpectator = false): Promise<Joined> {
  await signIn(testUser(user));
  const { result } = await one<{ result: Joined }>(
    `SELECT public.join_kill_team_room($1, $2, '', 'kasrkin', '#2f80ed', $3) AS result`,
    [code, `J${user}`, asSpectator],
  );
  return result;
}

const setRoom = ({ db }: TestDb, roomId: string, column: "status" | "team_format", value: string) =>
  db.query(`UPDATE public.rooms SET ${column} = $1 WHERE id = $2`, [value, roomId]);

test("cada formato admite sus plazas y el resto entra a mirar", async () => {
  const base = await openTestDb();
  await createRoom(base, "DUEL", "duel");
  await join(base, "DUEL", 2);
  await assert.rejects(join(base, "DUEL", 3), /SALA_LLENA/);
  assert.equal((await join(base, "DUEL", 3, true)).isSpectator, true);

  for (const [code, format] of [["TODOS", "ffa"], ["PARES", "2v2"]] as const) {
    await createRoom(base, code, format);
    for (const user of [2, 3, 4]) await join(base, code, user);
    await assert.rejects(join(base, code, 5), /SALA_LLENA/);
  }
  await base.db.close();
});

test("con la partida empezada no entran jugadores, pero sí se mira y se vuelve", async () => {
  const base = await openTestDb();
  const { roomId } = await createRoom(base, "MESA", "ffa");
  const rival = await join(base, "MESA", 2);
  for (const status of ["vs", "playing", "finished"]) {
    await setRoom(base, roomId, "status", status);
    await assert.rejects(join(base, "MESA", 3), /PARTIDA_EMPEZADA/);
  }
  assert.equal((await join(base, "MESA", 2)).playerId, rival.playerId);
  const watcher = await join(base, "MESA", 4, true);
  await assert.rejects(
    base.db.query(`UPDATE public.players SET is_spectator = false WHERE id = $1`, [watcher.playerId]),
    /PARTIDA_EMPEZADA/,
  );

  await setRoom(base, roomId, "status", "lobby");
  assert.equal((await join(base, "MESA", 3)).isSpectator, false);
  await base.db.close();
});

test("la base lo cumple aunque se escriba en la tabla sin pasar por la función", async () => {
  const base = await openTestDb();
  const { roomId } = await createRoom(base, "MESA", "duel");
  await setRoom(base, roomId, "status", "playing");
  await base.signIn(testUser(3));
  await base.db.exec("SET ROLE authenticated");
  await assert.rejects(
    base.db.query(`INSERT INTO public.players (room_id, user_id, display_name) VALUES ($1, $2, 'J3')`, [roomId, testUser(3)]),
    /PARTIDA_EMPEZADA/,
  );
  await base.db.exec("RESET ROLE");
  await base.db.close();
});

test("el formato no puede bajar a menos plazas de las ocupadas", async () => {
  const base = await openTestDb();
  const { roomId } = await createRoom(base, "MESA", "ffa");
  await join(base, "MESA", 2);
  await join(base, "MESA", 3);
  await assert.rejects(setRoom(base, roomId, "team_format", "duel"), /SALA_LLENA/);
  await setRoom(base, roomId, "team_format", "2v2");
  await base.db.close();
});

test("una sala que ya tenía jugadores de más sigue jugándose tras la migración", async () => {
  const base = await openTestDb({ before: "20261227000002" });
  const { roomId, playerId } = await createRoom(base, "VIEJA", "duel");
  await setRoom(base, roomId, "status", "playing");
  await join(base, "VIEJA", 2);
  const third = await join(base, "VIEJA", 3);
  await base.migrateRest();

  await base.db.query(`UPDATE public.players SET victory_points = 5 WHERE id = $1`, [third.playerId]);
  await base.signIn(testUser(1));
  await base.db.query(`SELECT public.advance_turning_point($1, $2)`, [roomId, playerId]);
  const { count } = await base.one<{ count: number }>(
    `SELECT COUNT(*)::integer AS count FROM public.players WHERE room_id = $1 AND NOT is_spectator`,
    [roomId],
  );
  assert.equal(count, 3);
  await base.db.close();
});

test("el aviso dice el motivo y que se puede mirar", () => {
  assert.equal(joinErrorOf("PARTIDA_EMPEZADA")?.message, "La partida ya empezó y no admite más jugadores. Puedes entrar a mirar.");
  assert.equal(joinErrorOf("P0001: SALA_LLENA")?.code, "SALA_LLENA");
  assert.equal(joinErrorOf("ROOM_NOT_FOUND"), null);
});
