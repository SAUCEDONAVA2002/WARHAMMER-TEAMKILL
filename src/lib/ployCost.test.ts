import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { PLOY_OPTIONS } from "../data/autoEffects";
import { FACTION_MAP } from "../data/factions";
import { FACTION_LOADOUTS } from "../data/loadouts";
import { CHOICE_COSTS, PLOY_WAIVERS, RISING_PLOYS } from "../data/ployCosts";
import type { FactionPloy, OperativeState } from "../types/game";
import { effectUses, type EffectUse } from "./effectUses";
import { ployPrice, ployQuestions, type PloyPayer } from "./ployCost";
import { ployEntry } from "./strategyPhase";

const ploysOf = (factionId: string): FactionPloy[] => FACTION_MAP[factionId]?.ploys ?? [];
const ploy = (factionId: string, id: string): FactionPloy => {
  const found = ploysOf(factionId).find((item) => item.id === id);
  assert.ok(found, id);
  return found;
};

const agent = (templateId: string, change: Partial<OperativeState> = {}): OperativeState => ({
  id: templateId,
  playerId: "a",
  templateId,
  customName: templateId,
  role: "",
  maxWounds: 10,
  damage: 0,
  baseApl: 2,
  aplModifier: 0,
  orderState: "conceal",
  activated: false,
  notes: "",
  statuses: [],
  portraitUrl: "",
  sortOrder: 0,
  updatedAt: "",
  ...change,
});

const payer = (factionId: string, team: string[], change: Partial<PloyPayer> = {}): PloyPayer => ({
  factionId,
  loadout: null,
  team: team.map((templateId) => agent(templateId)),
  uses: [],
  round: 2,
  ...change,
});
const gear = (...equipment: string[]) => ({ loadout: { choices: {}, equipment } });
const used = (id: string, round: number, choice?: string): EffectUse => ({ id, playerId: "a", operativeId: null, round, ...(choice ? { choice } : {}) });

describe("precio de los ardides", () => {
  test("los datos apuntan a ardides, opciones, equipo y agentes que existen", () => {
    for (const { factionId, ploys = [], choice, gear: item, by } of PLOY_WAIVERS) {
      const faction = FACTION_MAP[factionId];
      assert.ok(faction, factionId);
      for (const id of ploys) ploy(factionId, id);
      if (choice) assert.ok(PLOY_OPTIONS[ploys[0] ?? ""]?.some(({ id }) => id === choice), choice);
      if (item) assert.ok(FACTION_LOADOUTS[factionId]?.equipment.some(({ id }) => id === item), item);
      if (by) assert.ok(faction.operatives.some(({ id }) => id === by), by);
    }
    const all = new Set(Object.values(FACTION_MAP).flatMap(({ ploys = [] }) => ploys.map(({ id }) => id)));
    for (const id of [...RISING_PLOYS, ...Object.keys(CHOICE_COSTS)]) assert.ok(all.has(id), id);
    for (const [id, costs] of Object.entries(CHOICE_COSTS))
      for (const choice of Object.keys(costs)) assert.ok(PLOY_OPTIONS[id]?.some((option) => option.id === choice), choice);
  });

  test("el Sigilo del Caos deja Recompensa ganada a 0 PM", () => {
    const reward = ploy("blooded", "blooded-fire-8");
    assert.equal(ployPrice(reward, payer("blooded", [], gear("bl-chaos-sigil"))).cost, 0);
    assert.equal(ployPrice(reward, payer("blooded", [])).cost, 1);
  });

  test("Adornos de latón deja a 0 PM Rabia salvaje y Furia animal", () => {
    for (const id of ["fellgor-ravagers-fire-4", "fellgor-ravagers-fire-7"]) {
      const fury = ploy("fellgor-ravagers", id);
      assert.equal(ployPrice(fury, payer("fellgor-ravagers", [], gear("fr-brass-adornments"))).cost, 0);
      assert.equal(ployPrice(fury, payer("fellgor-ravagers", [])).cost, 1);
    }
  });

  test("Denunciar suma 1 PM por cada uso anterior en la batalla", () => {
    const denounce = ploy("inquisitorial-agents", "inquisitorial-agents-strat-1");
    const cost = (uses: EffectUse[]) => ployPrice(denounce, payer("inquisitorial-agents", [], { uses })).cost;
    assert.deepEqual([cost([]), cost([used(denounce.id, 1)]), cost([used(denounce.id, 1), used(denounce.id, 1)])], [1, 2, 3]);
  });

  test("Alarido Vox que falla sale a 0 PM y no encarece el siguiente", () => {
    const scream = ploy("nemesis-claw", "nemesis-claw-fire-5");
    const cost = (uses: EffectUse[], choice?: string) => ployPrice(scream, payer("nemesis-claw", [], { uses }), { choice }).cost;
    assert.equal(cost([], "failed"), 0);
    assert.equal(cost([used(scream.id, 1, "failed")], "held"), 1);
    assert.equal(cost([used(scream.id, 1, "held")], "held"), 2);
  });

  test("Autoridad Absoluta cuesta 2 PM contra un ardid de estrategia", () => {
    const authority = ploy("inquisitorial-agents", "inquisitorial-agents-fire-5");
    const costs = ["firefight", "strategy"].map((choice) => ployPrice(authority, payer("inquisitorial-agents", []), { choice }).cost);
    assert.deepEqual(costs, [1, 2]);
  });

  test("Guerra doctrinal: 0 PM con su opción, una vez por batalla cada una y con el sargento en pie", () => {
    const doctrine = ploy("angels-of-death", "angels-of-death-strat-1");
    const side = payer("angels-of-death", ["aod-assault-sgt"]);
    const cost = (choice: string, change: Partial<PloyPayer> = {}) => ployPrice(doctrine, { ...side, ...change }, { choice }).cost;
    assert.deepEqual(["assault", "tactical", "devastator"].map((choice) => cost(choice)), [0, 0, 1]);
    const { free } = ployPrice(doctrine, side, { choice: "assault" });
    assert.ok(free);
    const uses = [used(free.id, 1, doctrine.id)];
    assert.deepEqual([cost("assault", { uses }), cost("tactical", { uses })], [1, 0]);
    assert.equal(cost("assault", { team: [agent("aod-assault-sgt", { damage: 10 })] }), 1);
  });

  test("Líder heroico comparte su único uso por punto de inflexión y en la tirada se aplica solo", () => {
    const [transhuman, adjust] = ["angels-of-death-fire-7", "angels-of-death-fire-5"].map((id) => ploy("angels-of-death", id));
    assert.ok(transhuman && adjust);
    const side = payer("angels-of-death", ["aod-captain"]);
    assert.equal(ployPrice(transhuman, side).cost, 1);
    assert.equal(ployPrice(transhuman, side, { operative: agent("aod-captain") }).cost, 0);
    assert.equal(ployPrice(transhuman, side, { operative: agent("aod-assault-sgt") }).cost, 1);
    assert.deepEqual([transhuman, adjust].map((item) => ployQuestions(item, side).length), [1, 1]);
    const spent = { ...side, uses: [used("aod-captain-leader", 2, adjust.id)] };
    assert.deepEqual([ployQuestions(transhuman, spent).length, ployPrice(transhuman, spent, { operative: agent("aod-captain") }).cost], [0, 1]);
    assert.equal(ployQuestions(transhuman, { ...spent, round: 3 }).length, 1);
  });

  test("Enlace vox táctico: uno de sus dos ardides por punto de inflexión, con el equipo y el Sargento", () => {
    const [training, bold, raw] = ["scout-squad-fire-5", "scout-squad-fire-7", "scout-squad-fire-6"].map((id) => ploy("scout-squad", id));
    assert.ok(training && bold && raw);
    const side = payer("scout-squad", ["sergeant"], gear("sc-tactical-vox-link"));
    assert.deepEqual([training, bold, raw].map((item) => ployPrice(item, side).cost), [0, 0, 1]);
    assert.equal(ployPrice(bold, { ...side, uses: [used("sc-tactical-vox-link", 2, training.id)] }).cost, 1);
    assert.equal(ployPrice(bold, { ...side, loadout: null }).cost, 1);
  });

  test("Mando estratégico: uno de estrategia y uno de tiroteo en toda la batalla", () => {
    const side = payer("deathwatch", ["sargento-vigia"], { uses: [used("dw-sergeant-strategy", 1, "dw-strat-larga-vigilia")] });
    assert.equal(ployPrice(ploy("deathwatch", "dw-strat-sin-miedo"), side).cost, 1);
    assert.equal(ployPrice(ploy("deathwatch", "dw-fire-xenos"), side).cost, 0);
  });

  test("Ratlings: tantos ardides gratis como huecos dejan Ogryn y Bullgryn, y el elegido ya no se pregunta", () => {
    const [first, second] = ploysOf("ratlings");
    assert.ok(first && second);
    const side = payer("ratlings", ["bullgryn", "ogryn"]);
    assert.equal(ployQuestions(first, side).length, 1);
    const later = { ...side, uses: [used("rat-free-ploys", 1, first.id)] };
    assert.deepEqual([ployPrice(first, later).cost, ployQuestions(first, later).length], [0, 0]);
    assert.deepEqual([ployPrice(second, later).cost, ployQuestions(second, later).length], [1, 0]);
    assert.equal(ployQuestions(first, payer("ratlings", ["bullgryn", "bullgryn", "ogryn"])).length, 0);
  });

  test("Glifos y Comulgar fijan un solo ardid y siguen preguntando su condición", () => {
    const [ruin, waaagh] = ["wrecka-krew-strat-1", "wrecka-krew-strat-3"].map((id) => ploy("wrecka-krew", id));
    assert.ok(ruin && waaagh);
    const side = payer("wrecka-krew", [], gear("wk-glyphs"));
    assert.equal(ployQuestions(ruin, side)[0]?.ask, "Si es el elegido con Glifos");
    const later = { ...side, uses: [used("wk-glyphs", 1, waaagh.id)] };
    assert.equal(ployQuestions(ruin, later).length, 0);
    assert.equal(ployQuestions(waaagh, later)[0]?.ask, "Si tienes algún punto Wrecka");
    assert.equal(ployPrice(waaagh, later).cost, 1);
  });

  test("lo que depende de la mesa se pregunta y no cambia el precio", () => {
    const cases = [
      ["angels-of-death", "angels-of-death-fire-6", [], "aod-chapter-reliquaries"],
      ["deathwatch", "dw-fire-auspex", ["disruptor"], ""],
      ["plague-marines", "plague-marines-strat-1", ["icon-bearer"], ""],
      ["canoptek-circle", "canoptek-circle-fire-7", [], "cc-awakened-obelisk-nodes"],
      ["celestian-insidiants", "celestian-insidiants-strat-1", ["celestian-denuncia"], ""],
      ["celestian-insidiants", "celestian-insidiants-fire-7", ["celestian-superior"], ""],
      ["tempestus-aquilons", "tempestus-aquilons-fire-7", ["tempestor"], ""],
      ["vespid-stingwings", "vespid-stingwings-strat-2", ["strain-leader"], ""],
    ] as const;
    for (const [factionId, id, team, item] of cases) {
      const side = payer(factionId, [...team], gear(item));
      assert.deepEqual([ployPrice(ploy(factionId, id), side).cost, ployQuestions(ploy(factionId, id), side).length], [1, 1], id);
      assert.equal(ployQuestions(ploy(factionId, id), payer(factionId, [])).length, 0, id);
    }
    const guard = payer("brood-brothers", ["brood-brothers-veteran", "bb-patriarch"]);
    assert.equal(ployQuestions(ploy("brood-brothers", "brood-brothers-fire-6"), guard).length, 1);
  });

  test("el registro guarda el precio y gasta también la regla que lo dejó gratis", () => {
    const training = ploy("scout-squad", "scout-squad-fire-5");
    const free = { id: "sc-tactical-vox-link", name: "Enlace vox táctico" };
    const entry = ployEntry("a", 2, "Ana", training, { cost: 0, free });
    assert.equal(entry.summary, "Ana usa Entrenamiento Astartes (0 PM, Enlace vox táctico).");
    const uses = effectUses([{ ...entry, operativeId: null, round: 2, createdAt: "1" }]);
    assert.deepEqual(uses.map(({ id, choice }) => [id, choice]), [[training.id, undefined], [free.id, training.id]]);
  });
});
