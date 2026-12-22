import { useCallback, useEffect, useState } from "react";

export type StepId = "home" | "code" | "you" | "faction" | "agents";

export interface EntryPosition {
  intent: "create" | "join";
  step: StepId;
}

interface EntryHistoryState {
  ktEntry: EntryPosition;
  ktDepth: number;
}

const HOME: EntryPosition = { intent: "create", step: "home" };

function readHistory(state: unknown): EntryHistoryState | null {
  if (typeof state !== "object" || state === null || !("ktEntry" in state)) return null;
  return state as EntryHistoryState;
}

/** Cada paso es una entrada del historial: el gesto de atrás del teléfono retrocede un paso. */
export function useStepHistory(hasCode: boolean) {
  const [state, setState] = useState<EntryHistoryState & { forward: boolean }>(() => {
    const restored = readHistory(window.history.state);
    const invited: EntryPosition = { intent: "join", step: "code" };
    if (!restored) return { ktEntry: hasCode ? invited : HOME, ktDepth: 0, forward: true };
    const lostCode = restored.ktEntry.intent === "join" && !hasCode;
    return { ...restored, ktEntry: lostCode ? invited : restored.ktEntry, forward: true };
  });

  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      const next = readHistory(event.state);
      if (next) setState((prev) => ({ ...next, forward: next.ktDepth > prev.ktDepth }));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    const { ktEntry, ktDepth } = state;
    window.history.replaceState({ ktEntry, ktDepth }, "");
  }, [state]);

  const go = (ktEntry: EntryPosition) => {
    const ktDepth = state.ktDepth + 1;
    window.history.pushState({ ktEntry, ktDepth }, "");
    setState({ ktEntry, ktDepth, forward: true });
  };

  const back = () => {
    if (state.ktDepth > 0) {
      window.history.back();
      return;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete("room");
    window.history.replaceState(null, "", url);
    setState({ ktEntry: HOME, ktDepth: 0, forward: false });
  };

  const depth = state.ktDepth;
  const rewind = useCallback(
    (steps: number, target: StepId) => {
      if (steps > 0 && depth >= steps) window.history.go(-steps);
      else setState((prev) => ({ ...prev, ktEntry: { ...prev.ktEntry, step: target }, forward: false }));
    },
    [depth],
  );

  return { ...state.ktEntry, forward: state.forward, go, back, rewind };
}

/** Al entrar a la sala se descartan los pasos: atrás no debe volver al formulario ya enviado. */
export function leaveStepHistory(onSettled: () => void): void {
  const depth = readHistory(window.history.state)?.ktDepth ?? 0;
  if (depth === 0) {
    onSettled();
    return;
  }
  window.addEventListener("popstate", onSettled, { once: true });
  window.history.go(-depth);
}
