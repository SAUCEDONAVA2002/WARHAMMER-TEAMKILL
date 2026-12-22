import type { PlayerRecord } from "../../types/game";
import {
  PIECES,
  boundsInFrame,
  densityLabel,
  measurePiece,
  ownerFrame,
  type GeneratedMap,
  type MapObjective,
  type MapPiece,
  type MapPlayers,
} from "../../lib/mapGenerator";

export interface Seat {
  index: number;
  tag: string;
  name: string;
  color: string;
}

const SPARE_COLORS = ["var(--accent)", "var(--conceal)", "var(--life)", "var(--amber)"];

/** En 2 contra 2 los compañeros quedan juntos: los puestos 1 y 2 comparten borde corto. */
export function seatsFor(players: PlayerRecord[], count: MapPlayers): Seat[] {
  const active = players
    .filter((player) => !player.isSpectator)
    .sort(
      (a, b) => (a.teamGroup ?? "").localeCompare(b.teamGroup ?? "") || a.teamSlot - b.teamSlot,
    );
  return Array.from({ length: count }, (_, index) => {
    const player = active[index];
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

export function pieceSize(piece: Pick<MapPiece, "kind">): string {
  const spec = PIECES[piece.kind];
  return `${inches(spec.width)} × ${inches(spec.depth)}, ${inches(spec.height)} de alto`;
}

export function terrainLabel(kind: MapPiece["kind"]): string {
  const spec = PIECES[kind];
  const weight = spec.weight === "heavy" ? "Pesado" : "Ligero";
  if (kind === "ruin") return `${weight}, con piso elevado`;
  return spec.vantage ? `${weight}, con techo elevado` : weight;
}

export function mapSummary(map: Pick<GeneratedMap, "code" | "players" | "density">): string {
  return `Mapa ${map.code} para ${map.players} jugadores, ${densityLabel(map.density).toLowerCase()}`;
}

/** Las mismas frases sirven para quien monta su pieza ("tu") y para describir la de otro ("su"). */
type Possessive = "tu" | "su";

const fromEdge = (value: number, edge: string): string =>
  value === 0 ? `Pegada a ${edge}` : `${inches(value)} desde ${edge}`;

function placementLines(map: GeneratedMap, piece: MapPiece, your: Possessive): string[] {
  const { along, across } = measurePiece(map, piece);
  if (map.variant === "hex") {
    const side = across.toward === "left" ? "izquierda" : "derecha";
    return [
      `${inches(along.value)} desde el centro hacia ${your} esquina`,
      across.toward === null
        ? `Centrada en ${your} línea`
        : across.value === 0
          ? `Pegada a ${your} línea, por la ${side}`
          : `${inches(across.value)} a la ${side} de ${your} línea`,
    ];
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
    fromEdge(along.value, `${your} borde`),
    fromEdge(across.value, `${your} lateral ${across.from === "left" ? "izquierdo" : "derecho"}`),
  ];
}

function facingLines(map: GeneratedMap, piece: MapPiece, your: Possessive): string[] {
  const spec = PIECES[piece.kind];
  const frame = ownerFrame(map.players, piece.frame);
  const home = `${your} ${{ hex: "esquina", quarters: "borde corto", "short-edge": "borde", "long-edge": "borde" }[map.variant]}`;
  if (piece.kind === "ruin") {
    const corner = piece.outline[0];
    if (!corner) return [];
    const dx = corner.x - piece.center.x;
    const dy = corner.y - piece.center.y;
    const isHome = dx * frame.along.x + dy * frame.along.y > 0;
    const isLeft = dx * frame.left.x + dy * frame.left.y > 0;
    const [left, right] = map.variant === "quarters" ? [`${your} borde largo`, "la línea media"] : [`${your} izquierda`, `${your} derecha`];
    return [`El ángulo de la L mira hacia ${isHome ? home : "el centro"} y ${isLeft ? left : right}`];
  }
  if (spec.width === spec.depth) return [];
  const bounds = boundsInFrame(piece.outline, frame);
  const isLengthwise = bounds.far - bounds.near > bounds.left - bounds.right;
  return [isLengthwise ? `De punta hacia ${home}` : `Atravesada, de frente a ${home}`];
}

export function piecePlacement(map: GeneratedMap, piece: MapPiece, your: Possessive): string[] {
  return [...placementLines(map, piece, your), ...facingLines(map, piece, your)];
}

export function objectivePlacement(map: GeneratedMap, objective: MapObjective): string {
  const { along, across } = objective;
  const target = map.variant === "hex" ? "tu esquina" : map.variant === "quarters" ? "tu borde corto" : "tu borde";
  const side =
    map.variant === "quarters" ? "hacia tu borde largo" : across > 0 ? "a tu izquierda" : "a tu derecha";
  const parts = [
    along === 0 ? null : `${inches(along)} hacia ${target}`,
    across === 0 ? null : `${inches(Math.abs(across))} ${side}`,
  ].filter((part) => part !== null);
  return `Desde el centro: ${parts.join(" y ")}`;
}
