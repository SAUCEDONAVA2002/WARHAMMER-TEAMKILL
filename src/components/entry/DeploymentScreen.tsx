import { useEffect, useRef, useState } from "react";
import { Check, Crown } from "lucide-react";
import type { PlayerRecord, RoomSnapshot } from "../../types/game";
import { loadoutNames } from "../board/LoadoutStrip";
import { BottomSheet, HudButton, HudPanel, OrderIcon } from "../hud";
import { dropZoneCount, rerollCardHolders, type Deployment, type DeploymentStep } from "./deploymentState";
import { GateHeader } from "./GateHeader";
import { getActivePlayers } from "./initiativeState";
import { LeaveSheet } from "./LeaveSheet";
import { ActionBar, buzz, ErrorNote, Letters, TeamDie, WaitingDots } from "./pieces";
import { ZonePlan } from "./ZonePlan";

/** Pasado este tiempo sin avances, cualquiera puede dar el despliegue por terminado. */
const UNBLOCK_AFTER_MS = 20_000;

interface DeploymentScreenProps {
  snapshot: RoomSnapshot;
  deployment: Deployment;
  currentPlayerId: string;
  busy: boolean;
  errorMessage: string | null;
  offline: boolean;
  leaving: boolean;
  /** Terminó de verdad: quien mira puede salir antes para ver el tablero. */
  isComplete: boolean;
  /** Falta la tirada que decide quién empieza la ronda 1. */
  rollsNext: boolean;
  onPlace: (step: DeploymentStep) => void;
  onFinish: () => void;
  onLeaveRoom: () => void;
  onWatchBoard: () => void;
}

const agents = (count: number) => `${count} ${count === 1 ? "agente" : "agentes"}`;

export function DeploymentScreen({
  snapshot,
  deployment,
  currentPlayerId,
  busy,
  errorMessage,
  offline,
  leaving,
  isComplete,
  rollsNext,
  onPlace,
  onFinish,
  onLeaveRoom,
  onWatchBoard,
}: DeploymentScreenProps) {
  const [sheet, setSheet] = useState<"leave" | "finish" | null>(null);
  const [stuckAt, setStuckAt] = useState<string | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  const { room, players } = snapshot;
  const { next, steps, zones, starterId } = deployment;

  const active = getActivePlayers(players);
  const me = active.find((p) => p.id === currentPlayerId);
  const nameOf = (id: string) => active.find((p) => p.id === id)?.displayName ?? "Jugador";
  const equipmentOf = ({ id, factionId }: PlayerRecord) => {
    const loadout = snapshot.loadouts?.revealed?.[id];
    return loadout ? loadoutNames(factionId, loadout) : null;
  };
  const zoneOf = (id: string) => (zones[id] ?? 0) + 1;
  const order = [...new Set(steps.map((step) => step.playerId))].flatMap((id) => active.find((p) => p.id === id) ?? []);
  const isMyTurn = next.playerId === currentPlayerId;
  const nextKey = `${next.playerId}:${next.group}`;
  const canFinish = me !== undefined && (me.isHost || stuckAt === nextKey);
  const cardHolders = rerollCardHolders(snapshot, starterId);

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (isMyTurn) buzz(30);
    const timer = window.setTimeout(() => setStuckAt(nextKey), UNBLOCK_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [nextKey, isMyTurn]);

  return (
    <section
      ref={rootRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Despliegue"
      className={`fixed inset-0 z-40 flex h-[100dvh] flex-col overflow-hidden bg-[var(--bg)] outline-none ${leaving ? "en-deploy-leave" : ""}`}
    >
      <GateHeader
        title="Despliegue"
        hint="Por turnos, un tercio del equipo cada vez."
        offline={offline}
        onLeave={() => setSheet("leave")}
      />

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-4">
          <ul className="flex flex-col gap-2">
            {order.map((player) => (
              <li
                key={player.id}
                className="hud-panel grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 px-3 py-2.5"
                aria-current={next.playerId === player.id ? "step" : undefined}
              >
                <TeamDie colorHex={player.colorHex} size={24} />
                <div className="min-w-0">
                  <p className="font-sheet text-lg font-bold uppercase leading-tight [overflow-wrap:anywhere]">
                    {player.displayName}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-2 text-[13px] leading-tight text-[var(--dim)]">
                    Zona {zoneOf(player.id)}
                    {player.id === starterId ? (
                      <span className="inline-flex items-center gap-1 font-bold text-[var(--amber)]">
                        <Crown aria-hidden="true" className="h-3.5 w-3.5" />
                        Iniciativa
                      </span>
                    ) : null}
                  </p>
                  <p className="mt-1 text-sm leading-snug empty:hidden">{equipmentOf(player)}</p>
                </div>
                <ol className="flex gap-1.5" aria-label={`Grupos de ${player.displayName}`}>
                  {steps
                    .filter((step) => step.playerId === player.id)
                    .map((step) => (
                      <GroupMark key={step.group} step={step} isNext={step === next} />
                    ))}
                </ol>
              </li>
            ))}
          </ul>

          <ZonePlan record={snapshot.map ?? null} players={players} zoneCount={dropZoneCount(snapshot)} zones={zones} />

          <HudPanel>
            <ul className="flex flex-col gap-2 text-[15px] leading-snug">
              <li>El equipo previo a la batalla se coloca por turnos antes del primer grupo.</li>
              {cardHolders.length > 0 ? (
                <li>
                  {new Intl.ListFormat("es").format(cardHolders.map((p) => p.displayName))}{" "}
                  {cardHolders.length === 1 ? "recibe" : "reciben"} la carta Repetir iniciativa (Re-roll initiative).
                </li>
              ) : null}
            </ul>
          </HudPanel>
        </div>
      </div>

      <ActionBar>
        {errorMessage ? <ErrorNote key={errorMessage}>{errorMessage}</ErrorNote> : null}
        <p role="status" className="mb-2 text-center">
          <span className="font-sheet block text-xl font-bold uppercase leading-tight">
            {isMyTurn ? `Coloca ${agents(next.count)} en la zona ${zoneOf(next.playerId)}` : `Turno de ${nameOf(next.playerId)}`}
          </span>
          <span className="mt-1 inline-flex items-center gap-1.5 text-[15px] leading-snug text-[var(--dim)]">
            {isMyTurn ? (
              <>
                <OrderIcon order="conceal" className="h-4 w-4 text-[var(--conceal)]" />
                Dentro de la zona y con orden Oculto
              </>
            ) : (
              <>
                Coloca {agents(next.count)} en la zona {zoneOf(next.playerId)} <WaitingDots />
              </>
            )}
          </span>
        </p>
        {isMyTurn ? (
          <HudButton
            key={nextKey}
            tone="primary"
            size="lg"
            className="en-cta w-full"
            disabled={busy || leaving}
            icon={<Check aria-hidden="true" className="h-6 w-6" />}
            onClick={() => onPlace(next)}
          >
            {busy ? "Guardando" : next.count === 1 ? "Ya lo coloqué" : "Ya los coloqué"}
          </HudButton>
        ) : null}
        {!me ? (
          <HudButton className="w-full" onClick={onWatchBoard}>
            Ver el tablero
          </HudButton>
        ) : canFinish ? (
          <button
            type="button"
            disabled={busy || leaving}
            onClick={() => setSheet("finish")}
            className="hud-press mx-auto block min-h-[44px] px-3 text-[15px] font-semibold text-[var(--dim)] underline underline-offset-4"
          >
            Terminar el despliegue
          </button>
        ) : null}
      </ActionBar>

      {leaving && isComplete ? (
        <div
          role="status"
          className="absolute -inset-x-10 top-1/2 z-30 flex min-h-[38%] -translate-y-1/2 items-center justify-center bg-[var(--accent)] py-8 text-[var(--on-accent)] [clip-path:polygon(0_14%,100%_0,100%_86%,0_100%)]"
        >
          <span className="font-sheet px-12 text-center text-5xl font-black uppercase leading-[0.95]">
            <Letters>
              {rollsNext ? "A tirar la iniciativa" : starterId === currentPlayerId ? "Empiezas tú" : `Empieza ${nameOf(starterId)}`}
            </Letters>
          </span>
        </div>
      ) : null}

      <BottomSheet open={sheet === "finish" && !leaving} onClose={() => setSheet(null)} title="¿Ya están todos en la mesa?">
        <p className="mb-3 text-[15px] leading-snug text-[var(--dim)]">
          Se marcan como colocados los grupos que faltan de todos los jugadores{rollsNext ? " y se tira la iniciativa de la ronda 1" : " y empieza la ronda 1"}.
        </p>
        <HudButton
          tone="primary"
          size="lg"
          className="w-full"
          disabled={busy}
          onClick={() => {
            setSheet(null);
            onFinish();
          }}
        >
          {rollsNext ? "Tirar la iniciativa" : "Empezar la ronda 1"}
        </HudButton>
      </BottomSheet>
      <LeaveSheet open={sheet === "leave" && !leaving} code={room.code} onClose={() => setSheet(null)} onLeave={onLeaveRoom} />
    </section>
  );
}

function GroupMark({ step, isNext }: { step: DeploymentStep; isNext: boolean }) {
  const look = step.isPlaced
    ? "bg-[var(--life)] text-[var(--on-life)]"
    : isNext
      ? "text-[var(--text)] shadow-[inset_0_0_0_2px_var(--accent)]"
      : "text-[var(--dim)] shadow-[inset_0_0_0_1px_var(--border)]";
  return (
    <li className={`font-sheet flex h-9 w-9 items-center justify-center text-lg font-bold tabular-nums ${look}`}>
      <span className="sr-only">
        {agents(step.count)}, {step.isPlaced ? "colocados" : isNext ? "en turno" : "por colocar"}
      </span>
      <span aria-hidden="true">{step.isPlaced ? <Check className="fx-pop h-5 w-5" /> : step.count}</span>
    </li>
  );
}
