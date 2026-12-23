/** Pulgadas desde el centro de la mesa: x a la derecha, y hacia abajo. */
export interface Point {
  x: number;
  y: number;
}

/** Rectángulo orientado: centro, semiejes y vector unitario del eje largo. */
export interface Box {
  cx: number;
  cy: number;
  hx: number;
  hy: number;
  ux: number;
  uy: number;
}

export function boxCorners(box: Box): Point[] {
  const ax = box.ux * box.hx;
  const ay = box.uy * box.hx;
  const bx = -box.uy * box.hy;
  const by = box.ux * box.hy;
  return [
    { x: box.cx + ax + bx, y: box.cy + ay + by },
    { x: box.cx + ax - bx, y: box.cy + ay - by },
    { x: box.cx - ax - bx, y: box.cy - ay - by },
    { x: box.cx - ax + bx, y: box.cy - ay + by },
  ];
}

export function pointBoxDistance(px: number, py: number, box: Box): number {
  const dx = px - box.cx;
  const dy = py - box.cy;
  const u = Math.max(0, Math.abs(dx * box.ux + dy * box.uy) - box.hx);
  const v = Math.max(0, Math.abs(dy * box.ux - dx * box.uy) - box.hy);
  return Math.sqrt(u * u + v * v);
}

/** Una línea que solo roza una esquina no cuenta como tapada; evita empates por redondeo. */
const GRAZE = 1e-6;

/** Tramo del segmento que queda dentro de la caja, de 0 a 1; null si no la toca. */
export function crossBox(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  box: Box,
): readonly [enter: number, exit: number] | null {
  const dx = ax - box.cx;
  const dy = ay - box.cy;
  const ex = bx - ax;
  const ey = by - ay;
  const startU = dx * box.ux + dy * box.uy;
  const startV = dy * box.ux - dx * box.uy;
  const deltaU = ex * box.ux + ey * box.uy;
  const deltaV = ey * box.ux - ex * box.uy;
  let enter = 0;
  let exit = 1;
  for (let axis = 0; axis < 2; axis += 1) {
    const start = axis === 0 ? startU : startV;
    const delta = axis === 0 ? deltaU : deltaV;
    const half = (axis === 0 ? box.hx : box.hy) - GRAZE;
    if (Math.abs(delta) < 1e-9) {
      if (Math.abs(start) > half) return null;
      continue;
    }
    const t1 = (-half - start) / delta;
    const t2 = (half - start) / delta;
    enter = Math.max(enter, Math.min(t1, t2));
    exit = Math.min(exit, Math.max(t1, t2));
    if (enter > exit) return null;
  }
  return [enter, exit];
}

export const segmentHitsBox = (ax: number, ay: number, bx: number, by: number, box: Box): boolean =>
  crossBox(ax, ay, bx, by, box) !== null;

export function isInPolygon(p: Point, polygon: readonly Point[]): boolean {
  let isInside = false;
  for (let i = 0, k = polygon.length - 1; i < polygon.length; k = i, i += 1) {
    const a = polygon[k]!;
    const b = polygon[i]!;
    if (a.y > p.y !== b.y > p.y && p.x < a.x + ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y)) isInside = !isInside;
  }
  return isInside;
}

export function distanceToPolygon(p: Point, polygon: readonly Point[]): number {
  if (isInPolygon(p, polygon)) return 0;
  let best = Infinity;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    const ex = p.x - a.x - t * dx;
    const ey = p.y - a.y - t * dy;
    best = Math.min(best, Math.sqrt(ex * ex + ey * ey));
  });
  return best;
}
