import { useState, type FormEvent } from "react";
import type { ActionLogEntry } from "../../types/game";
import { BottomSheet, HudButton, HudChip } from "../hud";
import type { BoardState } from "./useBoardState";

type LogKind = ActionLogEntry["kind"];

const KIND_META: Record<LogKind, { label: string; tone: string }> = {
  damage: { label: "Daño", tone: "text-[var(--danger-text)]" },
  heal: { label: "Curación", tone: "text-[var(--life)]" },
  incapacitated: { label: "Baja", tone: "text-[var(--danger-text)]" },
  vp: { label: "PV", tone: "text-[var(--amber)]" },
  cp: { label: "PM", tone: "text-[var(--accent-text)]" },
  round: { label: "Ronda", tone: "text-[var(--text)]" },
  action: { label: "Acción", tone: "text-[var(--text)]" },
  combat: { label: "Combate", tone: "text-[var(--accent-text)]" },
  initiative: { label: "Iniciativa", tone: "text-[var(--text)]" },
  reaction: { label: "Reacción", tone: "text-[var(--life)]" },
  system: { label: "Sistema", tone: "text-[var(--dim)]" },
};

const FILTERS: ReadonlyArray<{ id: string; label: string; kinds: readonly LogKind[] | null }> = [
  { id: "all", label: "Todo", kinds: null },
  { id: "combat", label: "Combates", kinds: ["combat"] },
  { id: "damage", label: "Daño y bajas", kinds: ["damage", "heal", "incapacitated"] },
  { id: "vp", label: "PV", kinds: ["vp"] },
  { id: "round", label: "Rondas", kinds: ["round"] },
  { id: "action", label: "Acciones", kinds: ["action", "reaction"] },
];

const TIME = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit" });

function timeOf(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : TIME.format(date);
}

interface LogSheetProps {
  open: boolean;
  logs: ActionLogEntry[];
  board: BoardState;
  onClose: () => void;
}

export function LogSheet({ open, logs, board, onClose }: LogSheetProps) {
  const [filterId, setFilterId] = useState("all");
  const [note, setNote] = useState("");
  const kinds = FILTERS.find((f) => f.id === filterId)?.kinds ?? null;
  const visible = kinds ? logs.filter((entry) => kinds.includes(entry.kind)) : logs;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = note.trim();
    if (!text) return;
    setNote("");
    void board.log(text);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Qué ha pasado"
      footer={
        board.canEdit && board.room.mode === "complete" ? (
          <form onSubmit={submit} className="flex gap-2">
            <input
              type="text"
              maxLength={140}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              aria-label="Apuntar una jugada"
              placeholder="Apuntar una jugada"
              className="h-12 min-w-0 flex-1 border border-[var(--border)] bg-[var(--bg)] px-3 text-base placeholder:text-[var(--dim)]"
            />
            <HudButton type="submit" disabled={!note.trim() || board.busy}>Apuntar</HudButton>
          </form>
        ) : null
      }
    >
      <div role="group" aria-label="Filtrar registro" className="scroll-strip sticky top-0 z-10 -mx-4 flex gap-1.5 overflow-x-auto bg-[var(--surface)] px-4 pb-2">
        {FILTERS.map((f) => (
          <HudChip key={f.id} selected={f.id === filterId} onClick={() => setFilterId(f.id)} className="px-3!">
            {f.label}
          </HudChip>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="py-10 text-center text-[var(--dim)]">
          {logs.length === 0
            ? "Todavía no ha pasado nada. Cada daño, PV y combate aparecerá aquí."
            : "Nada de este tipo. Elige «Todo» para ver el resto."}
        </p>
      ) : (
        <ol className="divide-y divide-[var(--border-subtle)]">
          {visible.map((entry) => {
            const meta = KIND_META[entry.kind] ?? KIND_META.system;
            const actor = entry.playerId ? board.playersById[entry.playerId] : undefined;
            return (
              <li key={entry.id} className="py-2.5">
                <p className="flex items-center gap-2 text-[13px] leading-tight text-[var(--dim)]">
                  <span className="tabular-nums">R{entry.round}</span>
                  <strong className={meta.tone}>{meta.label}</strong>
                  {actor ? (
                    <span className="flex min-w-0 items-center gap-1">
                      <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0" style={{ backgroundColor: actor.colorHex }} />
                      {actor.displayName}
                    </span>
                  ) : null}
                  <time dateTime={entry.createdAt} className="ml-auto shrink-0 tabular-nums">{timeOf(entry.createdAt)}</time>
                </p>
                <p className="mt-1 text-base leading-snug">{entry.summary}</p>
              </li>
            );
          })}
        </ol>
      )}
    </BottomSheet>
  );
}
