import { useEffect, useRef, useState } from "react";
import { isStanding, LAST_ROUND } from "./boardUtils";
import type { BoardState } from "./useBoardState";

export interface Moment {
  key: number;
  kind: "sweep" | "turn";
  title: string;
  detail: string | null;
  /** Color del jugador al que le toca. */
  color: string | null;
}

const MOMENT_MS = 1600;
const TONES_HZ = [587, 784, 1175];
const TONE_GAP_S = 0.16;

let audio: AudioContext | null = null;

/** iOS solo deja sonar si el audio se abre con un toque; el turno llega después, sin toque. */
function unlockAudio(): void {
  const AudioCtx =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  audio ??= new AudioCtx();
  if (audio.state !== "running") void audio.resume();
}

function playTurnChime(): void {
  unlockAudio();
  const ctx = audio;
  if (!ctx) return;
  TONES_HZ.forEach((frequency, index) => {
    const last = index === TONES_HZ.length - 1;
    const at = ctx.currentTime + 0.02 + index * TONE_GAP_S;
    const end = at + (last ? 0.6 : 0.22);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(frequency, at);
    gain.gain.setValueAtTime(0.001, at);
    gain.gain.exponentialRampToValueAtTime(0.35, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, end);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(at);
    osc.stop(end);
  });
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
    const starter = isMyTurn ? "¡Es tu turno! Empiezas tú" : active ? `Empieza ${active.displayName}` : null;
    const fresh = !previous && !operatives.some((op) => op.activated || !isStanding(op));
    const newRound = previous !== null && previous.round !== room.round;
    const newPhase = previous !== null && !newRound && previous.phase !== room.phase;
    const newTurn = previous !== null && previous.activePlayerId !== room.activePlayerId && active !== undefined;
    const color = active?.colorHex ?? null;

    if ((newTurn && isMyTurn && canEdit) || (isMyTurn && (fresh || newRound))) {
      navigator.vibrate?.([80, 50, 80]);
      if (soundOn) playTurnChime();
    }
    if (fresh || newRound) {
      setMoment({ key: Date.now(), kind: "sweep", title: `Ronda ${room.round}`, detail: starter ?? `de ${LAST_ROUND}`, color });
    } else if (newPhase) {
      setMoment({
        key: Date.now(),
        kind: "sweep",
        title: room.phase === "strategy" ? "Estrategia" : "Tiroteo",
        detail: isMyTurn ? "¡Es tu turno!" : active ? `Turno de ${active.displayName}` : null,
        color,
      });
    } else if (newTurn) {
      setMoment({
        key: Date.now(),
        kind: "turn",
        title: isMyTurn ? "¡Es tu turno!" : "Turno de",
        detail: isMyTurn ? null : active.displayName,
        color,
      });
    }
    // Solo reacciona a cambios de ronda, fase o turno; el resto se lee en ese instante.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.round, room.phase, room.activePlayerId, room.status]);

  useEffect(() => {
    window.addEventListener("pointerdown", unlockAudio);
    return () => window.removeEventListener("pointerdown", unlockAudio);
  }, []);

  useEffect(() => {
    if (!moment) return;
    const timer = window.setTimeout(() => setMoment(null), MOMENT_MS);
    return () => window.clearTimeout(timer);
  }, [moment]);

  return moment;
}
