import { useEffect, useState } from "react";
import type { RoomMapRecord } from "../../types/game";
import { evaluateMap, generateMap, type GeneratedMap, type MapBalance } from "../../lib/mapGenerator";

export interface MeasuredMap {
  map: GeneratedMap;
  balance: MapBalance;
}

const CACHE_SIZE = 8;
const cache = new Map<string, MeasuredMap>();

const cacheKey = ({ seed, players, density, scenario, board }: RoomMapRecord) =>
  `${scenario ?? "generic"}:${players}:${board ?? "hex"}:${density}:${seed}`;

function remember(key: string, value: MeasuredMap): void {
  cache.set(key, value);
  const oldest = cache.keys().next().value;
  if (cache.size > CACHE_SIZE && oldest !== undefined) cache.delete(oldest);
}

interface MapSearch {
  current: MeasuredMap | null;
  isDrawing: boolean;
  hasFailed: boolean;
}

/** Busca el mapa en otro hilo. Mientras tanto devuelve el anterior. */
export function useGeneratedMap(record: RoomMapRecord | null): MapSearch {
  const key = record ? cacheKey(record) : "";
  const [ready, setReady] = useState<{ key: string; value: MeasuredMap } | null>(() => {
    const value = cache.get(key);
    return value ? { key, value } : null;
  });
  const [failedKey, setFailedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!record) return;
    const known = cache.get(key);
    if (known) {
      setReady({ key, value: known });
      return;
    }
    let done = false;
    const finish = (value: MeasuredMap) => { if (!done) { done = true; remember(key, value); setReady({ key, value }); } };
    const fallback = () => {
      // Quien no es host no tiene el mapa en caché: si el worker no responde
      // en su teléfono, se genera aquí mismo en vez de dejar la hoja en blanco.
      try { const map = generateMap(record); finish({ map, balance: evaluateMap(map) }); }
      catch { if (!done) setFailedKey(key); }
    };
    let worker: Worker | null = null;
    try {
      worker = new Worker(new URL("./mapWorker.ts", import.meta.url), { type: "module" });
      worker.onmessage = ({ data }: MessageEvent<MeasuredMap>) => { finish(data); worker?.terminate(); };
      worker.onerror = fallback;
      worker.postMessage(record);
    } catch { fallback(); }
    const timer = window.setTimeout(() => { if (!done) { worker?.terminate(); fallback(); } }, 8000);
    return () => { window.clearTimeout(timer); worker?.terminate(); };
    // La clave resume el registro; el objeto cambia de identidad con cada snapshot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const hasFailed = record !== null && failedKey === key;
  return {
    current: record ? (ready?.value ?? null) : null,
    isDrawing: record !== null && ready?.key !== key && !hasFailed,
    hasFailed,
  };
}
