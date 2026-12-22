import { useEffect, useMemo, useState } from "react";
import type { CombatRollState, DiceDieResult } from "../../../types/game";
import { prefersReducedMotion } from "../boardUtils";

/** Si el teléfono no puede dibujar los dados en 3D, el resultado sale igual. */
const LAND_FALLBACK_MS = 4200;
const LAND_REDUCED_MS = 600;

export interface DiceThrow {
  key: string;
  attack: DiceDieResult[];
  defense: DiceDieResult[];
  hotRoll: CombatRollState["hotRoll"];
}

const HOT_KEY = "hot";
/** Un dado repetido es otra tirada: vuelve a caer. */
const dieKey = (die: DiceDieResult): string => `${die.id}:${die.rerolledFrom ?? ""}`;

function throwKeys({ attack, defense, hotRoll }: Omit<DiceThrow, "key">): string[] {
  return [...attack, ...defense].map(dieKey).concat(hotRoll ? HOT_KEY : []);
}

/** Lo que falta por caer. Los repetidos ruedan solos antes de que siga la tirada. */
function nextThrow(combat: CombatRollState, landed: ReadonlySet<string>): DiceThrow | null {
  const waiting = (dice: DiceDieResult[]) => dice.filter((die) => !landed.has(dieKey(die)));
  const again = (dice: DiceDieResult[]) => (landed.size > 0 ? dice.filter((die) => die.rerolledFrom !== undefined) : []);
  let attack = waiting(combat.attackDice);
  let defense = waiting(combat.defenseDice);
  let hotRoll = landed.has(HOT_KEY) ? null : combat.hotRoll;
  if (again(attack).length + again(defense).length > 0) {
    attack = again(attack);
    defense = again(defense);
    hotRoll = null;
  }
  if (attack.length + defense.length === 0 && !hotRoll) return null;
  // Lo bloqueado se cuenta cuando ya cayó todo: aquí cada dado enseña solo lo que sacó.
  const bare = (dice: DiceDieResult[]) => dice.map((die) => ({ ...die, cancelledBy: null }));
  const cast = { attack: bare(attack), defense: bare(defense), hotRoll };
  return { ...cast, key: `${combat.id}|${throwKeys(cast).join("|")}` };
}

/**
 * Lleva a la mesa lo que la sala ya guardó. Cada teléfono recuerda qué dados vio caer: al volver a
 * abrir la tirada, lo ya visto sale resuelto sin esperar.
 */
export function useDiceTray(combat: CombatRollState, landed: ReadonlySet<string>, onLand: (keys: string[]) => void, ready: boolean) {
  // La sala manda objetos nuevos con los mismos dados; la clave evita que vuelvan a rodar.
  const next = nextThrow(combat, landed);
  const nextKey = next?.key ?? null;
  const [resting, setResting] = useState<DiceThrow | null>(() =>
    nextKey === null ? nextThrow(combat, new Set()) : null,
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const falling = useMemo(() => next, [nextKey]);

  const land = () => {
    if (!falling) return;
    setResting(falling);
    onLand(throwKeys(falling));
  };

  useEffect(() => {
    if (!falling || !ready) return;
    const timer = window.setTimeout(land, prefersReducedMotion() ? LAND_REDUCED_MS : LAND_FALLBACK_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [falling, ready]);

  return {
    shown: falling ?? resting,
    rolling: falling !== null,
    hasLanded: (die: DiceDieResult) => landed.has(dieKey(die)),
    land,
  };
}
