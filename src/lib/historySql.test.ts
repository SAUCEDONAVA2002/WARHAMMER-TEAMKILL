import assert from "node:assert/strict";
import { test } from "node:test";
import { openTestDb, testUser } from "./testDb";

interface HistoryRow {
  winner_name: string;
  rounds_played: number;
  players_summary: Array<{ displayName: string; vp: number; eliminatedCount: number }>;
}

async function match(options?: { before?: string }) {
  const base = await openTestDb(options);
  const { db, one, signIn } = base;
  await signIn(testUser(1));
  const { room } = await one<{ room: { roomId: string; playerId: string } }>(
    `SELECT public.create_kill_team_room('MESA', 'complete', 'duel', 'simple', 0, 'Ana', '', 'kasrkin', '#c93a08',
       '[{"templateId":"x","customName":"X","role":"X","maxWounds":8,"baseApl":2}]') AS room`,
  );
  await signIn(testUser(2));
  const { rival } = await one<{ rival: { playerId: string } }>(
    `SELECT public.join_kill_team_room('MESA', 'Beto', '', 'kasrkin', '#2f80ed') AS rival`,
  );
  await db.query(`UPDATE public.rooms SET status = 'playing', round = 4 WHERE id = $1`, [room.roomId]);
  return {
    ...base,
    score: (who: "ana" | "beto", vp: number) =>
      db.query(`UPDATE public.players SET victory_points = $1 WHERE id = $2`, [vp, who === "ana" ? room.playerId : rival.playerId]),
    /** Como la app: el jugador escribe en su sala con su propio permiso. */
    finish: async () => {
      await db.exec("SET ROLE authenticated");
      await db.query(`UPDATE public.rooms SET status = 'finished' WHERE id = $1`, [room.roomId]);
      await db.exec("RESET ROLE");
    },
    start: () => db.query(`UPDATE public.rooms SET status = 'playing' WHERE id = $1`, [room.roomId]),
    rematch: () => db.query(`SELECT public.rematch_kill_team_room($1, $2)`, [room.roomId, rival.playerId]),
    history: async () => (await db.query<HistoryRow>(`SELECT * FROM public.match_history ORDER BY finished_at, id`)).rows,
  };
}

const scores = (row?: HistoryRow) => row?.players_summary.map((p) => `${p.displayName} ${p.vp}`);

test("la partida queda en el historial al terminar, sin pedir revancha", async () => {
  const m = await match();
  await m.score("beto", 7);
  await m.score("ana", 4);
  await m.db.query(`UPDATE public.operatives SET damage = 8`);
  assert.equal((await m.history()).length, 0);
  await m.finish();
  const [row, ...rest] = await m.history();
  assert.equal(rest.length, 0);
  assert.deepEqual([row?.winner_name, row?.rounds_played, scores(row)], ["Beto", 4, ["Beto 7", "Ana 4"]]);
  assert.equal(row?.players_summary[1]?.eliminatedCount, 1);
  await m.db.close();
});

test("los PV que llegan justo después del final corrigen el mismo registro", async () => {
  const m = await match();
  await m.score("beto", 7);
  await m.score("ana", 6);
  await m.finish();
  await m.score("ana", 8);
  const rows = await m.history();
  assert.deepEqual([rows.length, rows[0]?.winner_name, scores(rows[0])], [1, "Ana", ["Ana 8", "Beto 7"]]);
  await m.db.close();
});

test("la revancha no duplica ni cambia lo guardado, y la partida siguiente se guarda aparte", async () => {
  const m = await match();
  await m.score("beto", 7);
  await m.finish();
  await m.rematch();
  await m.rematch();
  assert.deepEqual((await m.history()).map(scores), [["Beto 7", "Ana 0"]]);

  await m.start();
  await m.score("ana", 3);
  assert.equal((await m.history()).length, 1);
  await m.finish();
  assert.deepEqual((await m.history()).map(scores).sort(), [["Ana 3", "Beto 0"], ["Beto 7", "Ana 0"]]);
  await m.db.close();
});

test("una partida terminada antes de la migración se guarda al pedir la revancha, como antes", async () => {
  const m = await match({ before: "20261227000003" });
  await m.score("ana", 5);
  await m.finish();
  await m.migrateRest();
  assert.equal((await m.history()).length, 0);
  await m.rematch();
  assert.deepEqual((await m.history()).map(scores), [["Ana 5", "Beto 0"]]);
  await m.db.close();
});

test("nadie puede llamar a la función de guardado desde fuera", async () => {
  const m = await match();
  await m.db.exec("SET ROLE authenticated");
  await assert.rejects(m.db.query(`SELECT public.save_match_history(gen_random_uuid())`), /permission denied/);
  await m.db.exec("RESET ROLE");
  await m.db.close();
});
