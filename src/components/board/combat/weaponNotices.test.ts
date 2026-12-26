import assert from "node:assert/strict";
import { test } from "node:test";
import { FACTIONS } from "../../../data/factions";
import { TOKENS } from "../../../data/tokens";
import { weaponNotices } from "./weaponNotices";

const weapon = (rules: string[]) => ({
  id: "w",
  name: "Arma",
  kind: "ranged" as const,
  atk: 4,
  hit: 3,
  dmgNormal: 3,
  dmgCrit: 4,
  rules,
});

test("avisa de lo que hay que comprobar en la mesa", () => {
  const notices = weaponNotices(weapon(['Alcance 8"', "Pesada (solo Carrera)", "Limitada 1", "Letal 5+"]));
  assert.equal(notices.length, 3);
  assert.match(notices[0] ?? "", /8"/);
  assert.match(notices[1] ?? "", /solo puedes moverte con Carrera/);
  assert.match(notices[2] ?? "", /1 uso /);
});

test("toda regla propia de un equipo sale explicada", () => {
  for (const faction of FACTIONS)
    for (const operative of faction.operatives)
      for (const item of operative.weapons) {
        const own = item.rules.filter((rule) => rule.endsWith("*") && !/^tóxica/i.test(rule) && !TOKENS.some(({ gain }) => gain?.rule?.test(rule)));
        const shown = weaponNotices(item).filter((notice) => notice.endsWith("Se aplica a mano."));
        assert.equal(shown.length, own.length, item.id);
      }
});
