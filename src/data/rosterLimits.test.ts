import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buildOperativeSeedsForFaction } from "../components/entry/operativeSeeds";
import { FACTIONS, getFactionById } from "./factions";
import { defaultSquad, leaderToReplace, squadCapacity, squadCount, squadSelections, whyNotAdd, type Squad } from "./rosterLimits";

const team = (id: string) => {
  const faction = getFactionById(id);
  assert.ok(faction, id);
  return faction;
};

/** Vuelve a formar la escuadra de uno en uno: cada paso debe ser legal. */
const isLegal = (id: string, squad: Squad): boolean => {
  const built: Record<string, number> = {};
  return Object.entries(squad).every(([key, count]) =>
    Array.from({ length: count }).every(() => {
      if (whyNotAdd(team(id), built, key)) return false;
      built[key] = (built[key] ?? 0) + 1;
      return true;
    }),
  );
};

describe("composición de los comandos", () => {
  for (const faction of FACTIONS) {
    test(`${faction.id}: la escuadra de arranque es legal`, () => {
      const squad = defaultSquad(faction);
      assert.ok(squadCount(squad) > 0);
      assert.ok(squadSelections(faction, squad) <= squadCapacity(faction));
      assert.ok(isLegal(faction.id, squad));
      const seeds = buildOperativeSeedsForFaction(faction.id);
      assert.equal(seeds.length, squadCount(squad));
      assert.equal(new Set(seeds.map((seed) => seed.customName)).size, seeds.length, "nombres repetidos");
    });
  }

  test("los totales son los de la lista oficial", () => {
    const totals: Record<string, number> = {
      "angels-of-death": 6, "death-korps": 14, deathwatch: 5, "imperial-navy-breachers": 11, kasrkin: 10,
      kommandos: 10, "tempestus-aquilons": 11, "vespid-stingwings": 11, warpcoven: 5, wyrmblade: 14,
    };
    for (const [id, total] of Object.entries(totals)) assert.equal(team(id).teamSize, total, id);
  });

  test("Ángeles de la Muerte: seis, con un solo líder", () => {
    const faction = team("angels-of-death");
    const squad = defaultSquad(faction);
    assert.equal(squadCount(squad), 6);
    assert.equal(leaderToReplace(faction, squad), "aod-captain");
    assert.equal(whyNotAdd(faction, squad, "aod-assault-sgt"), "leader");
    assert.equal(whyNotAdd(faction, squad, "aod-assault-warrior"), "full");
  });

  test("Marines de Plaga: seis con Granadero y Guerrero, Icono fuera", () => {
    const faction = team("plague-marines");
    const squad = defaultSquad(faction);
    assert.equal(squadCount(squad), 6);
    assert.equal(squad["bombardier"], 1);
    assert.equal(squad["warrior"], 1);
    assert.equal(squad["icon-bearer"] ?? 0, 0);
    assert.equal(whyNotAdd(faction, squad, "icon-bearer"), "full");
  });

  test("los Tzaangor ocupan medio lugar", () => {
    const faction = team("warpcoven");
    const squad = { "warpcoven-hechicero": 1, "warpcoven-tzaangor-guerrero": 8 };
    assert.equal(squadSelections(faction, squad), 5);
    assert.ok(isLegal("warpcoven", squad));
    assert.equal(whyNotAdd(faction, squad, "warpcoven-tzaangor-campeon"), "full");
  });

  test("Blooded: Ogryn y Ejecutor ocupan dos lugares", () => {
    assert.equal(squadSelections(team("blooded"), { "bl-ogryn": 1, "bl-enforcer": 1 }), 4);
  });
});
