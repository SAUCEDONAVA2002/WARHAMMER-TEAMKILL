import { useEffect, useRef, useState } from "react";
import { isStanding, LAST_ROUND } from "./boardUtils";
import type { BoardState } from "./useBoardState";

export interface Moment {
  key: number;
  kind: "sweep" | "turn";
  title: string;
  detail: string | null;
}

const MOMENT_MS = 1350;
const TONES_HZ = [660, 880];

function playTurnChime(): void {
  const AudioCtx =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  TONES_HZ.forEach((frequency, index) => {
    const at = ctx.currentTime + index * 0.13;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(frequency, at);
    gain.gain.setValueAtTime(0.001, at);
    gain.gain.exponentialRampToValueAtTime(0.11, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.2);
  });
  window.setTimeout(() => void ctx.close(), 650);
}

/** Avisos grandes: salen del estado de la sala, así cada teléfono los ve una sola vez. */
export function useBoardMoments(board: BoardState, soundOn: boolean): Moment | null {
  const { room, isMyTurn, operatives, canEdit } = board;
  const [moment, setMoment] = useState<Moment | null>(null);
  const before = useRef<{ round: number; phase: string; activePlayerId: string | null } | null>(null);

  useEffect(() => {
    const previous = before.current;
    before.current = { round: room.round, phase: room.phase, activePlayerId: room.activePlayerId };
    if (room.status === "finished") return;

    const active = room.activePlayerId ? board.playersById[room.activePlayerId] : undefined;
    const starter = isMyTurn ? "Empiezas tú" : active ? `Empieza ${active.displayName}` : null;
    const fresh = !previous && !operatives.some((op) => op.activated || !isStanding(op));
    const newRound = previous !== null && previous.round !== room.round;
    const newPhase = previous !== null && !newRound && previous.phase !== room.phase;
    const newTurn = previous !== null && previous.activePlayerId !== room.activePlayerId && isMyTurn && canEdit;

    if (newTurn || (isMyTurn && (fresh || newRound))) {
      navigator.vibrate?.([80, 50, 80]);
      if (soundOn) playTurnChime();
    }
    if (fresh || newRound) {
      setMoment({ key: Date.now(), kind: "sweep", title: `Ronda ${room.round}`, detail: starter ?? `de ${LAST_ROUND}` });
    } else if (newPhase) {
      setMoment({
        key: Date.now(),
        kind: "sweep",
        title: room.phase === "strategy" ? "Estrategia" : "Tiroteo",
        detail: isMyTurn ? "Te toca" : active ? `Turno de ${active.displayName}` : null,
      });
    } else if (newTurn) {
      setMoment({ key: Date.now(), kind: "turn", title: "Te toca", detail: null });
    }
    // Solo reacciona a cambios de ronda, fase o turno; el resto se lee en ese instante.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.round, room.phase, room.activePlayerId, room.status]);

  useEffect(() => {
    if (!moment) return;
    const timer = window.setTimeout(() => setMoment(null), MOMENT_MS);
    return () => window.clearTimeout(timer);
  }, [moment]);

  return moment;
}
