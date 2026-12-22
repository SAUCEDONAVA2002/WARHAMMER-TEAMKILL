import { lazy, Suspense } from "react";
import type { FactionData, OperativeState } from "../../types/game";
import { HudButton } from "../hud";
import { CombatLive } from "./combat/CombatLive";
import { CombatResult } from "./combat/CombatResult";
import { CombatSetup } from "./combat/CombatSetup";
import type { CombatFlow } from "./combat/useCombatFlow";
import { DieIcon } from "./icons";
import type { BoardState } from "./useBoardState";

const FreeRoll = lazy(() => import("./combat/FreeRoll").then((module) => ({ default: module.FreeRoll })));

interface CombatTabProps {
  board: BoardState;
  flow: CombatFlow;
  factionsById: Record<string, FactionData>;
  onMarkPlayed: (op: OperativeState) => void;
  onPreviewClash: () => void;
}

export function CombatTab({ board, flow, factionsById, onMarkPlayed, onPreviewClash }: CombatTabProps) {
  const { live, outcome } = flow;
  if (live) {
    return (
      <CombatLive
        key={live.id}
        board={board}
        combat={live}
        revealed={flow.revealedId === live.id}
        onReveal={() => flow.reveal(live.id)}
        onDismiss={flow.dismiss}
        onApply={() => void board.resolveCombat(live)}
      />
    );
  }
  if (flow.freeRoll) {
    return (
      <Suspense fallback={<p role="status" className="py-24 text-center text-[var(--dim)]">Sacando los dados</p>}>
        <FreeRoll board={board} onClose={() => flow.setFreeRoll(false)} />
      </Suspense>
    );
  }
  if (outcome) {
    return <CombatResult board={board} outcome={outcome} onAgain={flow.restart} onMarkPlayed={onMarkPlayed} />;
  }
  if (!board.canEdit) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-4 py-16 text-center">
        <DieIcon className="h-20 w-20 text-[var(--accent)]" />
        <p className="max-w-xs text-[17px] leading-snug text-[var(--dim)]">
          {board.room.status === "finished"
            ? "La partida terminó. Aquí ya no se lanzan ataques."
            : "Cuando alguien ataque, verás aquí los dados a la vez que ellos."}
        </p>
        <HudButton onClick={() => flow.setFreeRoll(true)}>Tirada libre</HudButton>
      </div>
    );
  }
  return <CombatSetup board={board} flow={flow} factionsById={factionsById} onPreviewClash={onPreviewClash} />;
}
