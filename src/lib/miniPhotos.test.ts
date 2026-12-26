import assert from "node:assert/strict";
import { after, describe, test } from "node:test";
import type { OperativeState } from "../types/game";
import { miniPhoto, removeMiniPhoto, saveMiniPhoto, withMiniPhotos } from "./miniPhotos";

const stored = new Map<string, string>();
const previous = Object.getOwnPropertyDescriptor(globalThis, "window");
Object.defineProperty(globalThis, "window", {
  configurable: true,
  value: {
    localStorage: {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => void stored.set(key, value),
      removeItem: (key: string) => void stored.delete(key),
    },
  },
});
after(() => {
  if (previous) Object.defineProperty(globalThis, "window", previous);
  else Reflect.deleteProperty(globalThis, "window");
});

const op = (playerId: string) => ({ playerId, templateId: "sargento", portraitUrl: "/oficial.jpg" }) as OperativeState;

describe("fotos de mis miniaturas", () => {
  test("sustituye solo el retrato propio y al quitarla vuelve la oficial", () => {
    saveMiniPhoto("kasrkin", "sargento", "data:image/jpeg;base64,AA");
    const [mine, rival] = withMiniPhotos([op("yo"), op("rival")], "yo", "kasrkin");
    assert.equal(mine?.portraitUrl, "data:image/jpeg;base64,AA");
    assert.equal(rival?.portraitUrl, "/oficial.jpg");
    assert.equal(miniPhoto("otra-faccion", "sargento"), null);

    removeMiniPhoto("kasrkin", "sargento");
    assert.equal(withMiniPhotos([op("yo")], "yo", "kasrkin")[0]?.portraitUrl, "/oficial.jpg");
  });
});
