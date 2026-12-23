import assert from "node:assert/strict";
import { test } from "node:test";
import { FACTION_MAP } from "./factions";

const OFFICIAL: Record<string, { strategy: string[]; firefight: string[] }> = {
  "angels-of-death": {
    strategy: ["Doctrina de combate", "Indomitus", "Tácticas adaptativas", "Y no conocerán el miedo"],
    firefight: ["Ajustar doctrina", "Asalto de choque", "Fisiología transhumana", "Ira de la venganza"],
  },
  deathwatch: {
    strategy: ["El escudo que mata", "La Larga Vigilia", "Tácticas de misión", "Y no conocerán el miedo"],
    firefight: ["Escáner auspex avanzado", "Fisiología transhumana", "No toleréis al xenos", "Rastreo auspicator"],
  },
  "plague-marines": {
    strategy: ["Contagio", "Muerte pesada", "Nube de moscas", "Nurglings"],
    firefight: ["Maldición de putrefacción", "Muerte venenosa", "Resiliencia enfermiza", "Veneno virulento"],
  },
};

test("Ángeles, Vigías y Marines de Plaga traen sus ocho ardides oficiales", () => {
  for (const [factionId, official] of Object.entries(OFFICIAL)) {
    const { ploys } = FACTION_MAP[factionId];
    for (const kind of ["strategy", "firefight"] as const) {
      const names = ploys.filter((ploy) => ploy.kind === kind).map((ploy) => ploy.name);
      assert.deepEqual(names.sort((a, b) => a.localeCompare(b, "es")), official[kind], `${factionId} ${kind}`);
    }
    assert.equal(new Set(ploys.map((ploy) => ploy.id)).size, 8);
  }
});
