import { CORNER_ZONE_RADIUS, HEX_RADIUS, PIECES, type GeneratedMap, type MapPiece, type Point } from "../../lib/mapGenerator";
import {
  boardDimensions,
  centerDimensions,
  cornerDimensions,
  objectiveDimensions,
  pieceDimensions,
  zoneDimensions,
  type Dimension,
} from "./dimensions";
import { inches, objectivePlacement, piecePlacement, pieceSize, roundToQuarter, terrainLabel, type Seat } from "./planText";

export interface AssemblyStep {
  id: string;
  title: string;
  subtitle: string;
  lines: string[];
  note: string | null;
  dimensions: Dimension[];
  letter: string | null;
  showsObjectives: "none" | "center" | "all";
}

const list = (names: string[]): string =>
  names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}`;

function tableStep(map: GeneratedMap, seats: Seat[]): AssemblyStep {
  const names = seats.map((seat) => seat.name);
  const lines: Record<GeneratedMap["variant"], string[]> = {
    "short-edge": [
      `Un tablero de ${inches(22)} × ${inches(30)}.`,
      `${list(names)} se ponen en los bordes cortos, frente a frente.`,
    ],
    "long-edge": [
      `Un tablero de ${inches(22)} × ${inches(30)}.`,
      `${list(names)} se ponen en los bordes largos, frente a frente.`,
    ],
    hex: [
      `Une dos tableros por su lado de ${inches(30)}: la mesa queda de ${inches(30)} × ${inches(44)}.`,
      `Se juega dentro del hexágono; las puntas de la mesa quedan fuera.`,
    ],
    rectangle: [
      `Une dos tableros por su lado de ${inches(30)}: la mesa queda de ${inches(30)} × ${inches(44)} y se usa completa.`,
      `${names[0]} se pone en un borde corto; ${names[1]} y ${names[2]}, en los bordes largos, frente a frente.`,
    ],
    quarters: [
      `Une dos tableros por su lado de ${inches(30)}: la mesa queda de ${inches(30)} × ${inches(44)}.`,
      `Cada quien toma una esquina: ${names[0]} y ${names[1]} comparten un borde corto, ${names[2]} y ${names[3]} el otro.`,
    ],
  };
  return {
    id: "table",
    title: "La mesa",
    subtitle: map.players === 2 ? "Un tablero" : "Dos tableros unidos",
    lines: lines[map.variant],
    note: null,
    dimensions: boardDimensions(map),
    letter: null,
    showsObjectives: "none",
  };
}

function centerStep(map: GeneratedMap, seats: Seat[]): AssemblyStep {
  if (map.variant === "rectangle") return rectangleCenterStep(map, seats);
  return {
    id: "center",
    title: "El centro",
    subtitle: "Objetivo 1",
    lines: [
      map.players === 2
        ? `A ${inches(map.width / 2)} de un borde y ${inches(map.height / 2)} del otro.`
        : `En la junta de los dos tableros, a ${inches(15)} de cada borde largo.`,
      "Ahí va el objetivo 1. Los demás objetivos se miden desde este punto.",
    ],
    note: null,
    dimensions: centerDimensions(map),
    letter: null,
    showsObjectives: "center",
  };
}

function rectangleCenterStep(map: GeneratedMap, seats: Seat[]): AssemblyStep {
  return {
    id: "center",
    title: "Objetivo 1",
    subtitle: "A la misma distancia de las tres zonas",
    lines: [
      `A ${inches(map.width / 2)} de cada borde largo y a ${inches(Math.abs(map.objectives[0]?.y ?? 0))} de la junta de los tableros, hacia ${seats[0]?.name}.`,
      "Los demás objetivos se miden desde el centro de la mesa, que está en la junta.",
    ],
    note: null,
    dimensions: centerDimensions(map),
    letter: null,
    showsObjectives: "center",
  };
}

function cornersStep(map: GeneratedMap, seats: Seat[]): AssemblyStep {
  const top = roundToQuarter(map.height / 2 - HEX_RADIUS);
  const side = roundToQuarter(map.height / 2 + HEX_RADIUS / 2);
  return {
    id: "corners",
    title: "Las tres esquinas",
    subtitle: "Un punto por jugador",
    lines: [
      `${seats[0]?.name}: a media mesa, a ${inches(top)} del borde corto.`,
      `${seats[1]?.name} y ${seats[2]?.name}: en los bordes largos, a ${inches(side)} de ese borde corto.`,
      `De esquina a esquina debe haber ${inches(30)}.`,
    ],
    note: "Deja una cinta del centro a tu esquina: es tu línea y desde ella mides lo tuyo.",
    dimensions: cornerDimensions(map),
    letter: null,
    showsObjectives: "center",
  };
}

function rectangleZoneLines({ zones, width, height, scenario }: GeneratedMap, seats: Seat[]): string[] {
  const [short, long] = zones;
  if (!short || !long) return [];
  const free = height / 2 - Math.max(...long.outline.map((p) => p.y));
  return [
    `Cada zona ocupa ${inches(short.width)} de su borde y entra ${inches(short.depth)}.`,
    `${seats[0]?.name}: al centro del borde corto, a ${inches((width - short.width) / 2)} de cada esquina.`,
    `${seats[1]?.name} y ${seats[2]?.name}: en los bordes largos, a ${inches(free)} del otro borde corto.`,
    ...(scenario === "volkus" ? [] : [`Marca la línea media de tu zona, a ${inches(short.width / 2)} de cada lado: desde ahí se miden las piezas.`]),
  ];
}

function zonesStep(map: GeneratedMap, seats: Seat[]): AssemblyStep {
  const depth = map.zones[0]?.depth ?? 0;
  const line =
    map.variant === "hex"
      ? `Tu zona es todo lo que quede a ${inches(CORNER_ZONE_RADIUS)} o menos de tu esquina.`
      : map.variant === "quarters"
        ? `Tu zona es un rectángulo en tu esquina: ${inches(12)} por el borde largo y ${inches(6)} por el corto.`
        : `Tu zona entra ${inches(depth)} desde tu borde, a todo lo ancho.`;
  return {
    id: "zones",
    title: "Zonas de despliegue",
    subtitle: "Iguales para todos",
    lines: map.variant === "rectangle" ? rectangleZoneLines(map, seats) : [line],
    note: null,
    dimensions: zoneDimensions(map),
    letter: null,
    showsObjectives: "center",
  };
}

function objectivesStep(map: GeneratedMap, seats: Seat[]): AssemblyStep {
  const mine = map.objectives.find((objective) => objective.owner === 0);
  const each = map.objectives.flatMap((objective) =>
    objective.owner === null ? [] : [`${seats[objective.owner]?.name}. ${objectivePlacement(map, objective)}`],
  );
  const numbers = map.objectives.filter((o) => o.owner !== null).map((o) => String(o.number));
  return {
    id: "objectives",
    title: `Objetivos ${list(numbers)}`,
    subtitle: "Uno por jugador",
    lines: map.variant === "rectangle" ? each : mine ? [objectivePlacement(map, mine)] : [],
    note: "Se mide al centro de la ficha, de pie en tu lado y mirando al centro.",
    dimensions: objectiveDimensions(map),
    letter: null,
    showsObjectives: "all",
  };
}

function whoPlaces(map: GeneratedMap, copies: MapPiece[], seats: Seat[]): string {
  if (map.scenario !== "volkus") return copies[0]?.owner === null ? "Dos, compartidas" : "Una por jugador";
  const names = copies.map(({ frame }) => seats[frame]?.name ?? `Jugador ${frame + 1}`);
  return copies.length === 1 ? `Desde el lado de ${names[0]}` : `Una para cada quien: ${list(names)}`;
}

function pieceSteps(map: GeneratedMap, seats: Seat[]): AssemblyStep[] {
  const letters = [...new Set(map.pieces.map((piece) => piece.letter))];
  return letters.flatMap((letter) => {
    const copies = map.pieces.filter((piece) => piece.letter === letter);
    const first = copies[0];
    if (!first) return [];
    return [
      {
        id: `piece-${letter}`,
        title: map.scenario === "volkus" ? PIECES[first.kind].name : `${letter}. ${PIECES[first.kind].name}`,
        subtitle: whoPlaces(map, copies, seats),
        lines: piecePlacement(map, first, copies.length === 1 ? "su" : "tu"),
        note: `${pieceSize(first)}. ${terrainLabel(first.kind)}.`,
        dimensions: copies.flatMap((piece) => pieceDimensions(map, piece, false)),
        letter,
        showsObjectives: "all" as const,
      },
    ];
  });
}

export function assemblySteps(map: GeneratedMap, seats: Seat[]): AssemblyStep[] {
  return [
    tableStep(map, seats),
    centerStep(map, seats),
    ...(map.variant === "hex" ? [cornersStep(map, seats)] : []),
    zonesStep(map, seats),
    objectivesStep(map, seats),
    ...pieceSteps(map, seats),
  ];
}

export function framePoints(dimensions: Dimension[], outlines: Point[][]): Point[] {
  return [...dimensions.flatMap((d) => [d.from, d.to]), ...outlines.flat()];
}
