import { lazy, Suspense } from "react";
import type { FactionData } from "../../types/game";
import { HudButton } from "../hud";
import { CombatSetup } from "./combat/CombatSetup";
import type { CombatFlow } from "./combat/useCombatFlow";
import { DieIcon } from "./icons";
import type { BoardState } from "./useBoardState";

const FreeRoll = lazy(() => import("./combat/FreeRoll").then((module) => ({ default: module.FreeRoll })));

interface CombatTabProps {
  board: BoardState;
  flow: CombatFlow;
  factionsById: Record<string, FactionData>;
  onPreviewClash: () => void;
}

export function CombatTab({ board, flow, factionsById, onPreviewClash }: CombatTabProps) {
  const { live, outcome } = flow;
  if (live || outcome) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-4 py-16 text-center">
        <DieIcon className="h-20 w-20 text-[var(--accent)]" />
        <p className="max-w-xs text-[17px] leading-snug">
          {live ? `Hay una tirada en curso con ${live.weaponName}.` : "El combate ya se resolvió."}
        </p>
        <HudButton tone="primary" size="lg" onClick={flow.openStage}>
          {live ? "Volver a la tirada" : "Ver el resultado"}
        </HudButton>
      </div>
    );
  }
  if (flow.freeRoll) {
    return (
      <Suspense fallback={<p role="status" className="py-24 text-center text-[var(--dim)]">Sacando los dados</p>}>
        <FreeRoll board={board} onClose={() => flow.setFreeRoll(false)} />
      </Suspense>
    );
  }
  if (!board.canEdit) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-4 py-16 text-center">
        <DieIcon className="h-20 w-20 text-[var(--accent)]" />
        <p className="max-w-xs text-[17px] leading-snug text-[var(--dim)]">
          {board.room.status === "finished"
            ? "La partida terminó. Aquí ya no se lanzan ataques."
            : "Cuando alguien ataque, podrás ver sus dados desde aquí."}
        </p>
        <HudButton onClick={() => flow.setFreeRoll(true)}>Tirada libre</HudButton>
      </div>
    );
  }
  return <CombatSetup board={board} flow={flow} factionsById={factionsById} onPreviewClash={onPreviewClash} />;
}
