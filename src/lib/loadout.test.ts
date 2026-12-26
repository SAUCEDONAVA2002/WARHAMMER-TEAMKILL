import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { FACTION_LOADOUTS, MAX_EQUIPMENT, UNIVERSAL_EQUIPMENT } from "../data/loadouts";
import { FACTION_MAP } from "../data/factions";
import type { ActionLogEntry } from "../types/game";
import {
  describeLoadout,
  equipmentFor,
  hideLoadouts,
  isLoadoutComplete,
  loadoutDoneEntry,
  loadoutEntry,
  loadoutsFromLogs,
  type Loadout,
  withUpgrades,
} from "./loadout";

const angels = { id: "a", displayName: "A", factionId: "angels-of-death", isSpectator: false };
const vigil = { id: "b", displayName: "B", factionId: "deathwatch", isSpectator: false };
const kasrkin = { id: "c", displayName: "C", factionId: "kasrkin", isSpectator: false };
const players = [angels, vigil];

const angelsPick: Loadout = {
  choices: { primary: "hardy", secondary: "mobile" },
  equipment: ["aod-auspex", "ue-mines"],
};
const vigilPick: Loadout = { choices: {}, equipment: ["dw-digital-weapons"] };

const at = (entry: { playerId: string; payload: Record<string, unknown> }, second: number): ActionLogEntry => ({
  id: `l${second}`,
  roomId: "r",
  operativeId: null,
  round: 1,
  kind: "action",
  summary: "",
  createdAt: `2026-12-24T10:00:0${second}.000Z`,
  ...entry,
});

describe("selección de equipo", () => {
  test("lo elegido no se ve hasta que confirman todos, tampoco en el registro", () => {
    const logs = [at(loadoutEntry(angels, angelsPick), 1)];
    const waiting = loadoutsFromLogs(logs, players);
    assert.deepEqual(waiting, { confirmed: ["a"], revealed: null });
    assert.doesNotMatch(JSON.stringify(hideLoadouts(logs, waiting)), /hardy|aod-auspex/);

    const all = [...logs, at(loadoutEntry(vigil, vigilPick), 2)];
    const done = loadoutsFromLogs(all, players);
    assert.deepEqual(done.revealed, { a: angelsPick, b: vigilPick });
    assert.deepEqual(hideLoadouts(all, done), all);
  });

  test("vale la primera confirmación de cada jugador", () => {
    const logs = [
      at(loadoutEntry(vigil, { choices: {}, equipment: [] }), 3),
      at(loadoutEntry(vigil, vigilPick), 2),
      at(loadoutEntry(angels, angelsPick), 1),
    ];
    assert.deepEqual(loadoutsFromLogs(logs, players).revealed?.b, vigilPick);
  });

  test("una revancha vuelve a pedir el equipo", () => {
    const logs = [
      at(loadoutEntry(angels, angelsPick), 1),
      at(loadoutEntry(vigil, vigilPick), 2),
      at({ playerId: "a", payload: { skipVs: true } }, 3),
    ];
    assert.deepEqual(loadoutsFromLogs(logs, players), { confirmed: [], revealed: null });
  });

  test("también elige quien no tiene equipo de facción en la app; los espectadores no", () => {
    assert.equal(loadoutsFromLogs([], [kasrkin]).revealed, null);
    const logs = [at(loadoutEntry(vigil, vigilPick), 1)];
    assert.equal(loadoutsFromLogs(logs, [vigil, kasrkin]).revealed, null);
    assert.deepEqual(loadoutsFromLogs(logs, [vigil, { ...angels, isSpectator: true }]).revealed, { b: vigilPick });
    const universal: Loadout = { choices: {}, equipment: ["ue-mines", "aod-auspex"] };
    const both = [...logs, at(loadoutEntry(kasrkin, universal), 2)];
    assert.deepEqual(loadoutsFromLogs(both, [vigil, kasrkin]).revealed?.c, { choices: {}, equipment: ["ue-mines"] });
  });

  test("cada jinete Exodita lleva como mucho dos mejoras y su ficha solo enseña esas", () => {
    const rider = { id: "d", displayName: "D", factionId: "exodite-dragon-masters", isSpectator: false };
    const read = (loadout: Loadout) => loadoutsFromLogs([at(loadoutEntry(rider, loadout), 1)], [rider]).revealed?.d;
    const saved = read({
      choices: {},
      equipment: [],
      upgrades: ["edm-up-moonsong-cull", "edm-up-spectral-nimbus", "edm-up-speartip", "edm-up-earthen-wrath", "nada"],
    });
    assert.deepEqual(saved?.upgrades, ["edm-up-moonsong-cull", "edm-up-spectral-nimbus", "edm-up-earthen-wrath"]);

    const stonesinger = FACTION_MAP["exodite-dragon-masters"].operatives.find((op) => op.id === "stonesinger");
    assert.ok(stonesinger);
    const sheet = withUpgrades(stonesinger, "exodite-dragon-masters", saved ?? null);
    const names = sheet.rules.map((rule) => rule.name);
    assert.ok(names.includes("Canto de renovación") && names.includes("Ira de la tierra"));
    assert.ok(!names.includes("Gracia del viento") && !names.includes("Sembrar las semillas"));
    assert.ok(sheet.weapons.some((weapon) => weapon.name === "Ira de la tierra"));
    const without = withUpgrades(stonesinger, "exodite-dragon-masters", { choices: {}, equipment: [], upgrades: [] });
    assert.ok(!without.weapons.some((weapon) => weapon.name === "Ira de la tierra"));

    const old = read({ choices: {}, equipment: [] });
    assert.equal(old?.upgrades, undefined);
    assert.equal(withUpgrades(stonesinger, "exodite-dragon-masters", old ?? null), stonesinger);
  });

  test("cada mejora tiene su regla en la ficha de su jinete", () => {
    const faction = FACTION_MAP["exodite-dragon-masters"];
    for (const { templateId, options } of FACTION_LOADOUTS[faction.id]?.upgrades ?? []) {
      const rules = faction.operatives.find((op) => op.id === templateId)?.rules.map((rule) => rule.name) ?? [];
      assert.equal(options.length, 5);
      for (const { name } of options) assert.ok(rules.includes(name), `${templateId}: ${name}`);
    }
  });

  test("las granadas necesitan su reparto y solo se guarda el de lo elegido", () => {
    const pick: Loadout = {
      choices: { "ue-explosive-grenades": "frag-krak", "ue-utility-grenades": "nada" },
      equipment: ["ue-explosive-grenades"],
    };
    const read = (loadout: Loadout) => loadoutsFromLogs([at(loadoutEntry(kasrkin, loadout), 1)], [kasrkin]).revealed?.c;
    assert.deepEqual(read(pick), { choices: { "ue-explosive-grenades": "frag-krak" }, equipment: ["ue-explosive-grenades"] });
    assert.equal(isLoadoutComplete("kasrkin", pick), true);
    assert.equal(isLoadoutComplete("kasrkin", { choices: {}, equipment: ["ue-explosive-grenades"] }), false);
    assert.equal(
      describeLoadout("kasrkin", pick).equipment[0]?.option.name,
      "Granadas explosivas (1 frag y 1 krak)",
    );
  });

  test("cerrar la selección o elegir zona la revela y ya no entra nadie, ni aunque se una otro jugador", () => {
    for (const close of [loadoutDoneEntry("a"), { playerId: "a", payload: { dropZones: { a: 0 } } }]) {
      const logs = [at(loadoutEntry(angels, angelsPick), 1), at(close, 2), at(loadoutEntry(vigil, vigilPick), 3)];
      assert.deepEqual(loadoutsFromLogs(logs, players).revealed, { a: angelsPick });
    }
  });

  test("descarta repetidas, desconocidas, de otra facción y lo que pase del máximo", () => {
    const equipment = ["aod-auspex", "aod-auspex", "dw-digital-weapons", "nada", ...UNIVERSAL_EQUIPMENT.map(({ id }) => id)];
    const logs = [at(loadoutEntry(angels, { choices: { primary: "nada", secondary: "mobile" }, equipment }), 1)];
    const read = loadoutsFromLogs(logs, [angels]).revealed?.a;
    assert.ok(read);
    assert.equal(read.equipment.length, MAX_EQUIPMENT);
    assert.equal(new Set(read.equipment).size, MAX_EQUIPMENT);
    assert.ok(read.equipment.every((id) => equipmentFor("angels-of-death").some((option) => option.id === id)));
    assert.deepEqual(read.choices, { secondary: "mobile" });
    assert.equal(isLoadoutComplete("angels-of-death", read), false);
    assert.equal(isLoadoutComplete("angels-of-death", angelsPick), true);
  });

  test("la descripción separa tácticas, equipo de facción y universal", () => {
    const { choices, equipment } = describeLoadout("angels-of-death", angelsPick);
    assert.deepEqual(choices.map(({ title, option }) => [title, option.name]), [
      ["Táctica primaria", "Resistentes"],
      ["Táctica secundaria", "Móviles"],
    ]);
    assert.deepEqual(equipment.map(({ option, isUniversal }) => [option.name, isUniversal]), [
      ["Auspex", false],
      ["Minas", true],
    ]);
  });

  test("cada facción de la lista existe, con 4 piezas e identificadores únicos", () => {
    for (const [factionId, { equipment, choices = [] }] of Object.entries(FACTION_LOADOUTS)) {
      assert.ok(FACTION_MAP[factionId], factionId);
      assert.equal(equipment.length, 4, factionId);
      for (const options of [equipmentFor(factionId), ...choices.map((choice) => choice.options)])
        assert.equal(new Set(options.map(({ id }) => id)).size, options.length, factionId);
    }
  });
});
