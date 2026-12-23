import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { boxCorners, generateMap, type Point } from "./mapGenerator";
import { volkusPlan } from "./volkus";

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

function inside(polygon: readonly Point[], { x, y }: Point): boolean {
  let hit = false;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length]!;
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  });
  return hit;
}

describe("escalones de tiro de Volkus", () => {
  test("M va en la fortaleza A; L y N, en la B", () => {
    const letters = (kind: "strongholdA" | "strongholdB") => volkusPlan(kind).fireSteps?.map(({ letter }) => letter);
    assert.deepEqual(letters("strongholdA"), ["M"]);
    assert.deepEqual(letters("strongholdB"), ["L", "N"]);
  });

  test("ninguno pisa muros, puertas ni el piso elevado", () => {
    for (const kind of ["strongholdA", "strongholdB"] as const) {
      const { walls, doors, floor, fireSteps = [] } = volkusPlan(kind);
      for (const { letter, rect } of fireSteps) {
        const [x0, y0, x1, y1] = rect;
        for (const [a0, b0, a1, b1] of [...walls, ...doors])
          assert.ok(x1 <= a0 || x0 >= a1 || y1 <= b0 || y0 >= b1, `${letter} pisa un muro`);
        for (let i = 0; i <= 10; i += 1)
          for (let j = 0; j <= 10; j += 1)
            assert.ok(
              !inside(floor ?? [], { x: x0 + ((x1 - x0) * i) / 10, y: y0 + ((y1 - y0) * j) / 10 }),
              `${letter} queda bajo el piso elevado`,
            );
      }
    }
  });

  test("giran con su fortaleza en el mapa", () => {
    for (const seed of ["escalon-1", "escalon-2", "escalon-3"]) {
      for (const piece of generateMap({ seed, players: 2, density: "medium", scenario: "volkus" }).pieces) {
        if (piece.kind !== "strongholdA" && piece.kind !== "strongholdB") {
          assert.equal(piece.fireSteps.length, 0);
          continue;
        }
        const plan = volkusPlan(piece.kind);
        const [door] = plan.doors;
        const placedDoor = piece.doors[0];
        assert.ok(door && placedDoor);
        plan.fireSteps?.forEach(({ rect }, i) => {
          const step = piece.fireSteps[i]!;
          const planGap = Math.hypot(
            (rect[0] + rect[2] - door[0] - door[2]) / 2,
            (rect[1] + rect[3] - door[1] - door[3]) / 2,
          );
          assert.ok(near(planGap, Math.hypot(step.box.cx - placedDoor.cx, step.box.cy - placedDoor.cy)));
          for (const corner of boxCorners(step.box)) assert.ok(inside(piece.outline, corner), `${step.letter} se sale`);
        });
      }
    }
  });
});
