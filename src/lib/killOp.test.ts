import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { FALL_RULES } from "../data/fallRules";
import { TOKEN_BY_ID } from "../data/tokens";
import { getFactionById } from "../data/factions";
import type { OperativeState, PlayerRecord } from "../types/game";
import { fallRulesFor, killTallies, killThresholds, withKillOp } from "./killOp";

const OFFICIAL_TABLE: Record<number, number[]> = {
  5: [1, 2, 3, 4, 5],
  6: [1, 2, 3, 5, 6],
  7: [1, 3, 4, 6, 7],
  8: [2, 3, 5, 6, 8],
  9: [2, 4, 5, 7, 9],
  10: [2, 4, 6, 8, 10],
  11: [2, 4, 7, 9, 11],
  12: [2, 5, 7, 10, 12],
  13: [3, 5, 8, 10, 13],
  14: [3, 6, 8, 11, 14],
};

const player = (id: string, teamSlot: number, extra: Partial<PlayerRecord> = {}): PlayerRecord => ({
  id,
  roomId: "sala",
  userId: id,
  displayName: id,
  avatarUrl: "",
  factionId: "angels-of-death",
  colorHex: "#fff",
  teamSlot,
  teamGroup: null,
  isSpectator: false,
  isHost: false,
  victoryPoints: 0,
  vpBreakdown: { critOp: 0, tacOp: 0, killOp: 0, primaryOp: 0 },
  commandPoints: 0,
  initiativeRoll: null,
  connectedAt: "",
  ready: true,
  ...extra,
});

const squad = (playerId: string, size: number, down: number, templateId = "agente"): OperativeState[] =>
  Array.from({ length: size }, (_, i) => ({
    id: `${playerId}-${templateId}-${i}`,
    roomId: "sala",
    playerId,
    templateId,
    customName: templateId,
    role: "",
    maxWounds: 10,
    damage: i < down ? 10 : 9,
    baseApl: 2,
    aplModifier: 0,
    apSpent: 0,
    orderState: "engage",
    activated: false,
    reacted: false,
    medicSavedThisRound: false,
    portraitUrl: "",
    sortOrder: i,
    updatedAt: "",
  }));

const duel = (ops: OperativeState[], finished = false) =>
  killTallies([player("a", 1), player("b", 2)], ops, { sideOf: (p) => p.id, finished });

describe("operación de bajas", () => {
  test("los umbrales son los de la tabla oficial", () => {
    for (const [enemies, row] of Object.entries(OFFICIAL_TABLE)) {
      assert.deepEqual(killThresholds(Number(enemies)), row, enemies);
    }
  });

  test("cada grado alcanzado vale 1 PV y curar lo quita", () => {
    assert.equal(duel([...squad("a", 6, 0), ...squad("b", 10, 1)]).a?.grade, 0);
    const three = duel([...squad("a", 6, 0), ...squad("b", 10, 3)]).a;
    assert.deepEqual([three?.grade, three?.nextAt], [1, 4]);
    assert.equal(duel([...squad("a", 6, 0), ...squad("b", 10, 10)]).a?.grade, 5);
  });

  test("los prescindibles no cuentan ni caídos ni al inicio", () => {
    const tally = duel([
      ...squad("a", 6, 0),
      ...squad("b", 5, 1),
      ...squad("b", 4, 4, "gellerpox-cursemite"),
    ]).a;
    assert.deepEqual([tally?.down, tally?.total, tally?.grade], [1, 5, 1]);
  });

  test("al terminar suma 1 solo quien tiene el grado más alto", () => {
    const ops = [...squad("a", 6, 1), ...squad("b", 6, 3)];
    assert.equal(duel(ops).a?.bonus, 0);
    assert.deepEqual([duel(ops, true).a?.bonus, duel(ops, true).b?.bonus], [1, 0]);
    const tied = duel([...squad("a", 6, 2), ...squad("b", 6, 2)], true);
    assert.deepEqual([tied.a?.bonus, tied.b?.bonus], [0, 0]);
  });

  test("con tres jugadores cuentan las bajas de los dos rivales", () => {
    const tallies = killTallies(
      [player("a", 1), player("b", 2), player("c", 3), player("mira", 4, { isSpectator: true })],
      [...squad("a", 5, 0), ...squad("b", 5, 1), ...squad("c", 5, 2)],
      { sideOf: (p) => p.id, finished: false },
    );
    assert.deepEqual([tallies.a?.down, tallies.b?.down, tallies.c?.down], [3, 2, 1]);
    assert.equal(tallies.mira, undefined);
  });

  test("en 2 contra 2 el equipo cobra las bajas una vez", () => {
    const players = [1, 2, 3, 4].map((slot) => player(`p${slot}`, slot));
    const tallies = killTallies(
      players,
      [...squad("p1", 5, 0), ...squad("p2", 5, 0), ...squad("p3", 5, 2), ...squad("p4", 5, 2)],
      { sideOf: (p) => (p.teamSlot <= 2 ? "A" : "B"), finished: false },
    );
    assert.deepEqual([tallies.p1?.grade, tallies.p2?.grade], [2, 0]);
  });

  test("respeta los puntos apuntados a mano y no se suma dos veces", () => {
    const manual = player("a", 1, { victoryPoints: 4 });
    const tally = { down: 4, total: 10, grade: 2, nextAt: 6, bonus: 0 };
    const once = withKillOp(manual, tally);
    assert.deepEqual([once.victoryPoints, once.vpBreakdown.killOp], [6, 2]);
    assert.equal(withKillOp(once, tally), once);
    assert.equal(withKillOp(once, { ...tally, grade: 1 }).victoryPoints, 5);
  });
});

describe("reglas de facción al caer un agente", () => {
  test("todas apuntan a equipos y agentes que existen", () => {
    for (const rule of FALL_RULES) {
      const faction = getFactionById(rule.factionId);
      assert.ok(faction, rule.factionId);
      const ids = new Set(faction.operatives.map((o) => o.id));
      for (const id of [...(rule.onlyFor ?? []), ...(rule.needs ? [rule.needs] : [])]) assert.ok(ids.has(id), id);
      for (const id of [rule.token, rule.unlessHad]) if (id) assert.equal(TOKEN_BY_ID.get(id)?.factionId, rule.factionId, id);
    }
  });

  test("solo salen las del jugador que mira y con el agente necesario en pie", () => {
    const exodite = player("a", 1, { factionId: "exodite-dragon-masters" });
    const [rider] = squad("a", 1, 1, "clanblade");
    const [beast] = squad("a", 1, 1, "drakolithe");
    assert.ok(rider && beast);
    assert.equal(fallRulesFor(exodite, { op: rider, side: "own" }, [])[0]?.commandPoints, 1);
    assert.equal(fallRulesFor(exodite, { op: beast, side: "own" }, []).length, 0);
    const vhane = player("a", 1, { factionId: "elucidian-starstriders" });
    assert.equal(fallRulesFor(vhane, { op: rider, side: "enemy" }, squad("a", 1, 0, "elucia-vhane")).length, 1);
    assert.equal(fallRulesFor(vhane, { op: rider, side: "enemy" }, squad("a", 1, 1, "elucia-vhane")).length, 0);
  });

  test("quien sigue en juego por Frenesí ya cuenta como baja para el rival", () => {
    const [beast] = squad("b", 1, 0, "gorehorn");
    assert.ok(beast);
    const mad = { ...beast, tokens: [{ id: "fr-frenzy", playerId: "b", count: 1, round: 1, ready: true }] };
    const down = (op: typeof beast) => killTallies([player("a", 1), player("b", 2)], [op], { sideOf: ({ id }) => id, finished: false }).a.down;
    assert.deepEqual([down(beast), down(mad)], [0, 1]);
  });

  test("la de Frenesí no sale si cae quien ya la tenía", () => {
    const [beast] = squad("a", 1, 1, "gorehorn");
    assert.ok(beast);
    const mad = { ...beast, tokens: [{ id: "fr-frenzy", playerId: "a", count: 1, round: 1, ready: true }] };
    const rules = (before: typeof beast) => fallRulesFor(player("a", 1, { factionId: "fellgor-ravagers" }), { op: beast, side: "own", before }, []).length;
    assert.deepEqual([rules(beast), rules(mad)], [1, 0]);
  });

  test("la del Desafío solo sale si quien cae llevaba tu ficha", () => {
    const wing = player("a", 1, { factionId: "murderwing" });
    const [fallen] = squad("b", 1, 1, "clanblade");
    const champion = squad("a", 1, 0, "murderwing-chaos-champion");
    assert.ok(fallen);
    const texts = (playerId: string) => {
      const op = { ...fallen, tokens: [{ id: "mw-challenge", playerId, count: 1, round: 1, ready: true }] };
      return fallRulesFor(wing, { op, side: "enemy" }, champion).length;
    };
    assert.deepEqual([texts("a"), texts("b")], [1, 0]);
  });
});
