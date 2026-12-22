import { useEffect, useRef, useState } from "react";
import type { OperativeState } from "../../types/game";
import type { WoundFx } from "./useWoundFx";
import { isStanding } from "./boardUtils";
import { Portrait } from "./Portrait";

const STAMP_MS = 1100;

type ArtState = "ready" | "played" | "down";

interface AgentArtProps {
  op: OperativeState;
  src: string | null;
  stampSize?: string;
  className?: string;
}

/** El sello solo pasa: después el estado lo cuentan la figura apagada y la franja, y el cuerpo queda libre. */
function useStamp(id: string, state: ArtState): ArtState | null {
  const [stamp, setStamp] = useState<ArtState | null>(null);
  const previous = useRef({ id, state });

  useEffect(() => {
    const before = previous.current;
    previous.current = { id, state };
    if (before.id !== id || before.state === state || state === "ready") {
      setStamp(null);
      return;
    }
    setStamp(state);
    const timer = window.setTimeout(() => setStamp(null), STAMP_MS);
    return () => window.clearTimeout(timer);
  }, [id, state]);

  return stamp;
}

export function AgentArt({ op, src, stampSize = "text-xl", className = "" }: AgentArtProps) {
  const state: ArtState = !isStanding(op) ? "down" : op.activated ? "played" : "ready";
  const stamp = useStamp(op.id, state);
  return (
    <>
      <span data-state={state} className={`agent-art block h-full w-full ${className}`}>
        <Portrait src={src} className="h-full w-full" />
      </span>
      {stamp ? (
        <span aria-hidden="true" className="fx-stamp pointer-events-none absolute inset-0 z-[3] flex items-center justify-center">
          <span
            className={`font-sheet whitespace-nowrap border-[3px] bg-[var(--bg)]/80 px-2 py-0.5 font-bold uppercase leading-none tracking-wide ${stampSize} ${
              stamp === "down"
                ? "border-[var(--danger-text)] text-[var(--danger-text)]"
                : "border-[var(--amber)] text-[var(--amber)]"
            }`}
          >
            {stamp === "down" ? "Baja" : "Ya jugó"}
          </span>
        </span>
      ) : null}
    </>
  );
}

export function WoundFxLayer({ fx, size = "text-5xl" }: { fx: WoundFx | null; size?: string }) {
  if (!fx) return null;
  const hit = fx.kind === "damage";
  return (
    <span key={fx.key} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[4] overflow-hidden">
      <span className={`absolute inset-0 ${hit ? "animate-flash-red bg-[var(--danger)]" : "animate-flash-green bg-[var(--life)]"}`} />
      {hit ? <span className="fx-slash absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[var(--text)] to-transparent" /> : null}
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`fx-wound font-sheet font-black leading-none ${size} ${hit ? "text-[var(--danger-text)]" : "text-[var(--life)]"}`}>
          {hit ? "-" : "+"}
          {fx.amount}
        </span>
        {fx.banner ? (
          <span
            className={`animate-battle-label font-sheet mt-1 border-2 bg-[var(--bg)]/85 px-2 py-0.5 text-lg font-bold uppercase leading-none ${
              fx.banner === "Herido"
                ? "border-[var(--danger-text)] text-[var(--danger-text)]"
                : "border-[var(--life)] text-[var(--life)]"
            }`}
          >
            {fx.banner}
          </span>
        ) : null}
      </span>
    </span>
  );
}
