import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { buildOperativeSeedsForFaction } from "../components/entry/operativeSeeds";
import { armamentEntry, armamentFromLogs, armedTemplate, copyKey, optionLabel, squadCopies } from "../lib/armament";
import { getFactionById } from "./factions";
import { defaultSquad, operativeMax } from "./rosterLimits";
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
      const full = Object.fromEntries(
        faction.operatives.map((op) => [op.id, Math.min(operativeMax(faction, op.id), 4)]),
      );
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

  test("una elección que ya no cabe cede ante quien no tiene alternativa", () => {
    const faction = team("void-dancer-troupe");
    const disruptor = weaponOptionsOf("void-dancer-troupe", "player-kiss").findIndex((option) => option.includes(2));
    const copies = squadCopies(faction, { "player-kiss": 1, "player-neuro": 1 }, { [copyKey("player-kiss", 0)]: disruptor });
    const armed = resolveArmament("void-dancer-troupe", copies);
    const kiss = copies.findIndex((copy) => copy.templateId === "player-kiss");
    assert.ok(!weaponOptionsOf("void-dancer-troupe", "player-kiss")[armed[kiss] ?? 0]?.includes(2));
    assert.equal(canChoose("void-dancer-troupe", copies, kiss, 0), true);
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

  test("sin nada que elegir no se guarda registro", () => {
    assert.equal(armamentEntry("p1", "plague-marines", buildOperativeSeedsForFaction("plague-marines")), null);
  });
});
