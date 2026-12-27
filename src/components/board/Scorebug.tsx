import { useRef } from "react";
import { Minus, Pause, Play, Plus } from "lucide-react";
import type { FactionData, PlayerRecord } from "../../types/game";
import type { BoardState } from "./useBoardState";
import type { TurnTimer } from "./useTurnTimer";
import { formatClock, LAST_ROUND, MAX_VP_TOTAL, squadHealth, teamOf, type SquadHealth } from "./boardUtils";
import { FitText } from "./FitText";
import { PlayerMark } from "./PlayerMark";

export function ScoreDigits({ value, className = "" }: { value: number; className?: string }) {
  const last = useRef(value);
  const direction = useRef("");
  if (value !== last.current) {
    direction.current = value > last.current ? "fx-digit-up" : "fx-digit-down";
    last.current = value;
  }
  return (
    <span className={`font-sheet font-bold leading-none tabular-nums ${className}`}>
      <span key={value} className={`inline-block ${direction.current}`}>{value}</span>
    </span>
  );
}

export function HealthBar({ health, side = "left" }: { health: SquadHealth; side?: "left" | "right" }) {
  const ratio = health.max > 0 ? health.left / health.max : 0;
  return (
    <span className="relative block h-[6px] overflow-hidden bg-[var(--border-subtle)]" aria-hidden="true">
      <span
        data-side={side}
        className="bar-fill absolute inset-0"
        style={{
          transform: `scaleX(${ratio})`,
          backgroundColor: ratio <= 0.5 ? "var(--danger-text)" : "var(--life)",
        }}
      />
      <span className="bar-notches absolute inset-0" />
    </span>
  );
}

function scoreOf(player: PlayerRecord): number {
  return Math.min(MAX_VP_TOTAL, player.victoryPoints);
}

function DuelSide({
  player,
  faction,
  health,
  side,
  isTurn,
}: {
  player: PlayerRecord;
  faction?: FactionData;
  health: SquadHealth;
  side: "left" | "right";
  isTurn: boolean;
}) {
  const right = side === "right";
  return (
    <span
      className={`relative flex min-w-0 items-center gap-2 px-2 ${right ? "flex-row-reverse text-right" : ""}`}
      style={{
        backgroundImage: `linear-gradient(${right ? 270 : 90}deg, ${player.colorHex}${isTurn ? "66" : "22"}, transparent 80%)`,
        [right ? "borderRight" : "borderLeft"]: `4px solid ${player.colorHex}`,
      }}
    >
      <PlayerMark player={player} faction={faction} className="h-10 w-9 max-[359px]:hidden" />
      <span className="min-w-0 flex-1">
        <FitText text={player.displayName} max={player.displayName.length > 12 ? 15 : 17} className="font-sheet font-bold uppercase" />
        <span className="mt-1 block">
          <HealthBar health={health} side={side} />
        </span>
        <span className="mt-0.5 block text-xs font-bold leading-none text-[var(--dim)] tabular-nums [@media(max-height:600px)]:hidden">
          {health.standing}/{health.total} en pie
        </span>
      </span>
    </span>
  );
}

function TeamSide({
  members,
  side,
  activeId,
}: {
  members: PlayerRecord[];
  side: "left" | "right";
  activeId: string | null;
}) {
  const right = side === "right";
  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      {members.map((player) => (
        <span
          key={player.id}
          className={`flex min-h-0 min-w-0 flex-1 items-center gap-1.5 px-2 ${right ? "flex-row-reverse text-right" : ""}`}
          style={{
            backgroundImage: `linear-gradient(${right ? 270 : 90}deg, ${player.colorHex}${activeId === player.id ? "66" : "22"}, transparent 80%)`,
            [right ? "borderRight" : "borderLeft"]: `4px solid ${player.colorHex}`,
          }}
        >
          <span className="min-w-0 flex-1">
            <FitText text={player.displayName} max={15} lines={1} className="font-sheet font-bold uppercase" />
          </span>
          <ScoreDigits value={scoreOf(player)} className="text-lg" />
        </span>
      ))}
    </span>
  );
}

function FreeForAllCell({
  player,
  health,
  isTurn,
  isMe,
}: {
  player: PlayerRecord;
  health: SquadHealth;
  isTurn: boolean;
  isMe: boolean;
}) {
  return (
    <span
      className="flex min-w-0 flex-col justify-between gap-0.5 px-1.5 pb-1 pt-1"
      style={{
        borderTop: `4px solid ${player.colorHex}`,
        backgroundColor: isTurn ? `${player.colorHex}4d` : undefined,
      }}
    >
      <span className="flex min-w-0 flex-col gap-0.5 [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:items-center">
        <FitText
          text={player.displayName}
          max={14}
          className={`font-sheet font-bold uppercase ${isMe ? "text-[var(--accent-text)]" : ""}`}
        />
        <ScoreDigits value={scoreOf(player)} className="text-[26px] [@media(max-height:600px)]:text-[22px]" />
      </span>
      <HealthBar health={health} />
    </span>
  );
}

interface ScorebugProps {
  board: BoardState;
  factionsById: Record<string, FactionData>;
  timer: TurnTimer;
  callEndTurn: boolean;
  onOpenScore: () => void;
  onOpenPloys: () => void;
  onEndRound: () => void;
}

export function Scorebug({
  board,
  factionsById,
  timer,
  callEndTurn,
  onOpenScore,
  onOpenPloys,
  onEndRound,
}: ScorebugProps) {
  const { room, activePlayers, viewPlayer, rivals, isMyTurn, canEdit, current, allActivated } = board;
  const active = room.activePlayerId ? board.playersById[room.activePlayerId] : undefined;
  const finished = room.status === "finished";
  const phaseLabel = finished ? "Terminada" : room.phase === "strategy" ? "Estrategia" : "Tiroteo";
  const roundLabel = `R${room.round}/${LAST_ROUND}`;
  const isTeamGame = room.teamFormat === "2v2" && activePlayers.length > 2;
  const isFreeForAll = !isTeamGame && activePlayers.length > 2;
  const rival = rivals[0];

  const myTeam = viewPlayer ? teamOf(viewPlayer) : "A";
  const allies = activePlayers.filter((p) => teamOf(p) === myTeam);
  const enemies = activePlayers.filter((p) => teamOf(p) !== myTeam);
  const teamTotal = (members: PlayerRecord[]) => members.reduce((sum, p) => sum + scoreOf(p), 0);

  const scoreSummary = activePlayers
    .map((p) => {
      const h = squadHealth(board.opsOf(p.id));
      return `${p.displayName} ${scoreOf(p)} ${scoreOf(p) === 1 ? "punto" : "puntos"} de victoria, ${h.standing} de ${h.total} en pie`;
    })
    .join("; ");

  const center = (left: number, right: number | null) => (
    <span className="flex flex-col items-center justify-center px-1">
      <span className="flex items-center gap-1.5">
        <ScoreDigits value={left} className="text-[34px] text-[var(--accent-text)] [@media(max-height:600px)]:text-[28px]" />
        <span
          aria-hidden="true"
          className="hud-octagon font-sheet bg-[var(--border-subtle)] px-1.5 py-1 text-xs font-bold italic leading-none"
        >
          VS
        </span>
        {right === null ? (
          <span className="h-[3px] w-4 bg-[var(--border)]" />
        ) : (
          <ScoreDigits value={right} className="text-[34px] [@media(max-height:600px)]:text-[28px]" />
        )}
      </span>
      <span className="font-sheet whitespace-nowrap text-xs font-bold uppercase leading-tight text-[var(--dim)]">
        {roundLabel} {phaseLabel}
      </span>
    </span>
  );

  const strategy = room.phase === "strategy";
  const turnTitle = finished
    ? "Partida terminada"
    : board.deploying
      ? "Despliegue"
    : board.initiativePending
      ? "Falta la iniciativa"
    : strategy
      ? isMyTurn
        ? board.canChooseSkill ? "Elige habilidad" : "Tus ardides"
        : active
          ? `Ardides: ${active.displayName}`
          : "Turno sin asignar"
    : allActivated
      ? "Todos jugaron"
      : isMyTurn
        ? "Es tu turno"
        : active
          ? `Turno de ${active.displayName}`
          : "Turno sin asignar";

  const myHealth = viewPlayer ? squadHealth(board.opsOf(viewPlayer.id)) : null;
  const turnDetail = isFreeForAll
    ? `${roundLabel} ${phaseLabel}`
    : myHealth && !finished
      ? `${myHealth.pending} por jugar`
      : "";

  const pill = !canEdit || board.initiativePending
    ? null
    : allActivated || (isMyTurn && activePlayers.length < 2 && room.phase === "firefight")
      ? { label: room.round >= LAST_ROUND ? "Finalizar" : `Cerrar R${room.round}`, run: onEndRound }
      : isMyTurn && strategy
        ? { label: "Pasar", run: () => void board.passStrategy() }
        : isMyTurn
          ? { label: "Terminar", run: board.passTurn }
          : null;

  const turnText = (
    <>
      <FitText
        text={turnTitle}
        max={19}
        lines={1}
        className="font-sheet font-bold uppercase"
      />
      <span className="mt-0.5 flex items-center gap-1 whitespace-nowrap text-xs font-semibold leading-none text-[var(--text)] tabular-nums">
        {timer.enabled ? (
          <>
            {timer.running ? (
              <Pause aria-hidden="true" className="h-3 w-3" />
            ) : (
              <Play aria-hidden="true" className="h-3 w-3" />
            )}
            <span className={timer.remaining === 0 ? "text-[var(--amber)]" : ""}>
              {formatClock(timer.remaining)}
            </span>
          </>
        ) : (
          turnDetail
        )}
      </span>
    </>
  );

  return (
    <div className="mx-auto w-full max-w-6xl [@media(max-height:500px)]:grid [@media(max-height:500px)]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <button
        type="button"
        onClick={onOpenScore}
        aria-label={`Marcador. ${scoreSummary}. Ronda ${room.round} de ${LAST_ROUND}, ${phaseLabel}. Abrir desglose.`}
        className={`hud-press grid w-full items-stretch text-left ${
          isFreeForAll
            ? "h-[60px] divide-x divide-[var(--border-subtle)] [@media(max-height:500px)]:h-12"
            : "h-[62px] grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] [@media(max-height:600px)]:h-[46px]"
        }`}
        style={
          isFreeForAll ? { gridTemplateColumns: `repeat(${activePlayers.length}, minmax(0, 1fr))` } : undefined
        }
      >
        {isFreeForAll ? (
          activePlayers.map((p) => (
            <FreeForAllCell
              key={p.id}
              player={p}
              health={squadHealth(board.opsOf(p.id))}
              isTurn={room.activePlayerId === p.id}
              isMe={p.id === current?.id}
            />
          ))
        ) : isTeamGame ? (
          <>
            <TeamSide members={allies} side="left" activeId={room.activePlayerId} />
            {center(teamTotal(allies), teamTotal(enemies))}
            <TeamSide members={enemies} side="right" activeId={room.activePlayerId} />
          </>
        ) : (
          <>
            {viewPlayer ? (
              <DuelSide
                player={viewPlayer}
                faction={factionsById[viewPlayer.factionId]}
                health={squadHealth(board.opsOf(viewPlayer.id))}
                side="left"
                isTurn={room.activePlayerId === viewPlayer.id}
              />
            ) : (
              <span />
            )}
            {center(viewPlayer ? scoreOf(viewPlayer) : 0, rival ? scoreOf(rival) : null)}
            {rival ? (
              <DuelSide
                player={rival}
                faction={factionsById[rival.factionId]}
                health={squadHealth(board.opsOf(rival.id))}
                side="right"
                isTurn={room.activePlayerId === rival.id}
              />
            ) : (
              <span className="font-sheet flex items-center justify-end px-3 text-right text-base font-bold uppercase leading-tight text-[var(--dim)]">
                Sin rival
              </span>
            )}
          </>
        )}
      </button>

      <div
        className={`relative flex h-[46px] items-stretch border-t border-[var(--border-subtle)] [@media(max-height:500px)]:h-12 [@media(max-height:500px)]:border-l [@media(max-height:500px)]:border-t-0 ${
          active && !finished ? "border-l-8" : ""
        }`}
        style={
          active && !finished
            ? {
                borderLeftColor: active.colorHex,
                backgroundColor: `color-mix(in srgb, ${active.colorHex} ${isMyTurn ? 45 : 18}%, var(--surface))`,
              }
            : undefined
        }
      >
        {isMyTurn && !finished ? (
          <span
            key={`${room.activePlayerId}-${room.round}`}
            aria-hidden="true"
            className="fx-turn-light absolute inset-x-0 top-[-1px] h-[2px] bg-[var(--life)]"
          />
        ) : null}
        {timer.enabled ? (
          <button
            type="button"
            onClick={timer.toggleRunning}
            aria-label={`${turnTitle}. Temporizador ${formatClock(timer.remaining)}. ${timer.running ? "Pausar" : "Reanudar"}`}
            className="flex min-w-0 flex-1 flex-col justify-center px-3 text-left"
          >
            {turnText}
          </button>
        ) : (
          <div role="status" aria-live="polite" className="flex min-w-0 flex-1 flex-col justify-center px-3">
            {turnText}
          </div>
        )}

        {pill ? (
          <button
            key={pill.label}
            type="button"
            onClick={pill.run}
            className="fx-pill-in flex shrink-0 items-center px-1"
          >
            <span
              className={`hud-cut-sm hud-press font-sheet flex h-9 items-center whitespace-nowrap bg-[var(--life)] px-3.5 text-[17px] font-bold uppercase leading-none text-[var(--on-life)] ${
                callEndTurn ? "fx-call" : ""
              }`}
            >
              {pill.label}
            </span>
          </button>
        ) : null}

        {current && !board.isSpectator ? (
          <div className="flex shrink-0 items-stretch border-l border-[var(--border-subtle)]">
            <button
              type="button"
              aria-label="Gastar 1 punto de mando"
              disabled={!canEdit || current.commandPoints <= 0}
              onClick={() => board.adjustCp(-1)}
              className="hud-press flex w-11 items-center justify-center disabled:opacity-35"
            >
              <Minus aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenPloys}
              aria-label={`${current.commandPoints} ${current.commandPoints === 1 ? "punto" : "puntos"} de mando. Ver ardides.`}
              className="hud-press flex w-11 flex-col items-center justify-center gap-0.5"
            >
              <ScoreDigits value={current.commandPoints} className="text-2xl text-[var(--accent-text)]" />
              <span className="text-xs font-bold leading-none text-[var(--dim)]">PM</span>
            </button>
            <button
              type="button"
              aria-label="Sumar 1 punto de mando"
              disabled={!canEdit}
              onClick={() => board.adjustCp(1)}
              className="hud-press flex w-11 items-center justify-center disabled:opacity-35"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
