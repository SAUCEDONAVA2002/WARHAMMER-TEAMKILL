import { boxCorners, crossBox, isInPolygon, pointBoxDistance, type Box, type Point } from "./boxes";

/** Altura de ojos y de blanco, en pulgadas: un marine de pie sobre su peana. Lo más bajo no tapa a nadie. */
export const EYE_HEIGHT = 1.6;

/** Un operativo ve a través de los barrotes que tiene a 1"; se suma media peana porque se mide desde su centro. */
const WINDOW_REACH = 1.5;

/** Tramo de muro que estorba la vista entre dos alturas, contadas desde la mesa. */
export interface SightWall extends Box {
  base: number;
  top: number;
  barred: boolean;
}

export interface Eye extends Point {
  /** Altura de los ojos sobre la mesa. */
  z: number;
}

export const isGroundCover = ({ base, top }: SightWall): boolean => base === 0 && top >= EYE_HEIGHT;

/** Todo blanco está de pie en la mesa, así que la línea baja desde los ojos hasta su cabeza. */
function hides(eye: Eye, target: Point, wall: SightWall): boolean {
  const crossed = crossBox(eye.x, eye.y, target.x, target.y, wall);
  if (!crossed) return false;
  const [enter, exit] = crossed;
  const drop = eye.z - EYE_HEIGHT;
  if (eye.z - drop * exit >= wall.top || eye.z - drop * enter <= wall.base) return false;
  return !(
    wall.barred &&
    (pointBoxDistance(eye.x, eye.y, wall) <= WINDOW_REACH || pointBoxDistance(target.x, target.y, wall) <= WINDOW_REACH)
  );
}

/** Piso elevado. Sus huecos no dejan ver a través, así que tapa la línea que lo atraviesa. */
export interface RaisedLevel {
  height: number;
  outline: Point[];
  posts: Point[];
}

function crossesLevel(eye: Eye, target: Point, { height, outline }: RaisedLevel): boolean {
  const t = (eye.z - height) / (eye.z - EYE_HEIGHT);
  if (t <= 0 || t >= 1) return false;
  const at = { x: eye.x + (target.x - eye.x) * t, y: eye.y + (target.y - eye.y) * t };
  return isInPolygon(at, outline);
}

export type SightTest = (eye: Eye, target: Point) => boolean;

/** Prueba primero el muro que tapó la línea anterior: las líneas vecinas suelen compartirlo. */
export function sightBlocker(walls: readonly SightWall[]): SightTest {
  let last = 0;
  return (eye, target) => {
    const recent = walls[last];
    if (recent && hides(eye, target, recent)) return true;
    for (let i = 0; i < walls.length; i += 1) {
      if (i !== last && hides(eye, target, walls[i]!)) {
        last = i;
        return true;
      }
    }
    return false;
  };
}

/** De 0 a 1: parte de las líneas desde los pisos elevados hasta los blancos que nada tapa. */
export function watchedShare(targets: readonly Point[], levels: readonly RaisedLevel[], isHidden: SightTest): number {
  const eyes = levels.flatMap(({ height, posts }) => posts.map((p): Eye => ({ ...p, z: height + EYE_HEIGHT })));
  if (eyes.length === 0) return 0;
  let clear = 0;
  for (const target of targets) {
    for (const eye of eyes) {
      if (!isHidden(eye, target) && !levels.some((level) => crossesLevel(eye, target, level))) clear += 1;
    }
  }
  return clear / (targets.length * eyes.length);
}

/** Lado por el que se sale de una zona a la mesa, con su normal hacia afuera. */
export interface Front {
  from: Point;
  to: Point;
  length: number;
  out: Point;
}

/** Un frente y los muros vistos desde él: `u` corre por el frente y `h` se aleja de la zona. */
interface Screen extends Front {
  walls: Array<ReadonlyArray<{ u: number; h: number }>>;
}

const alongFront = ({ from, to, length }: Front, p: Point): number =>
  ((p.x - from.x) * (to.x - from.x) + (p.y - from.y) * (to.y - from.y)) / length;

const awayFromFront = ({ from, out }: Front, p: Point): number => (p.x - from.x) * out.x + (p.y - from.y) * out.y;

function clip(polygon: ReadonlyArray<{ u: number; h: number }>, limit: number, side: 1 | -1) {
  if (polygon.every(({ h }) => (h - limit) * side >= 0)) return polygon;
  return polygon.flatMap((p, i) => {
    const q = polygon[(i + 1) % polygon.length]!;
    const isIn = (p.h - limit) * side >= 0;
    const crosses = isIn !== (q.h - limit) * side >= 0;
    const kept = isIn ? [p] : [];
    return crosses ? [...kept, { u: p.u + ((q.u - p.u) * (limit - p.h)) / (q.h - p.h), h: limit }] : kept;
  });
}

function screenFor(front: Front, corners: ReadonlyArray<readonly Point[]>): Screen {
  const walls = corners
    .map((polygon) => clip(polygon.map((p) => ({ u: alongFront(front, p), h: awayFromFront(front, p) })), 0, 1))
    .filter((polygon) => polygon.length > 0);
  return { ...front, walls };
}

/** Pulgadas del frente a las que llega una línea limpia desde `shooter`. Exacto: junta la sombra de cada muro. */
function litLength(shooter: Point, screen: Screen): number {
  const { length } = screen;
  const height = awayFromFront(screen, shooter);
  if (height < 1e-3) return 0;
  const origin = alongFront(screen, shooter);
  const ceiling = height - 1e-6;
  const shadows: Array<readonly [number, number]> = [];
  for (const wall of screen.walls) {
    let start = Infinity;
    let end = -Infinity;
    const isBeyond = wall.some(({ h }) => h > ceiling);
    for (const { u, h } of isBeyond ? clip(wall, ceiling, -1) : wall) {
      const at = origin + ((u - origin) * height) / (height - h);
      if (at < start) start = at;
      if (at > end) end = at;
    }
    if (end > 0 && start < length) shadows.push([start, end]);
  }
  shadows.sort((p, q) => p[0] - q[0]);

  let reached = 0;
  let lit = 0;
  for (const [start, end] of shadows) {
    if (start > reached + 1e-5) lit += start - reached;
    reached = Math.max(reached, end);
  }
  return reached < length - 1e-5 ? lit + length - reached : lit;
}

/**
 * Parte de las líneas entre frentes de zonas rivales que nada tapa. Toda línea entre dos zonas cruza el
 * frente de ambas, así que con 0 nadie ve a nadie desde su despliegue. `step` separa los puntos de tiro;
 * sobre el frente que recibe, la medida es exacta. Con `stopAtFirst` basta una línea limpia para responder.
 */
export function openShare(
  fronts: ReadonlyArray<readonly Front[]>,
  walls: readonly Box[],
  step: number,
  stopAtFirst = false,
): number {
  const corners = walls.map(boxCorners);
  const screens = fronts.map((own) => own.map((front) => screenFor(front, corners)));
  let lit = 0;
  let total = 0;
  for (const [player, own] of fronts.entries()) {
    for (const [other, rival] of screens.entries()) {
      if (other === player) continue;
      const reach = rival.reduce((sum, { length }) => sum + length, 0);
      for (const { from, to, length } of own) {
        const shots = Math.max(1, Math.round(length / step));
        const weight = length / shots;
        for (let i = 0; i < shots; i += 1) {
          const t = (i + 0.5) / shots;
          const shooter = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
          for (const screen of rival) lit += litLength(shooter, screen) * weight;
          total += reach * weight;
          if (stopAtFirst && lit > 0) return lit / total;
        }
      }
    }
  }
  return lit / total;
}
