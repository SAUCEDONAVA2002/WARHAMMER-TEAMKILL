import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buildOperativeSeedsForFaction } from "../components/entry/operativeSeeds";
import { armamentEntry, armamentFromLogs, armedTemplate, copyKey, currentTemplates, optionLabel, squadCopies } from "../lib/armament";
import { getFactionById } from "./factions";
import { defaultSquad, operativeMax, whyNotAdd } from "./rosterLimits";
import { canChoose, resolveArmament, WEAPON_OPTIONS, weaponNumber, weaponOptionsOf } from "./weaponOptions";

const team = (id: string) => {
  const faction = getFactionById(id);
  assert.ok(faction, id);
  return faction;
};

const sheet = (factionId: string, templateId: string) => {
  const template = team(factionId).operatives.find((op) => op.id === templateId);
  assert.ok(template, `${factionId}/${templateId}`);
  return template;
};

describe("opciones de armas", () => {
  for (const [factionId, templates] of Object.entries(WEAPON_OPTIONS)) {
    test(`${factionId}: cada opción usa armas de su ficha, todas salen y los textos no se repiten`, () => {
      for (const [templateId, options] of Object.entries(templates)) {
        const template = sheet(factionId, templateId);
        const own = template.weapons.map((weapon) => weaponNumber(weapon.id)).sort((a, b) => a - b);
        const listed = [...new Set(options.flat())].sort((a, b) => a - b);
        assert.ok(options.length > 1, templateId);
        assert.deepEqual(listed, own, templateId);
        const labels = options.map((option) => optionLabel(factionId, template, option));
        assert.equal(new Set(labels).size, labels.length, `${templateId}: ${labels.join(" | ")}`);
      }
    });

    test(`${factionId}: hay reparto legal para la escuadra de arranque y para la de tope`, () => {
      const faction = team(factionId);
      const full: Record<string, number> = {};
      for (const { id } of faction.operatives) {
        const top = Math.min(operativeMax(faction, id), 4);
        while ((full[id] ?? 0) < top && whyNotAdd(faction, full, id) !== "shared") full[id] = (full[id] ?? 0) + 1;
      }
      for (const squad of [defaultSquad(faction), full]) {
        const copies = squadCopies(faction, squad);
        const armed = resolveArmament(factionId, copies);
        const at = armed.findIndex((option) => option !== null);
        if (at >= 0) assert.ok(canChoose(factionId, copies, at, armed[at] ?? 0));
      }
    });
  }

  test("los artilleros Kasrkin no repiten arma y se llaman por ella", () => {
    const names = buildOperativeSeedsForFaction("kasrkin", { "artillero-kasrkin": 4 }).map((seed) => seed.customName);
    assert.deepEqual(names, ["Artillero (Plasma)", "Artillero (Fusión)", "Artillero (Lanzagranadas)", "Artillero (Lanzallamas)"]);
  });

  test("lo que elige el jugador manda y los demás se acomodan", () => {
    const seeds = buildOperativeSeedsForFaction("kasrkin", { "artillero-kasrkin": 2 }, { [copyKey("artillero-kasrkin", 1)]: 0 });
    assert.deepEqual(
      seeds.map((seed) => seed.customName),
      ["Artillero (Fusión)", "Artillero (Plasma)"],
    );
  });

  test("no se puede elegir lo que rompe un tope", () => {
    const faction = team("murderwing");
    const squad = { "murderwing-chaos-lord": 1, "murderwing-chaos-champion": 1, "murderwing-raptor": 1 };
    const plasma = (templateId: string) =>
      weaponOptionsOf("murderwing", templateId).findIndex((option) => option.includes(2));
    const choices = {
      [copyKey("murderwing-chaos-lord", 0)]: plasma("murderwing-chaos-lord"),
      [copyKey("murderwing-chaos-champion", 0)]: plasma("murderwing-chaos-champion"),
    };
    const copies = squadCopies(faction, squad, choices);
    const raptor = copies.findIndex((copy) => copy.templateId === "murderwing-raptor");
    assert.equal(canChoose("murderwing", copies, raptor, plasma("murderwing-raptor")), false);
    assert.equal(canChoose("murderwing", copies, raptor, 0), true);
  });

  test("dos elecciones que rompen un tope: una cede", () => {
    const faction = team("void-dancer-troupe");
    const disruptor = weaponOptionsOf("void-dancer-troupe", "player-kiss").findIndex((option) => option.includes(2));
    const choices = { [copyKey("player-kiss", 0)]: disruptor, [copyKey("player-caress", 0)]: disruptor };
    const copies = squadCopies(faction, { "player-kiss": 1, "player-caress": 1 }, choices);
    const armed = resolveArmament("void-dancer-troupe", copies);
    const withDisruptor = copies.filter(({ templateId }, at) => weaponOptionsOf("void-dancer-troupe", templateId)[armed[at] ?? 0]?.includes(2));
    assert.equal(withDisruptor.length, 1);
  });

  test("los Intérpretes llevan fusión o shuriken con Hoja o Abrazo, sin mover las opciones guardadas", () => {
    const options = weaponOptionsOf("void-dancer-troupe", "player-neuro");
    assert.deepEqual(options.slice(0, 2), [[1, 2], [1, 3]]);
    assert.deepEqual(options.slice(2), [[4, 2], [4, 3], [5, 2], [5, 3]]);
    const template = sheet("void-dancer-troupe", "player-neuro");
    for (const weapons of options) {
      const record = { factionId: "void-dancer-troupe", picks: { "0": { templateId: "player-neuro", weapons: [...weapons] } } };
      const armed = armedTemplate(template, "void-dancer-troupe", { templateId: "player-neuro", sortOrder: 0 }, record);
      assert.deepEqual(armed.weapons.map((weapon) => weaponNumber(weapon.id)).sort(), [...weapons].sort());
    }
  });

  test("solo una pistola de fusión aunque haya varios Intérpretes", () => {
    const faction = team("void-dancer-troupe");
    const fusion = weaponOptionsOf("void-dancer-troupe", "player-neuro").findIndex((option) => option.includes(4));
    const copies = squadCopies(faction, { "player-kiss": 1, "player-neuro": 1 }, { [copyKey("player-neuro", 0)]: fusion });
    const kiss = copies.findIndex((copy) => copy.templateId === "player-kiss");
    const kissFusion = weaponOptionsOf("void-dancer-troupe", "player-kiss").findIndex((option) => option.includes(1));
    assert.equal(canChoose("void-dancer-troupe", copies, kiss, kissFusion), false);
  });

  test("la ficha en partida solo lleva las armas guardadas", () => {
    const seeds = buildOperativeSeedsForFaction("murderwing", { "murderwing-skysear": 1 });
    const entry = armamentEntry("p1", "murderwing", seeds);
    assert.ok(entry?.payload);
    const records = armamentFromLogs([{ playerId: "p1", payload: entry.payload, createdAt: "2026-12-24T10:00:00Z" }]);
    const template = sheet("murderwing", "murderwing-skysear");
    const operative = { templateId: "murderwing-skysear", sortOrder: 0 };
    assert.deepEqual(
      armedTemplate(template, "murderwing", operative, records.p1).weapons.map((weapon) => weaponNumber(weapon.id)),
      [1, 2, 6],
    );
    assert.equal(armedTemplate(template, "murderwing", operative, undefined), template);
    assert.equal(armedTemplate(template, "murderwing", { ...operative, sortOrder: 5 }, records.p1), template);
  });

  test("los hechiceros guardados con la ficha única cargan cada uno con la suya y sus armas", () => {
    const saved = [
      { weapons: [1, 2, 7], templateId: "warpcoven-hechicero" },
      { weapons: [4, 7, 8], templateId: "warpcoven-hechicero-tempyrion" },
      { weapons: [5, 6, 3, 7], templateId: "warpcoven-hechicero-fuego" },
    ];
    const picks = Object.fromEntries(
      saved.map(({ weapons }, sortOrder) => [sortOrder, { templateId: "warpcoven-hechicero", weapons }]),
    );
    const records = armamentFromLogs([
      { playerId: "p1", payload: { weaponPicks: { factionId: "warpcoven", picks } }, createdAt: "2026-12-24T10:00:00Z" },
    ]);
    const stored = saved.map((_, sortOrder) => ({
      id: `op-${sortOrder}`,
      playerId: "p1",
      templateId: "warpcoven-hechicero",
      customName: "Hechicero",
      role: "Líder psíquico",
      currentWounds: 15,
      maxWounds: 15,
      baseApl: 3,
      apSpent: 0,
      order: "conceal" as const,
      activated: false,
      isDead: false,
      portraitUrl: "",
      sortOrder,
    }));
    const loaded = currentTemplates(stored, records);
    for (const [sortOrder, { weapons, templateId }] of saved.entries()) {
      const operative = loaded[sortOrder];
      assert.ok(operative);
      assert.equal(operative.templateId, templateId);
      const armed = armedTemplate(sheet("warpcoven", templateId), "warpcoven", operative, records.p1);
      assert.deepEqual(armed.weapons.map((weapon) => weaponNumber(weapon.id)).sort(), [...weapons].sort());
    }
    assert.deepEqual(currentTemplates(stored, {}), stored);
  });

  test("sin nada que elegir no se guarda registro", () => {
    assert.equal(armamentEntry("p1", "plague-marines", buildOperativeSeedsForFaction("plague-marines")), null);
  });
});
