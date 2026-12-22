import { useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";
import type { OperativeState } from "../../../types/game";
import { IconButton } from "../../hud";
import { combatSetup } from "../../../lib/combatStages";
import type { BoardState } from "../useBoardState";
import { CombatLive } from "./CombatLive";
import { CombatResult } from "./CombatResult";
import { PhysicalCombat } from "./PhysicalCombat";
import type { CombatFlow } from "./useCombatFlow";

interface CombatStageProps {
  board: BoardState;
  flow: CombatFlow;
  onMarkPlayed: (op: OperativeState) => void;
}

/**
 * La tirada ocupa la pantalla entera, por encima de la pestaña o la ficha que hubiera abierta. Es un
 * diálogo modal para quedar sobre las otras hojas, que también lo son.
 */
export function CombatStage({ board, flow, onMarkPlayed }: CombatStageProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { live, outcome } = flow;

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [live?.id, outcome]);

  return (
    <dialog
      ref={ref}
      aria-label="Tirada de combate"
      onCancel={(event) => {
        event.preventDefault();
        flow.closeStage();
      }}
      className="combat-stage board fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none border-0 bg-[var(--bg)] p-0 text-[var(--text)]"
    >
      <div className="flex h-full flex-col pt-[env(safe-area-inset-top)]">
        <header className="flex shrink-0 items-center gap-2 px-3 py-1">
          <p className="font-sheet min-w-0 flex-1 text-lg font-bold uppercase leading-tight">
            {live ? (live.mode === "shoot" ? "Disparo" : "Cuerpo a cuerpo") : "Resultado"}
          </p>
          <IconButton label={live ? "Minimizar la tirada" : "Cerrar el resultado"} onClick={flow.closeStage}>
            <ChevronDown aria-hidden="true" className="h-6 w-6" />
          </IconButton>
        </header>
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
          <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col px-3 [&>div]:flex-1">
            {board.error ? (
              <p role="alert" className="mb-2 border-l-4 border-[var(--danger)] bg-[var(--danger-deep)] px-3 py-2 text-[15px] leading-snug">
                {board.error}
              </p>
            ) : null}
            {live && combatSetup(live).physical ? (
              <PhysicalCombat key={live.id} board={board} combat={live} />
            ) : live ? (
              <CombatLive key={live.id} board={board} combat={live} landed={flow.landed} onLand={flow.land} />
            ) : outcome ? (
              <CombatResult key={outcome.combatId} board={board} flow={flow} outcome={outcome} onMarkPlayed={onMarkPlayed} />
            ) : null}
          </div>
        </div>
      </div>
    </dialog>
  );
}
