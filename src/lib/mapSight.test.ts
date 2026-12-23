import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { EYE_HEIGHT, openShare, sightBlocker, watchedShare, type Front, type SightWall } from "./mapSight";

const wall = (cx: number, cy: number, hx: number, hy: number, top: number, extra: Partial<SightWall> = {}): SightWall => ({
  cx,
  cy,
  hx,
  hy,
  ux: 1,
  uy: 0,
  base: 0,
  top,
  barred: false,
  ...extra,
});
const ground = (x: number, y: number) => ({ x, y, z: EYE_HEIGHT });

describe("línea de tiro con alturas", () => {
  test("un muro bajo no tapa y uno alto sí", () => {
    assert.ok(!sightBlocker([wall(0, 0, 2, 0.1, 1.4)])(ground(0, -5), { x: 0, y: 5 }));
    assert.ok(sightBlocker([wall(0, 0, 2, 0.1, 3)])(ground(0, -5), { x: 0, y: 5 }));
  });

  test("desde un piso elevado se ve por encima del muro lejano al blanco, no del que lo cubre de cerca", () => {
    const eye = { x: 0, y: -5, z: 3 + EYE_HEIGHT };
    assert.ok(!sightBlocker([wall(0, -4, 2, 0.1, 3)])(eye, { x: 0, y: 5 }));
    assert.ok(sightBlocker([wall(0, 4, 2, 0.1, 3)])(eye, { x: 0, y: 5 }));
  });

  test("por la ventana con barrotes solo ve quien está pegado a ella", () => {
    const isHidden = sightBlocker([wall(0, 0, 2, 0.1, 3, { barred: true })]);
    assert.ok(isHidden(ground(0, -5), { x: 0, y: 5 }));
    assert.ok(!isHidden(ground(0, -1), { x: 0, y: 5 }));
  });

  test("el propio piso tapa lo que queda debajo", () => {
    const outline = [
      { x: -3, y: -3 },
      { x: 3, y: -3 },
      { x: 3, y: 3 },
      { x: -3, y: 3 },
    ];
    const level = { height: 3, outline, posts: [{ x: 0, y: -2.5 }] };
    const targets = [{ x: 0, y: -12 }, { x: 0, y: 4 }];
    assert.equal(watchedShare(targets, [level], sightBlocker([])), 0.5);
  });
});

describe("líneas entre frentes de despliegue", () => {
  const front = (y: number, out: number): Front => ({ from: { x: -5, y }, to: { x: 5, y }, length: 10, out: { x: 0, y: out } });
  const fronts = [[front(-5, 1)], [front(5, -1)]];

  test("sin muros están todas abiertas; con uno de lado a lado, ninguna", () => {
    assert.ok(Math.abs(openShare(fronts, [], 0.5) - 1) < 1e-9);
    assert.equal(openShare(fronts, [wall(0, 0, 5, 0.1, 3)], 0.5), 0);
  });

  test("nota una rendija de un décimo de pulgada", () => {
    const walls = [wall(-2.55, 0, 2.45, 0.05, 3), wall(2.5, 0, 2.5, 0.05, 3)];
    assert.ok(openShare(fronts, walls, 0.5) > 0);
  });
});
