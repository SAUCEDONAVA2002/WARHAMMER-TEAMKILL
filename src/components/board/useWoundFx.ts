import { useEffect, useRef, useState } from "react";
import { isIncapacitated, isWounded } from "../../lib/kt24Rules";
import type { OperativeState } from "../../types/game";

export interface WoundFx {
  key: number;
  amount: number;
  kind: "damage" | "heal";
  strong: boolean;
  banner: "Herido" | "De pie" | "Recuperado" | null;
}

const FX_MS = 900;

/** Se deduce del cambio de daño, así suena igual si lo hiciste tú, el rival o un combate. */
export function useWoundFx(op: Pick<OperativeState, "id" | "damage" | "maxWounds">): WoundFx | null {
  const [fx, setFx] = useState<WoundFx | null>(null);
  const previous = useRef({ id: op.id, damage: op.damage });

  useEffect(() => {
    const before = previous.current;
    previous.current = { id: op.id, damage: op.damage };
    if (before.id !== op.id || before.damage === op.damage) return;

    const delta = op.damage - before.damage;
    const wasDown = isIncapacitated(op.maxWounds, before.damage);
    const nowDown = isIncapacitated(op.maxWounds, op.damage);
    const wasHurt = isWounded(op.maxWounds, before.damage);
    const nowHurt = isWounded(op.maxWounds, op.damage);
    let banner: WoundFx["banner"] = null;
    if (delta > 0 && nowHurt && !wasHurt && !nowDown) banner = "Herido";
    if (delta < 0 && wasDown && !nowDown) banner = "De pie";
    else if (delta < 0 && wasHurt && !nowHurt) banner = "Recuperado";

    setFx({
      key: Date.now(),
      amount: Math.abs(delta),
      kind: delta > 0 ? "damage" : "heal",
      strong: nowDown || delta >= 4,
      banner,
    });
  }, [op.id, op.damage, op.maxWounds]);

  useEffect(() => {
    if (!fx) return;
    const timer = window.setTimeout(() => setFx(null), FX_MS);
    return () => window.clearTimeout(timer);
  }, [fx]);

  return fx;
}
