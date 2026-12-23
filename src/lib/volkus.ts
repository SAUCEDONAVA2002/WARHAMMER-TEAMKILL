import { distanceToPolygon, type Point } from "./boxes";
import type { PieceSpec } from "./mapGenerator";

export type VolkusKind =
  | "strongholdA"
  | "strongholdB"
  | "largeRuinC"
  | "largeRuinD"
  | "smallRuinE"
  | "smallRuinF"
  | "heavyRubbleG"
  | "heavyRubbleH"
  | "lightRubbleI"
  | "lightRubbleJ"
  | "lightRubbleK";

type Rect = readonly [x0: number, y0: number, x1: number, y1: number];

/** Vantage, insignificante y expuesto: no tapa la línea de tiro ni estorba el paso. */
export interface FireStep {
  letter: "L" | "M" | "N";
  rect: Rect;
}

/** Tramo que tapa la vista entre dos alturas, en pulgadas sobre la mesa. `barred`: ventana con barrotes. */
export interface PlanSight {
  rect: Rect;
  base: number;
  top: number;
  barred: boolean;
}

export interface PlanLevel {
  height: number;
  outline: readonly Point[];
  /** Sitios donde cabe una peana de 25 mm: desde ahí se mide lo que se ve. */
  posts: readonly Point[];
}

/** Planta de una pieza en pulgadas, con el origen en una esquina de su huella y sin girar. */
export interface VolkusPlan {
  walls: readonly Rect[];
  doors: readonly Rect[];
  outline: readonly Point[];
  floor: readonly Point[] | null;
  fireSteps?: readonly FireStep[];
  sight: readonly PlanSight[];
  levels: readonly PlanLevel[];
}

const points = (...pairs: ReadonlyArray<readonly [number, number]>): Point[] => pairs.map(([x, y]) => ({ x, y }));

const piece = (
  kind: VolkusKind,
  name: string,
  shape: PieceSpec["shape"],
  weight: PieceSpec["weight"],
  [width, depth]: readonly [number, number],
  vantage: boolean,
  substitute: string,
): PieceSpec => ({ kind, name, plural: name, shape, weight, width, depth, height: null, vantage, substitute });

/**
 * Nombres y letras de la clave oficial de mapas. Las huellas se midieron sobre los mapas oficiales a
 * escala y se redondearon a cuartos de pulgada; la altura no aparece en ellos.
 */
export const VOLKUS_PIECES: Record<VolkusKind, PieceSpec> = {
  strongholdA: piece("strongholdA", "Stronghold A", "room", "heavy", [8, 6], true, "una caja de zapatos sin tapa"),
  strongholdB: piece("strongholdB", "Stronghold B", "room", "heavy", [8, 8], true, "una caja cuadrada sin tapa"),
  largeRuinC: piece("largeRuinC", "Large Ruin C", "corner", "heavy", [6.5, 4.25], true, "dos libros en escuadra y una tapa encima"),
  largeRuinD: piece("largeRuinD", "Large Ruin D", "corner", "heavy", [5.75, 3.75], true, "dos libros en escuadra y una tapa encima"),
  smallRuinE: piece("smallRuinE", "Small Ruin E", "corner", "heavy", [5.5, 2.75], false, "dos libros en escuadra"),
  smallRuinF: piece("smallRuinF", "Small Ruin F", "corner", "heavy", [4.75, 1.5], false, "dos libros chicos en escuadra"),
  heavyRubbleG: piece("heavyRubbleG", "Heavy Rubble G", "block", "heavy", [3, 1], false, "dos cajas de cerillos apiladas"),
  heavyRubbleH: piece("heavyRubbleH", "Heavy Rubble H", "block", "heavy", [2.75, 1], false, "dos cajas de cerillos apiladas"),
  lightRubbleI: piece("lightRubbleI", "Light Rubble I", "block", "light", [3.5, 2], false, "un mazo de cartas acostado"),
  lightRubbleJ: piece("lightRubbleJ", "Light Rubble J", "block", "light", [2.5, 0.75], false, "un marcador grueso"),
  lightRubbleK: piece("lightRubbleK", "Light Rubble K", "block", "light", [2, 0.75], false, "un marcador grueso"),
};

export const isVolkusKind = (kind: string): kind is VolkusKind => kind in VOLKUS_PIECES;

const WALL = 0.25;

const rectangle = (w: number, d: number): Point[] => points([0, 0], [w, 0], [w, d], [0, d]);

const POST_STEP = 1.4;
const HALF_BASE = 0.49;

function level(height: number, outline: readonly Point[]): PlanLevel {
  const xs = outline.map((p) => p.x);
  const ys = outline.map((p) => p.y);
  const posts: Point[] = [];
  for (let x = Math.min(...xs) + POST_STEP / 2; x < Math.max(...xs); x += POST_STEP) {
    for (let y = Math.min(...ys) + POST_STEP / 2; y < Math.max(...ys); y += POST_STEP) {
      const rim = points([x - HALF_BASE, y], [x + HALF_BASE, y], [x, y - HALF_BASE], [x, y + HALF_BASE]);
      if (rim.every((p) => distanceToPolygon(p, outline) === 0)) posts.push({ x, y });
    }
  }
  return { height, outline, posts };
}

const wall = (rect: Rect, top: number, base = 0): PlanSight => ({ rect, base, top, barred: false });
const barred = (rect: Rect, top: number, base = 0): PlanSight => ({ rect, base, top, barred: true });

/** `core` es el tramo del escombro más alto que un operativo; en las puntas se ve por encima. */
const block = (kind: VolkusKind, core: Rect | null = null): VolkusPlan => {
  const { width, depth } = VOLKUS_PIECES[kind];
  return {
    walls: [[0, 0, width, depth]],
    doors: [],
    outline: rectangle(width, depth),
    floor: null,
    sight: core ? [wall(core, 2)] : [],
    levels: [],
  };
};

/**
 * Alturas en pulgadas. Games Workshop no las publica: los pisos y los muros de A a D son medidas de la
 * comunidad (reseña de Tale of Painters); los de E a H se estimaron sobre las fotos oficiales.
 */
const STRONGHOLD_FLOOR = 3;
const TOWER_FLOOR = 6;
const RUIN_FLOOR = 3.5;
const RUIN_TOP = 4.5;
const LOW_WALL = 1.4;
const BROKEN_END = 1;

const FLOOR_A = points([8, 6], [8, 0], [5.5, 0], [5.5, 1.2], [4.6, 2], [4.6, 3.2], [3.6, 4.2], [3, 4.2], [2.5, 4.7], [2.5, 6]);
const FLOOR_B = points([0, 8], [0, 4.2], [1.9, 4.2], [4, 5.3], [4.8, 5.3], [6, 4.2], [8, 4.2], [8, 8]);
const FLOOR_C = points([WALL, WALL], [6, WALL], [5.7, 1.3], [6, 2.2], [5.8, 3.9], [4.6, 4.05], [3.2, 3.4], [2, 3.7], [WALL, 3.5]);
const FLOOR_D = points([WALL, 3.5], [WALL, 0.3], [2.2, 0.5], [3.4, 0.3], [3.7, 1.7], [4.1, 2.1], [4.4, 2.9], [5, 2.7], [5.6, 3.5]);

/**
 * El primer punto del contorno es siempre el ángulo de la L. Sitio y tamaño de los escalones de tiro
 * están medidos sobre el mapa oficial (Volkus Compound); Games Workshop no publica sus medidas.
 *
 * `sight` lleva las puertas cerradas y, de base 3" en adelante, los parapetos altos. No lleva los parapetos
 * rotos, que nunca se interponen, y toma como ventana entera el tramo de parapeto que tiene barrotes.
 */
const PLANS: Record<VolkusKind, VolkusPlan> = {
  strongholdA: {
    walls: [
      [0, 0, 8, WALL],
      [0, 6 - WALL, 8, 6],
      [0, WALL, WALL, 6 - WALL],
      [8 - WALL, WALL, 8, 3.9],
      [8 - WALL, 5.7, 8, 6 - WALL],
    ],
    doors: [[8 - WALL, 3.9, 8, 5.7]],
    outline: rectangle(8, 6),
    floor: FLOOR_A,
    fireSteps: [{ letter: "M", rect: [0.35, 3.15, 1.85, 5.65] }],
    sight: [
      wall([8 - WALL, 0, 8, 6], STRONGHOLD_FLOOR),
      wall([0, 6 - WALL, 8, 6], STRONGHOLD_FLOOR),
      wall([0, 0, 8, WALL], LOW_WALL),
      wall([0, WALL, WALL, 6 - WALL], LOW_WALL),
      barred([8 - WALL, 0, 8, 6], 6, STRONGHOLD_FLOOR),
      barred([4, 6 - WALL, 8, 6], 6, STRONGHOLD_FLOOR),
    ],
    levels: [level(STRONGHOLD_FLOOR, FLOOR_A)],
  },
  strongholdB: {
    walls: [
      [0, 0, 8, WALL],
      [0, WALL, WALL, 8 - WALL],
      [8 - WALL, WALL, 8, 8 - WALL],
      [0, 8 - WALL, 3.75, 8],
      [5.65, 8 - WALL, 8, 8],
    ],
    doors: [[3.75, 8 - WALL, 5.65, 8]],
    outline: rectangle(8, 8),
    floor: FLOOR_B,
    fireSteps: [
      { letter: "L", rect: [0.35, 0.35, 2.35, 3.85] },
      { letter: "N", rect: [6.5, 0.35, 7.75, 2.85] },
    ],
    sight: [
      wall([0, 8 - WALL, 8, 8], STRONGHOLD_FLOOR),
      wall([8 - WALL, 5.75, 8, 8], STRONGHOLD_FLOOR),
      wall([0, 5.75, WALL, 8], TOWER_FLOOR),
      wall([0, 0, 8, WALL], LOW_WALL),
      wall([0, WALL, WALL, 5.75], LOW_WALL),
      wall([8 - WALL, WALL, 8, 5.75], LOW_WALL),
      barred([0, 8 - WALL, 5.9, 8], 4.5, STRONGHOLD_FLOOR),
      barred([5.9, 8 - WALL, 8, 8], TOWER_FLOOR, STRONGHOLD_FLOOR),
      barred([8 - WALL, 5.75, 8, 8], TOWER_FLOOR, STRONGHOLD_FLOOR),
    ],
    levels: [
      level(STRONGHOLD_FLOOR, FLOOR_B),
      level(TOWER_FLOOR, points([5.9, 5.7], [8, 5.7], [8, 8], [5.9, 8])),
    ],
  },
  largeRuinC: {
    walls: [
      [0, 0, 6.5, WALL],
      [0, WALL, WALL, 0.4],
      [0, 2.3, WALL, 4.25],
    ],
    doors: [[0, 0.4, WALL, 2.3]],
    outline: points([0, 0], [6.5, 0], [6.5, WALL], [WALL, WALL], [WALL, 4.25], [0, 4.25]),
    floor: FLOOR_C,
    sight: [
      wall([0, 0, 0.95, WALL], RUIN_TOP),
      barred([0.95, 0, 1.9, WALL], RUIN_TOP),
      wall([1.9, 0, 6.5, WALL], RUIN_TOP),
      wall([0, 0, WALL, 4.25], RUIN_TOP),
    ],
    levels: [level(RUIN_FLOOR, FLOOR_C)],
  },
  largeRuinD: {
    walls: [
      [0, 3.75 - WALL, 0.8, 3.75],
      [2.7, 3.75 - WALL, 5.75, 3.75],
      [0, 0, WALL, 3.75 - WALL],
    ],
    doors: [[0.8, 3.75 - WALL, 2.7, 3.75]],
    outline: points([0, 3.75], [0, 0], [WALL, 0], [WALL, 3.75 - WALL], [5.75, 3.75 - WALL], [5.75, 3.75]),
    floor: FLOOR_D,
    sight: [
      wall([0, 3.75 - WALL, 5.75, 3.75], RUIN_TOP),
      wall([0, 0, WALL, 1.85], RUIN_TOP),
      barred([0, 1.85, WALL, 2.75], RUIN_TOP),
      wall([0, 2.75, WALL, 3.75], RUIN_TOP),
    ],
    levels: [level(RUIN_FLOOR, FLOOR_D)],
  },
  smallRuinE: {
    walls: [
      [0, 0, 5.5, WALL],
      [0, WALL, WALL, 2.75],
    ],
    doors: [],
    outline: points([0, 0], [5.5, 0], [5.5, WALL], [WALL, WALL], [WALL, 2.75], [0, 2.75]),
    floor: null,
    sight: [
      wall([0, 0, 0.75, WALL], 3),
      wall([0.75, 0, 1.55, WALL], BROKEN_END),
      wall([1.55, 0, 3.2, WALL], 2.5),
      wall([3.2, 0, 5.5, WALL], BROKEN_END),
      wall([0, 0, WALL, 0.5], 3),
      wall([0, 0.5, WALL, 2.75], BROKEN_END),
    ],
    levels: [],
  },
  smallRuinF: {
    walls: [
      [0, 1.5 - WALL, 4.75, 1.5],
      [0, 0, WALL, 1.5 - WALL],
    ],
    doors: [],
    outline: points([0, 1.5], [0, 0], [WALL, 0], [WALL, 1.5 - WALL], [4.75, 1.5 - WALL], [4.75, 1.5]),
    floor: null,
    sight: [
      wall([0, 1.5 - WALL, 0.75, 1.5], 3),
      wall([0.75, 1.5 - WALL, 1.9, 1.5], BROKEN_END),
      wall([1.9, 1.5 - WALL, 3.4, 1.5], 1.8),
      wall([3.4, 1.5 - WALL, 4.75, 1.5], BROKEN_END),
      wall([0, 0.6, WALL, 1.5], 3),
      wall([0, 0, WALL, 0.6], BROKEN_END),
    ],
    levels: [],
  },
  heavyRubbleG: block("heavyRubbleG", [0.4, 0, 2.6, 1]),
  heavyRubbleH: block("heavyRubbleH", [0.5, 0, 2.25, 1]),
  lightRubbleI: block("lightRubbleI"),
  lightRubbleJ: block("lightRubbleJ"),
  lightRubbleK: block("lightRubbleK"),
};

export const volkusPlan = (kind: VolkusKind): VolkusPlan => PLANS[kind];
