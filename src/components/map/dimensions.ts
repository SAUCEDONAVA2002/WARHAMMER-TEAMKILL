import {
  CORNER_ZONE_RADIUS,
  HEX_RADIUS,
  boundsInFrame,
  halfTable,
  measurePiece,
  ownerFrame,
  zoneAxis,
  type FrameBounds,
  type GeneratedMap,
  type MapPiece,
  type OwnerFrame,
  type Placement,
  type Point,
} from "../../lib/mapGenerator";
import { inches, roundToQuarter } from "./planText";

/** Cota en pulgadas de mesa; el plano decide cómo dibujarla según el acercamiento. */
export interface Dimension {
  id: string;
  from: Point;
  to: Point;
  label: string;
  tone: "position" | "size" | "guide";
  extensions: Array<readonly [Point, Point]>;
}

const at = (frame: OwnerFrame, along: number, left: number): Point => ({
  x: frame.along.x * along + frame.left.x * left,
  y: frame.along.y * along + frame.left.y * left,
});

function dimension(
  id: string,
  from: Point,
  to: Point,
  label: string,
  tone: Dimension["tone"],
  extensions: Dimension["extensions"] = [],
): Dimension {
  return { id, from, to, label, tone, extensions };
}

/** Hasta dónde llega la medida que sale de una línea: la cara más cercana o, si la pieza la cruza, la que asoma. */
const axisFace = (box: FrameBounds, { from, toward }: Placement["across"]): number =>
  (toward === "left") === (from === "overhang") ? box.left : box.right;

export function pieceDimensions(map: GeneratedMap, piece: MapPiece, withSize: boolean): Dimension[] {
  const frame = ownerFrame(map, piece.frame);
  const box = boundsInFrame(piece.outline, frame);
  const { along, across } = measurePiece(map, piece);
  const middle = (box.near + box.far) / 2;
  const side = (box.left + box.right) / 2;
  const { along: halfH, across: halfW } = halfTable(map, frame);
  const list: Dimension[] = [];

  if (map.variant === "hex") {
    list.push(
      dimension(`${piece.id}-along`, at(frame, 0, 0), at(frame, box.near, 0), inches(along.value), "position", [
        [at(frame, box.near, 0), at(frame, box.near, side)],
      ]),
    );
    if (across.value > 0) {
      list.push(
        dimension(`${piece.id}-across`, at(frame, middle, 0), at(frame, middle, axisFace(box, across)), inches(across.value), "position", [
          [at(frame, box.near, 0), at(frame, middle + 0.6, 0)],
        ]),
      );
    }
  } else {
    if (along.from === "ownEdge" && along.value > 0) {
      list.push(
        dimension(`${piece.id}-along`, at(frame, halfH, side), at(frame, box.far, side), inches(along.value), "position"),
      );
    }
    const axis = zoneAxis(map, piece.frame);
    if (axis !== null && across.value > 0) {
      list.push(
        dimension(`${piece.id}-across`, at(frame, middle, axis), at(frame, middle, axisFace(box, across)), inches(across.value), "position", [
          [at(frame, halfH, axis), at(frame, middle - 0.6, axis)],
        ]),
      );
    } else if (across.value > 0) {
      const fromRight = across.from === "right";
      list.push(
        dimension(
          `${piece.id}-across`,
          at(frame, middle, fromRight ? -halfW : halfW),
          at(frame, middle, fromRight ? box.right : box.left),
          inches(across.value),
          "position",
        ),
      );
    }
  }

  if (withSize) {
    const gap = 1.1;
    const outer = Math.abs(box.left) > Math.abs(box.right) ? box.right - gap : box.left + gap;
    const outerFace = outer > side ? box.left : box.right;
    const inner = map.variant === "hex" ? box.far + gap : box.near - gap;
    const innerFace = map.variant === "hex" ? box.far : box.near;
    list.push(
      dimension(`${piece.id}-length`, at(frame, box.near, outer), at(frame, box.far, outer), inches(box.far - box.near), "size", [
        [at(frame, box.near, outerFace), at(frame, box.near, outer)],
        [at(frame, box.far, outerFace), at(frame, box.far, outer)],
      ]),
      dimension(`${piece.id}-width`, at(frame, inner, box.right), at(frame, inner, box.left), inches(box.left - box.right), "size", [
        [at(frame, innerFace, box.right), at(frame, inner, box.right)],
        [at(frame, innerFace, box.left), at(frame, inner, box.left)],
      ]),
    );
  }
  return list;
}

/** Como en los mapas oficiales: cada objetivo se acota desde las líneas del centro. */
export function objectiveDimensions(map: GeneratedMap): Dimension[] {
  return map.objectives.flatMap((objective) => {
    if (objective.owner === null) return [];
    const frame = ownerFrame(map, objective.owner);
    const { along, across } = objective;
    const spot = at(frame, along, across);
    const base = map.variant === "hex" ? at(frame, 0, 0) : at(frame, 0, across);
    const top = map.variant === "hex" ? at(frame, along, 0) : spot;
    const list: Dimension[] = [];
    if (along !== 0) list.push(dimension(`${objective.id}-along`, base, top, inches(along), "position"));
    if (across !== 0) {
      list.push(
        dimension(`${objective.id}-across`, at(frame, along, 0), spot, inches(Math.abs(across)), "position"),
      );
    }
    return list;
  });
}

export function cornerDimensions(map: GeneratedMap): Dimension[] {
  const halfH = map.height / 2;
  const [first, second, third] = map.zones.map((zone) => zone.anchor);
  if (!first || !second || !third) return [];
  const top = roundToQuarter(halfH - HEX_RADIUS);
  const side = roundToQuarter(halfH + HEX_RADIUS / 2);
  return [
    dimension("corner-top", { x: 0, y: -halfH }, first, inches(top), "position"),
    dimension("corner-right", { x: second.x - 0.7, y: -halfH }, { x: second.x - 0.7, y: second.y }, inches(side), "position"),
    dimension("corner-left", { x: third.x + 0.7, y: -halfH }, { x: third.x + 0.7, y: third.y }, inches(side), "position"),
    dimension("corner-span", third, second, inches(30), "guide"),
  ];
}

/** Por fuera del hexágono, sobre el lado que tiene mesa libre para no tapar la zona. */
const ZONE_SIDE_TOWARD: Point[] = [
  { x: (HEX_RADIUS * 3 ** 0.5) / 2, y: -HEX_RADIUS / 2 },
  { x: 0, y: HEX_RADIUS },
  { x: 0, y: HEX_RADIUS },
];

function zoneSideDimension(map: GeneratedMap, player: number, toward: Point): Dimension {
  const corner = map.zones[player]?.anchor ?? { x: 0, y: 0 };
  const length = Math.hypot(toward.x - corner.x, toward.y - corner.y);
  const along = { x: (toward.x - corner.x) / length, y: (toward.y - corner.y) / length };
  const end = { x: corner.x + along.x * CORNER_ZONE_RADIUS, y: corner.y + along.y * CORNER_ZONE_RADIUS };
  const isLeftOut = -along.y * corner.x + along.x * corner.y > 0;
  const out = isLeftOut ? { x: -along.y, y: along.x } : { x: along.y, y: -along.x };
  const shift = (p: Point, by: number): Point => ({ x: p.x + out.x * by, y: p.y + out.y * by });
  return dimension(`zone-${player}`, shift(corner, 1.4), shift(end, 1.4), inches(CORNER_ZONE_RADIUS), "position", [
    [corner, shift(corner, 1.8)],
    [end, shift(end, 1.8)],
  ]);
}

export function zoneDimensions(map: GeneratedMap): Dimension[] {
  const halfW = map.width / 2;
  const halfH = map.height / 2;
  const zone = map.zones[0];
  if (!zone) return [];

  if (map.variant === "hex") {
    const [first, second, third] = map.zones.map((z) => z.anchor);
    if (!first || !second || !third) return [];
    const along = (from: Point, to: Point, distance: number): Point => ({
      x: from.x + ((to.x - from.x) * distance) / 30,
      y: from.y + ((to.y - from.y) * distance) / 30,
    });
    const reach = CORNER_ZONE_RADIUS;
    return [
      ...ZONE_SIDE_TOWARD.map((toward, player) => zoneSideDimension(map, player, toward)),
      dimension("gap-12", along(first, second, reach), along(first, second, 30 - reach), inches(16), "guide"),
      dimension("gap-23", along(second, third, reach), along(second, third, 30 - reach), inches(16), "guide"),
      dimension("gap-31", along(third, first, reach), along(third, first, 30 - reach), inches(16), "guide"),
    ];
  }

  if (map.variant === "quarters") {
    const inner = -halfH + zone.depth;
    const edge = -halfW + zone.width;
    return [
      dimension("zone-depth", { x: edge + 1.3, y: -halfH }, { x: edge + 1.3, y: inner }, inches(zone.depth), "position", [
        [{ x: edge, y: inner }, { x: edge + 1.7, y: inner }],
      ]),
      dimension("zone-width", { x: -halfW, y: inner + 1.3 }, { x: edge, y: inner + 1.3 }, inches(zone.width), "position", [
        [{ x: edge, y: inner }, { x: edge, y: inner + 1.7 }],
      ]),
      dimension("gap-short", { x: edge, y: halfH - 6 }, { x: -edge, y: halfH - 6 }, inches(map.width - zone.width * 2), "guide"),
      dimension("gap-long", { x: halfW - 3, y: inner }, { x: halfW - 3, y: -inner }, inches(map.height - zone.depth * 2), "guide"),
    ];
  }

  if (map.variant === "rectangle") return rectangleZoneDimensions(map);

  const x = halfW - 2.5;
  const inner = -halfH + zone.depth;
  return [
    dimension("zone-depth-1", { x: -x, y: -halfH }, { x: -x, y: inner }, inches(zone.depth), "position"),
    dimension("zone-depth-2", { x, y: halfH }, { x, y: -inner }, inches(zone.depth), "position"),
    dimension("gap", { x: -x, y: inner }, { x: -x, y: -inner }, inches(map.height - zone.depth * 2), "guide"),
  ];
}

function rectangleZoneDimensions(map: GeneratedMap): Dimension[] {
  const halfW = map.width / 2;
  const halfH = map.height / 2;
  const [short, right, left] = map.zones.map((zone) => {
    const xs = zone.outline.map((p) => p.x);
    const ys = zone.outline.map((p) => p.y);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  });
  if (!short || !right || !left) return [];
  const width = inches(short.x1 - short.x0);
  const depth = inches(short.y1 - short.y0);
  return [
    dimension("zone-side", { x: -halfW, y: -halfH + 3 }, { x: short.x0, y: -halfH + 3 }, inches(halfW + short.x0), "position"),
    dimension("zone-width", { x: short.x0, y: short.y1 + 1.3 }, { x: short.x1, y: short.y1 + 1.3 }, width, "position", [
      [{ x: short.x0, y: short.y1 }, { x: short.x0, y: short.y1 + 1.7 }],
      [{ x: short.x1, y: short.y1 }, { x: short.x1, y: short.y1 + 1.7 }],
    ]),
    dimension("zone-depth", { x: short.x1 + 1.3, y: -halfH }, { x: short.x1 + 1.3, y: short.y1 }, depth, "position", [
      [{ x: short.x1, y: short.y1 }, { x: short.x1 + 1.7, y: short.y1 }],
    ]),
    dimension("zone-right", { x: right.x0 + 3, y: halfH }, { x: right.x0 + 3, y: right.y1 }, inches(halfH - right.y1), "position"),
    dimension("zone-left", { x: left.x1 - 3, y: halfH }, { x: left.x1 - 3, y: left.y1 }, inches(halfH - left.y1), "position"),
    dimension("zone-length", { x: left.x1 + 1.3, y: left.y0 }, { x: left.x1 + 1.3, y: left.y1 }, width, "position", [
      [{ x: left.x1, y: left.y0 }, { x: left.x1 + 1.7, y: left.y0 }],
      [{ x: left.x1, y: left.y1 }, { x: left.x1 + 1.7, y: left.y1 }],
    ]),
    dimension("gap", { x: left.x1, y: left.y1 - 3 }, { x: right.x0, y: left.y1 - 3 }, inches(right.x0 - left.x1), "guide"),
  ];
}

export function centerDimensions(map: GeneratedMap): Dimension[] {
  const y = map.objectives[0]?.y ?? 0;
  return [
    dimension("center-x", { x: -map.width / 2, y }, { x: 0, y }, inches(map.width / 2), "position"),
    dimension("center-y", { x: 0, y: -map.height / 2 }, { x: 0, y }, inches(map.height / 2 + y), "position"),
  ];
}

export function boardDimensions(map: GeneratedMap): Dimension[] {
  const halfW = map.width / 2;
  const halfH = map.height / 2;
  return [
    dimension("board-w", { x: -halfW, y: halfH - 2 }, { x: halfW, y: halfH - 2 }, inches(map.width), "position"),
    dimension("board-h", { x: halfW - 2, y: -halfH }, { x: halfW - 2, y: halfH }, inches(map.height), "position"),
  ];
}
