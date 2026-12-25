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

  test("solo se espera a las facciones con equipo en la app", () => {
    assert.deepEqual(loadoutsFromLogs([], [kasrkin]).revealed, {});
    const logs = [at(loadoutEntry(vigil, vigilPick), 1)];
    assert.deepEqual(loadoutsFromLogs(logs, [vigil, kasrkin]).revealed, { b: vigilPick });
    assert.deepEqual(loadoutsFromLogs(logs, [vigil, { ...angels, isSpectator: true }]).revealed, { b: vigilPick });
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
