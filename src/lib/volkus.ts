import type { PieceSpec, Point } from "./mapGenerator";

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

/** Planta de una pieza en pulgadas, con el origen en una esquina de su huella y sin girar. */
export interface VolkusPlan {
  walls: readonly Rect[];
  doors: readonly Rect[];
  outline: readonly Point[];
  floor: readonly Point[] | null;
  fireSteps?: readonly FireStep[];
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

const block = (kind: VolkusKind): VolkusPlan => {
  const { width, depth } = VOLKUS_PIECES[kind];
  return { walls: [[0, 0, width, depth]], doors: [], outline: rectangle(width, depth), floor: null };
};

/**
 * El primer punto del contorno es siempre el ángulo de la L. Sitio y tamaño de los escalones de tiro
 * están medidos sobre el mapa oficial (Volkus Compound); Games Workshop no publica sus medidas.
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
    floor: points([8, 6], [8, 0], [5.5, 0], [5.5, 1.2], [4.6, 2], [4.6, 3.2], [3.6, 4.2], [3, 4.2], [2.5, 4.7], [2.5, 6]),
    fireSteps: [{ letter: "M", rect: [0.35, 3.15, 1.85, 5.65] }],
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
    floor: points([0, 8], [0, 4.2], [1.9, 4.2], [4, 5.3], [4.8, 5.3], [6, 4.2], [8, 4.2], [8, 8]),
    fireSteps: [
      { letter: "L", rect: [0.35, 0.35, 2.35, 3.85] },
      { letter: "N", rect: [6.5, 0.35, 7.75, 2.85] },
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
    floor: points([WALL, WALL], [6, WALL], [5.7, 1.3], [6, 2.2], [5.8, 3.9], [4.6, 4.05], [3.2, 3.4], [2, 3.7], [WALL, 3.5]),
  },
  largeRuinD: {
    walls: [
      [0, 3.75 - WALL, 0.8, 3.75],
      [2.7, 3.75 - WALL, 5.75, 3.75],
      [0, 0, WALL, 3.75 - WALL],
    ],
    doors: [[0.8, 3.75 - WALL, 2.7, 3.75]],
    outline: points([0, 3.75], [0, 0], [WALL, 0], [WALL, 3.75 - WALL], [5.75, 3.75 - WALL], [5.75, 3.75]),
    floor: points([WALL, 3.5], [WALL, 0.3], [2.2, 0.5], [3.4, 0.3], [3.7, 1.7], [4.1, 2.1], [4.4, 2.9], [5, 2.7], [5.6, 3.5]),
  },
  smallRuinE: {
    walls: [
      [0, 0, 5.5, WALL],
      [0, WALL, WALL, 2.75],
    ],
    doors: [],
    outline: points([0, 0], [5.5, 0], [5.5, WALL], [WALL, WALL], [WALL, 2.75], [0, 2.75]),
    floor: null,
  },
  smallRuinF: {
    walls: [
      [0, 1.5 - WALL, 4.75, 1.5],
      [0, 0, WALL, 1.5 - WALL],
    ],
    doors: [],
    outline: points([0, 1.5], [0, 0], [WALL, 0], [WALL, 1.5 - WALL], [4.75, 1.5 - WALL], [4.75, 1.5]),
    floor: null,
  },
  heavyRubbleG: block("heavyRubbleG"),
  heavyRubbleH: block("heavyRubbleH"),
  lightRubbleI: block("lightRubbleI"),
  lightRubbleJ: block("lightRubbleJ"),
  lightRubbleK: block("lightRubbleK"),
};

export const volkusPlan = (kind: VolkusKind): VolkusPlan => PLANS[kind];

/** Cada pareja de la caja se reparte: una pieza para cada lado. De mayor a menor, que es como mejor caben. */
const PAIRS: ReadonlyArray<readonly [VolkusKind, VolkusKind]> = [
  ["strongholdB", "strongholdA"],
  ["largeRuinC", "largeRuinD"],
  ["smallRuinE", "smallRuinF"],
  ["heavyRubbleG", "heavyRubbleH"],
  ["lightRubbleJ", "lightRubbleK"],
];

export interface VolkusSlot {
  kind: VolkusKind;
  /** Jugador en cuyo lado se busca sitio. */
  frame: number;
}

/**
 * Con 2 se usa la caja completa. Con 4, dos cajas: el lado de enfrente repite el reparto girado 180°.
 * Con 3 las parejas no alcanzan para todos: el reparto sale de `VOLKUS_TRIOS`.
 */
export function volkusSlots(rng: () => number): VolkusSlot[] {
  const slots = PAIRS.flatMap(([first, second]): VolkusSlot[] => {
    const frame = rng() < 0.5 ? 0 : 1;
    return [
      { kind: first, frame },
      { kind: second, frame: 1 - frame },
    ];
  });
  const beforeSmallRuins = slots.findIndex(({ kind }) => kind === "smallRuinE" || kind === "smallRuinF");
  slots.splice(beforeSmallRuins, 0, { kind: "lightRubbleI", frame: rng() < 0.5 ? 0 : 1 });
  return slots;
}
