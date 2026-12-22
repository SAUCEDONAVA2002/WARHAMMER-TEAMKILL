import { useEffect, useState } from "react";

const DEFAULT_SECONDS = 90;

export interface TurnTimer {
  enabled: boolean;
  running: boolean;
  remaining: number;
  toggleEnabled: () => void;
  toggleRunning: () => void;
  reset: () => void;
}

export function useTurnTimer(activePlayerId: string | null): TurnTimer {
  const [enabled, setEnabled] = useState(false);
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState(DEFAULT_SECONDS);

  useEffect(() => setRemaining(DEFAULT_SECONDS), [activePlayerId]);

  useEffect(() => {
    if (!enabled || !running) return;
    const interval = window.setInterval(() => setRemaining((prev) => Math.max(0, prev - 1)), 1000);
    return () => window.clearInterval(interval);
  }, [enabled, running]);

  return {
    enabled,
    running,
    remaining,
    toggleEnabled: () => {
      setEnabled(!enabled);
      setRunning(!enabled);
      setRemaining(DEFAULT_SECONDS);
    },
    toggleRunning: () => setRunning((prev) => !prev),
    reset: () => {
      setRemaining(DEFAULT_SECONDS);
      setRunning(false);
    },
  };
}
