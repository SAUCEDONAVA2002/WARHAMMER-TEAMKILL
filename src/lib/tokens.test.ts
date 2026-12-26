import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { FACTION_MAP } from "../data/factions";
import { ANY_OWNER, TOKEN_BY_ID, TOKENS, type TokenDef } from "../data/tokens";
import { AUTO_EFFECTS } from "../data/autoEffects";
import { FACTION_LOADOUTS } from "../data/loadouts";
import type { OperativeState } from "../types/game";
import { getEffectiveStats } from "./kt24Rules";
import { activationHurt, canRemoveToken, rollHurt, tokenEntry, tokenHurtEntry, tokensFor, tokensOn, tokenStats, withTokens } from "./tokens";

const operative = (id: string, playerId: string, change: Partial<OperativeState> = {}): OperativeState => ({
  id, roomId: "r", playerId, templateId: id, customName: id, role: "", maxWounds: 10, damage: 0, baseApl: 2, aplModifier: 0, apSpent: 0,
  orderState: "engage", activated: false, reacted: false, medicSavedThisRound: false, portraitUrl: "", sortOrder: 0, updatedAt: "", ...change,
});

const players = [
  { id: "pm", factionId: "plague-marines" },
  { id: "dk", factionId: "death-korps" },
];

const def = (id: string): TokenDef => {
  const found = TOKEN_BY_ID.get(id);
  assert.ok(found, id);
  return found;
};

const POISON = def("pm-poison");
const STUNNED = def("stunned");
const victim = operative("victim", "dk");
const other = operative("other", "dk");

interface Step {
  payload: Record<string, unknown>;
  playerId: string | null;
  operativeId?: string | null;
  round?: number;
}

/** Repasa los pasos en orden y devuelve las fichas de cada agente. */
function table(steps: Step[], { round = 1, active = null, operatives = [victim, other] }: { round?: number; active?: string | null; operatives?: OperativeState[] } = {}) {
  const logs = steps.map((step, i) => ({ round: 1, operativeId: null, ...step, createdAt: `2026-01-01T00:00:${String(i).padStart(2, "0")}Z` }));
  return withTokens(logs.reverse(), { players, operatives, room: { round, activeOperativeId: active } });
}

const put = (token: TokenDef, change: Partial<Parameters<typeof tokenEntry>[0]> = {}) =>
  tokenEntry({ def: token, ownerId: "pm", actorId: "pm", carrier: victim, by: 1, ready: true, ...change });
const heldBy = (ops: OperativeState[], id = "victim") => ops.find((op) => op.id === id)?.tokens?.map((token) => `${token.id} ${token.count}`) ?? [];

describe("poner y quitar fichas", () => {
  test("se guarda en el registro, solo una por agente, y dura toda la batalla", () => {
    assert.deepEqual(heldBy(table([put(POISON), put(POISON)], { round: 4 })), ["pm-poison 1"]);
    assert.equal(tokensOn(table([put(POISON)])[0], "pm-poison", "pm"), 1);
    assert.equal(tokensOn(table([put(POISON)])[0], "pm-poison", "dk"), 0);
  });

  test("la quita su dueño; quien la lleva, solo si la regla lo deja", () => {
    assert.deepEqual(heldBy(table([put(POISON), put(POISON, { by: -1 })])), []);
    assert.deepEqual(heldBy(table([put(POISON), put(POISON, { by: -1, actorId: "dk" })])), ["pm-poison 1"]);
    assert.deepEqual(heldBy(table([put(STUNNED), put(STUNNED, { by: -1, actorId: "dk" })])), []);
    const [{ tokens = [] }] = table([put(POISON)]);
    assert.deepEqual([canRemoveToken(tokens[0], victim, "pm"), canRemoveToken(tokens[0], victim, "dk")], [true, false]);
  });

  test("no vale una ficha de otra facción, sobre un aliado, ni puesta en nombre de otro", () => {
    assert.deepEqual(heldBy(table([put(POISON, { ownerId: "dk", actorId: "dk" })])), []);
    assert.deepEqual(heldBy(table([put(POISON, { actorId: "dk" })])), []);
    const own = operative("own", "pm");
    assert.deepEqual(heldBy(table([put(POISON, { carrier: own })], { operatives: [own] }), "own"), []);
    assert.deepEqual(heldBy(table([{ playerId: "pm", operativeId: "victim", payload: { token: "nada", tokenBy: "pm", tokenAdd: 1 } }])), []);
  });

  test("la misma tirada cerrada por dos teléfonos la pone una vez", () => {
    const twice = [put(STUNNED, { combatId: "c" }), put(STUNNED, { by: -1 }), put(STUNNED, { combatId: "c" })];
    assert.deepEqual(heldBy(table(twice)), []);
  });

  test("una revancha empieza sin fichas", () => {
    assert.deepEqual(heldBy(table([put(POISON), { playerId: "pm", payload: { skipVs: true } }])), []);
  });

  test("cada jugador ve solo las que puede poner", () => {
    const ids = (index: number, op: OperativeState) => tokensFor(players[index], op).map(({ id }) => id);
    assert.deepEqual(ids(0, victim), ["stunned", "pm-poison"]);
    assert.deepEqual(ids(0, operative("own", "pm")), ["stunned", "boosted"]);
    assert.deepEqual(ids(1, victim), ["stunned", "boosted", "dk-take-aim", "dk-fix-bayonets", "dk-dig-in", "dk-move"]);
    assert.deepEqual(ids(1, operative("rival", "pm")), ["stunned"]);
  });
});

describe("hasta cuándo dura", () => {
  const at = (ready: boolean, round: number, activated: boolean) =>
    heldBy(table([put(STUNNED, { ready })], { round, operatives: [{ ...victim, activated }] })).length > 0;

  test("si aún no se había activado, acaba con la activación de esta ronda", () => {
    assert.deepEqual([at(true, 1, false), at(true, 1, true), at(true, 2, false)], [true, false, false]);
  });

  test("si ya se había activado, aguanta hasta que acaba la de la ronda siguiente", () => {
    assert.deepEqual([at(false, 1, true), at(false, 2, false), at(false, 2, true), at(false, 3, false)], [true, true, false, false]);
  });
});

describe("otras duraciones", () => {
  const players = [{ id: "mk", factionId: "mandrakes" }, { id: "sc", factionId: "scout-squad" }];
  const abyssal = operative("abyssal", "mk", { templateId: "mandrakes-abyssal" });
  const sniper = operative("sniper", "sc", { templateId: "sniper" });
  const rival = operative("rival", "sc");
  const after = (entry: ReturnType<typeof tokenEntry>, carrier: string, round: number, change: Partial<OperativeState> = {}, active: string | null = null) =>
    withTokens([{ ...entry, round: 1, createdAt: "2026-01-01" }], {
      players,
      operatives: [{ ...abyssal, ...change }, { ...sniper, ...change }, rival],
      room: { round, activeOperativeId: active },
    }).find(({ id }) => id === carrier)?.tokens?.length === 1;

  test("hasta que empiece su siguiente activación", () => {
    const optics = tokenEntry({ def: def("sc-optics"), ownerId: "sc", actorId: "sc", carrier: sniper, by: 1, ready: false });
    const held = [after(optics, "sniper", 1, { activated: true }), after(optics, "sniper", 2), after(optics, "sniper", 2, {}, "sniper"), after(optics, "sniper", 3)];
    assert.deepEqual(held, [true, true, false, false]);
  });

  test("hasta que se active o caiga quien la puso", () => {
    const fire = tokenEntry({ def: def("mk-balefire"), ownerId: "mk", actorId: "mk", carrier: rival, by: 1, ready: true });
    const held = [after(fire, "rival", 1, { activated: true }), after(fire, "rival", 2), after(fire, "rival", 2, { activated: true }), after(fire, "rival", 1, { damage: 10 })];
    assert.deepEqual(held, [true, true, false, false]);
  });

  test("solo la llevan los agentes que dice la regla, y una única a la vez", () => {
    const place = (carrier: OperativeState) => tokenEntry({ def: def("mk-balefire"), ownerId: "mk", actorId: "mk", carrier, by: 1, ready: true });
    const ops = withTokens([{ ...place(rival), round: 1, createdAt: "1" }, { ...place(abyssal), round: 1, createdAt: "2" }], {
      players, operatives: [abyssal, sniper, rival], room: { round: 1, activeOperativeId: null },
    });
    assert.deepEqual([heldBy(ops, "rival"), heldBy(ops, "abyssal")], [[], ["mk-balefire 1"]]);
    assert.ok(tokensFor(players[1], sniper).some(({ id }) => id === "sc-optics"));
    assert.ok(!tokensFor(players[1], rival).some(({ id }) => id === "sc-optics"));
  });
});

describe("Frenesí", () => {
  const herd = [{ id: "fr", factionId: "fellgor-ravagers" }];
  const beast = operative("beast", "fr", { damage: 10 });
  const mad = (change: Partial<OperativeState>, round = 1) =>
    withTokens([{ ...tokenEntry({ def: def("fr-frenzy"), ownerId: "fr", actorId: "fr", carrier: beast, by: 1, ready: true }), round: 1, createdAt: "1" }], {
      players: herd,
      operatives: [{ ...beast, ...change }],
      room: { round, activeOperativeId: null },
    })[0];

  test("sin heridas sigue en pie, y En guardia, hasta que acaba su activación", () => {
    assert.deepEqual([mad({ orderState: "conceal" }).orderState, mad({ orderState: "conceal", activated: true }).orderState], ["engage", "conceal"]);
    assert.deepEqual([mad({}).damage, mad({ activated: true }).damage, mad({}, 2).damage], [9, 10, 10]);
  });
});

test("Sistemas bloqueados se quita al empezar la activación de quien la lleva", () => {
  const jammed = (change: Partial<OperativeState>, ready: boolean, round = 1) =>
    withTokens([{ ...tokenEntry({ def: def("hs-system-jam"), ownerId: "hs", actorId: "hs", carrier: victim, by: 1, ready }), round: 1, createdAt: "1" }], {
      players: [{ id: "hs", factionId: "hearthkyn-salvagers" }, players[1]],
      operatives: [{ ...victim, ...change }],
      room: { round, activeOperativeId: null },
    })[0].tokens?.length === 1;
  const held = [jammed({}, true), jammed({ activated: true }, true), jammed({ activated: true }, false), jammed({}, false, 2), jammed({ activated: true }, false, 2)];
  assert.deepEqual(held, [true, false, true, true, false]);
});

describe("lo que cambia en la ficha", () => {
  const template = FACTION_MAP["death-korps"].operatives[0];
  const stats = (change: Partial<OperativeState>) => getEffectiveStats(template, operative("x", "dk", { baseApl: 2, ...change }));

  test("Aturdido resta 1 al LPA, y entre todo no baja más de 1", () => {
    const [stunned] = table([put(STUNNED)]);
    assert.equal(tokenStats(stunned).apl, -1);
    assert.equal(stats({ tokens: stunned.tokens }).apl, 1);
    assert.equal(stats({ tokens: stunned.tokens, baseApl: 3, aplModifier: -1 }).apl, 2);
    assert.equal(stats({ tokens: stunned.tokens, aplModifier: 1 }).apl, 2);
  });

  test("las que cambian Movimiento, Impacto y Salvación, sin sumarse a estar herido", () => {
    const own = stats({});
    const wearing = (id: string, change: Partial<OperativeState> = {}) =>
      stats({ tokens: [{ id, playerId: "pm", count: 1, round: 1, ready: true }], ...change });
    assert.equal(wearing("lg-slaanesh").mov, own.mov + 1);
    assert.equal(wearing("pf-photon").mov, own.mov - 2);
    assert.equal(wearing("vd-cruelty").mov, own.mov - 2);
    assert.equal(wearing("vd-cruelty", { damage: 9 }).mov, stats({ damage: 9 }).mov);
    assert.equal(wearing("hota-hypex", { damage: 9 }).mov, own.mov);
    assert.equal(wearing("lg-warded").save, 2);
    assert.equal(wearing("wc-mindburn").mov, own.mov);
  });
});

describe("daño al activarse", () => {
  const loadouts = { confirmed: [], revealed: { pm: { choices: {}, equipment: ["pm-poison-vents"] } } };
  const room = { round: 1 } as Parameters<typeof activationHurt>[1]["room"];

  test("Veneno hace 1, o 1D3 con Respiraderos venenosos", () => {
    const [poisoned] = table([put(POISON)]);
    assert.deepEqual(activationHurt(poisoned, { room }).map(({ count, roll }) => [count, roll]), [[1, false]]);
    assert.deepEqual(activationHurt(poisoned, { room, loadouts }).map(({ count, roll }) => [count, roll]), [[1, true]]);
  });

  test("se aplica una vez por ronda y solo lo apunta quien la lleva", () => {
    const [{ tokens = [] }] = table([put(POISON)]);
    const hurt = tokenHurtEntry(victim, tokens[0], 1);
    const [done] = table([put(POISON), hurt]);
    assert.equal(activationHurt(done, { room }).length, 0);
    assert.equal(activationHurt(done, { room: { ...room, round: 2 } }).length, 1);
    assert.equal(activationHurt(table([put(POISON), { ...hurt, playerId: "pm" }])[0], { room }).length, 1);
  });

  test("1D3 por ficha da entre 1 y 3 cada una", () => {
    assert.equal(rollHurt({ count: 2, roll: false }), 2);
    for (let i = 0; i < 50; i += 1) {
      const damage = rollHurt({ count: 2, roll: true });
      assert.ok(damage >= 2 && damage <= 6);
    }
  });
});

test("cada ficha apunta a facciones, agentes y equipo que existen", () => {
  assert.equal(TOKEN_BY_ID.size, TOKENS.length);
  const powers = new Set(AUTO_EFFECTS.flatMap(({ id, power }) => (power ? [id] : [])));
  for (const { id, factionId, source = [], carriers = [], except = [], levels, max, gain, loss, hurt } of TOKENS) {
    if (levels) assert.equal(levels.length, max, id);
    if (loss?.power) assert.ok(powers.has(loss.power), `${id}: ${loss.power}`);
    if (factionId === ANY_OWNER) continue;
    const faction = FACTION_MAP[factionId];
    assert.ok(faction, id);
    const agents = faction.operatives.map((item) => item.id);
    for (const agent of [...source, ...carriers, ...except, ...(gain?.onlyFor ?? [])]) assert.ok(agents.includes(agent), `${id}: ${agent}`);
    if (hurt?.d3Gear) assert.ok(FACTION_LOADOUTS[factionId]?.equipment.some((item) => item.id === hurt.d3Gear), id);
    const { gear, victim } = gain ?? {};
    if (gear) assert.ok(FACTION_LOADOUTS[factionId]?.equipment.some((item) => item.id === gear), `${id}: ${gear}`);
    if (victim) assert.equal(TOKEN_BY_ID.get(victim)?.factionId, factionId, id);
    const weapons = faction.operatives.flatMap((item) => item.weapons);
    for (const { rule, weapon } of [gain ?? {}, loss ?? {}]) {
      if (rule) assert.ok(weapons.some(({ rules }) => rules.some((item) => rule.test(item))), `${id}: ${rule}`);
      if (weapon) assert.ok(weapons.some(({ name }) => weapon.test(name)), `${id}: ${weapon}`);
    }
  }
});
