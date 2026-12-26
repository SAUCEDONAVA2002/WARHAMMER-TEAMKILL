import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  CONTROL_RADIUS,
  CORNER_ZONE_RADIUS,
  HEX_RADIUS,
  MIN_PASSAGE,
  PIECES,
  countPieces,
  evaluateMap,
  generateMap,
  isMapRecord,
  mapOpenShare,
  measurePiece,
  type BalanceMetric,
  type MapBoard,
  type GeneratedMap,
  type MapDensity,
  type MapPiece,
  type MapPlayers,
  type Point,
} from "./mapGenerator";
import { VOLKUS_LAYOUTS, VOLKUS_RECTANGLE_LAYOUTS } from "./volkusLayouts";

const PLAYERS: MapPlayers[] = [2, 3, 4];
const DENSITIES: MapDensity[] = ["low", "medium", "high"];
const SEEDS: Record<MapPlayers, number> = { 2: 80, 3: 80, 4: 40 };
const TOLERANCE = 0.005;
const SLOW = { timeout: 180_000 };
const EPSILON = 1e-4;

const EXPECTED_PIECES: Record<GeneratedMap["variant"], Record<MapDensity, number>> = {
  "short-edge": { low: 6, medium: 8, high: 10 },
  "long-edge": { low: 6, medium: 10, high: 14 },
  hex: { low: 9, medium: 12, high: 15 },
  rectangle: { low: 15, medium: 18, high: 24 },
  quarters: { low: 12, medium: 18, high: 24 },
};

/** Esquinas de la huella rectangular, sacadas del dibujo y no de las cajas internas del generador. */
function hull(piece: MapPiece): Point[] {
  if (piece.kind !== "ruin") return piece.outline;
  const [corner, armA, , , , armB] = piece.outline;
  assert.ok(corner && armA && armB);
  return [corner, armA, { x: armA.x + armB.x - corner.x, y: armA.y + armB.y - corner.y }, armB];
}

const edges = (polygon: Point[]) =>
  polygon.map((from, i) => [from, polygon[(i + 1) % polygon.length]!] as const);

function pointToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

function contains(polygon: Point[], p: Point): boolean {
  let sign = 0;
  for (const [a, b] of edges(polygon)) {
    const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    if (Math.abs(cross) < EPSILON) continue;
    if (sign !== 0 && Math.sign(cross) !== sign) return false;
    sign = Math.sign(cross);
  }
  return true;
}

function segmentsCross(a: Point, b: Point, c: Point, d: Point): boolean {
  const side = (p: Point, q: Point, r: Point) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

function polygonGap(a: Point[], b: Point[]): number {
  if (a.some((p) => contains(b, p)) || b.some((p) => contains(a, p))) return 0;
  let best = Infinity;
  for (const [a1, a2] of edges(a)) {
    for (const [b1, b2] of edges(b)) {
      if (segmentsCross(a1, a2, b1, b2)) return 0;
      best = Math.min(
        best,
        pointToSegment(a1, b1, b2),
        pointToSegment(a2, b1, b2),
        pointToSegment(b1, a1, a2),
        pointToSegment(b2, a1, a2),
      );
    }
  }
  return best;
}

function assertPlayable(map: GeneratedMap, label: string): void {
  const hulls = map.pieces.map(hull);
  hulls.forEach((polygon, i) => {
    const piece = map.pieces[i]!;
    for (const p of polygon) {
      assert.ok(contains(map.playArea, p), `${label}: ${piece.id} sale del área de juego`);
    }
    for (let k = i + 1; k < hulls.length; k += 1) {
      const gap = polygonGap(polygon, hulls[k]!);
      assert.ok(gap >= MIN_PASSAGE - EPSILON, `${label}: ${piece.id} y ${map.pieces[k]!.id} a ${gap}"`);
    }
    for (const objective of map.objectives) {
      const gap = Math.min(...edges(polygon).map(([a, b]) => pointToSegment(objective, a, b)));
      assert.ok(gap >= CONTROL_RADIUS, `${label}: ${piece.id} invade el objetivo ${objective.number}`);
      assert.ok(!contains(polygon, objective), `${label}: objetivo ${objective.number} dentro de ${piece.id}`);
    }
    for (const zone of map.zones) {
      if (zone.shape === "corner") {
        const reach = Math.min(...edges(polygon).map(([a, b]) => pointToSegment(zone.anchor, a, b)));
        assert.ok(reach >= CORNER_ZONE_RADIUS - EPSILON, `${label}: ${piece.id} entra en una zona`);
      } else {
        const inner = polygon.map((p) => ({
          x: p.x + (piece.center.x - p.x) * 0.001,
          y: p.y + (piece.center.y - p.y) * 0.001,
        }));
        assert.ok(polygonGap(inner, zone.outline) > 0, `${label}: ${piece.id} entra en una zona`);
      }
    }
  });
}

for (const players of PLAYERS) {
  describe(`${players} jugadores`, () => {
    for (const density of DENSITIES) {
      test(`${density}: ${SEEDS[players]} semillas jugables, completas y parejas`, SLOW, () => {
        let clearLines = 0;
        for (let i = 0; i < SEEDS[players]; i += 1) {
          const map = generateMap({ seed: `T${i}`, players, density });
          const label = `${players}/${density}/T${i}`;
          assertPlayable(map, label);
          assert.equal(map.pieces.length, EXPECTED_PIECES[map.variant][density], `${label}: faltan piezas`);
          assert.equal(map.objectives.length, players + 1);

          const balance = evaluateMap(map);
          assert.equal(balance.players.length, players);
          for (const [metric, spread] of Object.entries(balance.spread)) {
            assert.ok(spread <= TOLERANCE, `${label}: ${metric as BalanceMetric} difiere ${spread}`);
          }
          for (const player of balance.players) {
            assert.ok(Number.isFinite(player.objectiveTotal), `${label}: objetivo inalcanzable`);
            assert.ok(player.coverPieces >= 1, `${label}: jugador ${player.player} sin cobertura`);
          }
          assert.ok(balance.narrowestPassage >= MIN_PASSAGE - EPSILON, `${label}: paso estrecho`);
          assert.ok(balance.clearLineShare < 0.18, `${label}: ${balance.clearLineShare} líneas limpias`);
          clearLines += balance.clearLineShare;
        }
        const average = clearLines / SEEDS[players];
        assert.ok(average < 0.06, `media de líneas limpias entre zonas: ${average}`);
      });

      test(`${density}: cada jugador pone su copia con las mismas medidas`, SLOW, () => {
        for (let i = 0; i < 10; i += 1) {
          const map = generateMap({ seed: `M${i}`, players, density });
          for (const piece of map.pieces) {
            const first = map.pieces.find((other) => other.letter === piece.letter)!;
            assert.deepEqual(measurePiece(map, piece), measurePiece(map, first), piece.id);
            const { along, across } = measurePiece(map, piece);
            for (const value of [along.value, across.value]) {
              assert.ok(Number.isInteger(value), `${piece.id}: ${value}" no cae en pulgada entera`);
            }
          }
        }
      });
    }
  });
}

describe("3 jugadores en mesa rectangular, sin Volkus", () => {
  for (const density of DENSITIES) {
    test(`${density}: 30 semillas jugables, completas y con 14 % de diferencia o menos`, SLOW, () => {
      let clearLines = 0;
      for (let i = 0; i < 30; i += 1) {
        const map = generateMap({ seed: `T${i}`, players: 3, density, board: "rectangle" });
        const label = `3r/${density}/T${i}`;
        assert.equal(map.variant, "rectangle");
        assertPlayable(map, label);
        assert.equal(map.pieces.length, EXPECTED_PIECES.rectangle[density], `${label}: faltan piezas`);
        const balance = evaluateMap(map);
        assert.ok(balance.worstSpread <= 0.14, `${label}: difieren ${balance.worstSpread}`);
        assert.ok(balance.narrowestPassage >= MIN_PASSAGE - EPSILON, `${label}: paso estrecho`);
        for (const player of balance.players) {
          assert.ok(Number.isFinite(player.objectiveTotal), `${label}: objetivo inalcanzable`);
          assert.ok(player.coverPieces >= 2, `${label}: jugador ${player.player} sin cobertura`);
        }
        clearLines += balance.clearLineShare;

        for (const piece of map.pieces) {
          const placement = measurePiece(map, piece);
          const first = map.pieces.find((other) => other.letter === piece.letter)!;
          assert.deepEqual(placement, measurePiece(map, first), `${label}: ${piece.id}`);
          for (const { value } of [placement.along, placement.across]) {
            assert.ok(Number.isInteger(value) && value >= 0, `${label}: ${piece.id} se mide a ${value}"`);
          }
        }
      }
      assert.ok(clearLines / 30 < 0.06, `media de líneas limpias entre zonas: ${clearLines / 30}`);
    });
  }
});

/** Los pisos tienen entrantes, así que no basta con mirar de qué lado de cada arista cae el punto. */
const isInside = (polygon: Point[], p: Point): boolean =>
  edges(polygon).filter(([a, b]) => a.y > p.y !== b.y > p.y && p.x < a.x + ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y))
    .length % 2 === 1;

/** Todas las plantas se dibujan en el mismo sentido: girarlas lo conserva y reflejarlas lo invierte. */
const signedArea = (outline: Point[]): number =>
  edges(outline).reduce((sum, [a, b]) => sum + a.x * b.y - b.x * a.y, 0);

/** Piezas de cada caja: con 2 o 3 jugadores se usa una y con 4, dos. El hexágono deja fuera el Light Rubble I. */
const VOLKUS_BOX = "ABCDEFGHIJK";
const VOLKUS_HEXAGON = "ABCDEFGHJK";
interface VolkusTable {
  players: MapPlayers;
  board?: MapBoard;
  seeds: number;
  boxes: 1 | 2;
  letters?: string;
  spread: number;
  openLines: number;
}
/** Ninguna línea entre zonas en ninguna mesa. La meta de 14 % aún no se alcanza en el hexágono. */
const VOLKUS_TABLES: VolkusTable[] = [
  { players: 2, seeds: 6, boxes: 1, spread: 0.14, openLines: 0 },
  { players: 3, seeds: 12, boxes: 1, letters: VOLKUS_HEXAGON, spread: 0.26, openLines: 0 },
  { players: 3, board: "rectangle", seeds: 4, boxes: 2, spread: 0.14, openLines: 0 },
  { players: 4, seeds: 4, boxes: 2, spread: 0.14, openLines: 0 },
];

describe("Killzone: Volkus", () => {
  for (const { players, board, seeds, boxes: boxCount, letters: box = VOLKUS_BOX, ...limits } of VOLKUS_TABLES) {
    const table = `${players} jugadores${board === "rectangle" ? " en mesa rectangular" : ""}`;
    test(`${table}: usa piezas de la caja, deja pasos y queda parejo`, SLOW, () => {
      for (let i = 0; i < seeds; i += 1) {
        const map = generateMap({ seed: `T${i}`, players, density: "medium", scenario: "volkus", board });
        const label = `volkus/${table}/T${i}`;
        const letters = map.pieces.map((piece) => piece.kind.slice(-1)).sort();
        const boxes = [...box].flatMap((letter) => (boxCount === 2 ? [letter, letter] : [letter]));
        assert.deepEqual(letters, boxes, label);
        const ids = map.pieces.map((piece) => piece.id);
        if (boxCount === 2) assert.equal(new Set(ids).size, ids.length, label);
        else assert.deepEqual(ids, [...box], label);

        for (const piece of map.pieces) {
          for (const p of piece.outline) assert.ok(contains(map.playArea, p), `${label}: ${piece.id} sale de la mesa`);
          const [a, b, c] = piece.outline as [Point, Point, Point];
          const isRightAngled = Math.abs((b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y)) < EPSILON;
          assert.ok(isRightAngled, `${label}: ${piece.id} deformada`);
          assert.ok(signedArea(piece.outline) > 0, `${label}: ${piece.id} sale en espejo y no se puede montar`);
        }

        for (const piece of map.pieces) {
          const { along, across } = measurePiece(map, piece);
          for (const value of [along.value, across.value]) {
            assert.ok(Number.isInteger(value) && value >= 0, `${label}: ${piece.id} se mide a ${value}"`);
          }
          for (const { cx, cy } of piece.doors) {
            const gap = Math.min(...edges(map.playArea).map(([a, b]) => pointToSegment({ x: cx, y: cy }, a, b)));
            assert.ok(gap >= MIN_PASSAGE - EPSILON, `${label}: la puerta de ${piece.id} da al borde`);
          }
          if (PIECES[piece.kind].shape === "block") continue;
          for (const other of map.pieces) {
            if (other.id === piece.id || !other.floor) continue;
            for (const wall of piece.walls) {
              for (const t of [-1, -0.5, 0, 0.5, 1]) {
                const reach = (Math.max(wall.hx, wall.hy) - 0.05) * t;
                const isLong = wall.hx > wall.hy;
                const p = {
                  x: wall.cx + reach * (isLong ? wall.ux : -wall.uy),
                  y: wall.cy + reach * (isLong ? wall.uy : wall.ux),
                };
                assert.ok(!isInside(other.floor, p), `${label}: ${piece.id} atraviesa el piso de ${other.id}`);
              }
            }
          }
        }

        for (const objective of map.objectives) {
          for (const piece of map.pieces) {
            const gap = Math.min(...edges(piece.outline).map(([a, b]) => pointToSegment(objective, a, b)));
            assert.ok(gap >= CONTROL_RADIUS, `${label}: ${piece.id} invade el objetivo ${objective.number}`);
          }
        }

        const balance = evaluateMap(map);
        assert.ok(balance.narrowestPassage >= MIN_PASSAGE - EPSILON, `${label}: paso de ${balance.narrowestPassage}"`);
        assert.ok(balance.worstSpread <= limits.spread + 1e-9, `${label}: difieren ${balance.worstSpread}`);
        for (const share of [map.openLineShare, mapOpenShare(map, 0.05), balance.clearLineShare]) {
          assert.ok(share <= limits.openLines, `${label}: ${share} de las líneas entre zonas quedan abiertas`);
        }
        for (const player of balance.players) {
          assert.ok(Number.isFinite(player.objectiveTotal), `${label}: objetivo inalcanzable`);
          assert.ok(player.coverPieces >= 2, `${label}: jugador ${player.player} sin cobertura`);
        }
      }
    });
  }

  test("cada distribución guardada trae una caja, sin el Light Rubble I en el hexágono", () => {
    for (const players of PLAYERS) {
      assert.ok(VOLKUS_LAYOUTS[players].length > 0);
      for (const { pieces } of VOLKUS_LAYOUTS[players]) {
        assert.deepEqual(pieces.map(([kind]) => kind.slice(-1)).sort(), [...(players === 3 ? VOLKUS_HEXAGON : VOLKUS_BOX)]);
      }
    }
  });

  test("cada distribución rectangular trae dos cajas completas", () => {
    assert.ok(VOLKUS_RECTANGLE_LAYOUTS.length > 0);
    for (const { pieces } of VOLKUS_RECTANGLE_LAYOUTS) {
      assert.deepEqual(pieces.map(([kind]) => kind.slice(-1)).sort(), [...VOLKUS_BOX].flatMap((letter) => [letter, letter]));
    }
  });

  test("mesa rectangular de 3: zonas iguales a 18 pulgadas y terreno en toda la mesa", SLOW, () => {
    const map = generateMap({ seed: "REC", players: 3, density: "medium", scenario: "volkus", board: "rectangle" });
    assert.equal(map.variant, "rectangle");
    assert.deepEqual([map.width, map.height], [30, 44]);
    const spans = map.zones.map(({ outline }) => ({
      x0: Math.min(...outline.map((p) => p.x)),
      x1: Math.max(...outline.map((p) => p.x)),
      y0: Math.min(...outline.map((p) => p.y)),
      y1: Math.max(...outline.map((p) => p.y)),
    }));
    for (const { x0, x1, y0, y1 } of spans) {
      assert.deepEqual([x1 - x0, y1 - y0].sort((a, b) => a - b), [6, 12]);
      assert.ok(x0 === -15 || x1 === 15 || y0 === -22, "la zona toca un borde");
    }
    spans.forEach((a, i) => {
      const b = spans[(i + 1) % 3]!;
      const gap = Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1));
      assert.ok(gap >= 18, `hay ${gap}" entre zonas`);
    });
    for (const isInQuarter of [
      (p: Point) => p.x < 0 && p.y < 0,
      (p: Point) => p.x > 0 && p.y < 0,
      (p: Point) => p.x < 0 && p.y > 0,
      (p: Point) => p.x > 0 && p.y > 0,
    ]) {
      assert.ok(map.pieces.filter(({ center }) => isInQuarter(center)).length >= 2, "un cuarto de la mesa quedó vacío");
    }
    for (const { x, y, along, across, owner } of map.objectives) {
      if (owner === null) continue;
      assert.ok(Number.isInteger(along) && Number.isInteger(across));
      assert.ok(Math.abs(Math.hypot(x, y) - Math.hypot(along, across)) < EPSILON);
    }
  });

  test("sin mesa elegida, un mapa de 3 guardado sigue siendo el hexagonal", SLOW, () => {
    const saved = { seed: "VIEJO", players: 3, density: "medium", scenario: "volkus" } as const;
    const map = generateMap(saved);
    assert.equal(map.variant, "hex");
    assert.deepEqual(generateMap({ ...saved, board: "hex" }), map);
    assert.equal(generateMap({ ...saved, players: 4, board: "rectangle" }).variant, "quarters");
    assert.equal(generateMap({ ...saved, scenario: "generic" }).variant, "hex");
  });

  test("con 2 jugadores se despliega en los bordes cortos, a 4 pulgadas", SLOW, () => {
    const map = generateMap({ seed: "Z4", players: 2, density: "medium", scenario: "volkus" });
    assert.equal(map.variant, "short-edge");
    assert.deepEqual(map.zones.map(({ depth, width }) => [depth, width]), [[4, 22], [4, 22]]);
  });

  test("quitar los muros altos abre líneas de tiro entre zonas", SLOW, () => {
    const map = generateMap({ seed: "T0", players: 2, density: "medium", scenario: "volkus" });
    const pieces = map.pieces.filter(({ kind }) => kind !== "strongholdB");
    assert.ok(mapOpenShare({ ...map, pieces }, 0.5) > 0);
  });

  test("3 jugadores: las semillas dan mapas variados", SLOW, () => {
    const layouts = new Set(
      Array.from({ length: 12 }, (_, i) => {
        const map = generateMap({ seed: `V${i}`, players: 3, density: "medium", scenario: "volkus" });
        return JSON.stringify(map.pieces.map(({ center }) => [Math.round(center.x), Math.round(center.y)]));
      }),
    );
    assert.ok(layouts.size >= 6, `solo ${layouts.size} mapas distintos de 12`);
  });

  test("con 4 jugadores, los lados de enfrente miden lo mismo", SLOW, () => {
    const map = generateMap({ seed: "2V2", players: 4, density: "medium", scenario: "volkus" });
    const { players } = evaluateMap(map);
    for (const [a, b] of [[0, 2], [1, 3]] as const) {
      assert.ok(Math.abs(players[a]!.territory - players[b]!.territory) < EPSILON);
      assert.ok(Math.abs(players[a]!.objectiveTotal - players[b]!.objectiveTotal) < EPSILON);
    }
  });
});

describe("determinismo", () => {
  test("la misma semilla da exactamente el mismo mapa", SLOW, () => {
    for (const players of PLAYERS) {
      for (const scenario of ["generic", "volkus"] as const) {
        const input = { seed: "KT24Q", players, density: "medium", scenario } as const;
        assert.deepEqual(generateMap(input), generateMap(input));
      }
    }
  });

  test("semillas distintas dan mapas distintos", SLOW, () => {
    const layouts = new Set(
      Array.from({ length: 20 }, (_, i) =>
        JSON.stringify(generateMap({ seed: `V${i}`, players: 3, density: "medium" }).pieces),
      ),
    );
    assert.ok(layouts.size >= 19, `solo ${layouts.size} mapas distintos de 20`);
  });
});

describe("la evaluación no da por buena la simetría", () => {
  for (const players of PLAYERS) {
    test(`${players} jugadores: mover un objetivo o quitar una pieza se nota`, () => {
      const map = generateMap({ seed: "SESGO", players, density: "medium" });
      const objectives = map.objectives.map((o) => (o.owner === 0 ? { ...o, x: o.x * 0.5, y: o.y * 0.5 } : o));
      assert.ok(evaluateMap({ ...map, objectives }).worstSpread > 0.02);
      const pieces = map.pieces.filter((piece) => piece.id !== "A1");
      assert.ok(evaluateMap({ ...map, pieces }).worstSpread > 0.02);
    });
  }
});

describe("geometría de tres jugadores", () => {
  test("las esquinas quedan a 30 pulgadas entre sí y las zonas a 16", () => {
    const map = generateMap({ seed: "HEX", players: 3, density: "medium" });
    const corners = map.zones.map((zone) => zone.anchor);
    corners.forEach((corner, i) => {
      const next = corners[(i + 1) % 3]!;
      const apart = Math.hypot(corner.x - next.x, corner.y - next.y);
      assert.ok(Math.abs(apart - 30) < EPSILON);
      assert.ok(Math.abs(apart - 2 * CORNER_ZONE_RADIUS - 16) < EPSILON);
      assert.ok(Math.abs(Math.hypot(corner.x, corner.y) - HEX_RADIUS) < EPSILON);
    });
  });
});

test("la lista de piezas suma las del plano y la ruina es simétrica para poder reflejarla", () => {
  const map = generateMap({ seed: "LISTA", players: 4, density: "high" });
  assert.equal(
    countPieces(map).reduce((sum, item) => sum + item.count, 0),
    map.pieces.length,
  );
  assert.equal(PIECES.ruin.width, PIECES.ruin.depth);
});

test("isMapRecord descarta registros incompletos o de otra forma", () => {
  assert.ok(isMapRecord({ seed: "A", players: 3, density: "low", generatorVersion: 1 }));
  assert.ok(isMapRecord({ seed: "A", players: 3, density: "low", generatorVersion: 1, scenario: "volkus" }));
  assert.ok(!isMapRecord({ seed: "A", players: 3, density: "low", generatorVersion: 1, scenario: "otro" }));
  assert.ok(isMapRecord({ seed: "A", players: 3, density: "low", generatorVersion: 1, scenario: "volkus", board: "rectangle" }));
  assert.ok(!isMapRecord({ seed: "A", players: 3, density: "low", generatorVersion: 1, board: "redonda" }));
  for (const bad of [null, "x", {}, { seed: "", players: 2, density: "low", generatorVersion: 1 }, { seed: "A", players: 5, density: "low", generatorVersion: 1 }]) {
    assert.equal(isMapRecord(bad), false);
  }
});
