import type { FactionPloy } from "../../types/game";
import { BottomSheet, HudButton } from "../hud";
import type { BoardState } from "./useBoardState";

const GROUPS = [
  { kind: "strategy", title: "Estrategia" },
  { kind: "firefight", title: "Tiroteo" },
] as const;

export function PloyList({
  ploys,
  board,
  readOnly = false,
  onUsed,
}: {
  ploys: FactionPloy[];
  board: BoardState;
  readOnly?: boolean;
  onUsed?: () => void;
}) {
  const points = board.current?.commandPoints ?? 0;
  const groups = [...GROUPS].sort((a) => (a.kind === board.room.phase ? -1 : 1));

  const spend = (ploy: FactionPloy) => {
    board.adjustCp(-ploy.cpCost);
    void board.log(`${board.current?.displayName ?? "Jugador"} usa ${ploy.name} (${ploy.cpCost} PM).`);
    onUsed?.();
  };

  return (
    <div className="flex flex-col gap-4">
      {groups.map(({ kind, title }) => {
        const items = ploys.filter((p) => p.kind === kind);
        if (items.length === 0) return null;
        return (
          <section key={kind} aria-label={`Ardides de ${title}`}>
            <h3 className="mb-1 text-lg font-bold uppercase text-[var(--accent-text)]">{title}</h3>
            <ul className="divide-y divide-[var(--border-subtle)]">
              {items.map((ploy) => (
                <li key={ploy.id} className="py-3">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="min-w-0 text-xl font-bold uppercase leading-tight">{ploy.name}</h4>
                    {board.canEdit && !readOnly ? (
                      <HudButton
                        disabled={points < ploy.cpCost}
                        onClick={() => spend(ploy)}
                        aria-label={`Usar ${ploy.name} por ${ploy.cpCost} PM`}
                        className="shrink-0 whitespace-nowrap"
                      >
                        Usar, {ploy.cpCost} PM
                      </HudButton>
                    ) : (
                      <span className="shrink-0 text-sm font-bold text-[var(--dim)]">{ploy.cpCost} PM</span>
                    )}
                  </div>
                  <p className="mt-1 text-[15px] leading-snug text-[var(--dim)]">{ploy.description}</p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

interface PloySheetProps {
  open: boolean;
  ploys: FactionPloy[];
  board: BoardState;
  onClose: () => void;
}

export function PloySheet({ open, ploys, board, onClose }: PloySheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title={`Ardides. Tienes ${board.current?.commandPoints ?? 0} PM`}>
      {ploys.length > 0 ? (
        <PloyList ploys={ploys} board={board} onUsed={onClose} />
      ) : (
        <p className="py-6 text-center text-[var(--dim)]">
          Esta facción no tiene ardides cargados. Consúltalos en su ficha impresa.
        </p>
      )}
    </BottomSheet>
  );
}
