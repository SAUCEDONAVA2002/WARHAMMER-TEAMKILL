import { lazy, useState } from "react";
import { Check, ChevronRight, Eye, History, LogOut, Map as MapIcon, Play, Share2, BookOpen } from "lucide-react";
import type { FactionData, PlayerRecord, RoomSnapshot } from "../../types/game";
import { BottomSheet, HudButton, IconButton } from "../hud";
import { FORMAT_LABEL, GAME_MODE_LABEL, MODE_LABEL, VP_LABEL, type EntryError } from "./entryData";
import { GAME_MODES, gameModeEntry, gameModeLabel } from "../../lib/gameModes";
import { backend } from "../../lib/backend";
import { HudChip } from "../hud";
import { getActivePlayers } from "./initiativeState";
import { InvitePanel, useInvite } from "./InvitePanel";
import { LeaveSheet } from "./LeaveSheet";
import { LoadBoundary, LoadFailure } from "./LoadBoundary";
import { ActionBar, ErrorNote, WaitingDots } from "./pieces";
import { EmptySlot, PlayerSlot } from "./PlayerSlot";

const MapPlanner = lazy(() => import("../map/MapPlanner").then((m) => ({ default: m.MapPlanner })));

const MAX_PLAYERS = 4;
const DENSITY_LABEL = { low: "poco terreno", medium: "terreno medio", high: "mucho terreno" } as const;

export interface WaitingRoomProps {
  snapshot: RoomSnapshot;
  factionsById: Readonly<Record<string, FactionData>>;
  currentPlayerId: string;
  error: EntryError | null;
  busy: boolean;
  offline: boolean;
  onToggleReady: (ready: boolean) => void;
  onStart: () => void;
  onLeave: () => void;
  onSnapshotChange: (snapshot: RoomSnapshot) => void;
  onOpenLibrary: () => void;
  onOpenHistory: () => void;
}

function squadNumbers(players: PlayerRecord[]): Map<string, number> {
  const numbers = new Map<string, number>();
  for (const player of players) {
    const same = players.filter((p) => p.factionId === player.factionId);
    if (same.length > 1) numbers.set(player.id, same.indexOf(player) + 1);
  }
  return numbers;
}

function listNames(players: PlayerRecord[]): string {
  return new Intl.ListFormat("es", { type: "conjunction" }).format(players.map((p) => p.displayName));
}

export function WaitingRoom({
  snapshot,
  factionsById,
  currentPlayerId,
  error,
  busy,
  offline,
  onToggleReady,
  onStart,
  onLeave,
  onSnapshotChange,
  onOpenLibrary,
  onOpenHistory,
}: WaitingRoomProps) {
  const [sheet, setSheet] = useState<"map" | "leave" | null>(null);
  const { room, players, operatives, map } = snapshot;
  const invite = useInvite(room.code);

  const active = getActivePlayers(players);
  const spectators = players.filter((p) => p.isSpectator);
  const me = players.find((p) => p.id === currentPlayerId);
  const isPlayer = Boolean(me && !me.isSpectator);
  const isTeams = room.teamFormat === "2v2";
  const slotCount = Math.max(room.teamFormat === "duel" ? 2 : MAX_PLAYERS, active.length);
  const pending = active.filter((p) => !p.ready);
  const enoughPlayers = active.length >= 2;
  const allReady = enoughPlayers && pending.length === 0;
  const numbers = squadNumbers(active);

  const slot = (index: number) => {
    const player = active[index];
    if (!player) {
      return <EmptySlot key={`empty-${index}`} number={index + 1} optional={!isTeams && index >= 2} />;
    }
    const isMe = player.id === currentPlayerId;
    return (
      <PlayerSlot
        key={player.id}
        player={player}
        faction={factionsById[player.factionId]}
        isMe={isMe}
        agentCount={operatives.filter((op) => op.playerId === player.id).length}
        compact={slotCount > 2}
        squadNumber={numbers.get(player.id) ?? null}
        onChangeFaction={isMe ? onOpenLibrary : undefined}
      />
    );
  };

  const mapStale = Boolean(map) && map?.players !== Math.max(2, active.length);
  const mapSummary = !map
    ? "Sin mapa. Genera uno equilibrado antes de empezar."
    : mapStale
      ? `Hecho para ${map.players} jugadores y ahora son ${active.length}.`
      : `Listo para ${map.players} jugadores, ${DENSITY_LABEL[map.density]}.`;

  return (
    <div className="en-screen">
      <header className="en-topbar">
        <div className="mx-auto flex max-w-5xl items-center gap-2">
          <IconButton label="Salir de la sala" onClick={() => setSheet("leave")}>
            <LogOut aria-hidden="true" className="h-5 w-5 -scale-x-100" />
          </IconButton>
          <div className="min-w-0 flex-1">
            <h1 className="whitespace-nowrap text-2xl font-extrabold uppercase leading-none max-[359px]:text-xl">Sala de espera</h1>
            <p className="mt-0.5 text-[13px] leading-tight text-[var(--dim)]">
              {FORMAT_LABEL[room.teamFormat]}, {MODE_LABEL[room.mode].toLowerCase()}
              <span className="max-md:portrait:hidden">, </span>
              <span className="max-md:portrait:block">
                {VP_LABEL[room.vpMode]}
                {snapshot.physicalDice ? ", dados físicos" : ""}
              </span>
            </p>
          </div>
          <IconButton label="Biblioteca de facciones" onClick={onOpenLibrary}>
            <BookOpen aria-hidden="true" className="h-5 w-5" />
          </IconButton>
          <IconButton label="Historial de partidas" onClick={onOpenHistory}>
            <History aria-hidden="true" className="h-5 w-5" />
          </IconButton>
        </div>
      </header>

      {offline ? (
        <p role="status" className="fx-fade flex items-center justify-center gap-2 bg-[var(--amber)] px-4 py-1.5 text-sm font-bold text-[var(--on-accent)]">
          Sin conexión, reintentando <WaitingDots />
        </p>
      ) : null}

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 px-4 pb-4 pt-3 md:grid md:grid-cols-[minmax(280px,340px)_1fr] md:content-start md:items-start md:gap-6 landscape:max-md:grid landscape:max-md:grid-cols-[minmax(260px,1fr)_1.4fr] landscape:max-md:items-start">
        <div className="flex flex-col gap-3">
          <InvitePanel code={room.code} invite={invite} />
          <section aria-label="Modo de partida" className="en-card hud-cut-sm flex-col! gap-2 px-3.5 py-3">
            <p className="font-sheet text-lg font-bold uppercase leading-tight">Modo: {gameModeLabel(snapshot.gameMode ?? "deathmatch")}</p>
            <p className="text-sm leading-snug text-[var(--dim)]">{GAME_MODES.find((m) => m.id === (snapshot.gameMode ?? "deathmatch"))?.rules}</p>
            {(snapshot.gameMode ?? "deathmatch") !== "deathmatch" ? (
              <p className="flex flex-wrap gap-1.5">{(snapshot.objectives ?? []).map((o) => {
                const owner = players.find((p) => p.id === o.playerId);
                return <span key={o.objective} className="border border-[var(--border)] px-2 py-1 text-sm font-bold" style={owner ? { borderColor: owner.colorHex, color: owner.colorHex } : undefined}>{o.objective}{owner ? ` · ${owner.displayName}` : ""}</span>;
              })}</p>
            ) : null}
            {me?.isHost ? (
              <div className="flex flex-wrap gap-1.5">
                {GAME_MODES.map((m) => (
                  <HudChip key={m.id} selected={(snapshot.gameMode ?? "deathmatch") === m.id}
                    onClick={() => void backend.logAction(room.code, gameModeEntry(currentPlayerId, m.id)).then(onSnapshotChange)}>
                    {GAME_MODE_LABEL[m.id]}
                  </HudChip>
                ))}
              </div>
            ) : null}
          </section>
          <button
            type="button"
            onClick={() => setSheet("map")}
            className="en-card hud-press hud-cut-sm order-last min-h-[60px] flex-row! items-center gap-3 px-3.5 py-2 max-md:portrait:hidden!"
          >
            <MapRow summary={mapSummary} ready={Boolean(map) && !mapStale} />
          </button>
        </div>

        <section aria-label="Jugadores" className="flex min-h-0 flex-1 flex-col gap-2">
          {isTeams ? (
            <div aria-hidden="true" className="font-sheet grid grid-cols-2 gap-2 text-center text-lg font-extrabold uppercase leading-none">
              <span>Equipo A</span>
              <span>Equipo B</span>
            </div>
          ) : null}
          <ul
            className={`grid min-h-0 flex-1 grid-cols-2 gap-2 md:flex-none ${
              slotCount === 2 ? "auto-rows-[minmax(256px,1fr)] md:auto-rows-[420px]" : "auto-rows-[minmax(216px,1fr)] md:auto-rows-[250px]"
            } landscape:max-lg:auto-rows-[minmax(190px,1fr)]!`}
          >
            {(isTeams ? [0, 2, 1, 3] : Array.from({ length: slotCount }, (_, i) => i)).map(slot)}
          </ul>
          {spectators.length > 0 ? (
            <p className="flex items-start gap-2 text-sm text-[var(--dim)]">
              <Eye aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Mirando: {listNames(spectators)}</span>
            </p>
          ) : null}
          {active.length >= MAX_PLAYERS ? (
            <p role="status" className="text-sm text-[var(--dim)]">
              Sala completa. Quien entre ahora solo puede mirar.
            </p>
          ) : null}
        </section>

        <button
          type="button"
          onClick={() => setSheet("map")}
          className="en-card hud-press hud-cut-sm min-h-[60px] flex-row! items-center gap-3 px-3.5 py-2 md:hidden! landscape:hidden!"
        >
          <MapRow summary={mapSummary} ready={Boolean(map) && !mapStale} />
        </button>
      </main>

      <ActionBar>
        {error ? <ErrorNote key={error.message}>{error.message}</ErrorNote> : null}
        {!isPlayer ? (
          <p role="status" className="flex min-h-[56px] items-center justify-center gap-2 text-center text-[15px] font-semibold">
            Estás mirando. La partida empieza cuando los jugadores estén listos.
          </p>
        ) : !me?.ready ? (
          <HudButton
            key="ready"
            tone="primary"
            size="lg"
            className="en-cta w-full"
            disabled={busy}
            icon={<Check aria-hidden="true" className="h-6 w-6" strokeWidth={3} />}
            onClick={() => onToggleReady(true)}
          >
            Estoy listo
          </HudButton>
        ) : (
          <div className="flex flex-col gap-1">
            {!enoughPlayers ? (
              <HudButton
                key="invite"
                tone="primary"
                size="lg"
                className="en-cta w-full"
                icon={<Share2 aria-hidden="true" className="h-5 w-5" />}
                onClick={() => void invite.share()}
              >
                Invitar a un rival
              </HudButton>
            ) : allReady ? (
              <HudButton
                key="start"
                tone="primary"
                size="lg"
                className="en-cta w-full"
                disabled={busy}
                icon={<Play aria-hidden="true" className="h-5 w-5" fill="currentColor" />}
                onClick={onStart}
              >
                {busy ? "Preparando la mesa" : "Iniciar partida"}
              </HudButton>
            ) : (
              <p role="status" className="flex min-h-[44px] items-center justify-center gap-2 text-center text-[15px] font-semibold leading-tight">
                <span>Falta que {pending.length === 1 ? "confirme" : "confirmen"} {listNames(pending)}</span>
                <WaitingDots />
              </p>
            )}
            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                disabled={busy}
                onClick={() => onToggleReady(false)}
                className="hud-press min-h-[44px] px-2 text-[15px] font-semibold text-[var(--dim)] underline underline-offset-4"
              >
                Ya no estoy listo
              </button>
              {me.isHost && enoughPlayers && !allReady ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onStart}
                  className="hud-press min-h-[44px] px-2 text-[15px] font-semibold text-[var(--accent-text)] underline underline-offset-4"
                >
                  Iniciar sin esperar
                </button>
              ) : null}
            </div>
          </div>
        )}
      </ActionBar>

      <BottomSheet
        open={sheet === "map"}
        onClose={() => setSheet(null)}
        title="Mapa de la partida"
        className="md:max-w-4xl"
      >
        <LoadBoundary
          label="Desplegando la mesa"
          failure={<LoadFailure title="El mapa no se pudo abrir" />}
          loading={
            <p role="status" className="flex items-center justify-center gap-2 py-16 text-[var(--dim)]">
              Desplegando la mesa <WaitingDots />
            </p>
          }
        >
          <MapPlanner
            snapshot={snapshot}
            currentPlayerId={currentPlayerId}
            canEdit={isPlayer}
            onSnapshotChange={onSnapshotChange}
          />
        </LoadBoundary>
      </BottomSheet>
      <LeaveSheet open={sheet === "leave"} code={room.code} onClose={() => setSheet(null)} onLeave={onLeave} />
    </div>
  );
}

function MapRow({ summary, ready }: { summary: string; ready: boolean }) {
  return (
    <>
      <MapIcon aria-hidden="true" className="h-6 w-6 shrink-0 text-[var(--accent-text)]" />
      <span className="min-w-0 flex-1">
        <span className="font-sheet block text-lg font-bold uppercase leading-tight">Mapa de la partida</span>
        <span className="block text-sm leading-snug text-[var(--dim)]">{summary}</span>
      </span>
      {ready ? (
        <Check aria-hidden="true" className="fx-pop h-6 w-6 shrink-0 text-[var(--life)]" strokeWidth={3} />
      ) : (
        <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--dim)]" />
      )}
    </>
  );
}
