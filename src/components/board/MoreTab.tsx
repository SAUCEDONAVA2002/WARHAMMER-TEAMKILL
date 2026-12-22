import { useState, type ReactNode } from "react";
import {
  BookOpen,
  Dices,
  ChevronRight,
  Flag,
  History,
  LogOut,
  Map,
  RotateCcw,
  ScrollText,
  Swords,
  Timer,
  Trophy,
  Volume2,
} from "lucide-react";
import type { ConnectionState } from "../../lib/backend";
import type { GamePhase, RoomSnapshot } from "../../types/game";
import { BottomSheet, HudButton } from "../hud";
import { MapPlanner } from "../map/MapPlanner";
import { formatClock, LAST_ROUND, MAX_VP_TOTAL } from "./boardUtils";
import type { ConfirmKind } from "./ConfirmSheet";
import { LogSheet } from "./LogSheet";
import { RoomInvite } from "./RoomInvite";
import type { BoardState } from "./useBoardState";
import type { TurnTimer } from "./useTurnTimer";

const PHASES: ReadonlyArray<{ id: GamePhase; label: string }> = [
  { id: "strategy", label: "Estrategia" },
  { id: "firefight", label: "Tiroteo" },
];

const CONNECTION: Record<ConnectionState, { label: string; tone: string }> = {
  connected: { label: "En línea", tone: "bg-[var(--life)]" },
  reconnecting: { label: "Reconectando", tone: "bg-[var(--amber)]" },
  disconnected: { label: "Sin conexión", tone: "bg-[var(--danger-text)]" },
};

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="fx-rise min-w-0">
      <h2 className="mb-1.5 text-xl font-bold uppercase leading-none">{title}</h2>
      {children}
    </section>
  );
}

function Row({
  icon,
  label,
  detail,
  danger = false,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  detail?: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`hud-press flex min-h-[54px] w-full items-center gap-3 px-4 text-left ${danger ? "text-[var(--danger-text)]" : ""}`}
    >
      <span className={danger ? "" : "text-[var(--accent-text)]"}>{icon}</span>
      <span className="font-sheet min-w-0 flex-1 text-xl font-bold leading-tight">{label}</span>
      {detail ? <span className="shrink-0 text-sm text-[var(--dim)]">{detail}</span> : null}
      <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--border)]" />
    </button>
  );
}

function Switch({ icon, label, on, onChange }: { icon: ReactNode; label: string; on: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onChange}
      className="hud-press flex min-h-[54px] w-full items-center gap-3 px-4 text-left"
    >
      <span className="text-[var(--accent-text)]">{icon}</span>
      <span className="font-sheet min-w-0 flex-1 text-xl font-bold leading-tight">{label}</span>
      <span className="text-sm text-[var(--dim)]">{on ? "Sí" : "No"}</span>
      <span aria-hidden="true" className={`hud-cut-sm flex h-7 w-[52px] items-center p-1 transition-colors duration-200 ${on ? "bg-[var(--life)]" : "bg-[var(--border)]"}`}>
        <span className={`h-5 w-5 transition-transform duration-200 ease-[var(--ease-snap)] motion-reduce:transition-none ${on ? "translate-x-6 bg-[var(--on-life)]" : "bg-[var(--bg)]"}`} />
      </span>
    </button>
  );
}

const LIST = "hud-cut divide-y divide-[var(--border-subtle)] bg-[var(--surface)]";

interface MoreTabProps {
  board: BoardState;
  snapshot: RoomSnapshot;
  currentPlayerId: string;
  connectionState: ConnectionState;
  timer: TurnTimer;
  soundOn: boolean;
  onToggleSound: () => void;
  onOpenScore: () => void;
  onConfirm: (kind: ConfirmKind) => void;
  onOpenLibrary: () => void;
  onOpenHistory: (tab: "history" | "rules") => void;
  onOpenVs: () => void;
  onSnapshotChange: (snapshot: RoomSnapshot) => void;
  onError: (message: string) => void;
}

export function MoreTab({
  board,
  snapshot,
  currentPlayerId,
  connectionState,
  timer,
  soundOn,
  onToggleSound,
  onOpenScore,
  onConfirm,
  onOpenLibrary,
  onOpenHistory,
  onOpenVs,
  onSnapshotChange,
  onError,
}: MoreTabProps) {
  const [sheet, setSheet] = useState<"map" | "log" | null>(null);
  const { room, activePlayers, canEdit, isSpectator, current, nextPlayer } = board;
  const finished = room.status === "finished";
  const isMyTurn = board.isMyTurn && !finished;
  const connection = CONNECTION[connectionState];
  const active = room.activePlayerId ? board.playersById[room.activePlayerId] : undefined;
  const isHost = !isSpectator && (current?.isHost ?? false);
  const host = board.players.find((p) => p.isHost);
  const { rulesVersion } = snapshot;
  const phaseIndex = PHASES.findIndex((p) => p.id === room.phase);

  return (
    <div className="grid gap-5 md:grid-cols-2 md:items-start">
      <div className="flex flex-col gap-5">
        <Group title="Marcador">
          <button
            type="button"
            onClick={onOpenScore}
            aria-label={`${activePlayers.map((p) => `${p.displayName}, ${p.victoryPoints} PV`).join("; ")}. Abrir el desglose`}
            className="hud-cut hud-press flex min-h-[58px] w-full items-center gap-3 bg-[var(--surface)] px-4 text-left"
          >
            <span className="font-sheet flex min-w-0 flex-1 items-center justify-between gap-3 text-3xl font-bold leading-none tabular-nums">
              {activePlayers.map((p) => (
                <span key={p.id} className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-6 w-2 -skew-x-12" style={{ backgroundColor: p.colorHex }} />
                  {Math.min(MAX_VP_TOTAL, p.victoryPoints)}
                </span>
              ))}
            </span>
            <span className="font-sheet ml-2 shrink-0 text-lg font-bold text-[var(--accent-text)]">{canEdit ? "Anotar PV" : "Ver"}</span>
            <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--border)]" />
          </button>
        </Group>

        <Group title={`Ronda ${room.round} de ${LAST_ROUND}`}>
          <div className={LIST}>
            <div role="group" aria-label="Fase" className="relative grid grid-cols-2 p-1.5">
              <span
                aria-hidden="true"
                className="hud-cut-sm absolute inset-y-1.5 left-1.5 w-[calc(50%-6px)] bg-[var(--surface-2)] shadow-[inset_0_-3px_0_var(--accent)] transition-transform duration-300 ease-[var(--ease-out)] motion-reduce:transition-none"
                style={{ transform: `translateX(${phaseIndex * 100}%)` }}
              />
              {PHASES.map((phase) => (
                <button
                  key={phase.id}
                  type="button"
                  aria-pressed={room.phase === phase.id}
                  disabled={!canEdit || board.busy}
                  onClick={() => board.setPhase(phase.id)}
                  className={`font-sheet relative min-h-12 text-xl font-bold uppercase leading-none ${room.phase === phase.id ? "" : "text-[var(--dim)]"}`}
                >
                  {phase.label}
                </button>
              ))}
            </div>
            <div className="flex min-h-[58px] items-center gap-3 py-2 pl-4 pr-2">
              <p className="min-w-0 flex-1 leading-tight">
                <span className="block text-[13px] text-[var(--dim)]">Turno</span>
                <span className={`font-sheet block text-xl font-bold ${isMyTurn ? "text-[var(--life)]" : ""}`}>
                  {finished ? "Partida terminada" : isMyTurn ? "Te toca" : (active?.displayName ?? "Nadie")}
                </span>
              </p>
              {canEdit && activePlayers.length <= 2 ? (
                <HudButton
                  disabled={board.busy || (isMyTurn && !nextPlayer)}
                  onClick={isMyTurn ? board.passTurn : () => board.giveTurn(currentPlayerId)}
                >
                  {isMyTurn ? "Pasar turno" : "Tomar el turno"}
                </HudButton>
              ) : null}
            </div>
            {canEdit && activePlayers.length > 2 ? (
              <div role="group" aria-label="Dar el turno a" className="flex flex-wrap gap-1.5 px-3 pb-3 pt-2">
                {activePlayers.map((p) => (
                  <HudButton
                    key={p.id}
                    aria-pressed={p.id === room.activePlayerId}
                    disabled={board.busy || p.id === room.activePlayerId}
                    onClick={() => board.giveTurn(p.id)}
                    className="min-w-12 px-3!"
                  >
                    {p.id === currentPlayerId ? "Yo" : p.displayName}
                  </HudButton>
                ))}
              </div>
            ) : null}
            <Switch icon={<Timer aria-hidden="true" className="h-6 w-6" />} label="Temporizador" on={timer.enabled} onChange={timer.toggleEnabled} />
            {timer.enabled ? (
              <div className="fx-fade flex items-center gap-2 py-2 pl-4 pr-2">
                <span className={`font-sheet flex-1 text-4xl font-bold leading-none tabular-nums ${timer.remaining === 0 ? "text-[var(--amber)]" : ""}`}>
                  {formatClock(timer.remaining)}
                </span>
                <HudButton onClick={timer.toggleRunning}>{timer.running ? "Pausar" : "Seguir"}</HudButton>
                <HudButton onClick={timer.reset} aria-label="Reiniciar temporizador" className="px-3!">
                  <RotateCcw aria-hidden="true" className="h-5 w-5" />
                </HudButton>
              </div>
            ) : null}
            <Switch icon={<Volume2 aria-hidden="true" className="h-6 w-6" />} label="Sonido al tocarte" on={soundOn} onChange={onToggleSound} />
            {canEdit && isHost ? (
              <Switch
                icon={<Dices aria-hidden="true" className="h-6 w-6" />}
                label="Dados físicos"
                on={board.physicalDice}
                onChange={() => board.setPhysicalDice(!board.physicalDice)}
              />
            ) : !finished ? (
              <p className="flex min-h-[54px] items-center gap-3 px-4 py-2">
                <Dices aria-hidden="true" className="h-6 w-6 shrink-0 text-[var(--accent-text)]" />
                <span className="font-sheet min-w-0 flex-1 text-xl font-bold leading-tight">Dados físicos</span>{" "}
                <span className="text-right text-sm leading-snug text-[var(--dim)]">
                  {board.physicalDice ? "Sí" : "No"}, lo decide {host?.displayName ?? "el anfitrión"}
                </span>
              </p>
            ) : null}
            {canEdit && room.round < LAST_ROUND ? (
              <Row icon={<Flag aria-hidden="true" className="h-6 w-6" />} label={`Cerrar la ronda ${room.round}`} onClick={() => onConfirm("endRound")} />
            ) : null}
          </div>
        </Group>
      </div>

      <div className="flex flex-col gap-5">
        <Group title="Sala">
          <RoomInvite code={room.code} onError={onError} />
          <p className="mt-2 flex items-center gap-2 px-1 text-sm text-[var(--dim)]">
            <span aria-hidden="true" className={`h-2.5 w-2.5 ${connection.tone}`} />
            {connection.label}
            {isSpectator ? ", miras como espectador" : ""}
          </p>
        </Group>

        <Group title="Consulta">
          <div className={LIST}>
            <Row icon={<Map aria-hidden="true" className="h-6 w-6" />} label="Mapa de la mesa" onClick={() => setSheet("map")} />
            <Row
              icon={<ScrollText aria-hidden="true" className="h-6 w-6" />}
              label="Qué ha pasado"
              detail={`${snapshot.logs.length} ${snapshot.logs.length === 1 ? "apunte" : "apuntes"}`}
              onClick={() => setSheet("log")}
            />
            <Row icon={<BookOpen aria-hidden="true" className="h-6 w-6" />} label="Biblioteca de facciones" onClick={onOpenLibrary} />
            <Row icon={<History aria-hidden="true" className="h-6 w-6" />} label="Historial de partidas" onClick={() => onOpenHistory("history")} />
            <Row
              icon={<ScrollText aria-hidden="true" className="h-6 w-6" />}
              label="Versión de reglas"
              detail={`${rulesVersion.version || room.rulesVersion}${rulesVersion.pendingReviewCount > 0 ? `, ${rulesVersion.pendingReviewCount} por revisar` : ""}`}
              onClick={() => onOpenHistory("rules")}
            />
            <Row icon={<Swords aria-hidden="true" className="h-6 w-6" />} label="Pantalla VS" onClick={onOpenVs} />
          </div>
        </Group>

        <div className={LIST}>
          {canEdit && (isHost || room.round >= LAST_ROUND) ? (
            <Row icon={<Trophy aria-hidden="true" className="h-6 w-6" />} label="Finalizar la partida" onClick={() => onConfirm("finish")} />
          ) : null}
          <Row danger icon={<LogOut aria-hidden="true" className="h-6 w-6" />} label="Salir de la sala" onClick={() => onConfirm("leave")} />
        </div>
      </div>

      <BottomSheet open={sheet === "map"} onClose={() => setSheet(null)} title="Mapa de la mesa" className="map-sheet">
        <MapPlanner snapshot={snapshot} currentPlayerId={currentPlayerId} canEdit={canEdit} onSnapshotChange={onSnapshotChange} />
      </BottomSheet>
      <LogSheet open={sheet === "log"} logs={snapshot.logs} board={board} onClose={() => setSheet(null)} />
    </div>
  );
}
