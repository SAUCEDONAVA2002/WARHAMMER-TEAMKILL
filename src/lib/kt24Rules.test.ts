import assert from "node:assert/strict";
import { test } from "node:test";
import { becomesWounded, isWounded } from "./kt24Rules";

test("con la mitad exacta de las heridas todavía no está herido", () => {
  assert.equal(isWounded(14, 7), false);
  assert.equal(isWounded(14, 8), true);
  assert.equal(isWounded(7, 3), false);
  assert.equal(isWounded(7, 4), true);
});

test("el aviso de herido sale solo al bajar de la mitad", () => {
  assert.equal(becomesWounded(14, 0, 7), false);
  assert.equal(becomesWounded(14, 7, 8), true);
  assert.equal(becomesWounded(14, 8, 10), false);
  assert.equal(becomesWounded(14, 0, 14), false);
});
