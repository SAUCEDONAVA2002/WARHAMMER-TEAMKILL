import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buildOperativeSeedsForFaction } from "../components/entry/operativeSeeds";
import { FACTIONS, getFactionById } from "./factions";
import { defaultSquad, leaderToReplace, missingRequired, squadCapacity, squadCount, squadSelections, whyNotAdd, type Squad } from "./rosterLimits";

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
      "legion-of-the-damned": 8, murderwing: 6, "nobz-mob": 8,
    };
    for (const [id, total] of Object.entries(totals)) assert.equal(team(id).teamSize, total, id);
  });

  test("Death Korps: nueve de la lista y el resto, Soldados", () => {
    const faction = team("death-korps");
    const squad = defaultSquad(faction);
    assert.equal(squadCount(squad), 14);
    assert.equal(squad["death-korps-trooper"], 4);
    assert.equal(whyNotAdd(faction, { ...squad, "death-korps-trooper": 3 }, "death-korps-zealot"), "shared");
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

  test("el Warpcoven reserva lugar para al menos un Hechicero y lleva cada uno una sola vez", () => {
    const faction = team("warpcoven");
    assert.deepEqual(defaultSquad(faction)["warpcoven-hechicero"], 1);
    assert.deepEqual(defaultSquad(faction)["warpcoven-hechicero-tempyrion"] ?? 0, 0);
    const withoutSorcerer = { "warpcoven-rubrica-guerrero": 4 };
    assert.equal(missingRequired(faction, withoutSorcerer).length, 3);
    assert.equal(whyNotAdd(faction, withoutSorcerer, "warpcoven-rubrica-guerrero"), "reserved");
    assert.equal(whyNotAdd(faction, withoutSorcerer, "warpcoven-hechicero-fuego"), null);
    const three = { "warpcoven-hechicero": 1, "warpcoven-hechicero-tempyrion": 1, "warpcoven-hechicero-fuego": 1 };
    assert.ok(isLegal("warpcoven", three));
    assert.deepEqual(missingRequired(faction, three), []);
    assert.equal(whyNotAdd(faction, three, "warpcoven-hechicero-fuego"), "max");
  });

  test("los 28 equipos clasificados llenan su comando con la escuadra de arranque", () => {
    const classified = [
      "angels-of-death", "battleclade", "blades-of-khaine", "brood-brothers", "canoptek-circle", "celestian-insidiants",
      "chaos-cult", "deathwatch", "exodite-dragon-masters", "goremongers", "hernkyn-yaegirs", "inquisitorial-agents",
      "legion-of-the-damned", "mandrakes", "murderwing", "nemesis-claw", "nobz-mob", "plague-marines", "ratlings", "raveners",
      "sanctifiers", "scout-squad", "spectre-squad", "tempestus-aquilons", "vespid-stingwings", "wolf-scouts", "wrecka-krew",
      "xv26-stealth-battlesuits",
    ];
    assert.equal(classified.length, 28);
    for (const id of classified) assert.equal(squadSelections(team(id), defaultSquad(team(id))), team(id).teamSize, id);
  });

  test("las fichas obligatorias guardan su lugar", () => {
    const faction = team("tempestus-aquilons");
    const { "tempestus-aquilons-servo-sentry": sentry, ...rest } = defaultSquad(faction);
    assert.equal(sentry, 1);
    assert.equal(whyNotAdd(faction, rest, "tempestus-aquilons-trooper"), "reserved");
    assert.equal(whyNotAdd(faction, rest, "tempestus-aquilons-servo-sentry"), null);
  });

  test("Culto del Caos: Mutantes y Tormentos no se eligen", () => {
    const faction = team("chaos-cult");
    assert.equal(whyNotAdd(faction, {}, "chaos-cult-mutant"), "inPlayOnly");
    assert.equal(defaultSquad(faction)["chaos-cult-torment"], undefined);
  });

  test("Hermanos de Progenie: Patriarca y familiares comparten tres selecciones", () => {
    const faction = team("brood-brothers");
    assert.equal(whyNotAdd(faction, { "bb-patriarch": 1 }, "brood-brothers-psychic-familiar"), "shared");
    assert.ok(isLegal("brood-brothers", { "bb-magus": 1, "brood-brothers-psychic-familiar": 2 }));
  });

  test("Vigías de la Muerte: un solo Gravis", () => {
    assert.equal(whyNotAdd(team("deathwatch"), { bombardero: 1 }, "deathwatch-breacher"), "shared");
  });

  test("Blooded: Ogryn y Ejecutor ocupan dos lugares", () => {
    assert.equal(squadSelections(team("blooded"), { "bl-ogryn": 1, "bl-enforcer": 1 }), 4);
  });
});
