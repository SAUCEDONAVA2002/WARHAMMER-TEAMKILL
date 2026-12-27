import { lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Crown, Dices, MapPin } from "lucide-react";
import type { FactionData, PlayerRecord, RoomSnapshot } from "../../types/game";
import { BottomSheet, HudButton } from "../hud";
import { leadPortrait } from "./entryData";
import { GateHeader } from "./GateHeader";
import { InitiativeDie } from "./InitiativeDie";
import { getActivePlayers, rollProgress, skipOffer, type InitiativeState } from "./initiativeState";
import { createInitiativeShow, type InitiativeShow } from "./initiativeShow";
import { LeaveSheet } from "./LeaveSheet";
import { LoadBoundary, LoadFailure } from "./LoadBoundary";
import { ActionBar, buzz, ErrorNote, FitText, Letters, Portrait, TeamDie, WaitingDots } from "./pieces";
import { bandStyle, Seams } from "./stage";
import { prefersStillness } from "./stageFx";

const loadZoneChoice = () => import("./ZoneChoice");
const ZoneChoice = lazy(() => loadZoneChoice().then((m) => ({ default: m.ZoneChoice })));

const TOTAL_ROUNDS = 4;
/** Pasado este tiempo sin que nadie tire ni elija, cualquiera puede destrabar la ronda. */
const UNBLOCK_AFTER_MS = 20_000;

interface InitiativeScreenProps {
  snapshot: RoomSnapshot;
  state: InitiativeState;
  factionsById: Readonly<Record<string, FactionData>>;
  currentPlayerId: string;
  busy: "rolling" | "choosing" | null;
  errorMessage: string | null;
  offline: boolean;
  leaving: boolean;
  onRoll: () => void;
  onChoose: (starterId: string, how: "winner" | "skip") => void;
  onChooseZone: (winner: PlayerRecord, zones: Record<string, number>, how: "winner" | "skip") => void;
  onLeaveRoom: () => void;
  onWatchBoard: () => void;
}

export function InitiativeScreen({
  snapshot,
  state,
  factionsById,
  currentPlayerId,
  busy,
  errorMessage,
  offline,
  leaving,
  onRoll,
  onChoose,
  onChooseZone,
  onLeaveRoom,
  onWatchBoard,
}: InitiativeScreenProps) {
  const [landed, setLanded] = useState<ReadonlySet<string>>(new Set());
  const [sheet, setSheet] = useState<"leave" | "skip" | "zone" | null>(null);
  const [pickedWinnerId, setPickedWinnerId] = useState<string | null>(null);
  const [stuckAt, setStuckAt] = useState<string | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const show = useRef<InitiativeShow | null>(null);
  const { room } = snapshot;
  /** El primer sorteo de la ronda 1 decide la zona; el segundo, quién empieza. */
  const picksZone = room.round === 1 && state.zoneWinnerId === null;

  const contenders = getActivePlayers(snapshot.players);
  const me = contenders.find((p) => p.id === currentPlayerId);
  // El propio va siempre al final: queda junto al pulgar.
  const lineup = me ? [...contenders.filter((p) => p !== me), me] : contenders;

  const showingTie = state.tie !== null && Object.keys(state.rolls).length === 0;
  const shown = showingTie && state.tie ? state.tie.rolls : state.rolls;
  const allLanded = Object.values(shown).every((roll) => landed.has(roll.key));
  const winner =
    state.winnerId && allLanded ? contenders.find((p) => p.id === state.winnerId) : undefined;
  const tieRevealed = showingTie && allLanded;
  const brokeTie = winner !== undefined && state.tie?.rolls === state.rolls;
  const pending = contenders.filter((p) => !state.rolls[p.id]);
  const iMustRoll = Boolean(me && !state.rolls[me.id]) && (!showingTie || tieRevealed);
  const starter = contenders.find((p) => p.id === state.starterId);
  const progress = rollProgress(state);
  const skip = me ? skipOffer(state, me.isHost, stuckAt === progress) : null;

  const handleLanded = useCallback((key: string, playerId: string) => {
    buzz(18);
    show.current?.land(playerId);
    setLanded((prev) => new Set(prev).add(key));
  }, []);

  const bandCount = lineup.length;
  useLayoutEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas || bandCount < 2 || prefersStillness()) return;
    const current = createInitiativeShow(root, canvas, bandCount);
    show.current = current;
    return () => {
      show.current = null;
      current.dispose();
    };
  }, [bandCount]);

  const winnerId = winner?.id;
  useEffect(() => {
    if (winnerId) show.current?.crown(winnerId);
  }, [winnerId]);

  useLayoutEffect(() => {
    if (leaving) show.current?.leave();
  }, [leaving]);

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setStuckAt(progress), UNBLOCK_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [progress]);

  useEffect(() => {
    if (picksZone) void loadZoneChoice().catch(() => undefined);
  }, [picksZone]);

  const zoneOwner = winner ?? contenders.find((p) => p.id === pickedWinnerId);
  const iWon = winner?.id === currentPlayerId;
  useEffect(() => {
    if (iWon) buzz([30, 60, 70]);
  }, [iWon]);

  const statusFor = (player: PlayerRecord) => {
    const roll = shown[player.id];
    const mine = player.id === currentPlayerId;
    if (winner?.id === player.id) {
      return (
        <span className="en-stamp font-sheet inline-flex items-center gap-1.5 bg-[var(--amber)] px-2 py-1 text-lg font-extrabold uppercase leading-none text-[var(--on-accent)]">
          <Crown aria-hidden="true" className="h-5 w-5" />
          {brokeTie ? `Empate a ${roll?.value}: decide` : `Gana con ${roll?.value}`}
        </span>
      );
    }
    if (roll) {
      return landed.has(roll.key) ? (
        <span className="fx-pop text-base font-bold">
          {mine ? "Sacaste" : "Sacó"} un {roll.value}
        </span>
      ) : (
        <span className="text-base font-semibold text-[var(--dim)]">Rodando</span>
      );
    }
    return (
      <span className="inline-flex items-center gap-2 text-base font-semibold text-[var(--dim)]">
        {mine ? "Te toca tirar" : "Por tirar"} {mine ? null : <WaitingDots />}
      </span>
    );
  };

  return (
    <section
      ref={rootRef}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={picksZone ? "Sorteo de zona de despliegue" : `Iniciativa de la ronda ${room.round}`}
      className={`fixed inset-0 z-40 flex h-[100dvh] flex-col overflow-hidden bg-[var(--bg)] outline-none ${leaving ? "en-leave" : ""}`}
    >
      <GateHeader
        title={picksZone ? "Sorteo de zona" : "Iniciativa"}
        hint={
          picksZone
            ? "El dado más alto elige zona y despliega primero."
            : `Ronda ${room.round} de ${Math.max(TOTAL_ROUNDS, room.round)}. El dado más alto elige quién empieza.`
        }
        offline={offline}
        onLeave={() => setSheet("leave")}
      />

      <ul className="en-stage touch-none">
        {lineup.map((player, index) => {
          const roll = shown[player.id];
          const mine = player.id === currentPlayerId;
          const isWinner = winner?.id === player.id;
          const shaking = mine && busy === "rolling" && !state.rolls[player.id];
          const faction = factionsById[player.factionId];
          const nameLeft = index % 2 === 0;
          return (
            <li
              key={player.id}
              data-init-band={player.id}
              className={`en-band en-init-band ${nameLeft ? "fx-left" : "fx-right"}`}
              data-dim={Boolean(winner) && !isWinner}
              style={bandStyle(index, lineup.length, player.colorHex)}
            >
              <div className="en-band-tint" />
              <div className={nameLeft ? "en-col-b" : "en-col-a"} data-die data-count={lineup.length}>
                {isWinner ? <span className="en-init-win" /> : null}
                <div
                  className="relative h-full w-full"
                  onClick={mine && iMustRoll && busy === null ? onRoll : undefined}
                >
                  <InitiativeDie
                    colorHex={player.colorHex}
                    roll={shaking ? null : (roll ?? null)}
                    shaking={shaking}
                    side={nameLeft ? 1 : -1}
                    onLanded={(key) => handleLanded(key, player.id)}
                  />
                </div>
              </div>
              <div
                data-init-info
                className={`${nameLeft ? "en-col-a" : "en-col-b text-right"} en-init-info pointer-events-none`}
                data-count={lineup.length}
              >
                <div data-init-art className="en-init-art">
                  <Portrait eager blend src={leadPortrait(faction)} faction={faction} className="h-full w-full" />
                </div>
                <div
                  className={`w-full from-[rgb(10_7_5/0.9)] from-40% to-transparent px-3.5 py-2 ${
                    nameLeft ? "bg-gradient-to-r" : "bg-gradient-to-l"
                  }`}
                >
                  {mine ? <p className="text-[13px] font-bold leading-tight text-[var(--amber)]">Tú</p> : null}
                  <h2>
                    <FitText max={lineup.length === 2 ? "2rem" : "1.5rem"}>{player.displayName}</FitText>
                  </h2>
                  <p className="mt-1.5 min-h-7" aria-live="polite">{statusFor(player)}</p>
                </div>
              </div>
            </li>
          );
        })}
        <li aria-hidden="true" className="pointer-events-none absolute inset-0">
          <Seams count={lineup.length} />
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        </li>
        {leaving && starter ? (
          <li
            role="status"
            data-init-panel
            className="absolute -inset-x-10 top-1/2 z-20 flex min-h-[38%] -translate-y-1/2 items-center justify-center bg-[var(--accent)] py-8 text-[var(--on-accent)] [clip-path:polygon(0_14%,100%_0,100%_86%,0_100%)]"
          >
            <span className="font-sheet px-12 text-center text-5xl font-black uppercase leading-[0.95]">
              <Letters>{leavingText(starter, starter.id === currentPlayerId, picksZone)}</Letters>
            </span>
          </li>
        ) : null}
      </ul>

      <ActionBar>
        {errorMessage ? <ErrorNote key={errorMessage}>{errorMessage}</ErrorNote> : null}
        {tieRevealed && state.tie ? (
          <p role="status" className="mb-2 flex justify-center">
            <span className="en-stamp font-sheet bg-[var(--amber)] px-4 py-1.5 text-3xl font-black uppercase leading-none text-[var(--on-accent)]">
              Empate a {state.tie.value}
            </span>
          </p>
        ) : null}
        {iWon && picksZone ? (
          <HudButton
            tone="primary"
            size="lg"
            className="en-cta w-full"
            disabled={busy !== null || leaving}
            icon={<MapPin aria-hidden="true" className="h-6 w-6" />}
            onClick={() => setSheet("zone")}
          >
            {busy === "choosing" ? "Guardando" : "Ganaste. Elige tu zona"}
          </HudButton>
        ) : iWon ? (
          <StarterChoice
            title={`${brokeTie ? "Empate: decides tú" : "Ganaste"}. ¿Quién empieza la ronda ${room.round}?`}
            players={lineup}
            currentPlayerId={currentPlayerId}
            busy={busy === "choosing"}
            onChoose={(id) => onChoose(id, "winner")}
          />
        ) : iMustRoll ? (
          <HudButton
            key={showingTie ? "again" : "roll"}
            tone="primary"
            size="lg"
            className="en-cta w-full"
            disabled={busy !== null}
            icon={<Dices aria-hidden="true" className="h-6 w-6" />}
            onClick={onRoll}
          >
            {busy === "rolling" ? "Tirando" : showingTie ? "Tirar otra vez" : "Tirar mi dado"}
          </HudButton>
        ) : (
          <p
            role="status"
            className="flex min-h-[56px] items-center justify-center gap-2 text-center text-[15px] font-semibold leading-snug"
          >
            <span>{waitingMessage({ winner, showingTie, pending, round: room.round, picksZone })}</span>
            <WaitingDots />
          </p>
        )}
        {!me ? (
          <HudButton className="w-full" onClick={onWatchBoard}>
            Ver el tablero
          </HudButton>
        ) : skip && !iWon ? (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => setSheet(picksZone && winner ? "zone" : "skip")}
            className="hud-press mx-auto block min-h-[44px] px-3 text-[15px] font-semibold text-[var(--dim)] underline underline-offset-4"
          >
            {skip === "skip" ? "Elegir sin tirar" : "Seguir sin esperar"}
          </button>
        ) : null}
      </ActionBar>

      <BottomSheet
        open={sheet === "skip" && skip !== null}
        onClose={() => setSheet(null)}
        title={picksZone ? "¿Quién ganó la tirada?" : `¿Quién empieza la ronda ${room.round}?`}
      >
        <p className="mb-3 text-[15px] leading-snug text-[var(--dim)]">
          Útil si ya tiraron con dados de verdad o si alguien perdió la conexión.
        </p>
        <StarterChoice
          players={lineup}
          currentPlayerId={currentPlayerId}
          busy={busy === "choosing"}
          verb={picksZone ? "Ganó" : "Empieza"}
          myLabel={picksZone ? "Gané yo" : "Empiezo yo"}
          onChoose={(id) => {
            if (picksZone) {
              setPickedWinnerId(id);
              setSheet("zone");
              return;
            }
            setSheet(null);
            onChoose(id, "skip");
          }}
        />
      </BottomSheet>
      <BottomSheet
        open={sheet === "zone" && zoneOwner !== undefined && !leaving}
        onClose={() => setSheet(null)}
        title={zoneOwner?.id === currentPlayerId ? "Elige tu zona" : `Zona de ${zoneOwner?.displayName ?? ""}`}
        className="map-sheet"
      >
        {zoneOwner ? (
          <LoadBoundary
            label="Abriendo el mapa"
            loading={<p role="status" className="text-[var(--dim)]">Abriendo el mapa</p>}
            failure={<LoadFailure title="El mapa no se pudo abrir" />}
          >
            <ZoneChoice
              key={zoneOwner.id}
              snapshot={snapshot}
              winner={zoneOwner}
              isMine={zoneOwner.id === currentPlayerId}
              busy={busy !== null}
              onConfirm={(zones) => {
                setSheet(null);
                onChooseZone(zoneOwner, zones, iWon ? "winner" : "skip");
              }}
            />
          </LoadBoundary>
        ) : null}
      </BottomSheet>
      <LeaveSheet open={sheet === "leave"} code={room.code} onClose={() => setSheet(null)} onLeave={onLeaveRoom} />
    </section>
  );
}

function leavingText(starter: PlayerRecord, isMine: boolean, picksZone: boolean): string {
  if (picksZone) return isMine ? "Despliegas primero" : `${starter.displayName} despliega primero`;
  return isMine ? "Empiezas tú" : `Empieza ${starter.displayName}`;
}

function waitingMessage({
  winner,
  showingTie,
  pending,
  round,
  picksZone,
}: {
  winner?: PlayerRecord;
  showingTie: boolean;
  pending: PlayerRecord[];
  round: number;
  picksZone: boolean;
}): string {
  if (winner && picksZone) return `${winner.displayName} elige su zona de despliegue`;
  if (winner) return `${winner.displayName} elige quién empieza la ronda ${round}`;
  if (showingTie) return "Todos repiten la tirada";
  if (pending.length === 0) return "Los dados están rodando";
  const names = new Intl.ListFormat("es").format(pending.map((p) => p.displayName));
  return `Falta que ${pending.length === 1 ? "tire" : "tiren"} ${names}`;
}

function StarterChoice({
  title,
  players,
  currentPlayerId,
  busy,
  verb = "Empieza",
  myLabel = "Empiezo yo",
  onChoose,
}: {
  title?: string;
  players: PlayerRecord[];
  currentPlayerId: string;
  busy: boolean;
  verb?: string;
  myLabel?: string;
  onChoose: (playerId: string) => void;
}) {
  const others = players.filter((p) => p.id !== currentPlayerId);
  const me = players.find((p) => p.id === currentPlayerId);
  return (
    <div className="fx-rise flex flex-col gap-2">
      {title ? (
        <p role="status" className="font-sheet text-center text-xl font-bold uppercase leading-tight">
          {title}
        </p>
      ) : null}
      {me ? (
        <HudButton tone="primary" size="lg" className="en-cta w-full" disabled={busy} onClick={() => onChoose(me.id)}>
          {myLabel}
        </HudButton>
      ) : null}
      <div className={`grid gap-2 ${others.length > 1 ? "grid-cols-2" : ""}`}>
        {others.map((player) => (
          <HudButton
            key={player.id}
            className="min-h-[52px]! px-3! last:odd:col-span-full"
            disabled={busy}
            onClick={() => onChoose(player.id)}
          >
            <TeamDie colorHex={player.colorHex} size={24} />
            <span className="min-w-0 [overflow-wrap:anywhere]">{verb} {player.displayName}</span>
          </HudButton>
        ))}
      </div>
    </div>
  );
}
