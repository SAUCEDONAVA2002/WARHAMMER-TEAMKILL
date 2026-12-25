import { useEffect, useRef, useState, type ReactNode } from "react";
import { BookOpen, ScrollText, Search, Undo2, X } from "lucide-react";
import { canCounteract } from "../../lib/kt24Rules";
import { counteractsWithAnyOrder } from "../../data/combatRules";
import type { FactionData, OperativeState, PlayerRecord } from "../../types/game";
import { HudButton, HudChip, IconButton } from "../hud";
import { AgentCard } from "./AgentCard";
import { LoadoutStrip } from "./LoadoutStrip";
import { isHurt, isStanding, normalizeText, resolveAgentAction, squadHealth } from "./boardUtils";
import type { BoardState } from "./useBoardState";

type SquadFilter = "all" | "pending" | "hurt";

const EMPTY_FILTER: Record<SquadFilter, string> = {
  all: "Este comando no tiene agentes. Se eligen al crear la sala o al unirse a ella.",
  pending: "Ya jugaron todos los agentes en pie.",
  hurt: "Ningún agente está herido.",
};

function matches(op: OperativeState, filter: SquadFilter, query: string): boolean {
  if (filter === "pending" && (op.activated || !isStanding(op))) return false;
  if (filter === "hurt" && !isHurt(op)) return false;
  return query === "" || normalizeText(`${op.customName} ${op.role}`).includes(query);
}

interface SquadTabProps {
  board: BoardState;
  owner: PlayerRecord;
  faction?: FactionData;
  editable: boolean;
  onOpenAgent: (op: OperativeState) => void;
  onAgentAction: (op: OperativeState) => void;
  onUndo: () => void;
  onOpenPloys?: () => void;
  onOpenLibrary?: () => void;
  ownerSwitch?: ReactNode;
}

export function SquadTab({
  board,
  owner,
  faction,
  editable,
  onOpenAgent,
  onAgentAction,
  onUndo,
  onOpenPloys,
  onOpenLibrary,
  ownerSwitch,
}: SquadTabProps) {
  const [filter, setFilter] = useState<SquadFilter>("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  const loadout = board.loadoutOf(owner.id);
  const ops = board.opsOf(owner.id);
  const enemies = board.enemiesOf(owner.id);
  const health = squadHealth(ops);
  const hurtCount = ops.filter(isHurt).length;
  const reactionMode =
    health.standing > 0 &&
    health.pending === 0 &&
    enemies.some((op) => isStanding(op) && !op.activated);
  const normalizedQuery = normalizeText(query);
  const visible = ops.filter((op) => matches(op, filter, normalizedQuery));

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery("");
    searchButtonRef.current?.focus();
  };
  const showAll = () => {
    setFilter("all");
    setSearchOpen(false);
    setQuery("");
  };

  const filters: Array<{ id: SquadFilter; label: string }> = [
    { id: "all", label: "Todos" },
    { id: "pending", label: `Por jugar ${health.pending}` },
    { id: "hurt", label: `Heridos ${hurtCount}` },
  ];

  return (
    <div className="flex flex-col gap-2">
      {ownerSwitch}

      <div className="flex min-h-11 items-center gap-1.5">
        {searchOpen ? (
          <div className="fx-pill-in flex flex-1 items-center gap-1.5">
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") closeSearch();
              }}
              placeholder="Buscar por nombre o rol"
              aria-label="Buscar agente"
              className="h-11 min-w-0 flex-1 border border-[var(--border)] bg-[var(--surface)] px-3 text-base text-[var(--text)] placeholder:text-[var(--dim)] [&::-webkit-search-cancel-button]:hidden"
            />
            <IconButton label="Cerrar búsqueda" onClick={closeSearch}>
              <X aria-hidden="true" className="h-5 w-5" />
            </IconButton>
          </div>
        ) : (
          <>
            <div role="group" aria-label="Filtrar agentes" className="scroll-strip flex min-w-0 flex-1 gap-1.5 overflow-x-auto max-[359px]:gap-1">
              {filters.map(({ id, label }) => (
                <HudChip
                  key={id}
                  selected={filter === id}
                  onClick={() => setFilter(id)}
                  className="font-sheet px-3! text-[15px]! uppercase max-[359px]:px-2! max-[359px]:text-[13px]!"
                >
                  {label}
                </HudChip>
              ))}
            </div>
            {editable ? (
              <IconButton
                label={board.undoEntry ? `Deshacer: ${board.undoEntry.label}` : "Deshacer: no hay cambios tuyos"}
                disabled={!board.undoEntry || board.busy}
                onClick={onUndo}
              >
                <Undo2 aria-hidden="true" className="h-5 w-5" />
              </IconButton>
            ) : null}
            <button
              ref={searchButtonRef}
              type="button"
              aria-label="Buscar agente"
              onClick={() => setSearchOpen(true)}
              className="hud-cut-sm hud-press inline-flex h-11 w-11 shrink-0 items-center justify-center bg-[var(--surface-2)]"
            >
              <Search aria-hidden="true" className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {editable && board.room.phase === "strategy" ? (
        <section
          aria-label="Fase de estrategia"
          className="hud-cut flex items-center gap-2 bg-[var(--accent-deep)] py-2 pl-4 pr-2"
        >
          <p className="font-sheet min-w-0 flex-1 text-base font-bold uppercase leading-tight">
            Fase de estrategia
          </p>
          <HudButton onClick={onOpenPloys} className="px-3!">Ardides</HudButton>
          {board.isMyTurn ? null : (
            <HudButton onClick={() => board.setPhase("firefight")} className="px-3!">A tiroteo</HudButton>
          )}
        </section>
      ) : null}

      {loadout ? <LoadoutStrip owner={owner} loadout={loadout} /> : null}

      {reactionMode && editable ? (
        <p role="status" className="fx-toast font-sheet hud-cut-sm bg-[var(--life-deep)] px-4 py-2 text-base font-bold uppercase leading-tight text-[var(--life)]">
          Ya jugaste todo. Reacciona mientras el rival termina.
        </p>
      ) : null}

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <p className="max-w-xs text-base text-[var(--dim)]">
            {normalizedQuery ? `Ningún agente coincide con «${query.trim()}».` : EMPTY_FILTER[filter]}
          </p>
          {ops.length > 0 ? <HudButton onClick={showAll}>Ver todos</HudButton> : null}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 max-[359px]:gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visible.map((op, index) => (
            <AgentCard
              key={op.id}
              op={op}
              template={board.templateOf(op)}
              action={resolveAgentAction(
                op,
                reactionMode,
                canCounteract(
                  ops,
                  enemies,
                  op,
                  counteractsWithAnyOrder(board.playersById[op.playerId]?.factionId ?? "", op.templateId),
                ),
              )}
              index={index}
              isActive={board.room.activeOperativeId === op.id}
              editable={editable}
              onOpen={() => onOpenAgent(op)}
              onDamage={(damage) => board.setDamage(op, damage)}
              onAction={() => onAgentAction(op)}
              onToggleOrder={() => board.setOrder(op, op.orderState === "engage" ? "conceal" : "engage")}
            />
          ))}
        </div>
      )}

      <div className="mt-1 flex flex-wrap justify-center gap-2">
        {onOpenPloys && faction && faction.ploys.length > 0 ? (
          <HudButton icon={<ScrollText aria-hidden="true" className="h-5 w-5" />} onClick={onOpenPloys}>
            Ardides
          </HudButton>
        ) : null}
        {onOpenLibrary ? (
          <HudButton icon={<BookOpen aria-hidden="true" className="h-5 w-5" />} onClick={onOpenLibrary}>
            Reglas de su facción
          </HudButton>
        ) : null}
      </div>
    </div>
  );
}
