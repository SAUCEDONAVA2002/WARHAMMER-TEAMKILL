import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { FACTION_MAP } from "../data/factions";
import { GEAR_CHANGES } from "../data/gear";
import { FACTION_LOADOUTS } from "../data/loadouts";
import type { OperativeTemplate } from "../types/game";
import { withGear } from "./gear";

const NONE: ReadonlySet<string> = new Set();
const sheet = (factionId: string, id: string): OperativeTemplate => {
  const found = FACTION_MAP[factionId]?.operatives.find((item) => item.id === id);
  assert.ok(found, id);
  return found;
};
const stats = ({ weapons }: OperativeTemplate, name: string) =>
  weapons.filter((weapon) => weapon.name === name).map(({ atk, hit, dmgNormal, dmgCrit, rules }) => [`${atk} ${hit}+ ${dmgNormal}/${dmgCrit}`, ...rules]);

describe("equipo que cambia la ficha", () => {
  test("los datos apuntan a equipo y agentes que existen", () => {
    for (const [id, { except = [] }] of Object.entries(GEAR_CHANGES)) {
      const [factionId] = Object.entries(FACTION_LOADOUTS).find(([, { equipment }]) => equipment.some((item) => item.id === id)) ?? [];
      assert.ok(factionId, id);
      for (const templateId of except) sheet(factionId, templateId);
    }
  });

  test("da el arma cuerpo a cuerpo a quien le toca", () => {
    const cases = [
      ["death-korps", "death-korps-medic", "dk-hand-axes", "Hacha de mano", ["3 4+ 3/4"]],
      ["kommandos", "kommandos-comms-boy", "km-choppas", "Choppa", ["3 3+ 4/5"]],
      ["legionaries", "legionaries-gunner", "lg-malefic-blades", "Hoja maléfica", ["5 3+ 3/4"]],
      ["phobos-strike-team", "incursor-marksman", "ps-combat-blades", "Cuchilla de combate", ["5 3+ 3/4"]],
      ["hearthkyn-salvagers", "hearthkyn-theyn", "hs-plasma-knives", "Cuchillo de plasma", ["3 4+ 3/5", "Letal 5+"]],
      ["kasrkin", "soldado-kasrkin", "ks-combat-daggers", "Daga de combate", ["3 4+ 3/4"]],
      ["wyrmblade", "wyrmblade-neofito-artillero", "wy-cult-knives", "Cuchillo del culto", ["3 4+ 3/4"]],
      ["brood-brothers", "bb-gunner", "bb-cult-knives", "Cuchillo del culto", ["3 4+ 3/4"]],
      ["hernkyn-yaegirs", "yaegir-gunner", "hy-plasma-knives", "Cuchillo de plasma", ["3 4+ 3/5", "Letal 5+"]],
      ["inquisitorial-agents", "inquisitorial-pistolier", "ia-combat-daggers", "Daga de combate", ["3 4+ 3/4"]],
      ["scout-squad", "sniper", "sc-combat-blades", "Hoja de combate", ["3 3+ 4/5"]],
      ["tempestus-aquilons", "grenadier", "ta-tempestus-daggers", "Daga Tempestus", ["3 4+ 3/4"]],
    ] as const;
    for (const [factionId, id, item, name, expected] of cases) {
      const template = sheet(factionId, id);
      assert.deepEqual(stats(withGear(template, [item], NONE), name), [expected], item);
      assert.equal(withGear(template, [], NONE), template);
    }
  });

  test("no llega a quien la regla excluye", () => {
    for (const [factionId, id, item] of [
      ["brood-brothers", "bb-magus", "bb-cult-knives"],
      ["tempestus-aquilons", "tempestus-aquilons-servo-sentry", "ta-tempestus-daggers"],
      ["nobz-mob", "nobz-mob-gun-grot", "nm-eavy-armour"],
      ["wrecka-krew", "wrecka-krew-garrapato-bomba", "wk-extra-armour"],
    ] as const) {
      const template = sheet(factionId, id);
      assert.equal(withGear(template, [item], NONE), template, item);
    }
  });

  test("quien ya la tiene mejor usa la suya; el cuchillo de plasma propio gana Equilibrado", () => {
    assert.deepEqual(stats(withGear(sheet("scout-squad", "hunter"), ["sc-combat-blades"], NONE), "Hoja de combate"), [["4 3+ 4/5"]]);
    const theyn = withGear(sheet("hernkyn-yaegirs", "yaegir-theyn"), ["hy-plasma-knives"], NONE);
    assert.deepEqual(stats(theyn, "Cuchillo de plasma"), [["4 3+ 3/5", "Letal 5+", "Equilibrado"]]);
    assert.deepEqual(stats(sheet("hernkyn-yaegirs", "yaegir-theyn"), "Cuchillo de plasma"), [["4 3+ 3/5", "Letal 5+"]]);
  });

  test("las de un uso por punto de inflexión desaparecen al gastarlas", () => {
    for (const [factionId, id, item, name] of [
      ["kommandos", "kommandos-comms-boy", "km-harpoon", "Arpón"],
      ["wyrmblade", "wyrmblade-neofito-artillero", "wy-blasting-charges", "Carga de demolición"],
      ["mandrakes", "mandrakes-warrior", "mk-bone-darts", "Dardo de hueso"],
      ["spectre-squad", "trooper", "sp-sniper-overwatch", "Vigilancia de francotirador"],
    ] as const) {
      const template = sheet(factionId, id);
      assert.equal(stats(withGear(template, [item], NONE), name).length, 1, item);
      assert.equal(stats(withGear(template, [item], new Set([item])), name).length, 0, item);
    }
  });

  test("la armadura mejora 1 la Salvación y resta 1 al Movimiento", () => {
    for (const [factionId, id, item] of [
      ["nobz-mob", "nobz-mob-boss-nob", "nm-eavy-armour"],
      ["wrecka-krew", "wrecka-krew-krusha", "wk-extra-armour"],
    ] as const) {
      const before = sheet(factionId, id);
      const after = withGear(before, [item], NONE);
      assert.deepEqual([after.save, after.mov], [before.save - 1, before.mov - 1], item);
    }
  });
});
