import type { RoomMapRecord } from "../types/game";
import { boxCorners, distanceToPolygon, pointBoxDistance, segmentHitsBox, type Box, type Point } from "./boxes";
import {
  EYE_HEIGHT,
  isGroundCover,
  openShare,
  sightBlocker,
  watchedShare,
  type Eye,
  type Front,
  type RaisedLevel,
  type SightWall,
} from "./mapSight";
import { VOLKUS_PIECES, isVolkusKind, volkusPlan, type FireStep, type VolkusKind } from "./volkus";
import { VOLKUS_LAYOUTS, VOLKUS_RECTANGLE_LAYOUTS, type VolkusLayout } from "./volkusLayouts";

export { boxCorners };
export type { Point };

export type MapPlayers = RoomMapRecord["players"];
export type MapDensity = RoomMapRecord["density"];
export type MapScenario = NonNullable<RoomMapRecord["scenario"]>;
export type MapBoard = NonNullable<RoomMapRecord["board"]>;

export const GENERATOR_VERSION = 2;

type GenericKind = "ruin" | "container" | "wall" | "tower" | "barricade" | "crates";
export type PieceKind = GenericKind | VolkusKind;
export type TerrainWeight = "heavy" | "light";

export interface PieceSpec {
  kind: PieceKind;
  name: string;
  plural: string;
  /** Bloque macizo, dos muros en L o recinto cerrado. */
  shape: "block" | "corner" | "room";
  weight: TerrainWeight;
  width: number;
  depth: number;
  /** null cuando no hay medida oficial. */
  height: number | null;
  vantage: boolean;
  substitute: string;
}

export const PIECES: Record<PieceKind, PieceSpec> = {
  ...VOLKUS_PIECES,
  ruin: {
    kind: "ruin",
    name: "Ruina en L",
    plural: "Ruinas en L",
    shape: "corner",
    weight: "heavy",
    width: 5,
    depth: 5,
    height: 5,
    vantage: true,
    substitute: "dos libros de pie en escuadra y una tapa encima",
  },
  container: {
    kind: "container",
    name: "Contenedor",
    plural: "Contenedores",
    shape: "block",
    weight: "heavy",
    width: 5,
    depth: 2.5,
    height: 2.5,
    vantage: true,
    substitute: "una caja de zapatos chica o de medicinas",
  },
  wall: {
    kind: "wall",
    name: "Muro",
    plural: "Muros",
    shape: "block",
    weight: "heavy",
    width: 6,
    depth: 0.5,
    height: 3,
    vantage: false,
    substitute: "un libro de bolsillo de pie",
  },
  tower: {
    kind: "tower",
    name: "Depósito",
    plural: "Depósitos",
    shape: "block",
    weight: "heavy",
    width: 3,
    depth: 3,
    height: 4,
    vantage: false,
    substitute: "una taza boca abajo",
  },
  barricade: {
    kind: "barricade",
    name: "Barricada",
    plural: "Barricadas",
    shape: "block",
    weight: "light",
    width: 3,
    depth: 0.5,
    height: 1,
    vantage: false,
    substitute: "un paquete de chicles o un marcador grueso",
  },
  crates: {
    kind: "crates",
    name: "Cajas",
    plural: "Cajas",
    shape: "block",
    weight: "light",
    width: 2,
    depth: 2,
    height: 1.5,
    vantage: false,
    substitute: "un mazo de cartas acostado",
  },
};

export const OBJECTIVE_RADIUS = 20 / 25.4;
export const CONTROL_RADIUS = OBJECTIVE_RADIUS + 1;
export const MIN_PASSAGE = 2;
export const CORNER_ZONE_RADIUS = 7;

const COS_60 = 0.5;
const SIN_60 = 0.8660254037844386;
const HEX_APOTHEM = 15;
export const HEX_RADIUS = HEX_APOTHEM / SIN_60;

export interface Placement {
  /** Hacia el jugador: desde su borde o, en el hexágono, desde el centro de la mesa. */
  along: { from: "ownEdge" | "center"; value: number };
  /** "overhang": la pieza cruza la línea y se mide lo que asoma hacia ese lado. */
  across: { from: "left" | "right" | "axis" | "overhang" | "longEdge"; toward: "left" | "right" | null; value: number };
}

export interface PlacedFireStep {
  letter: FireStep["letter"];
  box: Box;
}

export interface MapPiece {
  id: string;
  letter: string;
  kind: PieceKind;
  /** Jugador en cuya zona de influencia está; null si queda entre dos. */
  owner: number | null;
  /** Jugador cuyo marco de medida se usa. */
  frame: number;
  center: Point;
  outline: Point[];
  floor: Point[] | null;
  walls: Box[];
  /** Tapan la línea de tiro, pero se cruzan. */
  doors: Box[];
  /** Solo se dibujan: no cuentan para colocar piezas ni para medir el mapa. */
  fireSteps: PlacedFireStep[];
  /** Muros, puertas y parapetos con su altura: lo que tapa la vista. */
  sight: SightWall[];
  /** Pisos elevados de Volkus, de abajo hacia arriba. */
  levels: RaisedLevel[];
  footprint: Box;
}

export interface MapObjective {
  id: string;
  number: number;
  owner: number | null;
  x: number;
  y: number;
  /** Desde el centro de la mesa, en el marco del dueño. */
  along: number;
  across: number;
}

export type DeploymentZone =
  | { player: number; shape: "strip"; depth: number; width: number; outline: Point[]; anchor: Point }
  | { player: number; shape: "corner"; depth: number; width: number; outline: Point[]; anchor: Point };

export type BoardVariant = "short-edge" | "long-edge" | "hex" | "rectangle" | "quarters";

export interface GeneratedMap {
  seed: string;
  players: MapPlayers;
  density: MapDensity;
  scenario: MapScenario;
  generatorVersion: number;
  code: string;
  variant: BoardVariant;
  width: number;
  height: number;
  playArea: Point[];
  zones: DeploymentZone[];
  objectives: MapObjective[];
  pieces: MapPiece[];
  /** De 0 a 1: líneas entre zonas rivales que nada tapa al empezar. Con 0 nadie puede disparar desde su despliegue a otro. */
  openLineShare: number;
  score: number;
}

/** Mapa a medio buscar: aún no se sabe cuántas líneas deja abiertas. */
type MeasurableMap = Omit<GeneratedMap, "openLineShare">;

export interface GenerateMapInput {
  seed: string;
  players: MapPlayers;
  density: MapDensity;
  /** Los mapas guardados antes de Volkus no lo traen: son de piezas genéricas. */
  scenario?: MapScenario;
  /** Solo cuenta con 3 jugadores. */
  board?: MapBoard;
}

interface Transform {
  a: number;
  b: number;
  c: number;
  d: number;
  /** Se suma después de girar. */
  shift?: Point;
}

const IDENTITY: Transform = { a: 1, b: 0, c: 0, d: 1 };
const HALF_TURN: Transform = { a: -1, b: 0, c: 0, d: -1 };
const MIRROR_X: Transform = { a: -1, b: 0, c: 0, d: 1 };
const MIRROR_Y: Transform = { a: 1, b: 0, c: 0, d: -1 };
const THIRD_TURN: Transform = { a: -COS_60, b: -SIN_60, c: SIN_60, d: -COS_60 };
const TWO_THIRDS_TURN: Transform = { a: -COS_60, b: SIN_60, c: -SIN_60, d: -COS_60 };

/** Cada transformación lleva la zona del jugador 1 a la del jugador k. */
const SYMMETRY: Record<MapPlayers, Transform[]> = {
  2: [IDENTITY, HALF_TURN],
  3: [IDENTITY, THIRD_TURN, TWO_THIRDS_TURN],
  4: [IDENTITY, MIRROR_X, HALF_TURN, MIRROR_Y],
};

/**
 * Tres zonas iguales en la mesa rectangular: una al centro de un borde corto y dos enfrentadas en los largos.
 * Un giro no basta para llevar una a otra, así que además se recorren.
 */
const RECTANGLE_SEATS: readonly Transform[] = [
  IDENTITY,
  { a: 0, b: -1, c: 1, d: 0, shift: { x: -7, y: 8 } },
  { a: 0, b: 1, c: -1, d: 0, shift: { x: 7, y: 8 } },
];
/** Queda a la misma distancia de las tres zonas; el centro de la mesa, no. */
const RECTANGLE_CENTER: Point = { x: 0, y: -5 };

type Site = "own" | "axisX" | "axisY";
interface Slot {
  kind: PieceKind;
  site: Site;
  /** Solo en Volkus, donde cada pieza va suelta: jugador en cuyo lado se coloca. */
  frame?: number;
}

const own = (...kinds: PieceKind[]): Slot[] => kinds.map((kind) => ({ kind, site: "own" }));

/** Las cantidades siguen al hueco libre entre zonas: a más zona de despliegue, menos piezas caben. */
const RECIPES: Record<BoardVariant, Record<MapDensity, Slot[]>> = {
  "short-edge": {
    low: own("ruin", "container", "wall"),
    medium: own("ruin", "container", "wall", "barricade"),
    high: own("ruin", "container", "wall", "tower", "barricade"),
  },
  "long-edge": {
    low: own("ruin", "container", "wall"),
    medium: own("ruin", "container", "wall", "tower", "barricade"),
    high: own("ruin", "container", "wall", "wall", "tower", "crates", "barricade"),
  },
  hex: {
    low: own("ruin", "container", "crates"),
    medium: own("ruin", "container", "wall", "crates"),
    high: own("ruin", "container", "wall", "crates", "barricade"),
  },
  rectangle: {
    low: own("ruin", "container", "wall", "wall", "crates"),
    medium: own("ruin", "container", "wall", "tower", "crates", "barricade"),
    high: own("ruin", "container", "wall", "wall", "tower", "container", "crates", "barricade"),
  },
  quarters: {
    low: [
      ...own("ruin", "container"),
      { kind: "wall", site: "axisX" },
      { kind: "wall", site: "axisY" },
    ],
    medium: [
      ...own("ruin", "container", "wall"),
      { kind: "container", site: "axisX" },
      { kind: "wall", site: "axisY" },
      { kind: "crates", site: "axisX" },
    ],
    high: [
      ...own("ruin", "container", "wall", "crates", "barricade"),
      { kind: "container", site: "axisX" },
      { kind: "wall", site: "axisY" },
    ],
  },
};

const CANDIDATES = 60;
const REFINEMENTS: Record<MapPlayers, number> = { 2: 320, 3: 320, 4: 480 };
const PLACE_ATTEMPTS = 220;
const VOLKUS_PLACE_ATTEMPTS = 600;
/** Rondas de búsqueda y la proporción de líneas limpias entre zonas con la que se da por bueno el mapa. */
const EARLY_ROUNDS = 3;
const MAX_ROUNDS = 12;
const GOOD_CLEAR_LINES = 0.06;
const TOLERABLE_CLEAR_LINES = 0.1;
/** Solo si la receta completa no cabe tras tantos intentos se quita la última pieza ligera. */
const ROUNDS_BEFORE_DROPPING = 12;

/**
 * Solo sumas, productos y Math.sqrt: Math.sin, Math.cos y Math.hypot pueden diferir en el último
 * bit entre navegadores y dos teléfonos dibujarían mapas distintos con el mismo código.
 */
function createRng(seed: string): () => number {
  let state = 0x9e3779b9;
  for (let i = 0; i < seed.length; i += 1) {
    state = Math.imul(state ^ seed.charCodeAt(i), 0x85ebca6b) >>> 0;
    state = (state ^ (state >>> 13)) >>> 0;
  }
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SEED_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function createMapSeed(): string {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => SEED_ALPHABET[byte % SEED_ALPHABET.length]).join("");
}

/** Solo el giro: sirve para direcciones. */
function apply(t: Transform, p: Point): Point {
  return { x: t.a * p.x + t.b * p.y, y: t.c * p.x + t.d * p.y };
}

function carry(t: Transform, p: Point): Point {
  const turned = apply(t, p);
  return t.shift ? { x: turned.x + t.shift.x, y: turned.y + t.shift.y } : turned;
}

function transformBox(t: Transform, box: Box): Box {
  const center = carry(t, { x: box.cx, y: box.cy });
  return {
    cx: center.x,
    cy: center.y,
    hx: box.hx,
    hy: box.hy,
    ux: t.a * box.ux + t.b * box.uy,
    uy: t.c * box.ux + t.d * box.uy,
  };
}

function separatedOnAxis(a: Box, b: Box, nx: number, ny: number): boolean {
  const reach = (box: Box) =>
    box.hx * Math.abs(box.ux * nx + box.uy * ny) + box.hy * Math.abs(box.ux * ny - box.uy * nx);
  return Math.abs((b.cx - a.cx) * nx + (b.cy - a.cy) * ny) >= reach(a) + reach(b);
}

function boxDistance(a: Box, b: Box): number {
  const apart =
    separatedOnAxis(a, b, a.ux, a.uy) ||
    separatedOnAxis(a, b, -a.uy, a.ux) ||
    separatedOnAxis(a, b, b.ux, b.uy) ||
    separatedOnAxis(a, b, -b.uy, b.ux);
  if (!apart) return 0;
  let best = Infinity;
  for (const p of boxCorners(a)) best = Math.min(best, pointBoxDistance(p.x, p.y, b));
  for (const p of boxCorners(b)) best = Math.min(best, pointBoxDistance(p.x, p.y, a));
  return best;
}

interface Board {
  players: MapPlayers;
  variant: BoardVariant;
  width: number;
  height: number;
  zoneDepth: number;
  zoneWidth: number;
}

/** Fondo de las zonas de Volkus en los mapas de Approved Ops 2026: 3" en los bordes largos y 4" en los cortos. */
function boardFor(players: MapPlayers, longEdge: boolean): Board {
  if (players === 2) {
    return longEdge
      ? { players, variant: "long-edge", width: 30, height: 22, zoneDepth: 3, zoneWidth: 30 }
      : { players, variant: "short-edge", width: 22, height: 30, zoneDepth: 4, zoneWidth: 22 };
  }
  if (players === 3) {
    return {
      players,
      variant: "hex",
      width: 30,
      height: 44,
      zoneDepth: CORNER_ZONE_RADIUS,
      zoneWidth: CORNER_ZONE_RADIUS,
    };
  }
  return { players, variant: "quarters", width: 30, height: 44, zoneDepth: 12, zoneWidth: 6 };
}

const RECTANGLE_BOARD: Board = { players: 3, variant: "rectangle", width: 30, height: 44, zoneDepth: 6, zoneWidth: 12 };

const seatsOf = ({ variant, players }: Pick<GeneratedMap, "variant" | "players">): readonly Transform[] =>
  variant === "rectangle" ? RECTANGLE_SEATS : SYMMETRY[players];

/** Lleva un punto del jugador 1 al mismo sitio respecto de la zona de otro. */
const toSeat = (board: Board, player: number, p: Point): Point => carry(seatsOf(board)[player] ?? IDENTITY, p);

const forEachSeat = <T>(board: Board, build: (player: number) => T): T[] =>
  seatsOf(board).map((_, player) => build(player));

/** La misma caja sin giro. Solo vale para cuartos de vuelta. */
const squared = (box: Box): Box =>
  Math.abs(box.uy) > 0.5 ? { cx: box.cx, cy: box.cy, hx: box.hy, hy: box.hx, ux: 1, uy: 0 } : { ...box, ux: 1, uy: 0 };

/** Cuánto entra un punto en el área de juego; negativo si queda fuera. */
function insideMargin(board: Board, x: number, y: number): number {
  if (board.variant === "hex") {
    return (
      HEX_APOTHEM -
      Math.max(Math.abs(x), Math.abs(x * COS_60 + y * SIN_60), Math.abs(x * COS_60 - y * SIN_60))
    );
  }
  return Math.min(board.width / 2 - Math.abs(x), board.height / 2 - Math.abs(y));
}

function zoneBox(board: Board, player: number): Box {
  const width = board.zoneWidth;
  const depth = board.zoneDepth;
  const cx = board.variant === "quarters" ? -(board.width - width) / 2 : 0;
  const base: Box = {
    cx,
    cy: -(board.height - depth) / 2,
    hx: width / 2,
    hy: depth / 2,
    ux: 1,
    uy: 0,
  };
  const box = transformBox(seatsOf(board)[player] ?? IDENTITY, base);
  return board.variant === "rectangle" ? squared(box) : box;
}

function zoneCorner(player: number): Point {
  return apply(SYMMETRY[3][player] ?? IDENTITY, { x: 0, y: -HEX_RADIUS });
}

function pointZoneDistance(board: Board, player: number, x: number, y: number): number {
  if (board.variant === "hex") {
    const corner = zoneCorner(player);
    const dx = x - corner.x;
    const dy = y - corner.y;
    return Math.max(0, Math.sqrt(dx * dx + dy * dy) - CORNER_ZONE_RADIUS);
  }
  return pointBoxDistance(x, y, zoneBox(board, player));
}

function boxZoneDistance(board: Board, player: number, box: Box): number {
  if (board.variant === "hex") {
    const corner = zoneCorner(player);
    return pointBoxDistance(corner.x, corner.y, box) - CORNER_ZONE_RADIUS;
  }
  return boxDistance(box, zoneBox(board, player));
}

function boxTouchesZone(board: Board, player: number, box: Box): boolean {
  if (board.variant === "hex") return boxZoneDistance(board, player, box) < -1e-6;
  const zone = zoneBox(board, player);
  const slack = 1e-6;
  return (
    Math.abs(box.cx - zone.cx) < box.hx + zone.hx - slack &&
    Math.abs(box.cy - zone.cy) < box.hy + zone.hy - slack
  );
}

/** Puntos de la zona en el marco del jugador 1; los de los demás se obtienen con su giro. */
function zoneSamples(board: Board, spacing: number): Point[] {
  const points: Point[] = [];
  if (board.variant === "hex") {
    for (let r = CORNER_ZONE_RADIUS - 0.7; r > 0.5; r -= spacing) {
      for (const [dx, dy] of CORNER_DIRECTIONS) {
        points.push({ x: dx * r, y: -HEX_RADIUS + dy * r });
      }
    }
    return points;
  }
  const box = zoneBox(board, 0);
  const columns = Math.max(2, Math.round((box.hx * 2 - 1.4) / spacing) + 1);
  const rows = Math.max(1, Math.round((box.hy * 2 - 1.4) / spacing) + 1);
  for (let i = 0; i < columns; i += 1) {
    for (let j = 0; j < rows; j += 1) {
      points.push({
        x: box.cx - box.hx + 0.7 + ((box.hx * 2 - 1.4) * i) / (columns - 1),
        y: box.cy + box.hy - 0.7 - (rows === 1 ? 0 : ((box.hy * 2 - 1.4) * j) / (rows - 1)),
      });
    }
  }
  return points;
}

/** Abanico de -50° a 50° dentro de la esquina de 120°. */
const CORNER_DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [-0.766044443118978, 0.6427876096865394],
  [-0.4226182617406994, 0.9063077870366499],
  [0, 1],
  [0.4226182617406994, 0.9063077870366499],
  [0.766044443118978, 0.6427876096865394],
];

interface Shape {
  walls: Box[];
  doors: Box[];
  fireSteps: PlacedFireStep[];
  sight: SightWall[];
  levels: RaisedLevel[];
  outline: Point[];
  floor: Point[] | null;
}

interface Orbit {
  slot: Slot;
  /** Huella y giro en el marco del jugador que la coloca, para poder empujarla después. */
  base: Box;
  turn: Turn;
  footprints: Box[];
  /** Muros y puertas de todas las copias: lo que tapa la línea de tiro. */
  walls: Box[];
  /** Contra qué se miden los pasos en cada copia: la huella o, en Volkus, los muros reales. */
  solids: Box[][];
  shapes: Shape[];
}

type Turn = readonly [ux: number, uy: number];
const TURNS: readonly Turn[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

const RUIN_WALL = 0.5;
const RUIN_FLOOR = 4;

function rectBox(x0: number, y0: number, x1: number, y1: number): Box {
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, ux: 1, uy: 0 };
}

/** Dibuja la pieza dentro de su huella, con un giro de cuartos de vuelta. */
function buildShape(kind: PieceKind, footprint: Box, turn: Turn): Shape {
  const { width: w, depth: d, height, vantage } = PIECES[kind];
  const place = (p: Point): Point => {
    const lx = p.x - w / 2;
    const ly = p.y - d / 2;
    return {
      x: footprint.cx + lx * turn[0] - ly * turn[1],
      y: footprint.cy + lx * turn[1] + ly * turn[0],
    };
  };
  const rect = (x0: number, y0: number, x1: number, y1: number) =>
    [
      { x: x0, y: y0 },
      { x: x1, y: y0 },
      { x: x1, y: y1 },
      { x: x0, y: y1 },
    ].map(place);

  const placeBox = (box: Box): Box => {
    const c = place({ x: box.cx, y: box.cy });
    return { ...box, cx: c.x, cy: c.y, ux: turn[0], uy: turn[1] };
  };

  if (isVolkusKind(kind)) {
    const plan = volkusPlan(kind);
    return {
      walls: plan.walls.map((rectangle) => placeBox(rectBox(...rectangle))),
      doors: plan.doors.map((rectangle) => placeBox(rectBox(...rectangle))),
      fireSteps: (plan.fireSteps ?? []).map(({ letter, rect: step }) => ({ letter, box: placeBox(rectBox(...step)) })),
      sight: plan.sight.map(({ rect: wall, ...span }) => ({ ...placeBox(rectBox(...wall)), ...span })),
      levels: plan.levels.map((level) => ({
        height: level.height,
        outline: level.outline.map(place),
        posts: level.posts.map(place),
      })),
      outline: plan.outline.map(place),
      floor: plan.floor ? plan.floor.map(place) : null,
    };
  }

  const upright = (walls: Box[]): SightWall[] =>
    walls.map((wall) => ({ ...wall, base: 0, top: height ?? 0, barred: false }));

  if (kind === "ruin") {
    const end = RUIN_WALL + RUIN_FLOOR;
    const walls = [rectBox(0, 0, w, RUIN_WALL), rectBox(0, RUIN_WALL, RUIN_WALL, d)].map(placeBox);
    return {
      doors: [],
      fireSteps: [],
      walls,
      sight: upright(walls),
      levels: [],
      outline: [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: RUIN_WALL },
        { x: RUIN_WALL, y: RUIN_WALL },
        { x: RUIN_WALL, y: d },
        { x: 0, y: d },
      ].map(place),
      floor: rect(RUIN_WALL, RUIN_WALL, end, end),
    };
  }
  const outline = rect(0, 0, w, d);
  return {
    walls: [footprint],
    doors: [],
    fireSteps: [],
    sight: upright([footprint]),
    levels: [],
    outline,
    floor: vantage ? outline : null,
  };
}

function transformShape(t: Transform, shape: Shape): Shape {
  return {
    walls: shape.walls.map((box) => transformBox(t, box)),
    doors: shape.doors.map((box) => transformBox(t, box)),
    fireSteps: shape.fireSteps.map(({ letter, box }) => ({ letter, box: transformBox(t, box) })),
    sight: shape.sight.map((wall) => ({ ...wall, ...transformBox(t, wall) })),
    levels: shape.levels.map(({ height, outline, posts }) => ({
      height,
      outline: outline.map((p) => carry(t, p)),
      posts: posts.map((p) => carry(t, p)),
    })),
    outline: shape.outline.map((p) => carry(t, p)),
    floor: shape.floor ? shape.floor.map((p) => carry(t, p)) : null,
  };
}

function tooClose(a: Box, b: Box, gap: number): boolean {
  const dx = a.cx - b.cx;
  const dy = a.cy - b.cy;
  const reach = a.hx + a.hy + b.hx + b.hy + gap;
  if (dx * dx + dy * dy > reach * reach) return false;
  return boxDistance(a, b) < gap - 1e-6;
}

type Rng = () => number;
const randomInt = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));

/** Sin simetría hay que revisar cada copia contra todas las zonas y los demás objetivos. */
function rectangleObjectivesAreValid(board: Board, base: Point): boolean {
  const objectives = layoutObjectives(board, base);
  return objectives.every(
    (p, i) =>
      insideMargin(board, p.x, p.y) >= 3 - 1e-6 &&
      forEachSeat(board, (player) => pointZoneDistance(board, player, p.x, p.y)).every((gap) => gap >= 2.5) &&
      objectives.every((q, k) => k <= i || (p.x - q.x) ** 2 + (p.y - q.y) ** 2 >= 36 - 1e-6),
  );
}

/** Los objetivos caen en pulgadas enteras desde el centro, como en los mapas oficiales. */
function randomObjective(board: Board, rng: Rng): Point {
  if (board.variant === "short-edge") {
    return { x: randomInt(rng, 3, 8) * (rng() < 0.5 ? -1 : 1), y: -randomInt(rng, 1, 5) };
  }
  if (board.variant === "long-edge") {
    return { x: randomInt(rng, 5, 11) * (rng() < 0.5 ? -1 : 1), y: -randomInt(rng, 0, 4) };
  }
  if (board.variant === "hex") {
    return { x: randomInt(rng, -6, 6), y: -randomInt(rng, 3, 7) };
  }
  if (board.variant === "rectangle") {
    return { x: randomInt(rng, -10, 10), y: -randomInt(rng, 6, 14) };
  }
  return { x: -randomInt(rng, 3, 9), y: -randomInt(rng, 3, 9) };
}

function objectivesAreValid(board: Board, base: Point): boolean {
  if (board.variant === "rectangle") return rectangleObjectivesAreValid(board, base);
  const copies = SYMMETRY[board.players].map((t) => apply(t, base));
  if (insideMargin(board, base.x, base.y) < 3 - 1e-6) return false;
  for (let player = 0; player < board.players; player += 1) {
    if (pointZoneDistance(board, player, base.x, base.y) < 2.5) return false;
  }
  if (base.x * base.x + base.y * base.y < 36 - 1e-6) return false;
  return copies.every((copy, i) => {
    if (i === 0) return true;
    const dx = copy.x - base.x;
    const dy = copy.y - base.y;
    return dx * dx + dy * dy >= 36 - 1e-6;
  });
}

/** Deja despejada toda el área de control: nadie disputa el objetivo a través de un muro. */
const OBJECTIVE_CLEARANCE = 2;

function randomFootprint(board: Board, slot: Slot, turn: Turn, rng: Rng): Box | null {
  const spec = PIECES[slot.kind];
  const spanX = turn[0] !== 0 ? spec.width : spec.depth;
  const spanY = turn[0] !== 0 ? spec.depth : spec.width;
  const at = (x0: number, y0: number) => rectBox(x0, y0, x0 + spanX, y0 + spanY);
  const halfW = board.width / 2;
  const halfH = board.height / 2;

  if (slot.site === "axisX") {
    return at(-spanX / 2, -halfH + randomEdgeGap(rng, halfH - Math.ceil(spanY)));
  }
  if (slot.site === "axisY") {
    return at(-halfW + randomEdgeGap(rng, halfW - Math.ceil(spanX)), -spanY / 2);
  }

  /** La cara más cercana a la línea del jugador cae en pulgada entera: desde ahí se mide. */
  const besideAxis = (reach: number): number => {
    const lateral = randomInt(rng, 0, reach);
    const side = randomInt(rng, -1, 1);
    const middle = slot.frame === undefined ? -spanX / 2 : Math.round(-spanX / 2);
    return side === 0 ? middle : side > 0 ? lateral : -lateral - spanX;
  };

  if (board.variant === "hex") {
    const near = randomInt(rng, 1, 12);
    const box = at(besideAxis(11), -near - spanY);
    return Math.abs(box.cx) <= -box.cy * 2 * SIN_60 ? box : null;
  }

  if (board.variant === "rectangle" && slot.frame === undefined) {
    const box = at(besideAxis(halfW), -halfH + randomEdgeGap(rng, halfH + 6));
    return isOnOwnSide(board, 0, box) ? box : null;
  }

  if (board.variant === "rectangle") {
    const player = slot.frame ?? 0;
    const alongX = player !== 0;
    const inward = randomEdgeGap(rng, alongX ? board.width - 6 : halfH + 6);
    const lateral = randomEdgeGap(rng, alongX ? halfH : halfW);
    const isFromStart = rng() < 0.5;
    const x0 = alongX
      ? player === 1 ? halfW - inward - spanX : -halfW + inward
      : isFromStart ? -halfW + lateral : halfW - lateral - spanX;
    const y0 = alongX ? (isFromStart ? -halfH + lateral : halfH - lateral - spanY) : -halfH + inward;
    const box = at(x0, y0);
    return isOnOwnSide(board, player, box) ? box : null;
  }

  const y0 = -halfH + randomEdgeGap(rng, halfH);
  const fromSide = randomEdgeGap(rng, halfW);
  if (board.variant === "quarters") {
    const box = at(-halfW + fromSide, y0);
    return box.cx + box.hx <= 0 && box.cy + box.hy <= 0 ? box : null;
  }
  const box = at(rng() < 0.5 ? -halfW + fromSide : halfW - fromSide - spanX, y0);
  return box.cy <= 0 ? box : null;
}

/** Mesa rectangular de 3: la pieza se mide desde la zona que tiene más cerca. */
function isOnOwnSide(board: Board, player: number, { cx, cy }: Box): boolean {
  const own = pointZoneDistance(board, player, cx, cy);
  return forEachSeat(board, (other) => pointZoneDistance(board, other, cx, cy)).every((gap) => own <= gap + 1e-6);
}

function orbitTransforms(board: Board, { site, frame }: Slot): Transform[] {
  if (frame !== undefined) {
    if (board.variant === "rectangle") return [IDENTITY];
    const frames = board.players === 4 ? [frame, frame + 2] : [frame];
    return frames.map((k) => SYMMETRY[board.players][k] ?? IDENTITY);
  }
  if (site === "axisX") return [IDENTITY, MIRROR_Y];
  if (site === "axisY") return [IDENTITY, MIRROR_X];
  return [...seatsOf(board)];
}

/** Contra el borde no hay paso que cuidar: o la pieza queda a ras, o deja sitio para una peana. */
function leavesEdgePassage(board: Board, box: Box): boolean {
  return edgeGaps(board, box).every((gap) => gap > -1e-6 && (gap < 1e-6 || gap >= MIN_PASSAGE - 1e-6));
}

function edgeGaps(board: Board, box: Box): number[] {
  if (board.variant === "hex") {
    return boxCorners(box).map((corner) => {
      const gap = insideMargin(board, corner.x, corner.y);
      return gap < MIN_PASSAGE - 1e-6 ? -1 : gap;
    });
  }
  return [
    board.width / 2 - Math.abs(box.cx) - box.hx,
    board.height / 2 - Math.abs(box.cy) - box.hy,
  ];
}

const randomEdgeGap = (rng: Rng, max: number): number => {
  const gap = randomInt(rng, MIN_PASSAGE - 1, max);
  return gap < MIN_PASSAGE ? 0 : gap;
};

/** Lo que solo depende de la huella: bordes y zonas de despliegue. */
function footprintIsAllowed(board: Board, base: Box): boolean {
  if (!leavesEdgePassage(board, base)) return false;
  for (let player = 0; player < board.players; player += 1) {
    if (boxTouchesZone(board, player, base)) return false;
  }
  return true;
}

/** Mide una de las copias contra el resto. */
function leavesPassages(footprints: Box[], solids: Box[][], others: Orbit[], objectives: Point[], copy = 0): boolean {
  const base = footprints[copy]!;
  const own = solids[copy]!;
  for (const objective of objectives) {
    if (own.some((box) => pointBoxDistance(objective.x, objective.y, box) < OBJECTIVE_CLEARANCE - 1e-6)) return false;
  }
  const collides = (footprint: Box, boxes: Box[]) =>
    tooClose(base, footprint, MIN_PASSAGE) &&
    boxes.some((box) => own.some((solid) => tooClose(solid, box, MIN_PASSAGE)));
  for (let i = copy + 1; i < solids.length; i += 1) if (collides(footprints[i]!, solids[i]!)) return false;
  return !others.some((other) => other.solids.some((boxes, i) => collides(other.footprints[i]!, boxes)));
}

/** Una pieza real se puede girar, no reflejar: del marco del jugador solo se toma hacia dónde apunta. */
function turnFor(t: Transform, [ux, uy]: Turn): Turn {
  const direction = apply(t, { x: ux, y: uy });
  return [direction.x, direction.y];
}

function boxOverlapsPolygon(box: Box, polygon: Point[]): boolean {
  return (
    distanceToPolygon({ x: box.cx, y: box.cy }, polygon) === 0 ||
    polygon.some((a, i) => {
      const b = polygon[(i + 1) % polygon.length]!;
      return segmentHitsBox(a.x, a.y, b.x, b.y, box);
    })
  );
}

/** Los escombros caben bajo un piso elevado, como en los mapas oficiales; los muros de una ruina no. */
function crossesFloor(kind: PieceKind, shapes: Shape[], others: Orbit[]): boolean {
  const cross = (ruin: Shape, { floor }: Shape) =>
    floor !== null && [...ruin.walls, ...ruin.doors].some((box) => boxOverlapsPolygon(box, floor));
  const isRuin = PIECES[kind].shape !== "block";
  const own = shapes[0]!;
  if (isRuin && shapes.some((copy, i) => i > 0 && cross(own, copy))) return true;
  return others.some((other) => {
    const isOtherRuin = PIECES[other.slot.kind].shape !== "block";
    return other.shapes.some((copy) => (isRuin && cross(own, copy)) || (isOtherRuin && cross(copy, own)));
  });
}

/** Una puerta contra el borde de la mesa no se puede usar. */
const DOOR_CLEARANCE = MIN_PASSAGE;

function placeAt(
  board: Board,
  slot: Slot,
  base: Box,
  turn: Turn,
  others: Orbit[],
  objectives: Point[],
): Orbit | null {
  const transforms = orbitTransforms(board, slot);
  const isRectangle = board.variant === "rectangle";
  const footprints = transforms.map((t) => (isRectangle ? squared(transformBox(t, base)) : transformBox(t, base)));
  /** Con simetría basta revisar la primera copia. */
  const checked = isRectangle ? footprints : footprints.slice(0, 1);
  if (!checked.every((box) => footprintIsAllowed(board, box))) return null;
  if (slot.frame === undefined) {
    const solids = footprints.map((box) => [box]);
    if (!checked.every((_, copy) => leavesPassages(footprints, solids, others, objectives, copy))) return null;
    const shape = buildShape(slot.kind, base, turn);
    const shapes = transforms.map((t) => transformShape(t, shape));
    return { slot, base, turn, footprints, solids, shapes, walls: shapes.flatMap((copy) => copy.walls) };
  }
  const shapes = footprints.map((footprint, copy) => buildShape(slot.kind, footprint, turnFor(transforms[copy]!, turn)));
  if (shapes[0]!.doors.some((door) => insideMargin(board, door.cx, door.cy) < DOOR_CLEARANCE)) return null;
  const solids = shapes.map((copy) => [...copy.walls, ...copy.doors]);
  if (!leavesPassages(footprints, solids, others, objectives)) return null;
  if (crossesFloor(slot.kind, shapes, others)) return null;
  return { slot, base, turn, footprints, solids, shapes, walls: solids.flat() };
}

function placeSlot(
  board: Board,
  slot: Slot,
  others: Orbit[],
  objectives: Point[],
  rng: Rng,
  attempts: number,
): Orbit | null {
  for (let i = 0; i < attempts; i += 1) {
    const turn = TURNS[randomInt(rng, 0, 3)]!;
    const base = randomFootprint(board, slot, turn, rng);
    const orbit = base ? placeAt(board, slot, base, turn, others, objectives) : null;
    if (orbit) return orbit;
  }
  return null;
}

/** Empuja la pieza 1" o 2" sin sacarla del lado de su jugador. */
function nudgeSlot(board: Board, orbit: Orbit, others: Orbit[], objectives: Point[], rng: Rng): Orbit | null {
  for (let i = 0; i < 6; i += 1) {
    const base = {
      ...orbit.base,
      cx: orbit.base.cx + randomInt(rng, -2, 2),
      cy: orbit.base.cy + randomInt(rng, -2, 2),
    };
    const isOutside =
      board.variant === "rectangle"
        ? !isOnOwnSide(board, orbit.slot.frame ?? 0, base)
        : base.cy + (board.variant === "hex" ? base.hy : 0) > 0;
    if (isOutside) continue;
    const moved = placeAt(board, orbit.slot, base, orbit.turn, others, objectives);
    if (moved) return moved;
  }
  return null;
}

interface Layout {
  objective: Point;
  orbits: Orbit[];
}

function layoutObjectives(board: Board, objective: Point): Point[] {
  const center = board.variant === "rectangle" ? RECTANGLE_CENTER : { x: 0, y: 0 };
  return [center, ...forEachSeat(board, (player) => toSeat(board, player, objective))];
}

function randomLayout(
  board: Board,
  slots: Slot[],
  rng: Rng,
  pickObjective = (random: Rng) => randomObjective(board, random),
): Layout | null {
  let objective: Point | null = null;
  for (let i = 0; i < PLACE_ATTEMPTS && !objective; i += 1) {
    const candidate = pickObjective(rng);
    if (objectivesAreValid(board, candidate)) objective = candidate;
  }
  if (!objective) return null;
  const objectives = layoutObjectives(board, objective);
  const orbits: Orbit[] = [];
  for (const slot of slots) {
    const attempts = slot.frame === undefined ? PLACE_ATTEMPTS : VOLKUS_PLACE_ATTEMPTS;
    const orbit = placeSlot(board, slot, orbits, objectives, rng, attempts);
    if (!orbit) return null;
    orbits.push(orbit);
  }
  return { objective, orbits };
}

type LineTest = (a: Point, b: Point) => boolean;

/** Prueba primero el muro que tapó la línea anterior: las líneas vecinas suelen compartirlo. */
function lineBlocker(walls: Box[]): LineTest {
  let last = 0;
  return (a, b) => {
    const recent = walls[last];
    if (recent && segmentHitsBox(a.x, a.y, b.x, b.y, recent)) return true;
    for (let i = 0; i < walls.length; i += 1) {
      if (i !== last && segmentHitsBox(a.x, a.y, b.x, b.y, walls[i]!)) {
        last = i;
        return true;
      }
    }
    return false;
  };
}

interface ScoringSamples {
  own: Point[];
  rivals: Point[][];
  open: Point[];
}

function scoringSamples(board: Board): ScoringSamples {
  const spacing = board.variant === "short-edge" ? 4 : board.variant === "hex" ? 3 : 3.4;
  const base = zoneSamples(board, spacing);
  const open: Point[] = [];
  for (let y = 0; y <= board.height / 2; y += 2) {
    for (let x = -board.width / 2 + 2; x <= board.width / 2 - 2; x += 2) {
      if (insideMargin(board, x, -y) >= 1.5) open.push({ x, y: -y });
    }
  }
  return {
    own: base,
    rivals: SYMMETRY[board.players].slice(1).map((t) => base.map((p) => apply(t, p))),
    open,
  };
}

interface Score {
  score: number;
  clearLines: number;
}

/** Más alto es mejor. Mide solo al jugador 1: la equidad la comprueba evaluateMap para todos. */
function scoreLayout(board: Board, layout: Layout, samples: ScoringSamples): Score {
  const isHeavy = (orbit: Orbit) => PIECES[orbit.slot.kind].weight === "heavy";
  const isBlocked = lineBlocker(layout.orbits.filter(isHeavy).flatMap((orbit) => orbit.walls));
  const footprints = layout.orbits.flatMap((orbit) => orbit.footprints);
  const objectives = layoutObjectives(board, layout.objective);

  let clear = 0;
  let worstRival = 0;
  const exposed = samples.own.map(() => 0);
  for (const rival of samples.rivals) {
    let rivalClear = 0;
    for (let i = 0; i < samples.own.length; i += 1) {
      for (const to of rival) {
        if (isBlocked(samples.own[i]!, to)) continue;
        rivalClear += 1;
        exposed[i] = 1;
      }
    }
    clear += rivalClear;
    worstRival = Math.max(worstRival, rivalClear);
  }
  const pairs = samples.own.length * samples.own.length;

  let seen = 0;
  for (const from of samples.own) {
    for (const objective of objectives) if (!isBlocked(from, objective)) seen += 1;
  }
  const seenShare = seen / (samples.own.length * objectives.length);

  let shelters = 0;
  for (const orbit of layout.orbits) {
    for (const box of orbit.footprints) {
      if (boxZoneDistance(board, 0, box) <= 1.05) shelters += isHeavy(orbit) ? 1 : 0.5;
    }
  }

  let bareObjectives = 0;
  for (const objective of objectives.slice(0, 2)) {
    let nearest = Infinity;
    for (const box of footprints) {
      nearest = Math.min(nearest, pointBoxDistance(objective.x, objective.y, box));
    }
    bareObjectives += Math.max(0, nearest - 3);
  }

  let openWorst = 0;
  let openSum = 0;
  for (const p of samples.open) {
    let nearest = pointZoneDistance(board, 0, p.x, p.y);
    for (const box of footprints) nearest = Math.min(nearest, pointBoxDistance(p.x, p.y, box));
    openWorst = Math.max(openWorst, nearest);
    openSum += Math.max(0, nearest - 3);
  }

  const exposedShare = exposed.reduce((sum, value) => sum + value, 0) / exposed.length;
  const clearLines = clear / (pairs * samples.rivals.length);
  const score =
    100 -
    170 * clearLines -
    60 * (worstRival / pairs) -
    12 * exposedShare -
    50 * Math.max(0, seenShare - 0.35) -
    20 * Math.max(0, 0.08 - seenShare) +
    4 * Math.min(2, shelters) -
    3 * bareObjectives -
    2.5 * Math.max(0, openWorst - 4) -
    8 * (openSum / samples.open.length);
  return { score, clearLines };
}

interface ScoredLayout extends Score {
  layout: Layout;
}

const nudgePoint = ({ x, y }: Point, rng: Rng): Point => ({ x: x + randomInt(rng, -2, 2), y: y + randomInt(rng, -2, 2) });

function moveObjectives(board: Board, { orbits }: Layout, objective: Point): Layout | null {
  if (!objectivesAreValid(board, objective)) return null;
  const solids = orbits.flatMap((orbit) => orbit.solids.flat());
  const isClear = layoutObjectives(board, objective).every((p) =>
    solids.every((box) => pointBoxDistance(p.x, p.y, box) >= OBJECTIVE_CLEARANCE - 1e-6),
  );
  return isClear ? { objective, orbits } : null;
}

/** Mueve una sola pieza, con todas sus copias, o cambia de sitio los objetivos. */
function mutateLayout(board: Board, layout: Layout, slots: Slot[], rng: Rng): Layout | null {
  const index = randomInt(rng, 0, slots.length);
  const slot = slots[index];
  if (!slot) return moveObjectives(board, layout, randomObjective(board, rng));
  const others = layout.orbits.filter((_, k) => k !== index);
  const objectives = layoutObjectives(board, layout.objective);
  const current = layout.orbits[index]!;
  const moved =
    slot.frame !== undefined && rng() < 0.65
      ? nudgeSlot(board, current, others, objectives, rng)
      : placeSlot(board, slot, others, objectives, rng, 24);
  if (!moved) return null;
  return {
    objective: layout.objective,
    orbits: layout.orbits.map((orbit, k) => (k === index ? moved : orbit)),
  };
}

function searchLayout(board: Board, slots: Slot[], rng: Rng): ScoredLayout | null {
  const samples = scoringSamples(board);
  let best: ScoredLayout | null = null;
  for (let i = 0; i < CANDIDATES; i += 1) {
    const layout = randomLayout(board, slots, rng);
    if (!layout) continue;
    const result = scoreLayout(board, layout, samples);
    if (!best || result.score > best.score) best = { layout, ...result };
  }
  if (!best) return null;

  for (let i = 0; i < REFINEMENTS[board.players]; i += 1) {
    const layout = mutateLayout(board, best.layout, slots, rng);
    if (!layout) continue;
    const result = scoreLayout(board, layout, samples);
    if (result.score > best.score) best = { layout, ...result };
  }
  return best;
}

function hexOutline(): Point[] {
  const half = HEX_RADIUS / 2;
  return [
    { x: 0, y: -HEX_RADIUS },
    { x: HEX_APOTHEM, y: -half },
    { x: HEX_APOTHEM, y: half },
    { x: 0, y: HEX_RADIUS },
    { x: -HEX_APOTHEM, y: half },
    { x: -HEX_APOTHEM, y: -half },
  ];
}

const ARC_60: ReadonlyArray<readonly [number, number]> = [
  [-SIN_60, 0.5],
  [-0.7071067811865476, 0.7071067811865476],
  [-0.5, SIN_60],
  [-0.25881904510252074, 0.9659258262890683],
  [0, 1],
  [0.25881904510252074, 0.9659258262890683],
  [0.5, SIN_60],
  [0.7071067811865476, 0.7071067811865476],
  [SIN_60, 0.5],
];

function buildZones(board: Board): DeploymentZone[] {
  return SYMMETRY[board.players].map((t, player) => {
    if (board.variant === "hex") {
      const corner = { x: 0, y: -HEX_RADIUS };
      const arc = ARC_60.map(([x, y]) => ({
        x: x * CORNER_ZONE_RADIUS,
        y: -HEX_RADIUS + y * CORNER_ZONE_RADIUS,
      }));
      return {
        player,
        shape: "corner",
        depth: CORNER_ZONE_RADIUS,
        width: CORNER_ZONE_RADIUS,
        outline: [corner, ...arc].map((p) => apply(t, p)),
        anchor: apply(t, corner),
      };
    }
    const box = zoneBox(board, player);
    const edge = zoneBox(board, 0);
    return {
      player,
      shape: "strip",
      depth: board.zoneDepth,
      width: board.zoneWidth,
      outline: boxCorners(box),
      anchor: toSeat(board, player, { x: edge.cx, y: edge.cy - edge.hy }),
    };
  });
}

/** El arco se guarda como cuerdas: alejarlas de la esquina esta proporción las deja por fuera del círculo. */
const OUTSIDE_ARC = 1.0087;

/** Lados de la zona por los que se sale a la mesa: los que no son borde del área de juego. */
function zoneFronts(board: Board): Front[][] {
  return buildZones(board).map(({ outline, shape, anchor }) => {
    const reach = shape === "corner" ? OUTSIDE_ARC : 1;
    const push = (p: Point): Point => ({ x: anchor.x + (p.x - anchor.x) * reach, y: anchor.y + (p.y - anchor.y) * reach });
    const middle = {
      x: sumOf(outline.map((p) => p.x)) / outline.length,
      y: sumOf(outline.map((p) => p.y)) / outline.length,
    };
    return outline.flatMap((a, i): Front[] => {
      const b = outline[(i + 1) % outline.length]!;
      if (insideMargin(board, (a.x + b.x) / 2, (a.y + b.y) / 2) <= 1e-6) return [];
      const from = push(a);
      const to = push(b);
      const length = Math.sqrt((to.x - from.x) ** 2 + (to.y - from.y) ** 2);
      const normal = { x: (from.y - to.y) / length, y: (to.x - from.x) / length };
      const isInward = (middle.x - from.x) * normal.x + (middle.y - from.y) * normal.y > 0;
      return [{ from, to, length, out: isInward ? { x: -normal.x, y: -normal.y } : normal }];
    });
  });
}

const knownFronts = new Map<string, Front[][]>();

function frontsOf(board: Board): Front[][] {
  const known = knownFronts.get(board.variant) ?? zoneFronts(board);
  knownFronts.set(board.variant, known);
  return known;
}

/** Una ventana con barrotes pegada a una zona no tapa: quien la tenga a 1" ve a través de ella. */
const BAR_REACH = 1;

function zoneOpenShare(board: Board, sight: SightWall[], step: number, stopAtFirst: boolean): number {
  const isOpenWindow = (wall: SightWall) =>
    wall.barred && SYMMETRY[board.players].some((_, player) => boxZoneDistance(board, player, wall) <= BAR_REACH);
  const walls = sight.filter((wall) => isGroundCover(wall) && !isOpenWindow(wall));
  return openShare(frontsOf(board), walls, step, stopAtFirst);
}

const layoutOpenShare = (board: Board, { orbits }: Layout, step: number, stopAtFirst = false): number =>
  zoneOpenShare(
    board,
    orbits.flatMap(({ slot, shapes }) => (PIECES[slot.kind].weight === "heavy" ? shapes.flatMap(({ sight }) => sight) : [])),
    step,
    stopAtFirst,
  );

const LETTERS = "ABCDEFGHJKLM";
const DENSITY_CODE: Record<MapDensity, string> = { low: "P", medium: "M", high: "D" };

function genericPieces(layout: Layout): MapPiece[] {
  return layout.orbits.flatMap((orbit, index) => {
    const letter = LETTERS[index] ?? `P${index}`;
    return orbit.shapes.map((shape, copy) => {
      const footprint = orbit.footprints[copy]!;
      const shared = orbit.slot.site !== "own";
      const frame = !shared ? copy : orbit.slot.site === "axisX" ? (copy === 0 ? 0 : 3) : copy;
      return {
        id: `${letter}${copy + 1}`,
        letter,
        kind: orbit.slot.kind,
        owner: shared ? null : copy,
        frame,
        center: { x: footprint.cx, y: footprint.cy },
        ...shape,
        footprint,
      };
    });
  });
}

/**
 * La letra es la de la clave oficial. Con dos cajas el id lleva además un número: el del jugador con 4 y el de la
 * copia en la mesa rectangular, donde cada copia tiene sus propias medidas.
 */
function volkusPieces(board: Board, layout: Layout): MapPiece[] {
  if (board.variant === "rectangle") return rectanglePieces(layout);
  return layout.orbits
    .flatMap((orbit) =>
      orbit.shapes.map((shape, copy) => {
        const footprint = orbit.footprints[copy]!;
        const frame = (orbit.slot.frame ?? 0) + copy * 2;
        const official = orbit.slot.kind.slice(-1);
        return {
          id: board.players === 4 ? `${official}${frame + 1}` : official,
          letter: official,
          kind: orbit.slot.kind,
          owner: frame,
          frame,
          center: { x: footprint.cx, y: footprint.cy },
          ...shape,
          footprint,
        };
      }),
    )
    .sort((a, b) => (a.id < b.id ? -1 : 1));
}

function rectanglePieces({ orbits }: Layout): MapPiece[] {
  return orbits
    .map(({ slot, shapes, footprints }, i): MapPiece => {
      const copy = orbits.slice(0, i).filter((other) => other.slot.kind === slot.kind).length + 1;
      const id = `${slot.kind.slice(-1)}${copy}`;
      const footprint = footprints[0]!;
      const frame = slot.frame ?? 0;
      return {
        id,
        letter: id,
        kind: slot.kind,
        owner: frame,
        frame,
        center: { x: footprint.cx, y: footprint.cy },
        ...shapes[0]!,
        footprint,
      };
    })
    .sort((a, b) => (a.id < b.id ? -1 : 1));
}

/** Desde el centro de la mesa, en el marco del dueño. */
function objectiveInFrame(board: Board, player: number, p: Point): Pick<MapObjective, "along" | "across"> {
  const frame = ownerFrame(board, player);
  const project = (axis: Point) => p.x * axis.x + p.y * axis.y + 0;
  return { along: project(frame.along), across: project(frame.left) };
}

function finish(input: GenerateMapInput, board: Board, layout: Layout, score: number): GeneratedMap {
  return { ...assemble(input, board, layout, score), openLineShare: layoutOpenShare(board, layout, FINAL_SIGHT_STEP) };
}

function assemble(input: GenerateMapInput, board: Board, layout: Layout, score: number): MeasurableMap {
  const [center, ...own] = layoutObjectives(board, layout.objective);
  const pieces = input.scenario === "volkus" ? volkusPieces(board, layout) : genericPieces(layout);
  const objectives: MapObjective[] = [
    { id: "O1", number: 1, owner: null, ...center!, along: 0, across: 0 },
    ...own.map((p, player) => {
      const inOwnFrame =
        board.variant === "rectangle"
          ? objectiveInFrame(board, player, p)
          : {
              along: -layout.objective.y,
              across: board.variant === "quarters" ? -layout.objective.x : layout.objective.x,
            };
      return {
        id: `O${player + 2}`,
        number: player + 2,
        owner: player,
        x: p.x,
        y: p.y,
        ...inOwnFrame,
      };
    }),
  ];
  return {
    seed: input.seed,
    players: input.players,
    density: input.density,
    scenario: input.scenario ?? "generic",
    generatorVersion: GENERATOR_VERSION,
    code: `${input.players}${input.scenario === "volkus" ? "V" : DENSITY_CODE[input.density]}${board.variant === "rectangle" ? "R" : ""}-${input.seed}`,
    variant: board.variant,
    width: board.width,
    height: board.height,
    playArea:
      board.variant === "hex"
        ? hexOutline()
        : boxCorners(rectBox(-board.width / 2, -board.height / 2, board.width / 2, board.height / 2)),
    zones: buildZones(board),
    objectives,
    pieces,
    score,
  };
}

/** Mayor diferencia aceptada entre jugadores, salvo que la distribución guardada ya la rebase. */
const SPREAD_GOAL = 0.14;

/** Lo que vuelve malo un mapa aunque sea parejo: tiros limpios, objetivos sin disputa y huecos sin terreno. */
function layoutFlaws(board: Board, layout: Layout, { clearLineShare, players }: SightBalance): number {
  const solids = layout.orbits.flatMap((orbit) => orbit.solids.flat());
  const nearestTo = (p: Point) =>
    solids.reduce((nearest, box) => Math.min(nearest, pointBoxDistance(p.x, p.y, box)), Infinity);
  const bare = layoutObjectives(board, layout.objective).reduce((sum, p) => sum + Math.max(0, nearestTo(p) - 3), 0);
  let open = 0;
  for (let y = 2 - board.height / 2; y <= board.height / 2 - 2; y += 3) {
    for (let x = 2 - board.width / 2; x <= board.width / 2 - 2; x += 3) {
      if (insideMargin(board, x, y) < 1.5) continue;
      let nearest = nearestTo({ x, y });
      for (let k = 0; k < board.players; k += 1) nearest = Math.min(nearest, pointZoneDistance(board, k, x, y));
      open = Math.max(open, nearest);
    }
  }
  const leastCover = Math.min(...players.map((player) => player.coverInches));
  return 170 * clearLineShare + 3 * bare + 2.5 * Math.max(0, open - 4) + 0.6 * Math.max(0, 14 - leastCover);
}

const unevenness = ({ worstSpread, totalSpread }: { worstSpread: number; totalSpread: number }): number =>
  220 * worstSpread + 40 * totalSpread;

const VOLKUS_ATTEMPTS = 500;
const VOLKUS_MOVES = 20;
/** Cuánto puede empeorar lo que no es equilibrio al mover piezas de una distribución comprobada. */
const VOLKUS_FLAW_MARGIN = 3;
/** Separación entre puntos de tiro al comprobar que ninguna zona ve a otra. */
const ZONE_SIGHT_STEP = 0.5;
const FINAL_SIGHT_STEP = 0.05;

/**
 * `shift` cambia qué jugador recibe cada lado: girar la mesa no altera las medidas. Con 4 los lados de
 * enfrente ya son iguales y pasar una pieza al lado contiguo pediría reflejarla.
 */
function storedLayout(board: Board, { objective: [x, y], pieces }: VolkusLayout, shift: number): Layout {
  const objective = { x, y };
  const objectives = layoutObjectives(board, objective);
  const orbits: Orbit[] = [];
  for (const [kind, frame, quarter, cx, cy] of pieces) {
    const { width, depth } = PIECES[kind];
    const turn = TURNS[quarter]!;
    const [hx, hy] = turn[0] !== 0 ? [width / 2, depth / 2] : [depth / 2, width / 2];
    const slot: Slot = { kind, site: "own", frame: (frame + shift) % board.players };
    const orbit = placeAt(board, slot, { cx, cy, hx, hy, ux: 1, uy: 0 }, turn, orbits, objectives);
    if (!orbit) throw new Error(`${PIECES[kind].name} no cabe en la distribución guardada`);
    orbits.push(orbit);
  }
  return { objective, orbits };
}

const hasWholeInches = (map: MeasurableMap): boolean =>
  map.pieces.every((piece) => {
    const { along, across } = measurePiece(map, piece);
    return [along.value, across.value].every((value) => Number.isInteger(value) && value >= 0);
  });

/**
 * Las parejas de Volkus no miden lo mismo, así que no hay reparto simétrico posible, y pocas distribuciones
 * son parejas y además tapan toda línea entre zonas. Se parte de una ya comprobada y se mueven piezas
 * mientras siga cumpliendo las dos cosas.
 */
function generateVolkus(input: GenerateMapInput, rng: Rng): GeneratedMap {
  const isRectangle = hasRectangleBoard(input);
  const board = isRectangle ? RECTANGLE_BOARD : boardFor(input.players, false);
  const measure = (layout: Layout) => {
    const map = assemble(input, board, layout, 0);
    const sight = measureSight(map);
    return { layout, map, sight, flaws: layoutFlaws(board, layout, sight) };
  };
  const layouts = isRectangle ? VOLKUS_RECTANGLE_LAYOUTS : VOLKUS_LAYOUTS[input.players];
  const sides = board.players === 4 ? 2 : board.players;
  const stored = layouts[randomInt(rng, 0, layouts.length - 1)]!;
  const shift = board.players === 4 || isRectangle ? 0 : randomInt(rng, 0, board.players - 1);
  let current = measure(storedLayout(board, stored, shift));
  const maxFlaws = current.flaws + VOLKUS_FLAW_MARGIN;
  const maxSpread = Math.max(SPREAD_GOAL, evaluateMap(current.map, current.sight).worstSpread);
  const maxOpen = layoutOpenShare(board, current.layout, FINAL_SIGHT_STEP);
  const hidesZones = (layout: Layout, step: number) => layoutOpenShare(board, layout, step, maxOpen === 0) <= maxOpen;
  for (let i = 0, moves = 0; i < VOLKUS_ATTEMPTS && moves < VOLKUS_MOVES; i += 1) {
    const slots = current.layout.orbits.map(({ slot }): Slot => ({ ...slot, frame: randomInt(rng, 0, sides - 1) }));
    const layout = mutateLayout(board, current.layout, slots, rng);
    if (!layout || !hidesZones(layout, ZONE_SIGHT_STEP)) continue;
    const next = measure(layout);
    if (next.flaws > maxFlaws || next.sight.worstSpread > maxSpread || !hasWholeInches(next.map)) continue;
    if (!(evaluateMap(next.map, next.sight).worstSpread <= maxSpread)) continue;
    if (maxOpen === 0 && !hidesZones(layout, FINAL_SIGHT_STEP)) continue;
    current = next;
    moves += 1;
  }
  const { layout, map, sight, flaws } = current;
  return finish(input, board, layout, 100 - flaws - unevenness(evaluateMap(map, sight)));
}

const RECTANGLE_ROUNDS = 8;
const RECTANGLE_STARTS = 6;
const RECTANGLE_MOVES = 1000;
const OBJECTIVE_MOVES = 0.15;

/** A un costado de la propia zona: más al centro, el camino de cada jugador a los demás objetivos se dispara. */
const besideZone = (rng: Rng): Point => ({ x: randomInt(rng, 8, 11) * (rng() < 0.5 ? -1 : 1), y: -randomInt(rng, 13, 17) });

/**
 * Cada pieza va al mismo sitio respecto de las tres zonas, pero la mesa no es igual vista desde cada una. Por
 * eso se mide a los tres jugadores en cada paso, en vez de dar por bueno al primero.
 */
function generateRectangle(input: GenerateMapInput, rng: Rng): GeneratedMap {
  const board = RECTANGLE_BOARD;
  const slots = RECIPES.rectangle[input.density];
  const measure = (layout: Layout) => {
    const map = assemble(input, board, layout, 0);
    const sight = measureSight(map);
    const balance = evaluateMap(map, sight);
    const excess = Math.max(0, balance.worstSpread - SPREAD_GOAL);
    return { layout, balance, cost: layoutFlaws(board, layout, sight) + unevenness(balance) + 600 * excess };
  };
  type Measured = ReturnType<typeof measure>;
  const lowest = (a: Measured, b: Measured) => (b.cost < a.cost ? b : a);

  const search = (): Measured => {
    const starts: Measured[] = [];
    while (starts.length < RECTANGLE_STARTS) {
      const layout = randomLayout(board, slots, rng, besideZone);
      if (layout) starts.push(measure(layout));
    }
    let current = starts.reduce(lowest);
    let best = current;
    for (let i = 0; i < RECTANGLE_MOVES; i += 1) {
      const layout =
        rng() < OBJECTIVE_MOVES
          ? moveObjectives(board, current.layout, nudgePoint(current.layout.objective, rng))
          : mutateLayout(board, current.layout, slots, rng);
      if (!layout) continue;
      const next = measure(layout);
      const patience = 15 * 0.05 ** (i / RECTANGLE_MOVES);
      if (next.cost < current.cost - patience * Math.log(1 - rng())) current = next;
      best = lowest(best, next);
    }
    return best;
  };

  let best = search();
  for (let round = 1; round < RECTANGLE_ROUNDS; round += 1) {
    if (best.balance.worstSpread <= SPREAD_GOAL && best.balance.clearLineShare <= GOOD_CLEAR_LINES) break;
    best = lowest(best, search());
  }
  return finish(input, board, best.layout, 100 - best.cost);
}

/** La mesa rectangular solo existe con 3 jugadores. */
export const hasRectangleBoard = ({ players, board }: Pick<GenerateMapInput, "players" | "board">): boolean =>
  players === 3 && board === "rectangle";

export function generateMap(input: GenerateMapInput): GeneratedMap {
  if (input.scenario === "volkus") {
    const table = hasRectangleBoard(input) ? "3r" : input.players;
    return generateVolkus(input, createRng(`${GENERATOR_VERSION}:volkus:${table}:${input.seed}`));
  }
  if (hasRectangleBoard(input)) {
    return generateRectangle(input, createRng(`${GENERATOR_VERSION}:3r:${input.density}:${input.seed}`));
  }
  const rng = createRng(`${GENERATOR_VERSION}:${input.players}:${input.density}:${input.seed}`);
  const board = boardFor(input.players, rng() < 0.5);
  let slots = RECIPES[board.variant][input.density];
  let best: ScoredLayout | null = null;
  for (let round = 1; ; round += 1) {
    const found: ScoredLayout | null = searchLayout(board, slots, rng);
    if (found && (!best || found.score > best.score)) best = found;
    const limit = round < EARLY_ROUNDS ? GOOD_CLEAR_LINES : TOLERABLE_CLEAR_LINES;
    if (best && (best.clearLines <= limit || round >= MAX_ROUNDS)) {
      return finish(input, board, best.layout, best.score);
    }
    if (!best && round % ROUNDS_BEFORE_DROPPING === 0) slots = slots.slice(0, -1);
  }
}

function boardOf(map: MeasurableMap): Board {
  return map.variant === "rectangle" ? RECTANGLE_BOARD : boardFor(map.players, map.variant === "long-edge");
}

/** `openLineShare` de un mapa terminado, con los puntos de tiro separados `step` pulgadas. */
export const mapOpenShare = (map: GeneratedMap, step: number): number =>
  zoneOpenShare(
    boardOf(map),
    map.pieces.flatMap(({ kind, sight }) => (PIECES[kind].weight === "heavy" ? sight : [])),
    step,
    false,
  );

export interface PlayerBalance {
  player: number;
  /** Pulgadas caminando desde la zona, rodeando el terreno. */
  nearestObjective: number;
  centerObjective: number;
  objectiveTotal: number;
  rivalGap: number;
  coverPieces: number;
  coverInches: number;
  /** De 0 a 1: líneas rectas desde zonas rivales que llegan sin cruzar terreno pesado. */
  exposure: number;
  objectiveView: number;
  /** De 0 a 1: líneas desde todos los pisos elevados que llegan a su zona. */
  watchedZone: number;
  /** Pulgadas hasta entrar por la puerta en los dos Stronghold más cercanos, de media. */
  strongholdWalk: number;
  /** Pulgadas hasta poder trepar a la plataforma elevada más cercana. */
  vantageWalk: number;
  /** Pulgadas cuadradas a las que este jugador llega antes que nadie. */
  territory: number;
  firstMove: number;
}

export type BalanceMetric = Exclude<keyof PlayerBalance, "player">;

export interface MapBalance {
  players: PlayerBalance[];
  spread: Record<BalanceMetric, number>;
  worstSpread: number;
  totalSpread: number;
  narrowestPassage: number;
  clearLineShare: number;
}

type SightMetric = "coverPieces" | "coverInches" | "exposure" | "objectiveView" | "watchedZone";

interface SightBalance {
  players: Array<Pick<PlayerBalance, SightMetric>>;
  worstSpread: number;
  totalSpread: number;
  clearLineShare: number;
}

/** Media peana de 25 mm: con pasos de 2" la red siempre encuentra camino. */
const BASE_CLEARANCE = 0.49;
const COVER_RANGE = 6;

/** Puntos de la mesa vacía y sus vecinos: no cambian de un mapa a otro. -1 donde no hay vecino. */
interface Grid {
  points: Point[];
  /** Seis vecinos a 1" por punto, en orden de giro. */
  near: Int32Array;
  /** Los seis siguientes, a dos pasos entre un vecino y el que le sigue. */
  far: Int32Array;
  /** Puntos que caen en la zona de cada jugador. */
  zoneNodes: number[][];
}

interface Lattice {
  grid: Grid;
  isOpen: Uint8Array;
  /** Pulgadas extra de cada paso, por punto: seis cercanos y seis lejanos. */
  toll: Uint8Array;
}

const NEAR_STEPS: ReadonlyArray<readonly [number, number]> = [
  [2, 0],
  [1, 1],
  [-1, 1],
  [-2, 0],
  [-1, -1],
  [1, -1],
];
const FAR_LENGTH = 2 * SIN_60;

const knownGrids = new Map<BoardVariant, Grid>();

/**
 * Red triangular centrada en la mesa: es igual a sí misma al girarla 120° o reflejarla, así que la
 * medición no favorece a nadie por la orientación de la cuadrícula.
 */
function gridOf(board: Board): Grid {
  const known = knownGrids.get(board.variant);
  if (known) return known;
  const points: Point[] = [];
  const cells: Array<readonly [twiceX: number, row: number]> = [];
  const index = new Map<string, number>();
  const zoneNodes: number[][] = Array.from({ length: board.players }, () => []);
  const rows = Math.ceil(board.height / 2 / SIN_60);
  const columns = Math.ceil(board.width / 2) + 1;
  for (let row = -rows; row <= rows; row += 1) {
    for (let twiceX = -columns * 2; twiceX <= columns * 2; twiceX += 1) {
      if ((twiceX + row) % 2 !== 0) continue;
      const x = twiceX / 2;
      const y = row * SIN_60;
      if (insideMargin(board, x, y) < BASE_CLEARANCE) continue;
      zoneNodes.forEach((nodes, player) => {
        if (pointZoneDistance(board, player, x, y) < 1e-6) nodes.push(points.length);
      });
      index.set(`${twiceX}:${row}`, points.length);
      points.push({ x, y });
      cells.push([twiceX, row]);
    }
  }
  const at = (twiceX: number, row: number) => index.get(`${twiceX}:${row}`) ?? -1;
  const near = Int32Array.from(cells.flatMap(([x, row]) => NEAR_STEPS.map(([dx, dy]) => at(x + dx, row + dy))));
  const far = Int32Array.from(
    cells.flatMap(([x, row]) =>
      NEAR_STEPS.map(([dx, dy], i) => {
        const [ex, ey] = NEAR_STEPS[(i + 1) % 6]!;
        return at(x + dx + ex, row + dy + ey);
      }),
    ),
  );
  const grid = { points, near, far, zoneNodes };
  knownGrids.set(board.variant, grid);
  return grid;
}

/** Cruzar una puerta de Volkus cuesta 1" de movimiento extra. */
const DOOR_COST = 1;
const LONGEST_LINK = 2;

function crossesDoor(a: Point, b: Point, door: Box): boolean {
  const local = ({ x, y }: Point) => {
    const u = (x - door.cx) * door.ux + (y - door.cy) * door.uy;
    const v = (y - door.cy) * door.ux - (x - door.cx) * door.uy;
    return door.hx < door.hy ? { depth: u, side: v } : { depth: v, side: u };
  };
  const from = local(a);
  const to = local(b);
  if (from.depth <= 0 === to.depth <= 0) return false;
  const t = from.depth / (from.depth - to.depth);
  return Math.abs(from.side + (to.side - from.side) * t) <= Math.max(door.hx, door.hy);
}

const isWithin = ({ x, y }: Point, box: Box, reach: number): boolean => {
  const dx = x - box.cx;
  const dy = y - box.cy;
  const far = box.hx + box.hy + reach;
  return dx * dx + dy * dy < far * far && pointBoxDistance(x, y, box) < reach;
};

function walkLattice(board: Board, solids: Box[], doors: Box[]): Lattice {
  const grid = gridOf(board);
  const { points, near, far } = grid;
  const isOpen = Uint8Array.from(points, (p) => (solids.some((box) => isWithin(p, box, BASE_CLEARANCE)) ? 0 : 1));
  const toll = new Uint8Array(points.length * 12);
  for (const door of doors) {
    points.forEach((p, node) => {
      if (!isWithin(p, door, LONGEST_LINK)) return;
      for (let i = 0; i < 6; i += 1) {
        const a = points[near[node * 6 + i]!];
        const b = points[far[node * 6 + i]!];
        if (a && crossesDoor(p, a, door)) toll[node * 12 + i] = DOOR_COST;
        if (b && crossesDoor(p, b, door)) toll[node * 12 + 6 + i] = DOOR_COST;
      }
    });
  }
  return { grid, isOpen, toll };
}

function walkFrom({ grid: { near, far }, isOpen, toll }: Lattice, sources: number[]): Float64Array {
  const distance = new Float64Array(isOpen.length).fill(Infinity);
  const isQueued = new Uint8Array(isOpen.length);
  let frontier = sources.filter((node) => isOpen[node]);
  for (const source of frontier) distance[source] = 0;
  while (frontier.length > 0) {
    const next: number[] = [];
    const reach = (node: number, total: number) => {
      if (total >= distance[node]! - 1e-9) return;
      distance[node] = total;
      if (isQueued[node]) return;
      isQueued[node] = 1;
      next.push(node);
    };
    for (const node of frontier) {
      isQueued[node] = 0;
      const cost = distance[node]!;
      for (let i = 0; i < 6; i += 1) {
        const a = near[node * 6 + i]!;
        if (a < 0 || !isOpen[a]) continue;
        reach(a, cost + 1 + toll[node * 12 + i]!);
        const b = near[node * 6 + ((i + 1) % 6)]!;
        const c = far[node * 6 + i]!;
        if (b >= 0 && c >= 0 && isOpen[b] && isOpen[c]) reach(c, cost + FAR_LENGTH + toll[node * 12 + 6 + i]!);
      }
    }
    frontier = next;
  }
  return distance;
}

function perimeterNear(board: Board, player: number, outline: Point[]): number {
  const step = 0.25;
  let inches = 0;
  outline.forEach((from, i) => {
    const to = outline[(i + 1) % outline.length]!;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.sqrt(dx * dx + dy * dy);
    const parts = Math.max(1, Math.round(length / step));
    for (let k = 0; k < parts; k += 1) {
      const t = (k + 0.5) / parts;
      if (pointZoneDistance(board, player, from.x + dx * t, from.y + dy * t) <= COVER_RANGE + 1e-6) {
        inches += length / parts;
      }
    }
  });
  return inches;
}

/** Llegar a la altura en el primer movimiento ya es lo mismo para ambos: por debajo no se exagera la diferencia. */
const ONE_MOVE = 6;

function spreadOf<T>(players: T[], metric: keyof T & BalanceMetric): number {
  const values = players.map((player) => player[metric] as number);
  const max = Math.max(...values);
  const min = Math.min(...values);
  if (max - min < 1e-9) return 0;
  const isShare = metric === "exposure" || metric === "objectiveView" || metric === "watchedZone";
  if (isShare) return max - min;
  return (max - min) / (metric === "vantageWalk" || metric === "strongholdWalk" ? Math.max(max, ONE_MOVE) : max);
}

const sumOf = (values: number[]): number => values.reduce((sum, value) => sum + value, 0);

/** La parte que no camina: cobertura y líneas de tiro. */
function measureSight(map: MeasurableMap): SightBalance {
  const board = boardOf(map);
  const sight = map.pieces.flatMap((piece) =>
    PIECES[piece.kind].weight === "heavy" ? piece.sight.filter(({ top }) => top > EYE_HEIGHT) : [],
  );
  const isBlocked = sightBlocker(sight.filter(isGroundCover));
  const isHidden = sightBlocker(sight);
  const levels = map.pieces.flatMap((piece) => piece.levels);
  const samples = forEachSeat(board, (player) =>
    zoneSamples(board, 2.2).map((p): Eye => ({ ...toSeat(board, player, p), z: EYE_HEIGHT })),
  );
  const clear = samples.map(() => 0);
  samples.forEach((own, player) => {
    for (let other = player + 1; other < samples.length; other += 1) {
      for (const from of own) {
        for (const to of samples[other]!) {
          if (isBlocked(from, to)) continue;
          clear[player]! += 1;
          clear[other]! += 1;
        }
      }
    }
  });
  const linesPerPlayer = samples[0]!.length ** 2 * (samples.length - 1);
  const players = samples.map((own, player) => {
    let seen = 0;
    for (const from of own) {
      for (const objective of map.objectives) if (!isBlocked(from, objective)) seen += 1;
    }
    const cover = map.pieces.map((piece) => perimeterNear(board, player, piece.outline));
    return {
      coverPieces: cover.filter((inches) => inches > 0).length,
      coverInches: cover.reduce((sum, inches) => sum + inches, 0),
      exposure: clear[player]! / linesPerPlayer,
      objectiveView: seen / (own.length * map.objectives.length),
      watchedZone: watchedShare(own, levels, isHidden),
    };
  });
  const spreads = [
    spreadOf(players, "coverPieces"),
    spreadOf(players, "coverInches"),
    spreadOf(players, "exposure"),
    spreadOf(players, "objectiveView"),
    spreadOf(players, "watchedZone"),
  ];
  return {
    players,
    worstSpread: Math.max(...spreads),
    totalSpread: sumOf(spreads),
    clearLineShare: sumOf(clear) / (linesPerPlayer * samples.length),
  };
}

/** Un operativo trepa a lo que tiene a 1" en horizontal. */
const CLIMB_REACH = 1;

/** Del borde de la huella hacia adentro: lo que ya queda detrás del muro y de la puerta. */
const ROOM_MARGIN = 0.7;

const solidsOf = (piece: MapPiece): Box[] =>
  isVolkusKind(piece.kind) ? [...piece.walls, ...piece.doors] : [piece.footprint];

/** Mide a cada jugador por su cuenta, a partir de la geometría final y sin suponer simetría. */
export function evaluateMap(map: MeasurableMap, sight: SightBalance = measureSight(map)): MapBalance {
  const board = boardOf(map);
  const lattice = walkLattice(
    board,
    map.pieces.flatMap((piece) => piece.walls),
    map.pieces.flatMap((piece) => piece.doors),
  );
  const { points, zoneNodes } = lattice.grid;
  const walks = zoneNodes.map((nodes) => walkFrom(lattice, nodes));

  const walkTo = (player: number, target: Point): number => {
    let best = Infinity;
    points.forEach((p, node) => {
      const dx = p.x - target.x;
      const dy = p.y - target.y;
      const offset = Math.sqrt(dx * dx + dy * dy);
      if (offset <= 1.2) best = Math.min(best, walks[player]![node]! + offset);
    });
    return best;
  };

  const rooms = map.pieces.filter((piece) => isVolkusKind(piece.kind) && PIECES[piece.kind].shape === "room");
  const interiors = rooms.map(({ footprint }) => {
    const inside = { ...footprint, hx: footprint.hx - ROOM_MARGIN, hy: footprint.hy - ROOM_MARGIN };
    return points.flatMap((p, node) => (pointBoxDistance(p.x, p.y, inside) === 0 ? [node] : []));
  });
  const strongholdWalk = (player: number): number => {
    const walksIn = interiors
      .map((nodes) => nodes.reduce((best, node) => Math.min(best, walks[player]![node]!), Infinity))
      .sort((a, b) => a - b)
      .slice(0, 2);
    return walksIn.length === 0 ? 0 : sumOf(walksIn) / walksIn.length;
  };

  const raised = map.pieces.filter((piece) => piece.floor);
  const climbable = points.flatMap((p, node) =>
    raised.some(
      ({ floor, footprint }) =>
        isWithin(p, footprint, CLIMB_REACH + BASE_CLEARANCE + 1e-9) &&
        distanceToPolygon(p, floor!) <= CLIMB_REACH + BASE_CLEARANCE,
    )
      ? [node]
      : [],
  );

  const nodeArea = SIN_60;
  const territory = map.zones.map(() => 0);
  points.forEach((_, node) => {
    let nearest = Infinity;
    for (const walk of walks) nearest = Math.min(nearest, walk[node]!);
    if (nearest === Infinity) return;
    const leaders = walks.flatMap((walk, player) => (walk[node]! <= nearest + 1e-6 ? [player] : []));
    for (const player of leaders) territory[player]! += nodeArea / leaders.length;
  });

  const players = map.zones.map((_, player): PlayerBalance => {
    let rivalGap = Infinity;
    map.zones.forEach((_zone, other) => {
      if (other === player) return;
      for (const node of zoneNodes[other]!) rivalGap = Math.min(rivalGap, walks[player]![node]!);
    });
    const reach = map.objectives.map((objective) => walkTo(player, objective));
    let firstMove = 0;
    walks[player]!.forEach((cost) => {
      if (cost > 0 && cost <= COVER_RANGE + 1e-6) firstMove += nodeArea;
    });
    return {
      ...sight.players[player]!,
      player,
      nearestObjective: Math.min(...reach),
      centerObjective: reach[0]!,
      objectiveTotal: reach.reduce((sum, value) => sum + value, 0),
      rivalGap,
      strongholdWalk: strongholdWalk(player),
      vantageWalk: climbable.reduce((best, node) => Math.min(best, walks[player]![node]!), Infinity),
      territory: territory[player]!,
      firstMove,
    };
  });

  const spread: Record<BalanceMetric, number> = {
    nearestObjective: spreadOf(players, "nearestObjective"),
    centerObjective: spreadOf(players, "centerObjective"),
    objectiveTotal: spreadOf(players, "objectiveTotal"),
    rivalGap: spreadOf(players, "rivalGap"),
    coverPieces: spreadOf(players, "coverPieces"),
    coverInches: spreadOf(players, "coverInches"),
    exposure: spreadOf(players, "exposure"),
    objectiveView: spreadOf(players, "objectiveView"),
    watchedZone: spreadOf(players, "watchedZone"),
    strongholdWalk: spreadOf(players, "strongholdWalk"),
    vantageWalk: spreadOf(players, "vantageWalk"),
    territory: spreadOf(players, "territory"),
    firstMove: spreadOf(players, "firstMove"),
  };

  let narrowestPassage = Infinity;
  map.pieces.forEach((piece, i) => {
    for (const gap of edgeGaps(board, piece.footprint)) {
      if (gap > 1e-6 || gap < -1e-6) narrowestPassage = Math.min(narrowestPassage, gap);
    }
    for (const other of map.pieces.slice(i + 1)) {
      for (const a of solidsOf(piece)) {
        for (const b of solidsOf(other)) {
          if (tooClose(a, b, narrowestPassage)) narrowestPassage = boxDistance(a, b);
        }
      }
    }
  });

  return {
    players,
    spread,
    worstSpread: Math.max(...Object.values(spread)),
    totalSpread: sumOf(Object.values(spread)),
    narrowestPassage,
    clearLineShare: sight.clearLineShare,
  };
}

export interface OwnerFrame {
  /** Unitario desde el centro hacia el jugador. */
  along: Point;
  /** Unitario hacia su izquierda, de pie en su lado y mirando al centro; en 4, hacia su borde largo. */
  left: Point;
}

export function ownerFrame(map: Pick<GeneratedMap, "players" | "variant">, player: number): OwnerFrame {
  const t = seatsOf(map)[player] ?? IDENTITY;
  return {
    along: apply(t, { x: 0, y: -1 }),
    left: apply(t, { x: map.players === 4 ? -1 : 1, y: 0 }),
  };
}

/**
 * Cuánto a la izquierda del centro de la mesa queda el centro de la zona, si las piezas se miden desde ahí. En la
 * mesa rectangular con piezas genéricas eso da las mismas medidas a los tres.
 */
export function zoneAxis(map: Pick<GeneratedMap, "players" | "variant" | "scenario">, player: number): number | null {
  if (map.variant !== "rectangle" || map.scenario === "volkus") return null;
  const shift = seatsOf(map)[player]?.shift ?? { x: 0, y: 0 };
  const { left } = ownerFrame(map, player);
  return shift.x * left.x + shift.y * left.y;
}

/** Desde una línea que sale del jugador hacia el centro. */
function measureFromAxis({ right, left }: Pick<FrameBounds, "right" | "left">): Placement["across"] {
  if (Math.abs(left + right) < 1e-6) return { from: "axis", toward: null, value: 0 };
  if (right >= -1e-6) return { from: "axis", toward: "left", value: toInches(right) };
  if (left <= 1e-6) return { from: "axis", toward: "right", value: toInches(-left) };
  return Number.isInteger(toInches(left))
    ? { from: "overhang", toward: "left", value: toInches(left) }
    : { from: "overhang", toward: "right", value: toInches(-right) };
}

export interface FrameBounds {
  near: number;
  far: number;
  right: number;
  left: number;
}

export function boundsInFrame(points: Point[], frame: OwnerFrame): FrameBounds {
  const along = points.map((p) => p.x * frame.along.x + p.y * frame.along.y);
  const left = points.map((p) => p.x * frame.left.x + p.y * frame.left.y);
  return {
    near: Math.min(...along),
    far: Math.max(...along),
    right: Math.min(...left),
    left: Math.max(...left),
  };
}

export function toInches(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Pieza cuyo piso elevado cubre parte de esta. */
export function pieceAbove(map: GeneratedMap, piece: MapPiece): MapPiece | null {
  if (PIECES[piece.kind].shape !== "block") return null;
  return (
    map.pieces.find(
      ({ id, kind, floor }) =>
        id !== piece.id && PIECES[kind].shape !== "block" && floor !== null && boxOverlapsPolygon(piece.footprint, floor),
    ) ?? null
  );
}

/** Del centro de la mesa al borde del jugador y a sus lados, según hacia dónde mira. */
export function halfTable({ width, height }: Pick<GeneratedMap, "width" | "height">, { along }: OwnerFrame) {
  return Math.abs(along.y) > 0.5 ? { along: height / 2, across: width / 2 } : { along: width / 2, across: height / 2 };
}

/** Las dos medidas que bastan para colocar la pieza. */
export function measurePiece(map: MeasurableMap, piece: MapPiece): Placement {
  const frame = ownerFrame(map, piece.frame);
  const bounds = boundsInFrame(piece.outline, frame);
  const { along: halfH, across: halfW } = halfTable(map, frame);
  const centered = Math.abs(bounds.left + bounds.right) < 1e-6;

  if (map.variant === "hex") {
    return { along: { from: "center", value: toInches(bounds.near) }, across: measureFromAxis(bounds) };
  }

  const along =
    map.variant !== "rectangle" && Math.abs(bounds.near + bounds.far) < 1e-6
      ? ({ from: "center", value: 0 } as const)
      : ({ from: "ownEdge", value: toInches(halfH - bounds.far) } as const);
  const axis = zoneAxis(map, piece.frame);
  if (axis !== null) return { along, across: measureFromAxis({ right: bounds.right - axis, left: bounds.left - axis }) };
  if (map.variant === "quarters") {
    return centered
      ? { along, across: { from: "axis", toward: null, value: 0 } }
      : { along, across: { from: "longEdge", toward: null, value: toInches(halfW - bounds.left) } };
  }
  const fromLeft = toInches(halfW - bounds.left);
  const fromRight = toInches(halfW + bounds.right);
  const isLeftWhole = Number.isInteger(fromLeft);
  const isFromLeft = isLeftWhole === Number.isInteger(fromRight) ? fromLeft <= fromRight : isLeftWhole;
  return isFromLeft
    ? { along, across: { from: "left", toward: null, value: fromLeft } }
    : { along, across: { from: "right", toward: null, value: fromRight } };
}

export interface PieceCount {
  spec: PieceSpec;
  count: number;
}

export function countPieces(map: GeneratedMap): PieceCount[] {
  return Object.values(PIECES).flatMap((spec) => {
    const count = map.pieces.filter((piece) => piece.kind === spec.kind).length;
    return count > 0 ? [{ spec, count }] : [];
  });
}

export function densityLabel(density: MapDensity): string {
  return { low: "Poco terreno", medium: "Terreno medio", high: "Mucho terreno" }[density];
}

export function isMapRecord(value: unknown): value is RoomMapRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.seed === "string" &&
    record.seed.length > 0 &&
    record.seed.length <= 40 &&
    (record.players === 2 || record.players === 3 || record.players === 4) &&
    (record.density === "low" || record.density === "medium" || record.density === "high") &&
    typeof record.generatorVersion === "number" &&
    (record.scenario === undefined || record.scenario === "volkus" || record.scenario === "generic") &&
    (record.board === undefined || record.board === "hex" || record.board === "rectangle")
  );
}
