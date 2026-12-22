import { useEffect, useState } from "react";
import type { RoomMapRecord } from "../../types/game";
import {
  evaluateMap,
  generateMapSteps,
  type GeneratedMap,
  type MapBalance,
} from "../../lib/mapGenerator";

export interface MeasuredMap {
  map: GeneratedMap;
  balance: MapBalance;
}

const FRAME_BUDGET_MS = 9;
const CACHE_SIZE = 8;
const cache = new Map<string, MeasuredMap>();

const cacheKey = ({ seed, players, density }: RoomMapRecord) => `${players}:${density}:${seed}`;

function remember(key: string, value: MeasuredMap): void {
  cache.set(key, value);
  const oldest = cache.keys().next().value;
  if (cache.size > CACHE_SIZE && oldest !== undefined) cache.delete(oldest);
}

/** Busca el mapa por tramos entre cuadro y cuadro. Mientras tanto devuelve el anterior. */
export function useGeneratedMap(record: RoomMapRecord | null): { current: MeasuredMap | null; isDrawing: boolean } {
  const key = record ? cacheKey(record) : "";
  const [ready, setReady] = useState<{ key: string; value: MeasuredMap } | null>(() => {
    const value = cache.get(key);
    return value ? { key, value } : null;
  });

  useEffect(() => {
    if (!record) return;
    const known = cache.get(key);
    if (known) {
      setReady({ key, value: known });
      return;
    }
    const steps = generateMapSteps(record);
    let frame = requestAnimationFrame(function work() {
      const deadline = performance.now() + FRAME_BUDGET_MS;
      let step = steps.next();
      while (!step.done && performance.now() < deadline) step = steps.next();
      if (!step.done) {
        frame = requestAnimationFrame(work);
        return;
      }
      const map = step.value;
      frame = requestAnimationFrame(() => {
        const value = { map, balance: evaluateMap(map) };
        remember(key, value);
        setReady({ key, value });
      });
    });
    return () => cancelAnimationFrame(frame);
    // La clave resume el registro; el objeto cambia de identidad con cada snapshot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { current: record ? (ready?.value ?? null) : null, isDrawing: record !== null && ready?.key !== key };
}
