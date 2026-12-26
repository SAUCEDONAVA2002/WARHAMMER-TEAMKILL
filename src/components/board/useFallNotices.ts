import { useEffect, useRef, useState } from "react";
import { fallRulesFor } from "../../lib/killOp";
import type { OperativeState } from "../../types/game";
import { isStanding, splitAgentName } from "./boardUtils";
import type { BoardState } from "./useBoardState";

export interface FallNotice {
  id: string;
  text: string;
  commandPoints: number;
  staysMs: number | null;
}

const COUNT_NOTICE_MS = 5000;
const RULE_NOTICE_MS = 12000;
const MAX_NOTICES = 3;

/** Avisa de cada caída con el conteo de bajas y lo que hace la facción del jugador. */
export function useFallNotices(board: BoardState) {
  const { room, operatives, current, canEdit } = board;
  const [notices, setNotices] = useState<FallNotice[]>([]);
  const standingBefore = useRef<Map<string, OperativeState> | null>(null);
  const fallenKey = operatives.filter((op) => !isStanding(op)).map((op) => op.id).sort().join();

  const dismiss = (id: string) => setNotices((prev) => prev.filter((n) => n.id !== id));

  useEffect(() => {
    const before = standingBefore.current;
    if (!before || !current || !canEdit) return;

    const enemies = new Set(board.enemiesOf(current.id).map((op) => op.id));
    const tally = board.kills[current.id];
    const fresh = operatives.flatMap((op): FallNotice[] => {
      if (isStanding(op) || !before.has(op.id)) return [];
      const enemy = enemies.has(op.id);
      if (!enemy && op.playerId !== current.id) return [];
      const rules = fallRulesFor(current, { op, side: enemy ? "enemy" : "own", before: before.get(op.id) }, board.opsOf(current.id));
      if (!enemy && rules.length === 0) return [];
      const count = enemy && tally && tally.total > 0 ? `Bajas: ${tally.down} de ${tally.total}.` : "";
      const commandPoints = rules.reduce((sum, r) => sum + (r.commandPoints ?? 0), 0);
      return [
        {
          id: `${op.id}-${op.updatedAt}`,
          text: [`Cae ${splitAgentName(op.customName).name}.`, count, ...rules.map((r) => r.text)]
            .filter(Boolean)
            .join(" "),
          commandPoints,
          staysMs: commandPoints > 0 ? null : rules.length > 0 ? RULE_NOTICE_MS : COUNT_NOTICE_MS,
        },
      ];
    });
    if (fresh.length > 0) setNotices((prev) => [...prev, ...fresh].slice(-MAX_NOTICES));
    // Solo reacciona a quién ha caído; el resto se lee en ese instante.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallenKey]);

  useEffect(() => {
    standingBefore.current = new Map(operatives.filter(isStanding).map((op) => [op.id, op]));
  }, [operatives]);

  useEffect(() => setNotices([]), [room.status, room.round]);

  const next = notices.find((n) => n.staysMs !== null);
  useEffect(() => {
    if (!next || next.staysMs === null) return;
    const timer = window.setTimeout(() => dismiss(next.id), next.staysMs);
    return () => window.clearTimeout(timer);
  }, [next]);

  return { notices, dismiss };
}
