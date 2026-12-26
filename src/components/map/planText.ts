import { playersByZone } from "../../lib/deployment";
import type { PlayerRecord } from "../../types/game";
import {
  PIECES,
  boundsInFrame,
  densityLabel,
  measurePiece,
  ownerFrame,
  pieceAbove,
  zoneAxis,
  type GeneratedMap,
  type MapObjective,
  type MapPiece,
  type MapPlayers,
  type OwnerFrame,
  type Placement,
  type Point,
} from "../../lib/mapGenerator";

export interface Seat {
  index: number;
  tag: string;
  name: string;
  color: string;
}

const SPARE_COLORS = ["var(--accent)", "var(--conceal)", "var(--life)", "var(--amber)"];

/** Cada puesto es una zona del mapa: la que eligió cada jugador o, sin elección, la de su orden. */
export function seatsFor(
  players: PlayerRecord[],
  count: MapPlayers,
  zones?: Readonly<Record<string, number>> | null,
): Seat[] {
  return playersByZone(players, count, zones).map((player, index) => {
    return {
      index,
      tag: `J${index + 1}`,
      name: player?.displayName ?? (count === 2 ? "Rival" : `Jugador ${index + 1}`),
      color: player?.colorHex ?? SPARE_COLORS[index] ?? "var(--accent)",
    };
  });
}

const QUARTERS = ["", "¼", "½", "¾"];

/** Pulgadas con fracción de cinta métrica; si no cae en cuartos, un decimal. */
export function inches(value: number): string {
  const quarters = Math.round(value * 4);
  if (Math.abs(value * 4 - quarters) > 0.02) return `${value.toFixed(1)}"`;
  const whole = Math.floor(quarters / 4);
  const fraction = QUARTERS[quarters % 4] ?? "";
  return `${whole === 0 && fraction ? "" : whole}${fraction}"`;
}

export const roundToQuarter = (value: number): number => Math.round(value * 4) / 4;

export const VOLKUS_NAME = "Killzone: Volkus";

export function pieceSize(piece: Pick<MapPiece, "kind">): string {
  const spec = PIECES[piece.kind];
  const footprint = `${inches(spec.width)} × ${inches(spec.depth)}`;
  return spec.height === null ? footprint : `${footprint}, ${inches(spec.height)} de alto`;
}

export function terrainLabel(kind: MapPiece["kind"]): string {
  const spec = PIECES[kind];
  const weight = spec.weight === "heavy" ? "Pesado" : "Ligero";
  if (spec.shape !== "block" && spec.vantage) return `${weight}, con piso elevado`;
  return spec.vantage ? `${weight}, con techo elevado` : weight;
}

export function mapSummary(map: Pick<GeneratedMap, "code" | "players" | "density" | "scenario" | "variant">): string {
  const terrain = map.scenario === "volkus" ? VOLKUS_NAME : densityLabel(map.density).toLowerCase();
  const table = map.variant === "rectangle" ? ", mesa rectangular" : "";
  return `Mapa ${map.code} para ${map.players} jugadores, ${terrain}${table}`;
}

/** Las mismas frases sirven para quien monta su pieza ("tu") y para describir la de otro ("su"). */
type Possessive = "tu" | "su";

const fromEdge = (value: number, edge: string): string =>
  value === 0 ? `Pegada a ${edge}` : `${inches(value)} desde ${edge}`;

function axisLine({ from, toward, value }: Placement["across"], line: string): string {
  const side = toward === "left" ? "izquierda" : "derecha";
  if (from === "overhang") return `Cruza ${line} y asoma ${inches(value)} a la ${side}`;
  if (toward === null) return `Centrada en ${line}`;
  return value === 0 ? `Pegada a ${line}, por la ${side}` : `${inches(value)} a la ${side} de ${line}`;
}

function placementLines(map: GeneratedMap, piece: MapPiece, your: Possessive): string[] {
  const { along, across } = measurePiece(map, piece);
  if (map.variant === "hex") {
    return [`${inches(along.value)} desde el centro hacia ${your} esquina`, axisLine(across, `${your} línea`)];
  }
  if (zoneAxis(map, piece.frame) !== null) {
    return [fromEdge(along.value, `${your} borde`), axisLine(across, `la línea media de ${your} zona`)];
  }
  if (map.variant === "quarters") {
    return [
      along.from === "center"
        ? "Centrada en la junta de los dos tableros"
        : fromEdge(along.value, piece.owner === null ? "cada borde corto" : `${your} borde corto`),
      across.from === "axis"
        ? "Centrada en la línea que une los bordes cortos"
        : fromEdge(across.value, piece.owner === null ? "cada borde largo" : `${your} borde largo`),
    ];
  }
  return [
    along.from === "center" ? "Centrada en la línea media de la mesa" : fromEdge(along.value, `${your} borde`),
    fromEdge(across.value, `${your} lateral ${across.from === "left" ? "izquierdo" : "derecho"}`),
  ];
}

function facingLines(map: GeneratedMap, piece: MapPiece, your: Possessive): string[] {
  const spec = PIECES[piece.kind];
  const frame = ownerFrame(map, piece.frame);
  const home = `${your} ${{ hex: "esquina", quarters: "borde corto", "short-edge": "borde", "long-edge": "borde", rectangle: "borde" }[map.variant]}`;
  const [left, right] = map.variant === "quarters" ? [`${your} borde largo`, "la línea media"] : [`${your} izquierda`, `${your} derecha`];
  const offset = (p: Point) => {
    const dx = p.x - piece.center.x;
    const dy = p.y - piece.center.y;
    return {
      along: dx * frame.along.x + dy * frame.along.y,
      across: dx * frame.left.x + dy * frame.left.y,
    };
  };
  const corner = piece.outline[0];
  if (spec.shape === "corner" && corner) {
    const { along, across } = offset(corner);
    const angle = `El ángulo de la L mira hacia ${along > 0 ? home : "el centro"} y ${across > 0 ? left : right}`;
    return spec.width === spec.depth ? [angle] : [angle, lengthwiseLine(piece, frame, home)];
  }
  const door = piece.doors[0];
  if (spec.shape === "room" && door) {
    const { along, across } = offset({ x: door.cx, y: door.cy });
    const runsAlong = Math.abs(door.ux * frame.along.x + door.uy * frame.along.y) > 0.5;
    const isFacingAlong = runsAlong ? door.hy > door.hx : door.hx > door.hy;
    const side = isFacingAlong ? (along > 0 ? home : "el centro") : across > 0 ? left : right;
    return [`La puerta da hacia ${side}`];
  }
  if (spec.width === spec.depth) return [];
  return [lengthwiseLine(piece, frame, home)];
}

function lengthwiseLine(piece: MapPiece, frame: OwnerFrame, home: string): string {
  const bounds = boundsInFrame(piece.outline, frame);
  const isLengthwise = bounds.far - bounds.near > bounds.left - bounds.right;
  return isLengthwise ? `Su lado largo apunta hacia ${home}` : `Atravesada, de frente a ${home}`;
}

export function piecePlacement(map: GeneratedMap, piece: MapPiece, your: Possessive): string[] {
  const above = pieceAbove(map, piece);
  return [
    ...placementLines(map, piece, your),
    ...facingLines(map, piece, your),
    ...(above ? [`Entra bajo el piso elevado de ${PIECES[above.kind].name}`] : []),
  ];
}

export function objectivePlacement(map: GeneratedMap, objective: MapObjective): string {
  const { along, across } = objective;
  const target = map.variant === "hex" ? "tu esquina" : map.variant === "quarters" ? "tu borde corto" : "tu borde";
  const side =
    map.variant === "quarters" ? "hacia tu borde largo" : across > 0 ? "a tu izquierda" : "a tu derecha";
  const parts = [
    along === 0 ? null : `${inches(Math.abs(along))} hacia ${along > 0 ? target : "el borde de enfrente"}`,
    across === 0 ? null : `${inches(Math.abs(across))} ${side}`,
  ].filter((part) => part !== null);
  return `Desde el centro: ${parts.join(" y ")}`;
}
