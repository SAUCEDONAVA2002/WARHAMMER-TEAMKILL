import { useState } from "react";
import { Flag, Minus, Plus } from "lucide-react";
import type { FactionData, PlayerRecord } from "../../types/game";
import type { KillTally } from "../../lib/killOp";
import { BottomSheet, IconButton } from "../hud";
import type { BoardState } from "./useBoardState";
import { VP_CATEGORIES } from "./useBoardState";
import { MAX_VP_TOTAL, squadHealth, teamOf } from "./boardUtils";
import { PlayerMark } from "./PlayerMark";
import { HealthBar, ScoreDigits } from "./Scorebug";

function Stepper({
  label,
  unit,
  value,
  max,
  canDecrease,
  canIncrease,
  onChange,
  onType,
}: {
  label: string;
  unit: string;
  value: number;
  max?: number;
  canDecrease: boolean;
  canIncrease: boolean;
  onChange: (delta: number) => void;
  onType?: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="font-sheet min-w-0 text-lg font-bold uppercase leading-tight">{label}</span>
      <div className="flex shrink-0 items-center gap-1">
        <IconButton label={`Restar 1 ${unit}`} disabled={!canDecrease} onClick={() => onChange(-1)}>
          <Minus aria-hidden="true" className="h-5 w-5" />
        </IconButton>
        {onType ? (
          <input
            type="tel"
            inputMode="numeric"
            aria-label={`Escribir ${label}`}
            value={draft ?? String(value)}
            onFocus={(e) => {
              setDraft(String(value));
              e.target.select();
            }}
            onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 2))}
            onBlur={() => {
              if (draft) onType(Number(draft));
              setDraft(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            className="font-sheet h-12 w-16 border-b-2 border-[var(--border)] bg-transparent text-center text-4xl font-bold leading-none tabular-nums text-[var(--accent-text)]"
          />
        ) : (
          <span className="flex w-16 items-baseline justify-center">
            <ScoreDigits value={value} className="text-3xl text-[var(--accent-text)]" />
            {max !== undefined ? <span className="text-sm text-[var(--dim)]">/{max}</span> : null}
          </span>
        )}
        <IconButton label={`Sumar 1 ${unit}`} disabled={!canIncrease} onClick={() => onChange(1)}>
          <Plus aria-hidden="true" className="h-5 w-5" />
        </IconButton>
      </div>
    </div>
  );
}

/** Lo que el total lleva de más sobre el desglose: los PV de captura. */
const objectiveVp = ({ victoryPoints, vpBreakdown }: PlayerRecord): number =>
  victoryPoints - VP_CATEGORIES.reduce((sum, { key }) => sum + vpBreakdown[key], 0);

function KillOpRow({ tally }: { tally: KillTally }) {
  const points = tally.grade + tally.bonus;
  const progress =
    tally.nextAt === null
      ? `${tally.down} de ${tally.total} bajas`
      : `${tally.down} de ${tally.total} bajas, siguiente punto con ${tally.nextAt}`;
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0">
        <span className="font-sheet block text-lg font-bold uppercase leading-tight">Bajas</span>
        <span className="block text-sm leading-snug text-[var(--dim)] tabular-nums">
          {progress}
          {tally.bonus > 0 ? ", +1 por ser quien más tiene" : ""}. Se cuenta solo.
        </span>
      </div>
      <span className="flex shrink-0 items-baseline gap-1 pr-[52px]">
        <ScoreDigits value={points} className="text-3xl text-[var(--accent-text)]" />
        <span className="text-sm text-[var(--dim)]">PV</span>
      </span>
    </div>
  );
}

function PlayerRow({
  player,
  faction,
  board,
  onOpen,
}: {
  player: PlayerRecord;
  faction?: FactionData;
  board: BoardState;
  onOpen?: () => void;
}) {
  const health = squadHealth(board.opsOf(player.id));
  const content = (
    <>
      <span className="flex items-center gap-3">
        <PlayerMark player={player} faction={faction} />
        <span className="min-w-0 flex-1">
          <span className="font-sheet block break-words text-lg font-bold uppercase leading-tight">
            {player.displayName}
            {player.id === board.current?.id ? (
              <span className="text-[var(--accent-text)]"> (tú)</span>
            ) : null}
          </span>
          <span className="block text-sm leading-tight text-[var(--dim)]">{faction?.name ?? player.factionId}</span>
          {board.room.initiativePlayerId === player.id ? (
            <span className="mt-0.5 flex items-center gap-1 text-xs font-bold text-[var(--amber)]">
              <Flag aria-hidden="true" className="h-3.5 w-3.5" />
              Tiene la iniciativa
            </span>
          ) : null}
        </span>
        <span className="shrink-0 text-right">
          <ScoreDigits value={Math.min(MAX_VP_TOTAL, player.victoryPoints)} className="text-4xl" />
          <span className="block text-xs font-bold text-[var(--dim)]">PV</span>
        </span>
      </span>
      <span className="mt-2 block">
        <HealthBar health={health} />
      </span>
      <span className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-sm text-[var(--dim)] tabular-nums">
        <span>
          <strong className="text-[var(--text)]">{health.left}</strong> de {health.max} heridas
        </span>
        <span>
          <strong className="text-[var(--text)]">{health.standing}</strong> de {health.total} en pie
        </span>
        <span>
          <strong className="text-[var(--text)]">{player.commandPoints}</strong> PM
        </span>
      </span>
      {board.room.vpMode === "detailed" ? (
        <span className="mt-2 grid grid-cols-4 gap-px bg-[var(--border-subtle)] text-center">
          {VP_CATEGORIES.map((cat) => (
            <span key={cat.key} className="bg-[var(--bg)] py-1.5">
              <span className="font-sheet block text-xl font-bold leading-none tabular-nums">
                {player.vpBreakdown[cat.key]}
              </span>
              <span className="text-xs text-[var(--dim)]">{cat.label}</span>
            </span>
          ))}
        </span>
      ) : null}
      {board.room.vpMode === "detailed" && objectiveVp(player) > 0 ? (
        <span className="mt-1 block text-sm text-[var(--dim)] tabular-nums">Más {objectiveVp(player)} PV por objetivos</span>
      ) : null}
    </>
  );
  const shell = "block w-full border-t border-[var(--border-subtle)] py-3 text-left";
  return onOpen ? (
    <button type="button" onClick={onOpen} aria-label={`Ver el comando de ${player.displayName}`} className={`hud-press ${shell}`}>
      {content}
    </button>
  ) : (
    <div className={shell}>{content}</div>
  );
}

interface ScoreSheetProps {
  open: boolean;
  board: BoardState;
  factionsById: Record<string, FactionData>;
  onClose: () => void;
  onOpenRival: (playerId: string) => void;
}

export function ScoreSheet({ open, board, factionsById, onClose, onOpenRival }: ScoreSheetProps) {
  const { room, activePlayers, current, canEdit } = board;
  const tally = current ? board.kills[current.id] : undefined;
  const teams = (["A", "B"] as const).map((team) => {
    const members = activePlayers.filter((p) => teamOf(p) === team);
    return {
      team,
      names: members.map((p) => p.displayName).join(" y "),
      total: members.reduce((sum, p) => sum + p.victoryPoints, 0),
    };
  });

  return (
    <BottomSheet open={open} onClose={onClose} title="Marcador">
      {room.teamFormat === "2v2" ? (
        <div className="mb-3 grid grid-cols-2 gap-px bg-[var(--border-subtle)]">
          {teams.map(({ team, names, total }) => (
            <div key={team} className="bg-[var(--bg)] p-3">
              <p className="font-sheet text-lg font-bold uppercase leading-tight">Equipo {team}</p>
              <p className="break-words text-sm leading-tight text-[var(--dim)]">{names}</p>
              <ScoreDigits value={total} className="mt-1 text-3xl text-[var(--accent-text)]" />
            </div>
          ))}
        </div>
      ) : null}

      {canEdit && current ? (
        <section aria-label="Tus puntos" className="mb-3 bg-[var(--bg)] px-3 py-1.5">
          {room.vpMode === "simple" ? (
            <Stepper
              label="Puntos de victoria"
              unit="PV"
              value={current.victoryPoints}
              canDecrease={current.victoryPoints > current.vpBreakdown.killOp}
              canIncrease={current.victoryPoints < MAX_VP_TOTAL}
              onChange={(delta) => board.setVp(current.victoryPoints + delta)}
              onType={board.setVp}
            />
          ) : (
            VP_CATEGORIES.filter((cat) => !("automatic" in cat)).map((cat) => (
              <Stepper
                key={cat.key}
                label={cat.label}
                unit={`PV en ${cat.label}`}
                value={current.vpBreakdown[cat.key]}
                max={cat.max}
                canDecrease={current.vpBreakdown[cat.key] > 0}
                canIncrease={
                  current.vpBreakdown[cat.key] < cat.max && current.victoryPoints < MAX_VP_TOTAL
                }
                onChange={(delta) => board.adjustVpCategory(cat.key, delta)}
              />
            ))
          )}
          {tally && tally.total > 0 ? <KillOpRow tally={tally} /> : null}
          <Stepper
            label="Puntos de mando"
            unit="PM"
            value={current.commandPoints}
            canDecrease={current.commandPoints > 0}
            canIncrease
            onChange={board.adjustCp}
          />
          <p className="pb-1 text-sm text-[var(--dim)] tabular-nums">
            Máximo {MAX_VP_TOTAL} PV por partida. Llevas {Math.min(MAX_VP_TOTAL, current.victoryPoints)}.
          </p>
        </section>
      ) : null}

      {activePlayers.map((player) => (
        <PlayerRow
          key={player.id}
          player={player}
          faction={factionsById[player.factionId]}
          board={board}
          onOpen={player.id === board.viewPlayer?.id ? undefined : () => onOpenRival(player.id)}
        />
      ))}
    </BottomSheet>
  );
}
