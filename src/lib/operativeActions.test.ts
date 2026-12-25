import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { OPERATIVE_ACTIONS } from "../data/operativeActions";
import { FACTIONS, FACTION_MAP } from "../data/factions";
import type { ActionLogEntry, OperativeState } from "../types/game";
import { actionEntry, actionsOf, actionUndoEntry, actionUses, lastUse, sheetActions, withPendingUses } from "./operativeActions";

type Log = Pick<ActionLogEntry, "id" | "playerId" | "operativeId" | "round" | "payload" | "createdAt">;

const operative = (templateId: string, change: Partial<OperativeState> = {}): OperativeState => ({
  id: templateId,
  roomId: "r",
  playerId: "a",
  templateId,
  customName: templateId,
  role: "",
  maxWounds: 8,
  damage: 0,
  baseApl: 2,
  aplModifier: 0,
  apSpent: 0,
  orderState: "engage",
  activated: false,
  reacted: false,
  medicSavedThisRound: false,
  portraitUrl: "",
  sortOrder: 0,
  updatedAt: "",
  ...change,
});

const templateOf = (factionId: string, id: string) => {
  const template = FACTION_MAP[factionId]?.operatives.find((op) => op.id === id);
  assert.ok(template, `${factionId}/${id}`);
  return template;
};

const names = (factionId: string, id: string) => actionsOf(factionId, templateOf(factionId, id)).map((a) => a.name);

/** Un agente que va gastando acciones, como en la ficha. */
function game(factionId: string, op: OperativeState) {
  const template = templateOf(factionId, op.templateId);
  const logs: Log[] = [];
  const push = (entry: { playerId: string; operativeId: string | null; payload: Record<string, unknown> }, round: number) => {
    const second = String(logs.length).padStart(2, "0");
    logs.push({ ...entry, id: `log-${logs.length}`, round, createdAt: `2026-12-23T10:00:${second}Z` });
  };
  const states = (round: number, who = op) =>
    sheetActions({ op: who, template, factionId, uses: actionUses(logs), round });
  const find = (name: string, round: number, who = op) => {
    const state = states(round, who).find(({ action }) => action.name === name);
    assert.ok(state, name);
    return state;
  };
  return {
    logs,
    use: (name: string, round = 1) => push(actionEntry(op, find(name, round).action), round),
    correct: (round = 1) => {
      const last = lastUse(actionUses(logs), op.id, round);
      assert.ok(last);
      push(actionUndoEntry(op, last), round);
    },
    rematch: () => push({ playerId: "a", operativeId: null, payload: { skipVs: false } }, 1),
    blocked: (name: string, round = 1, who = op) => find(name, round, who).blocked,
    cost: (name: string, who = op) => find(name, 1, who).cost,
  };
}

describe("quién tiene cada acción", () => {
  test("Botiquín y Orden táctica solo salen a quien los lleva", () => {
    assert.ok(names("kasrkin", "medico-combate-kasrkin").includes("Botiquín"));
    assert.ok(names("kasrkin", "sargento-kasrkin").includes("Orden táctica"));
    const trooper = names("kasrkin", "soldado-kasrkin");
    assert.ok(!trooper.some((name) => /Botiquín|Orden táctica/.test(name)));
    assert.ok(trooper.includes("Retroceder"));
  });

  test("fichas con el mismo id en equipos distintos no se mezclan", () => {
    assert.ok(names("plague-marines", "fighter").includes("Mayal"));
    assert.ok(!names("farstalker-kinband", "warrior").includes("Mayal"));
    assert.ok(names("scout-squad", "sniper").includes("Óptica"));
  });

  test("cada ficha de la tabla existe y no repite acciones", () => {
    for (const [factionId, byTemplate] of Object.entries(OPERATIVE_ACTIONS)) {
      for (const id of Object.keys(byTemplate)) templateOf(factionId, id);
    }
    for (const faction of FACTIONS) {
      for (const template of faction.operatives) {
        const ids = actionsOf(faction.id, template).map((action) => action.id);
        assert.equal(new Set(ids).size, ids.length, `${faction.id}/${template.id}`);
      }
    }
  });

  test("Interferencia de sistemas del Neutralizador cuesta 2 PA con orden Oculto", () => {
    const op = operative("xv26-neutraliser");
    const sheet = game("xv26-stealth-battlesuits", op);
    assert.equal(sheet.cost("Interferencia de sistemas"), 1);
    assert.equal(sheet.cost("Interferencia de sistemas", { ...op, orderState: "conceal" }), 2);
  });
});

describe("acciones limitadas", () => {
  test("una por partida no vuelve en otra ronda, y la revancha la repone", () => {
    const sheet = game("legionaries", operative("legionaries-shrivetalon"));
    assert.equal(sheet.blocked("Marca macabra"), null);
    sheet.use("Marca macabra", 1);
    assert.equal(sheet.blocked("Marca macabra", 3), "Agotada en esta partida");
    sheet.rematch();
    assert.equal(sheet.blocked("Marca macabra", 1), null);
  });

  test("una por ronda sigue apagada en la contraacción y vuelve en la siguiente", () => {
    const op = operative("wolf-scouts-portacolmillos");
    const sheet = game("wolf-scouts", op);
    sheet.use("Bálsamos curativos", 1);
    assert.equal(sheet.blocked("Bálsamos curativos", 1, { ...op, reacted: true }), "Ya usada esta ronda");
    assert.equal(sheet.blocked("Bálsamos curativos", 2), null);
  });

  test("Explosivos: dos por partida, uno por activación", () => {
    const sheet = game("brood-brothers", operative("bb-sapper"));
    sheet.use("Explosivos", 1);
    assert.equal(sheet.blocked("Explosivos", 1), "Ya usada en esta activación");
    assert.equal(sheet.blocked("Explosivos", 2), null);
    sheet.use("Explosivos", 2);
    assert.equal(sheet.blocked("Explosivos", 3), "Agotada en esta partida");
  });

  test("Comunicaciones de batalla se puede hacer dos veces por activación", () => {
    const sheet = game("kasrkin", operative("vocosoldado-kasrkin"));
    sheet.use("Comunicaciones de batalla");
    assert.equal(sheet.blocked("Comunicaciones de batalla"), null);
    sheet.use("Comunicaciones de batalla");
    assert.equal(sheet.blocked("Comunicaciones de batalla"), "Ya usada en esta activación");
  });

  test("Astilla temporal no se puede en la primera ronda", () => {
    const sheet = game("hierotek-circle", operative("hierotek-chronomancer"));
    assert.equal(sheet.blocked("Astilla temporal", 1), "Desde la ronda 2");
    assert.equal(sheet.blocked("Astilla temporal", 2), null);
  });

  test("el uso de un agente no apaga el de otro", () => {
    const op = operative("warrior");
    const sheet = game("scout-squad", op);
    sheet.use("Cargar");
    assert.equal(sheet.blocked("Reposicionar", 1, { ...op, id: "otro" }), null);
  });
});

describe("acciones de movimiento que no se combinan", () => {
  const MOVES = ["Reposicionar", "Correr", "Retroceder", "Cargar"];
  const CLASHES: Record<string, string[]> = {
    Reposicionar: ["Retroceder", "Cargar"],
    Correr: ["Cargar"],
    Retroceder: ["Reposicionar", "Cargar"],
    Cargar: ["Reposicionar", "Correr", "Retroceder"],
  };

  for (const first of MOVES) {
    test(`tras ${first}`, () => {
      const sheet = game("kasrkin", operative("soldado-kasrkin"));
      sheet.use(first);
      const off = MOVES.filter((name) => sheet.blocked(name) !== null);
      assert.deepEqual(off, MOVES.filter((name) => CLASHES[first]?.includes(name)));
      for (const name of off) assert.equal(sheet.blocked(name), `No se combina con ${first}`);
      assert.deepEqual(MOVES.filter((name) => sheet.blocked(name, 2) !== null), []);
    });
  }

  test("la contraacción no arrastra los movimientos de la activación", () => {
    const op = operative("soldado-kasrkin");
    const sheet = game("kasrkin", op);
    sheet.use("Reposicionar");
    assert.equal(sheet.blocked("Cargar", 1, { ...op, reacted: true }), null);
  });

  test("un jinete exodita se activa dos veces por ronda y no se bloquea", () => {
    const sheet = game("exodite-dragon-masters", operative("clanblade"));
    sheet.use("Reposicionar");
    assert.equal(sheet.blocked("Cargar"), null);
  });

  test("el Gancho de escalada no va con Cargar ni Retroceder, en ningún orden", () => {
    const hook = game("kommandos", operative("kommandos-grot"));
    hook.use("Gancho de escalada");
    assert.equal(hook.blocked("Cargar"), "No se combina con Gancho de escalada");
    const charge = game("kommandos", operative("kommandos-grot"));
    charge.use("Cargar");
    assert.equal(charge.blocked("Gancho de escalada"), "No se combina con Cargar");
  });
});

describe("corregir una acción", () => {
  test("libera la última, devuelve sus PA y deja la anterior", () => {
    const sheet = game("legionaries", operative("legionaries-shrivetalon"));
    sheet.use("Cargar");
    sheet.use("Marca macabra");
    sheet.correct();
    assert.equal(sheet.blocked("Marca macabra", 2), null);
    assert.equal(sheet.blocked("Reposicionar"), "No se combina con Cargar");
    sheet.correct();
    assert.equal(sheet.blocked("Reposicionar"), null);
    assert.equal(lastUse(actionUses(sheet.logs), "legionaries-shrivetalon", 1), null);
  });

  test("el gasto y la devolución suman cero", () => {
    const op = operative("legionaries-shrivetalon");
    const mark = actionsOf("legionaries", templateOf("legionaries", op.templateId)).find((a) => a.name === "Marca macabra");
    assert.ok(mark);
    const spent = actionEntry(op, mark);
    const use = { logId: "x", operativeId: op.id, actionId: mark.id, name: mark.name, cost: spent.apCost, round: 1 };
    assert.equal(spent.apCost + actionUndoEntry(op, use).apCost, 0);
  });
});

describe("acciones que aún se guardan", () => {
  const op = operative("legionaries-shrivetalon");
  const sheet = game("legionaries", op);
  const action = sheetActions({ op, template: templateOf("legionaries", op.templateId), factionId: "legionaries", uses: [], round: 1 })[0]?.action;
  assert.ok(action);
  const pending = { logId: "k1", key: "k1", operativeId: op.id, actionId: action.id, name: action.name, cost: 1, round: 1 };
  const log = { ...actionEntry(op, action, "k1"), id: "log-real", round: 1, createdAt: "2026-12-23T10:00:00Z" };

  test("se ve antes de guardarse y no se cuenta dos veces cuando llega el registro", () => {
    assert.deepEqual(withPendingUses([], [pending], []), [pending]);
    const saved = actionUses([...sheet.logs, log]);
    assert.deepEqual(withPendingUses(saved, [pending], []), saved);
    assert.equal(saved[0]?.logId, "log-real");
  });

  test("corregirla la quita tanto si ya tiene registro como si no", () => {
    assert.deepEqual(withPendingUses([], [pending], [pending]), []);
    assert.deepEqual(withPendingUses(actionUses([log]), [], [pending]), []);
  });
});
