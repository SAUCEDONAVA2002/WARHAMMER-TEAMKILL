import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { FACTIONS } from "../data/factions";
import { hasMiniature, miniatureKey } from "./miniatureKey";
import { getMiniatureKit, modelUrl, PAINT_SLOTS } from "./miniatureKit";

interface GltfNode {
  name: string;
  mesh?: number;
}
interface ModelInfo {
  bytes: number;
  nodes: Set<string>;
  triangles: Map<string, number>;
}

const PUBLIC_DIR = new URL("../../public", import.meta.url);
const MAX_BODY_BYTES = 350 * 1024;
const MAX_TRIANGLES = 25_000;
const models = new Map<string, ModelInfo>();

function readModel(file: string): ModelInfo {
  const known = models.get(file);
  if (known) return known;
  const path = new URL(`${PUBLIC_DIR.href}${modelUrl(file)}`);
  assert.ok(existsSync(path), `no existe ${modelUrl(file)}`);
  const data = readFileSync(path);
  const json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString("utf8")) as {
    nodes: GltfNode[];
    meshes: { primitives: { indices: number }[] }[];
    accessors: { count: number }[];
  };
  const triangles = new Map<string, number>();
  for (const node of json.nodes) {
    if (node.mesh === undefined) continue;
    const [primitive] = json.meshes[node.mesh].primitives;
    triangles.set(node.name, json.accessors[primitive.indices].count / 3);
  }
  const info = { bytes: data.length, nodes: new Set(json.nodes.map((n) => n.name)), triangles };
  models.set(file, info);
  return info;
}

const roster = FACTIONS.flatMap((faction) =>
  faction.operatives.map((operative) => ({ faction, operative, label: `${faction.id}/${operative.name}` })),
).filter(({ operative }) => hasMiniature(operative));

describe("kit de miniaturas", () => {
  test("quien tiene foto tiene miniatura de su comando", () => {
    assert.equal(FACTIONS.length, 50);
    assert.equal(roster.length, 323);
    assert.ok(FACTIONS.every(({ operatives }) => operatives.every((op) => !op.portraitUrl || op.portraitUrl.includes("/op-of-") || hasMiniature(op))));
    assert.ok(FACTIONS.every(({ operatives }) => operatives.every((op) => op.portraitUrl || ["killa-boss", "hacka-boss", "klobber-boss"].some((id) => op.id === `nobz-mob-${id}`))));
    for (const { faction, operative, label } of roster) {
      assert.equal(miniatureKey(operative)?.command, faction.id, label);
    }
  });

  test("todas las piezas, mallas y anclajes de cada operativo existen", () => {
    for (const { operative, label } of roster) {
      const kit = getMiniatureKit(operative);
      assert.ok(kit.pieces.length > 0, label);
      for (const piece of kit.pieces) {
        const model = readModel(piece.file);
        for (const part of piece.parts ?? []) {
          assert.ok(model.triangles.has(part), `${label}: falta ${part} en ${piece.file}`);
        }
        if (piece.anchor) {
          const parent = kit.pieces[piece.parent ?? 0];
          assert.ok(
            readModel(parent.file).nodes.has(`ancla_${piece.anchor}`),
            `${label}: falta el anclaje ${piece.anchor} en ${parent.file}`,
          );
        }
        if (piece.pivot) {
          assert.ok(model.nodes.has(`ancla_${piece.pivot}`), `${label}: falta el pivote ${piece.pivot}`);
        }
      }
    }
  });

  test("respeta los límites de peso y triángulos", () => {
    for (const { operative, label } of roster) {
      let total = 0;
      for (const piece of getMiniatureKit(operative).pieces) {
        const model = readModel(piece.file);
        if (piece.file.startsWith("cuerpos/")) {
          assert.ok(model.bytes < MAX_BODY_BYTES, `${piece.file} pesa ${model.bytes} bytes`);
        }
        for (const part of piece.parts ?? model.triangles.keys()) total += model.triangles.get(part) ?? 0;
      }
      assert.ok(total < MAX_TRIANGLES, `${label}: ${total} triángulos`);
    }
  });

  test("todas las ranuras de color son hexadecimales", () => {
    for (const { operative, label } of roster) {
      const { colors } = getMiniatureKit(operative);
      for (const slot of PAINT_SLOTS) assert.match(colors[slot], /^#[0-9a-f]{6}$/, `${label}: ${slot}`);
    }
  });

  test("francotiradores, médicos y psíquicos llevan su equipo", () => {
    const uses = (role: RegExp, gear: RegExp) => {
      const matching = roster.filter(({ operative }) => role.test(`${operative.role} ${operative.name}`));
      assert.ok(matching.length > 0);
      for (const { operative, label } of matching) {
        const files = getMiniatureKit(operative).pieces.map((piece) => piece.file);
        assert.ok(files.some((file) => gear.test(file)), `${label}: ${files.join(", ")}`);
      }
    };
    uses(/francotirador(?!a)/i, /francotirador|rifle_largo|kroot|riel|galvanico/);
    uses(/m[eé]dic[oa]|sanitario/i, /mochila_medica/);
    uses(/(?<!de )ps[ií]quic[oa](?! y)/i, /baculo|llama|ravener/);
  });

  test("las fotos añadidas sin figura 3D propia no abren el visor", () => {
    const wings = FACTIONS.find(({ id }) => id === "murderwing");
    assert.ok(wings && wings.operatives.length > 0);
    assert.ok(!wings.operatives.some(hasMiniature));
  });

  test("un operativo sin foto conocida recibe un kit según sus armas", () => {
    const [{ operative }] = roster;
    const kit = getMiniatureKit({ ...operative, portraitUrl: "", role: "Médico", name: "Prueba" });
    for (const piece of kit.pieces) assert.ok(readModel(piece.file).bytes > 0);
    assert.ok(kit.pieces.some((piece) => piece.file === "equipo/mochila_medica"));
  });
});
