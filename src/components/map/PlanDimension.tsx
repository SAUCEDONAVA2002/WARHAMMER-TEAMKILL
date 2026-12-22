import type { CSSProperties } from "react";
import type { Point } from "../../lib/mapGenerator";
import type { Dimension } from "./dimensions";

export interface PlotBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Rectángulo en pantalla, medido desde su centro. */
export interface Plate {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlacedDimension {
  dimension: Dimension;
  a: Point;
  b: Point;
  arrow: number;
  fontSize: number;
  plate: Plate;
}

const GLYPH_WIDTH = 0.56;
/** Cuánto se aleja la cifra de su línea, en alturas de cifra, cuando el sitio normal está ocupado. */
const LABEL_REACH = [1, 1.6, 2.3];
const TONE_PRIORITY: Record<Dimension["tone"], number> = { position: 0, guide: 1, size: 2 };

export const platesOverlap = (p: Plate, q: Plate): boolean =>
  Math.abs(p.x - q.x) * 2 < p.width + q.width && Math.abs(p.y - q.y) * 2 < p.height + q.height;

/** Tramo de la cota que se ve ahora mismo; ahí se pone la cifra aunque el plano esté ampliado. */
function visiblePart(a: Point, b: Point, bounds: PlotBounds): readonly [number, number] | null {
  let start = 0;
  let end = 1;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  for (const [delta, room] of [
    [-dx, a.x - bounds.left],
    [dx, bounds.right - a.x],
    [-dy, a.y - bounds.top],
    [dy, bounds.bottom - a.y],
  ] as const) {
    if (Math.abs(delta) < 1e-6) {
      if (room < 0) return null;
      continue;
    }
    const t = room / delta;
    if (delta < 0) start = Math.max(start, t);
    else end = Math.min(end, t);
  }
  return start < end ? [start, end] : null;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** La línea de extensión sale de la pieza: la cifra va por ese mismo lado para no taparla. */
function outwardSide(dimension: Dimension, project: (p: Point) => Point, dx: number, dy: number): number | null {
  const extension = dimension.extensions[0];
  if (dimension.tone !== "size" || !extension) return null;
  const [from, to] = extension.map(project);
  return from && to ? Math.sign((to.x - from.x) * -dy + (to.y - from.y) * dx) || null : null;
}

function place(
  dimension: Dimension,
  project: (p: Point) => Point,
  bounds: PlotBounds,
  isLarge: boolean,
  taken: Plate[],
): PlacedDimension | null {
  const a = project(dimension.from);
  const b = project(dimension.to);
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length < 1) return null;
  const visible = visiblePart(a, b, bounds);
  if (!visible) return null;

  const dx = (b.x - a.x) / length;
  const dy = (b.y - a.y) / length;
  const fontSize = dimension.tone === "size" ? (isLarge ? 16 : 13) : isLarge ? 20 : 14;
  const width = dimension.label.length * fontSize * GLYPH_WIDTH + 8;
  const height = fontSize + 5;
  const arrow = isLarge ? 9 : 6;
  const alongHalf = (Math.abs(dx) * width + Math.abs(dy) * height) / 2;
  const acrossHalf = (Math.abs(dy) * width + Math.abs(dx) * height) / 2 + 5;

  const [start, end] = [visible[0] * length, visible[1] * length];
  const margin = alongHalf + arrow + 3;
  const spots: Point[] = [];
  const put = (along: number, across: number) =>
    spots.push({ x: a.x + dx * along - dy * across, y: a.y + dy * along + dx * across });
  if (end - start > margin * 2) {
    for (const t of [0.5, 0.35, 0.65, 0, 1]) put(start + margin + (end - start - margin * 2) * t, 0);
  }
  const middle = (start + end) / 2;
  const side = outwardSide(dimension, project, dx, dy) ?? (dx > 0.01 || (Math.abs(dx) <= 0.01 && dy < 0) ? -1 : 1);
  for (const across of [side * acrossHalf, -side * acrossHalf]) put(middle, across);
  put(length + alongHalf + 4, 0);
  put(-alongHalf - 4, 0);
  for (const reach of LABEL_REACH) {
    for (const across of [side * acrossHalf * reach, -side * acrossHalf * reach]) {
      for (const along of [middle, end, start, length + alongHalf, -alongHalf]) put(along, across);
    }
  }

  const plates = spots.map((spot): Plate => ({
    x: clamp(spot.x, bounds.left + width / 2, bounds.right - width / 2),
    y: clamp(spot.y, bounds.top + height / 2, bounds.bottom - height / 2),
    width,
    height,
  }));
  const plate = plates.find((candidate) => !taken.some((other) => platesOverlap(candidate, other))) ?? plates[0];
  return plate ? { dimension, a, b, arrow, fontSize, plate } : null;
}

/** Reparte las cifras sin que se tapen entre sí ni tapen lo que ya ocupa `taken`. */
export function placeDimensions(
  dimensions: Dimension[],
  project: (p: Point) => Point,
  bounds: PlotBounds,
  isLarge: boolean,
  taken: Plate[],
): PlacedDimension[] {
  const occupied = [...taken];
  const placed: PlacedDimension[] = [];
  for (const dimension of [...dimensions].sort((p, q) => TONE_PRIORITY[p.tone] - TONE_PRIORITY[q.tone])) {
    const next = place(dimension, project, bounds, isLarge, occupied);
    if (!next) continue;
    placed.push(next);
    occupied.push(next.plate);
  }
  return placed;
}

function arrowHead(tip: Point, dx: number, dy: number, size: number): string {
  const bx = tip.x - dx * size;
  const by = tip.y - dy * size;
  const wing = size * 0.42;
  return `M${tip.x} ${tip.y}L${bx - dy * wing} ${by + dx * wing}L${bx + dy * wing} ${by - dx * wing}Z`;
}

const orderStyle = (order: number) => ({ "--i": order }) as CSSProperties;

export function DimensionLine({
  placed: { dimension, a, b, arrow },
  project,
  order,
}: {
  placed: PlacedDimension;
  project: (p: Point) => Point;
  order: number;
}) {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const dx = (b.x - a.x) / length;
  const dy = (b.y - a.y) / length;
  return (
    <g className={`plan-dim plan-dim-${dimension.tone}`} style={orderStyle(order)}>
      {dimension.extensions.map(([from, to], i) => {
        const p = project(from);
        const q = project(to);
        return <line key={i} className="plan-dim-extension" x1={p.x} y1={p.y} x2={q.x} y2={q.y} />;
      })}
      <line className="plan-dim-line" pathLength={1} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
      {length > arrow * 2 + 3 ? (
        <path className="plan-dim-arrow" d={`${arrowHead(a, -dx, -dy, arrow)}${arrowHead(b, dx, dy, arrow)}`} />
      ) : (
        <path
          className="plan-dim-tick"
          d={`M${a.x - dy * 5} ${a.y + dx * 5}L${a.x + dy * 5} ${a.y - dx * 5}M${b.x - dy * 5} ${b.y + dx * 5}L${b.x + dy * 5} ${b.y - dx * 5}`}
        />
      )}
    </g>
  );
}

export function DimensionLabel({
  placed: { dimension, plate, fontSize },
  order,
}: {
  placed: PlacedDimension;
  order: number;
}) {
  return (
    <g className={`plan-dim-label plan-dim-${dimension.tone}`} style={orderStyle(order)}>
      <rect x={plate.x - plate.width / 2} y={plate.y - plate.height / 2} width={plate.width} height={plate.height} />
      <text x={plate.x} y={plate.y} fontSize={fontSize} dominantBaseline="central" textAnchor="middle">
        {dimension.label}
      </text>
    </g>
  );
}
