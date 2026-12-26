import assert from "node:assert/strict";
import { test } from "node:test";
import { FACTIONS } from "./factions";
import { FACTION_LOADOUTS } from "./loadouts";
import { TEAM_REROLLS, teamReroll, teamRerollFits, teamRerollText } from "./teamRerolls";

test("todos los equipos tienen escrito su tope", () => {
  const free = FACTIONS.filter((faction) => teamReroll(faction.id, "attack") === "any" && teamReroll(faction.id, "defense") === "any");
  assert.deepEqual(free.map((faction) => faction.id).sort(), ["blooded", "death-korps"]);
});

test("los equipos cotejados repiten con cada regla por su nombre, sin tope genérico", () => {
  for (const id of Object.keys(FACTION_LOADOUTS).filter((id) => !(id in TEAM_REROLLS))) {
    assert.equal(teamReroll(id, "attack"), null, id);
    assert.equal(teamReroll(id, "defense"), null, id);
  }
  assert.equal(teamReroll("kasrkin", "attack"), "any");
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
