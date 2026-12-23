import assert from "node:assert/strict";
import { test } from "node:test";
import { FACTIONS } from "./factions";
import { teamReroll, teamRerollFits, teamRerollText } from "./teamRerolls";

test("todos los equipos tienen escrito su tope", () => {
  const free = FACTIONS.filter((faction) => teamReroll(faction.id, "attack") === "any" && teamReroll(faction.id, "defense") === "any");
  assert.deepEqual(free.map((faction) => faction.id).sort(), ["blooded", "death-korps", "goremongers"]);
});

test("los Vigías de la Muerte solo repiten sin tope contra Xenos", () => {
  assert.equal(teamReroll("deathwatch", "attack", "kommandos"), "any");
  assert.deepEqual(teamReroll("deathwatch", "attack", "plague-marines"), { single: 1, sameResult: 1 });
  assert.deepEqual(teamReroll("deathwatch", "attack", "kasrkin"), { single: 1, sameResult: 1 });
  assert.deepEqual(teamReroll("deathwatch", "defense", "plague-marines"), { single: 1, sameResult: 0 });
  assert.equal(teamReroll("kasrkin", "attack", "plague-marines"), "any");
});

test("los grupos de un mismo resultado y los dados sueltos se suman", () => {
  const limit = { single: 1, sameResult: 1 };
  assert.equal(teamRerollFits(limit, [2, 2, 2, 5]), true);
  assert.equal(teamRerollFits(limit, [2, 2, 5, 5]), false);
  assert.equal(teamRerollFits({ single: 1, sameResult: 0 }, [2, 2]), false);
  assert.equal(teamRerollFits("any", [1, 2, 3, 4]), true);
});

test("el tope se explica con palabras", () => {
  assert.match(teamRerollText({ single: 1, sameResult: 0 }), /como mucho 1 dado\.$/);
  assert.match(teamRerollText({ single: 2, sameResult: 1 }), /los dados de un mismo resultado y 2 dados más\.$/);
});
