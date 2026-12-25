import { useState } from "react";
import { PLOY_NEEDS, PLOY_OPTIONS } from "../../data/autoEffects";
import type { FactionPloy } from "../../types/game";
import { hasSkillAtArms, SKILLS_AT_ARMS } from "../../lib/skillAtArms";
import { BottomSheet, HudButton, HudChip } from "../hud";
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
  const [choosing, setChoosing] = useState<string | null>(null);
  const groups = [...GROUPS].sort((a) => (a.kind === board.room.phase ? -1 : 1));

  const spend = (ploy: FactionPloy, choice?: string) => {
    if (PLOY_OPTIONS[ploy.id] && !choice) {
      setChoosing(choosing === ploy.id ? null : ploy.id);
      return;
    }
    setChoosing(null);
    void board.usePloy(ploy, choice);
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
                        disabled={!board.canUsePloy(ploy)}
                        onClick={() => spend(ploy)}
                        aria-label={`Usar ${ploy.name} por ${ploy.cpCost} PM`}
                        className="shrink-0 whitespace-nowrap"
                      >
                        {board.usedPloys.has(ploy.id) ? "Ya usado" : `Usar, ${ploy.cpCost} PM`}
                      </HudButton>
                    ) : (
                      <span className="shrink-0 text-sm font-bold text-[var(--dim)]">{ploy.cpCost} PM</span>
                    )}
                  </div>
                  <p className="mt-1 text-[15px] leading-snug text-[var(--dim)]">{ploy.description}</p>
                  {choosing === ploy.id ? (
                    <div role="group" aria-label={`Qué eliges con ${ploy.name}`} className="mt-2 flex flex-wrap gap-1.5">
                      {PLOY_OPTIONS[ploy.id]?.map(({ id, label }) => (
                        <HudChip key={id} selected={false} onClick={() => spend(ploy, id)}>
                          {label}
                        </HudChip>
                      ))}
                    </div>
                  ) : null}
                  <PloyNote board={board} ploy={ploy} ploys={ploys} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

/** Lo elegido con ese ardid en este punto de inflexión, o por qué no se puede usar todavía. */
function PloyNote({ board, ploy, ploys }: { board: BoardState; ploy: FactionPloy; ploys: readonly FactionPloy[] }) {
  const needed = ploys.find(({ id }) => id === PLOY_NEEDS[ploy.id]);
  const use = board.current
    ? board.effectUsesOf(board.current.id).filter(({ id, round }) => id === ploy.id && round === board.room.round).at(-1)
    : undefined;
  const chosen = PLOY_OPTIONS[ploy.id]?.find(({ id }) => id === use?.choice);
  const text = chosen
    ? `Elegido: ${chosen.label}`
    : needed && !board.usedPloys.has(needed.id)
      ? `Antes tienes que usar ${needed.name} en este punto de inflexión.`
      : null;
  return text ? <p className="mt-1 text-[15px] font-bold leading-snug text-[var(--accent-text)]">{text}</p> : null;
}

function SkillList({ board, onUsed }: { board: BoardState; onUsed: () => void }) {
  const player = board.viewPlayer;
  if (!player || !hasSkillAtArms(player.factionId)) return null;
  const active = board.skillOf(player.id);

  return (
    <section aria-label="Habilidad con armas" className="mb-4">
      <h3 className="text-lg font-bold uppercase text-[var(--accent-text)]">Habilidad con armas</h3>
      <p className="text-[15px] leading-snug text-[var(--dim)]">
        {active
          ? "Elegida para esta ronda. Dura hasta la siguiente fase de estrategia."
          : "Gratis. Elige una en tu turno de la fase de estrategia; después sigue el rival."}
      </p>
      <ul className="divide-y divide-[var(--border-subtle)]">
        {SKILLS_AT_ARMS.map((skill) => (
          <li key={skill.id} className="py-3">
            <div className="flex items-center justify-between gap-3">
              <h4 className="min-w-0 text-xl font-bold uppercase leading-tight">
                {skill.name}
                <span className="block text-sm font-semibold normal-case text-[var(--dim)]">{skill.englishName}</span>
              </h4>
              {active === skill.id ? (
                <span className="shrink-0 text-sm font-bold text-[var(--life)]">Activa</span>
              ) : board.canEdit && !active ? (
                <HudButton
                  disabled={!board.canChooseSkill || board.busy}
                  onClick={() => {
                    void board.chooseSkill(skill.id);
                    onUsed();
                  }}
                  aria-label={`Elegir ${skill.name}`}
                  className="shrink-0 whitespace-nowrap"
                >
                  Elegir
                </HudButton>
              ) : null}
            </div>
            <p className="mt-1 text-[15px] leading-snug text-[var(--dim)]">{skill.text}</p>
          </li>
        ))}
      </ul>
    </section>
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
      <SkillList board={board} onUsed={onClose} />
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
