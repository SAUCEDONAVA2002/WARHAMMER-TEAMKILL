import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { armedTemplate } from "../lib/armament";
import { baseLabel } from "../lib/baseSize";
import { FACTIONS } from "./factions";

interface AuditRow {
  key: string;
  size: string;
  state: string;
  source: string;
}

function parseCsv(text: string): string[][] {
  return text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(([, quoted, plain]) => quoted?.replaceAll('""', '"') ?? plain ?? ""));
}

const [header, ...lines] = parseCsv(readFileSync(new URL("../../docs/peanas-cotejo.csv", import.meta.url), "utf8"));
const column = (name: string): number => {
  const index = header.indexOf(name);
  assert.ok(index >= 0, `falta la columna ${name}`);
  return index;
};
const [team, id, size, state, source] = ["equipo", "id_app", "peana_real_mm", "estado", "tipo_fuente"].map(column);
const rows: AuditRow[] = lines
  .filter((line) => line[id])
  .map((line) => ({ key: `${line[team]}/${line[id]}`, size: line[size], state: line[state], source: line[source] }));

const roster = new Map(FACTIONS.flatMap(({ id: faction, operatives }) => operatives.map((op) => [`${faction}/${op.id}`, op] as const)));

describe("peanas según docs/peanas-cotejo.csv", () => {
  test("cada agente de la app tiene una fila, y solo una", () => {
    assert.deepEqual(rows.map(({ key }) => key).sort(), [...roster.keys()].sort());
  });

  test("cada agente lleva la medida oficial", () => {
    for (const { key, size: official } of rows) {
      const op = roster.get(key);
      const [main, variant] = official.split(" / ");
      const sides = main.split("x").map(Number);
      assert.deepEqual(op?.baseOval ?? [op?.baseMm], sides, key);
      assert.equal(op?.baseMm, sides[0], key);
      assert.equal(op?.baseNote !== undefined, variant !== undefined, key);
    }
  });

  test("lo que solo viene de la comunidad consta sin confirmar", () => {
    for (const { key, state: mark, source: origin } of rows) {
      assert.equal(mark, origin === "comunidad" ? "SIN CONFIRMAR" : "CORRECTA", key);
    }
  });

  test("el artillero Ranger cambia de peana según el arma elegida", () => {
    const sheet = roster.get("hunter-clade/hunter-ranger-gunner");
    assert.ok(sheet);
    const armed = (weapons: number[]) =>
      baseLabel(
        armedTemplate(
          sheet,
          "hunter-clade",
          { templateId: sheet.id, sortOrder: 0 },
          { factionId: "hunter-clade", picks: { "0": { templateId: sheet.id, weapons } } },
        ),
      );
    assert.equal(armed([4, 5, 6]), "60 × 35 mm, ovalada");
    assert.equal(armed([1, 6]), "25 mm");
  });

  test("el texto distingue redondas, ovaladas y las que dependen del arma", () => {
    assert.equal(baseLabel({ baseMm: 32 }), "32 mm");
    assert.equal(baseLabel({ baseMm: 75, baseOval: [75, 42] }), "75 × 42 mm, ovalada");
    assert.equal(baseLabel({ baseMm: 25, baseNote: "60 × 35 mm con arcabuz" }), "25 mm (60 × 35 mm con arcabuz)");
  });
});
