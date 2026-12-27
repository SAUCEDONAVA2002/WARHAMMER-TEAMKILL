import { lazy, useCallback, useEffect, useMemo, useState } from "react";
import { DicePreview } from "./components/entry/DicePreview";
import {
  describeError,
  extractRoomCode,
  TEAM_COLORS,
  type CreateRoomInput,
  type EntryError,
  type JoinRoomInput,
} from "./components/entry/entryData";
import { InitiativeGate, loadInitiative } from "./components/entry/InitiativeGate";
import { LoadBoundary } from "./components/entry/LoadBoundary";
import { buildOperativeSeedsForFaction } from "./components/entry/operativeSeeds";
import {
  loadStoredSession,
  saveStoredSession,
  syncRoomParamInUrl,
  type StoredSession,
} from "./components/entry/session";
import { RestoringScreen } from "./components/entry/StatusScreen";
import { leaveStepHistory } from "./components/entry/stepHistory";
import { loadVs, VsCurtain } from "./components/entry/VsCurtain";
import type { RulesReviewItem } from "./components/MatchHistoryModal";
import { RoomLobby } from "./components/RoomLobby";
import type { ClashAgentsInfo } from "./components/VsHyperFrames";
import { FACTIONS, FACTION_MAP } from "./data/factions";
import { backend, BackendError, type ConnectionState, type OperativeSeedInput, type RulesStatusPayload } from "./lib/backend";
import { armamentEntry } from "./lib/armament";
import { diceModeEntry } from "./lib/diceMode";
import { gameModeEntry } from "./lib/gameModes";
import type { BroadcastFxEvent, MatchHistoryRecord, RoomSnapshot, RulesVersionRecord } from "./types/game";
import "./styles/entry.css";

const loadBoard = () => import("./components/TacticalBoard");

const TacticalBoard = lazy(() => loadBoard().then((m) => ({ default: m.TacticalBoard })));
const FactionLibrary = lazy(() =>
  import("./components/FactionLibrary").then((m) => ({ default: m.FactionLibrary })),
);
const MatchHistoryModal = lazy(() =>
  import("./components/MatchHistoryModal").then((m) => ({ default: m.MatchHistoryModal })),
);

const DEFAULT_RULES_VERSION: RulesVersionRecord = {
  version: "KT24-2026.12",
  source: "Warhammer Community",
  updatedAt: new Date().toISOString(),
  notes: "Semilla inicial oficial KT24-2026.12.",
  pendingReviewCount: 0,
};

/** Conectar tarda un instante al entrar: solo es un corte si dura más que esto. */
const OFFLINE_GRACE_MS = 2_500;

type HistoryTab = "history" | "rules";
type RestoreState = { status: "loading" | "failed"; session: StoredSession } | null;

function toEntryError(err: unknown, fallback: string): EntryError {
  if (err instanceof BackendError && err.code === "ROOM_NOT_FOUND") {
    return { message: "Esa sala no existe. Revisa el código con quien la creó.", field: "code" };
  }
  const cannotPlay = err instanceof BackendError && (err.code === "SALA_LLENA" || err.code === "PARTIDA_EMPEZADA");
  return { message: describeError(err, fallback), field: cannotPlay ? "code" : null };
}

function pickOperatives(input: CreateRoomInput | JoinRoomInput) {
  return buildOperativeSeedsForFaction(input.factionId, input.squad, input.weaponChoices);
}

/** Quien vuelve a una sala conserva sus operativos y las armas que ya tenían. */
function isNewSquad(snapshot: RoomSnapshot, playerId: string, seeds: readonly OperativeSeedInput[]): boolean {
  const own = snapshot.operatives.filter((op) => op.playerId === playerId);
  return (
    snapshot.room.status === "lobby" &&
    !snapshot.armament?.[playerId] &&
    own.length === seeds.length &&
    seeds.every((seed) => own.some((op) => op.sortOrder === seed.sortOrder && op.templateId === seed.templateId))
  );
}

/** Antes de unirse la sala no es legible en Supabase: nombre y color repetidos se corrigen después. */
async function resolveDuplicates(snapshot: RoomSnapshot, playerId: string, input: JoinRoomInput) {
  const others = snapshot.players.filter((p) => p.id !== playerId);
  const takenNames = new Set(others.map((p) => p.displayName));
  let displayName = input.displayName;
  for (let n = 2; takenNames.has(displayName); n += 1) displayName = `${input.displayName} ${n}`;

  const takenColors = new Set(others.filter((p) => !p.isSpectator).map((p) => p.colorHex));
  const colorHex = takenColors.has(input.colorHex)
    ? (TEAM_COLORS.find((c) => !takenColors.has(c.hex))?.hex ?? input.colorHex)
    : input.colorHex;

  const patch = {
    ...(displayName !== input.displayName ? { displayName } : {}),
    ...(colorHex !== input.colorHex ? { colorHex } : {}),
  };
  if (input.isSpectator || Object.keys(patch).length === 0) return snapshot;
  return backend.updatePlayer(snapshot.room.code, playerId, patch);
}

function findRestorableSession(roomCode: string): RestoreState {
  const session = loadStoredSession();
  if (!session || (roomCode && roomCode !== session.roomCode)) return null;
  return { status: "loading", session };
}

export function App() {
  const [initialRoomCode, setInitialRoomCode] = useState(() =>
    extractRoomCode(new URLSearchParams(window.location.search).get("room") ?? ""),
  );
  const [restore, setRestore] = useState<RestoreState>(() => findRestorableSession(initialRoomCode));
  const [session, setSession] = useState<StoredSession | null>(null);
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>("connected");
  const [offline, setOffline] = useState(false);
  const [latestFxEvent, setLatestFxEvent] = useState<BroadcastFxEvent | null>(null);

  const [error, setError] = useState<EntryError | null>(null);
  const [busy, setBusy] = useState(false);

  const [vsPreviewOpen, setVsPreviewOpen] = useState(false);
  const [activeClash, setActiveClash] = useState<{ agents: ClashAgentsInfo; roll: () => void } | null>(null);
  const [dicePreviewOpen, setDicePreviewOpen] = useState(false);
  const [library, setLibrary] = useState<{ factionId: string | null } | null>(null);

  const [historyTab, setHistoryTab] = useState<HistoryTab | null>(null);
  const [matchHistory, setMatchHistory] = useState<MatchHistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [rulesStatus, setRulesStatus] = useState<RulesStatusPayload | null>(null);
  const [rulesError, setRulesError] = useState<string | null>(null);
  const [checkingRules, setCheckingRules] = useState(false);

  const loadRulesStatus = useCallback(async () => {
    setCheckingRules(true);
    setRulesError(null);
    try {
      setRulesStatus(await backend.fetchRulesStatus());
    } catch (err: unknown) {
      setRulesError(describeError(err, "No se pudo consultar la versión de reglas."));
    } finally {
      setCheckingRules(false);
    }
  }, []);

  const loadMatchHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      setMatchHistory(await backend.fetchMatchHistory());
    } catch (err: unknown) {
      setHistoryError(describeError(err, "No se pudo consultar el historial."));
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRulesStatus();
  }, [loadRulesStatus]);

  useEffect(() => {
    if (restore?.status !== "loading") return;
    const { session: saved } = restore;
    let active = true;
    backend
      .fetchSnapshot(saved.roomCode)
      .then((snap) => {
        if (!active) return;
        if (snap.players.some((p) => p.id === saved.playerId)) {
          setSession(saved);
          setSnapshot(snap);
          syncRoomParamInUrl(snap.room.code);
        } else {
          saveStoredSession(null);
        }
        setRestore(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof BackendError && err.code === "ROOM_NOT_FOUND") {
          saveStoredSession(null);
          setRestore(null);
        } else {
          setRestore({ status: "failed", session: saved });
        }
      });
    return () => {
      active = false;
    };
  }, [restore]);

  const roomCode = session?.roomCode;
  useEffect(() => {
    if (!roomCode) return;
    void Promise.allSettled([loadVs(), loadBoard(), loadInitiative()]);
    const receiveSnapshot = (next: RoomSnapshot) => {
      setSnapshot(next);
      // Tras un corte breve el socket puede seguir vivo y no avisar que volvió: si llegan datos, hay conexión.
      setConnectionState("connected");
    };
    return backend.subscribeRoom(roomCode, receiveSnapshot, setLatestFxEvent, setConnectionState);
  }, [roomCode]);

  useEffect(() => {
    if (connectionState === "connected") {
      setOffline(false);
      return;
    }
    const grace = connectionState === "disconnected" ? 0 : OFFLINE_GRACE_MS;
    const timer = window.setTimeout(() => setOffline(true), grace);
    return () => window.clearTimeout(timer);
  }, [connectionState]);

  useEffect(() => {
    if (!vsPreviewOpen && !activeClash) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (activeClash) setActiveClash(null);
      else setVsPreviewOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [vsPreviewOpen, activeClash]);

  const run = async (action: () => Promise<void>, fallback: string) => {
    setError(null);
    setBusy(true);
    try {
      await action();
    } catch (err: unknown) {
      setError(toEntryError(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  const enterRoom = (next: RoomSnapshot, playerId: string) => {
    const nextSession = { roomCode: next.room.code, playerId };
    saveStoredSession(nextSession);
    setSession(nextSession);
    setSnapshot(next);
    leaveStepHistory(() => syncRoomParamInUrl(next.room.code));
  };

  const createRoom = (input: CreateRoomInput) =>
    run(async () => {
      const { squad: _squad, weaponChoices: _weaponChoices, physicalDice, gameMode, ...room } = input;
      const operatives = pickOperatives(input);
      const res = await backend.createRoom({ ...room, turnTimerSeconds: 0, operatives });
      enterRoom(res.snapshot, res.playerId);
      setSnapshot(await backend.logAction(res.snapshot.room.code, gameModeEntry(res.playerId, gameMode)));
      if (physicalDice) setSnapshot(await backend.logAction(res.snapshot.room.code, diceModeEntry(res.playerId, true)));
      const armament = armamentEntry(res.playerId, input.factionId, operatives);
      if (armament) setSnapshot(await backend.logAction(res.snapshot.room.code, armament));
    }, "No se pudo crear la sala.");

  const joinRoom = (input: JoinRoomInput) =>
    run(async () => {
      const operatives = input.isSpectator ? [] : pickOperatives(input);
      const res = await backend.joinRoom({
        code: input.code,
        displayName: input.displayName,
        avatarUrl: input.avatarUrl,
        factionId: input.factionId,
        colorHex: input.colorHex,
        asSpectator: input.isSpectator,
        operatives,
      });
      try {
        enterRoom(await resolveDuplicates(res.snapshot, res.playerId, input), res.playerId);
      } catch (err: unknown) {
        enterRoom(res.snapshot, res.playerId);
        throw err;
      }
      const armament = isNewSquad(res.snapshot, res.playerId, operatives)
        ? armamentEntry(res.playerId, input.factionId, operatives)
        : null;
      if (armament) setSnapshot(await backend.logAction(res.snapshot.room.code, armament));
    }, "No se pudo unir a la sala.");

  const updateRoomFlow = (action: (code: string, playerId: string) => Promise<RoomSnapshot>, fallback: string) =>
    run(async () => {
      if (session) setSnapshot(await action(session.roomCode, session.playerId));
    }, fallback);

  const toggleReady = (ready: boolean) =>
    updateRoomFlow(
      (code, playerId) => backend.updatePlayer(code, playerId, { ready }),
      "No se pudo actualizar tu estado.",
    );

  const setRoomStatus = (status: "vs" | "lobby", fallback: string) =>
    updateRoomFlow((code, actorPlayerId) => backend.updateRoom(code, { actorPlayerId, status }), fallback);

  const startBattle = () =>
    updateRoomFlow(async (code, playerId) => {
      const fresh = await backend.fetchSnapshot(code);
      return fresh.room.status === "vs" ? backend.startMatch(code, playerId) : fresh;
    }, "No se pudo iniciar la partida.");

  const leaveRoom = () => {
    saveStoredSession(null);
    syncRoomParamInUrl(null);
    setInitialRoomCode("");
    setSession(null);
    setSnapshot(null);
    setVsPreviewOpen(false);
    setActiveClash(null);
    setError(null);
  };

  const dismissError = useCallback(() => setError(null), []);

  const openLibrary = useCallback((factionId?: string | null) => setLibrary({ factionId: factionId ?? null }), []);

  const openHistory = useCallback(
    (tab: HistoryTab = "history") => {
      setHistoryTab(tab);
      void loadMatchHistory();
      void loadRulesStatus();
    },
    [loadMatchHistory, loadRulesStatus],
  );

  const currentPlayer = snapshot?.players.find((p) => p.id === session?.playerId) ?? null;
  const isPlayer = currentPlayer !== null && !currentPlayer.isSpectator;
  const status = snapshot?.room.status ?? "lobby";

  const chooseFaction = async (factionId: string) => {
    await updateRoomFlow(
      async (code, playerId) => {
        const operatives = buildOperativeSeedsForFaction(factionId);
        const next = await backend.updatePlayer(code, playerId, { factionId, operatives });
        const armament = armamentEntry(playerId, factionId, operatives);
        return armament ? backend.logAction(code, armament) : next;
      },
      "No se pudo cambiar la facción del comando.",
    );
    setLibrary(null);
  };

  const reviewQueue = useMemo<RulesReviewItem[]>(
    () =>
      (rulesStatus?.reviewQueue ?? []).map((item) => ({
        id: item.id,
        title: `${item.title} (${item.targetVersion})`,
        factionId: typeof item.diffPayload.factionId === "string" ? item.diffPayload.factionId : null,
        sourceUrl: item.sourceUrl,
        summary: item.diffSummary,
        detectedAt: item.createdAt,
        status: item.status === "approved" || item.status === "pending" ? item.status : "dismissed",
      })),
    [rulesStatus],
  );

  const approveReview = async (itemId: string) => {
    setRulesStatus(await backend.reviewRulesChange(itemId, "approved"));
    if (roomCode) setSnapshot(await backend.fetchSnapshot(roomCode));
  };

  const dismissReview = async (itemId: string) => {
    setRulesStatus(await backend.reviewRulesChange(itemId, "rejected"));
  };

  if (restore) {
    return (
      <RestoringScreen
        key={restore.status}
        code={restore.session.roomCode}
        failed={restore.status === "failed"}
        onRetry={() => setRestore({ status: "loading", session: restore.session })}
        onAbandon={() => {
          leaveRoom();
          setRestore(null);
        }}
      />
    );
  }

  const vsPurpose = activeClash ? "clash" : vsPreviewOpen ? "preview" : status === "vs" ? "start" : null;

  const continueFromVs = () => {
    if (activeClash) {
      setActiveClash(null);
      activeClash.roll();
    } else if (vsPreviewOpen) setVsPreviewOpen(false);
    else void startBattle();
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--bg)] text-[var(--text)]">
      {status === "lobby" ? (
        <RoomLobby
          factions={FACTIONS}
          factionsById={FACTION_MAP}
          getRoster={buildOperativeSeedsForFaction}
          snapshot={snapshot}
          currentPlayerId={session?.playerId ?? null}
          initialRoomCode={initialRoomCode}
          error={error}
          busy={busy}
          offline={offline}
          rulesVersionLabel={rulesStatus?.activeVersion.version ?? DEFAULT_RULES_VERSION.version}
          onDismissError={dismissError}
          onCreateRoom={createRoom}
          onJoinRoom={joinRoom}
          onToggleReady={toggleReady}
          onStart={() => void setRoomStatus("vs", "No se pudo iniciar la partida.")}
          onLeaveRoom={leaveRoom}
          onSnapshotChange={setSnapshot}
          onOpenLibrary={() => openLibrary()}
          onOpenHistory={() => openHistory()}
          onPreviewDice={() => setDicePreviewOpen(true)}
        />
      ) : null}

      {(status === "playing" || status === "finished") && snapshot && session ? (
        <LoadBoundary label="Desplegando">
          <InitiativeGate
            snapshot={snapshot}
            currentPlayerId={session.playerId}
            factionsById={FACTION_MAP}
            offline={offline}
            onSnapshotChange={setSnapshot}
            onLeaveRoom={leaveRoom}
          >
            <TacticalBoard
              snapshot={snapshot}
              currentPlayerId={session.playerId}
              factionsById={FACTION_MAP}
              connectionState={connectionState}
              latestFxEvent={latestFxEvent}
              onSnapshotChange={setSnapshot}
              onOpenLibrary={openLibrary}
              onOpenHistory={openHistory}
              onOpenVs={() => setVsPreviewOpen(true)}
              onTriggerClash={(agents, roll) => setActiveClash({ agents, roll })}
              onLeaveRoom={leaveRoom}
            />
          </InitiativeGate>
        </LoadBoundary>
      ) : null}

      {snapshot ? (
        <VsCurtain
          purpose={vsPurpose}
          players={snapshot.players}
          factionsById={FACTION_MAP}
          teamFormat={snapshot.room.teamFormat}
          canContinue={vsPurpose !== "start" || isPlayer}
          busy={busy}
          errorMessage={vsPurpose === "start" ? error?.message : null}
          clashAgents={activeClash?.agents}
          onBack={activeClash ? () => setActiveClash(null) : undefined}
          exit={
            vsPurpose === "start"
              ? {
                  code: snapshot.room.code,
                  onLeave: leaveRoom,
                  onBackToRoom: isPlayer
                    ? () => void setRoomStatus("lobby", "No se pudo volver a la sala.")
                    : undefined,
                }
              : undefined
          }
          onContinue={continueFromVs}
        />
      ) : null}

      {library ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Biblioteca de facciones"
          className="fixed inset-0 z-50 overflow-y-auto bg-[var(--bg)]"
        >
          <LoadBoundary label="Abriendo la biblioteca">
            <FactionLibrary
              factions={FACTIONS}
              initialFactionId={library.factionId}
              onClose={() => setLibrary(null)}
              onSelectFaction={
                snapshot && status === "lobby" && isPlayer ? (id) => void chooseFaction(id) : undefined
              }
            />
          </LoadBoundary>
        </div>
      ) : null}

      {historyTab ? (
        <LoadBoundary label="Abriendo el historial">
          <MatchHistoryModal
            open
            onClose={() => setHistoryTab(null)}
            matches={matchHistory}
            factionsById={FACTION_MAP}
            rulesVersion={snapshot?.rulesVersion ?? rulesStatus?.activeVersion ?? DEFAULT_RULES_VERSION}
            rulesReviewQueue={reviewQueue}
            onApproveReviewItem={approveReview}
            onDismissReviewItem={dismissReview}
            onCheckRulesUpdate={loadRulesStatus}
            checkingRules={checkingRules}
            initialTab={historyTab}
            historyLoading={historyLoading}
            historyError={historyError}
            onRetryHistory={() => void loadMatchHistory()}
            rulesError={rulesError}
          />
        </LoadBoundary>
      ) : null}

      <DicePreview open={dicePreviewOpen} onClose={() => setDicePreviewOpen(false)} />
    </div>
  );
}

export default App;
