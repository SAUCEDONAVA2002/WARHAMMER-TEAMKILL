import { useCallback, useEffect, useMemo, useState } from "react";
import { Dices, RefreshCw, ShieldCheck, X } from "lucide-react";
import { FACTIONS, FACTION_MAP, getFactionById } from "./data/factions";
import {
  backend,
  type ConnectionState,
  type OperativeSeedInput,
  type RulesStatusPayload,
} from "./lib/backend";
import { seededRollD6 } from "./lib/kt24Rules";
import type {
  BroadcastFxEvent,
  CombatRollState,
  DiceDieResult,
  FactionData,
  MatchHistoryRecord,
  OperativeTemplate,
  RoomSnapshot,
  RulesVersionRecord,
} from "./types/game";
import { FactionLibrary } from "./components/FactionLibrary";
import {
  MatchHistoryModal,
  type RulesReviewItem as ModalRulesReviewItem,
} from "./components/MatchHistoryModal";
import {
  RoomLobby,
  type CreateRoomInput as LobbyCreateRoomInput,
  type JoinRoomInput as LobbyJoinRoomInput,
} from "./components/RoomLobby";
import { TacticalBoard } from "./components/TacticalBoard";
import {
  VsHyperFrames,
  type ClashAgentsInfo,
} from "./components/VsHyperFrames";
import {
  WarhammerDice3D,
  type InitiativeDiceEntry,
} from "./components/WarhammerDice3D";

const SESSION_STORAGE_KEY = "kt_active_room_session";

interface StoredSession {
  roomCode: string;
  playerId: string;
}

const DEFAULT_RULES_VERSION: RulesVersionRecord = {
  version: "KT24-2026.12",
  source: "Warhammer Community",
  updatedAt: new Date().toISOString(),
  notes: "Semilla inicial oficial KT24-2026.12.",
  pendingReviewCount: 0,
};

const GENERIC_PLACEHOLDER_CODENAMES = new Set([
  "Comandante de Celda",
  "Vanguardia Alfa",
  "Apoyo Pesado",
  "Ojo Avanzado",
  "Operativo Táctico",
]);

function isCleanPortraitUrl(url: string | undefined | null): url is string {
  const trimmed = typeof url === "string" ? url.trim() : "";
  return (
    trimmed.length > 0 &&
    !trimmed.includes("/factions/") &&
    !trimmed.includes("reglas-breves")
  );
}

function resolveCleanOperativePortrait(
  operative: OperativeTemplate,
  cleanPool: string[],
  index: number,
): string {
  if (isCleanPortraitUrl(operative.portraitUrl)) {
    return operative.portraitUrl.trim();
  }
  // Retrato vacío a propósito (recorte defectuoso): no tomar la figura de otro agente.
  if (operative.portraitUrl === "") return "";
  if (cleanPool.length > 0) {
    return cleanPool[index % cleanPool.length] ?? "";
  }
  return "";
}

function formatOperativeSeedName(operative: OperativeTemplate): string {
  const codename = operative.codename?.trim() ?? "";
  if (
    codename &&
    codename !== operative.name &&
    codename !== operative.role &&
    !GENERIC_PLACEHOLDER_CODENAMES.has(codename) &&
    !operative.name.includes(codename)
  ) {
    return `${operative.name} (${codename})`.slice(0, 60);
  }
  return operative.name.slice(0, 60);
}

function parseRoomCodeFromUrl(): string {
  if (typeof window === "undefined") return "";
  const raw = new URLSearchParams(window.location.search).get("room") ?? "";
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
}

function syncRoomParamInUrl(roomCode: string | null): void {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    if (roomCode) {
      url.searchParams.set("room", roomCode);
    } else {
      url.searchParams.delete("room");
    }
    window.history.replaceState(null, "", url.toString());
  } catch (err: unknown) {
    void err;
  }
}

function loadStoredSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (
      typeof parsed.roomCode === "string" &&
      parsed.roomCode.length >= 4 &&
      typeof parsed.playerId === "string" &&
      parsed.playerId.length > 0
    ) {
      return {
        roomCode: parsed.roomCode.trim().toUpperCase(),
        playerId: parsed.playerId,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredSession(session: StoredSession | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch (err: unknown) {
    void err;
  }
}

function collectCleanFactionPortraits(faction: FactionData): string[] {
  const seen = new Set<string>();
  const pool: string[] = [];
  for (const op of faction.operatives) {
    if (isCleanPortraitUrl(op.portraitUrl) && !seen.has(op.portraitUrl)) {
      seen.add(op.portraitUrl);
      pool.push(op.portraitUrl);
    }
  }
  for (const hero of faction.heroImages) {
    if (isCleanPortraitUrl(hero) && !seen.has(hero)) {
      seen.add(hero);
      pool.push(hero);
    }
  }
  return pool;
}

function buildOperativeSeedsForFaction(
  factionId: string,
): OperativeSeedInput[] {
  const faction = getFactionById(factionId) ?? FACTIONS[0];
  if (!faction) return [];

  const cleanPool = collectCleanFactionPortraits(faction);

  if (faction.id === "kasrkin" && faction.operatives.length < 10) {
    const byId = new Map(faction.operatives.map((op) => [op.id, op]));
    const kasrkinPlan: Array<{ templateId: string; customName?: string }> = [
      { templateId: "sargento-kasrkin", customName: "Sargento Kolson Reeve" },
      {
        templateId: "medico-combate-kasrkin",
        customName: "Médico Darío Venn",
      },
      {
        templateId: "demoliciones-kasrkin",
        customName: "Demoliciones Marta Kade",
      },
      { templateId: "explorador-kasrkin", customName: "Explorador Lena Voss" },
      {
        templateId: "francotirador-kasrkin",
        customName: "Francotirador Pavel Orsk",
      },
      {
        templateId: "vocosoldado-kasrkin",
        customName: "Vocosoldado Ana Mirek",
      },
      { templateId: "artillero-kasrkin", customName: "Artillero (Plasma)" },
      { templateId: "artillero-kasrkin", customName: "Artillero (Fusión)" },
      {
        templateId: "artillero-kasrkin",
        customName: "Artillero (Lanzagranadas)",
      },
      { templateId: "soldado-kasrkin", customName: "Soldado Tomás Rell" },
    ];

    if (kasrkinPlan.every((entry) => byId.has(entry.templateId))) {
      const seeds: OperativeSeedInput[] = [];
      kasrkinPlan.forEach((entry, index) => {
        const tpl = byId.get(entry.templateId) ?? faction.operatives[0];
        if (!tpl) return;
        seeds.push({
          templateId: tpl.id,
          customName: (
            entry.customName ?? formatOperativeSeedName(tpl)
          ).slice(0, 60),
          role: tpl.role,
          maxWounds: tpl.wounds,
          baseApl: tpl.apl,
          portraitUrl: resolveCleanOperativePortrait(tpl, cleanPool, index),
          sortOrder: index,
        });
      });
      return seeds;
    }
  }

  return faction.operatives.map((op, index) => ({
    templateId: op.id,
    customName: formatOperativeSeedName(op),
    role: op.role,
    maxWounds: op.wounds,
    baseApl: op.apl,
    portraitUrl: resolveCleanOperativePortrait(op, cleanPool, index),
    sortOrder: index,
  }));
}

function buildLobbyDiceDemo(
  seed: string,
  withCritAndHot: boolean,
): {
  attackDice: DiceDieResult[];
  defenseDice: DiceDieResult[];
  hotRoll: CombatRollState["hotRoll"];
} {
  const atkRaw = seededRollD6(`${seed}:atk`, 4);
  if (withCritAndHot && !atkRaw.some((v) => v === 6)) {
    atkRaw[0] = 6;
  }
  const defRaw = seededRollD6(`${seed}:def`, 3);

  const attackDice: DiceDieResult[] = atkRaw.map((val, idx) => ({
    id: `preview-atk-${idx}`,
    value: val,
    isSuccess: val >= 3,
    isCrit: val >= 5,
    cancelledBy: null,
  }));

  const defenseDice: DiceDieResult[] = defRaw.map((val, idx) => ({
    id: `preview-def-${idx}`,
    value: val,
    isSuccess: val >= 3,
    isCrit: val === 6,
    cancelledBy: null,
  }));

  for (const def of defenseDice) {
    if (!def.isSuccess) continue;
    const target = def.isCrit
      ? (attackDice.find((a) => a.isCrit && !a.cancelledBy) ??
        attackDice.find((a) => a.isSuccess && !a.cancelledBy))
      : attackDice.find((a) => a.isSuccess && !a.isCrit && !a.cancelledBy);
    if (target) {
      target.cancelledBy = def.id;
    }
  }

  const hotVal = seededRollD6(`${seed}:hot`, 1)[0] ?? 4;
  const hotTriggered = hotVal < 3;

  return {
    attackDice,
    defenseDice,
    hotRoll: withCritAndHot
      ? {
          triggered: hotTriggered,
          dieValue: hotVal,
          selfDamage: hotTriggered ? 2 * hotVal : 0,
          threshold: 3,
        }
      : null,
  };
}

export function App() {
  const [initialRoomCode] = useState<string>(() => parseRoomCodeFromUrl());
  const [session, setSession] = useState<StoredSession | null>(null);
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [restoringSession, setRestoringSession] = useState<boolean>(true);

  const [connectionState, setConnectionState] =
    useState<ConnectionState>("connected");
  const [latestFxEvent, setLatestFxEvent] = useState<BroadcastFxEvent | null>(
    null,
  );
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [lobbyBusy, setLobbyBusy] = useState(false);

  const [vsPreviewOpen, setVsPreviewOpen] = useState(false);
  const [activeClash, setActiveClash] = useState<ClashAgentsInfo | null>(null);

  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryFactionId, setLibraryFactionId] = useState<string | null>(null);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyInitialTab, setHistoryInitialTab] = useState<
    "history" | "rules"
  >("history");
  const [matchHistory, setMatchHistory] = useState<MatchHistoryRecord[]>([]);
  const [rulesStatus, setRulesStatus] = useState<RulesStatusPayload | null>(
    null,
  );
  const [checkingRules, setCheckingRules] = useState(false);

  const [dicePreviewOpen, setDicePreviewOpen] = useState(false);
  const [dicePreviewMode, setDicePreviewMode] = useState<
    "combat" | "initiative"
  >("combat");
  const [dicePreviewRollKey, setDicePreviewRollKey] = useState(1);

  const loadRulesStatus = useCallback(async () => {
    setCheckingRules(true);
    try {
      const status = await backend.fetchRulesStatus();
      setRulesStatus(status);
    } catch (err: unknown) {
      void err;
    } finally {
      setCheckingRules(false);
    }
  }, []);

  const loadMatchHistory = useCallback(async () => {
    try {
      const items = await backend.fetchMatchHistory();
      setMatchHistory(items);
    } catch (err: unknown) {
      void err;
    }
  }, []);

  useEffect(() => {
    if (!dicePreviewOpen && !vsPreviewOpen && !activeClash) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (dicePreviewOpen) {
        setDicePreviewOpen(false);
        return;
      }
      if (activeClash) {
        setActiveClash(null);
        return;
      }
      if (vsPreviewOpen) {
        setVsPreviewOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dicePreviewOpen, vsPreviewOpen, activeClash]);

  useEffect(() => {
    let active = true;

    void loadRulesStatus();

    const saved = loadStoredSession();
    const shouldRestore =
      saved !== null &&
      (!initialRoomCode || initialRoomCode === saved.roomCode);

    if (!shouldRestore || !saved) {
      setRestoringSession(false);
      return;
    }

    void backend
      .fetchSnapshot(saved.roomCode)
      .then((snap) => {
        if (!active) return;
        const playerExists = snap.players.some((p) => p.id === saved.playerId);
        if (playerExists) {
          setSession(saved);
          setSnapshot(snap);
          syncRoomParamInUrl(snap.room.code);
        } else {
          saveStoredSession(null);
        }
      })
      .catch(() => {
        if (active) {
          saveStoredSession(null);
        }
      })
      .finally(() => {
        if (active) setRestoringSession(false);
      });

    return () => {
      active = false;
    };
  }, [initialRoomCode, loadRulesStatus]);

  useEffect(() => {
    if (!session?.roomCode) return;

    const unsubscribe = backend.subscribeRoom(
      session.roomCode,
      (nextSnapshot) => {
        setSnapshot(nextSnapshot);
      },
      (fxEvent) => {
        setLatestFxEvent(fxEvent);
      },
      (conn) => {
        setConnectionState(conn);
      },
    );

    return () => {
      unsubscribe();
    };
  }, [session?.roomCode]);

  const handleOpenHistory = useCallback(
    (tab: "history" | "rules" = "history") => {
      setHistoryInitialTab(tab);
      setHistoryOpen(true);
      void loadMatchHistory();
      void loadRulesStatus();
    },
    [loadMatchHistory, loadRulesStatus],
  );

  const handleOpenLibrary = useCallback((factionId?: string | null) => {
    setLibraryFactionId(factionId ?? null);
    setLibraryOpen(true);
  }, []);

  const handleCreateRoom = async (input: LobbyCreateRoomInput) => {
    setLobbyError(null);
    setLobbyBusy(true);
    try {
      const operatives = buildOperativeSeedsForFaction(input.factionId).filter(
        (_, index) => !input.excludedOperatives.includes(index),
      );
      const res = await backend.createRoom({
        displayName: input.displayName,
        avatarUrl: input.avatarUrl,
        factionId: input.factionId,
        colorHex: input.colorHex,
        mode: input.mode,
        teamFormat: input.teamFormat,
        vpMode: input.vpMode,
        turnTimerSeconds: 0,
        operatives,
      });
      const nextSession: StoredSession = {
        roomCode: res.snapshot.room.code,
        playerId: res.playerId,
      };
      saveStoredSession(nextSession);
      setSession(nextSession);
      setSnapshot(res.snapshot);
      syncRoomParamInUrl(res.snapshot.room.code);
    } catch (err: unknown) {
      setLobbyError(
        err instanceof Error ? err.message : "No se pudo crear la sala.",
      );
    } finally {
      setLobbyBusy(false);
    }
  };

  const handleJoinRoom = async (input: LobbyJoinRoomInput) => {
    setLobbyError(null);
    setLobbyBusy(true);
    try {
      const operatives = input.isSpectator
        ? []
        : buildOperativeSeedsForFaction(input.factionId).filter(
            (_, index) => !input.excludedOperatives.includes(index),
          );
      const res = await backend.joinRoom({
        code: input.code,
        displayName: input.displayName,
        avatarUrl: input.avatarUrl,
        factionId: input.factionId,
        colorHex: input.colorHex,
        asSpectator: input.isSpectator,
        operatives,
      });
      const nextSession: StoredSession = {
        roomCode: res.snapshot.room.code,
        playerId: res.playerId,
      };
      saveStoredSession(nextSession);
      setSession(nextSession);
      // Antes de unirse la sala no es legible en Supabase: el nombre repetido se corrige después.
      const taken = new Set(
        res.snapshot.players.filter((p) => p.id !== res.playerId).map((p) => p.displayName),
      );
      let displayName = input.displayName;
      for (let n = 2; taken.has(displayName); n += 1) {
        displayName = `${input.displayName} ${n}`;
      }
      setSnapshot(
        displayName === input.displayName || input.isSpectator
          ? res.snapshot
          : await backend.updatePlayer(res.snapshot.room.code, res.playerId, { displayName }),
      );
      syncRoomParamInUrl(res.snapshot.room.code);
    } catch (err: unknown) {
      setLobbyError(
        err instanceof Error ? err.message : "No se pudo unir a la sala.",
      );
    } finally {
      setLobbyBusy(false);
    }
  };

  const handleToggleReady = async (ready: boolean) => {
    if (!snapshot || !session) return;
    setLobbyError(null);
    setLobbyBusy(true);
    try {
      const next = await backend.updatePlayer(
        snapshot.room.code,
        session.playerId,
        { ready },
      );
      setSnapshot(next);
    } catch (err: unknown) {
      setLobbyError(
        err instanceof Error ? err.message : "No se pudo actualizar estado.",
      );
    } finally {
      setLobbyBusy(false);
    }
  };

  const handleChangeTeamGroup = async (_teamGroup: "A" | "B") => {
    if (!snapshot) return;
    try {
      const fresh = await backend.fetchSnapshot(snapshot.room.code);
      setSnapshot(fresh);
    } catch (err: unknown) {
      void err;
    }
  };

  const handleLaunchVs = async () => {
    if (!snapshot || !session) return;
    setLobbyError(null);
    setLobbyBusy(true);
    try {
      const next = await backend.updateRoom(snapshot.room.code, {
        actorPlayerId: session.playerId,
        status: "vs",
      });
      setSnapshot(next);
    } catch (err: unknown) {
      setLobbyError(
        err instanceof Error
          ? err.message
          : "No se pudo lanzar la pantalla VS.",
      );
    } finally {
      setLobbyBusy(false);
    }
  };

  const handleStartFromVs = async () => {
    if (!snapshot || !session) return;
    setLobbyBusy(true);
    try {
      const next = await backend.startMatch(
        snapshot.room.code,
        session.playerId,
      );
      setSnapshot(next);
    } catch (err: unknown) {
      setLobbyError(
        err instanceof Error ? err.message : "No se pudo iniciar la partida.",
      );
    } finally {
      setLobbyBusy(false);
    }
  };

  const handleLeaveRoom = () => {
    saveStoredSession(null);
    syncRoomParamInUrl(null);
    setSession(null);
    setSnapshot(null);
    setVsPreviewOpen(false);
    setActiveClash(null);
    setLobbyError(null);
  };

  const handleSelectFactionFromLibrary = async (factionId: string) => {
    if (
      snapshot &&
      session &&
      snapshot.room.status === "lobby" &&
      !snapshot.players.find((p) => p.id === session.playerId)?.isSpectator
    ) {
      try {
        const next = await backend.updatePlayer(
          snapshot.room.code,
          session.playerId,
          {
            factionId,
            operatives: buildOperativeSeedsForFaction(factionId),
          },
        );
        setSnapshot(next);
      } catch (err: unknown) {
        setLobbyError(
          err instanceof Error
            ? err.message
            : "No se pudo cambiar la facción del comando.",
        );
      }
    }
    setLibraryOpen(false);
  };

  const mappedReviewQueue = useMemo<ModalRulesReviewItem[]>(() => {
    if (!rulesStatus) return [];
    return rulesStatus.reviewQueue.map((item) => ({
      id: item.id,
      title: `${item.title} (${item.targetVersion})`,
      factionId:
        typeof item.diffPayload.factionId === "string"
          ? item.diffPayload.factionId
          : null,
      sourceUrl: item.sourceUrl,
      summary: item.diffSummary,
      detectedAt: item.createdAt,
      status:
        item.status === "approved"
          ? "approved"
          : item.status === "pending"
            ? "pending"
            : "dismissed",
    }));
  }, [rulesStatus]);

  const handleApproveReview = async (itemId: string) => {
    const updated = await backend.reviewRulesChange(itemId, "approved");
    setRulesStatus(updated);
    if (session?.roomCode) {
      const fresh = await backend.fetchSnapshot(session.roomCode);
      setSnapshot(fresh);
    }
  };

  const handleDismissReview = async (itemId: string) => {
    const updated = await backend.reviewRulesChange(itemId, "rejected");
    setRulesStatus(updated);
  };

  const dicePreviewData = useMemo(
    () => buildLobbyDiceDemo(`lobby-preview-${dicePreviewRollKey}`, true),
    [dicePreviewRollKey],
  );

  const initiativePreviewPlayers = useMemo<InitiativeDiceEntry[]>(() => {
    const rolls = seededRollD6(`lobby-init-${dicePreviewRollKey}`, 2);
    return [
      {
        id: "demo-1",
        displayName: "Vigía de la Muerte",
        colorHex: "#c93a08",
        roll: rolls[0] ?? 5,
      },
      {
        id: "demo-2",
        displayName: "Kasrkin de Cadia",
        colorHex: "#ffb340",
        roll: rolls[1] ?? 4,
      },
    ];
  }, [dicePreviewRollKey]);

  const currentPlayer = useMemo(
    () => snapshot?.players.find((p) => p.id === session?.playerId) ?? null,
    [snapshot, session],
  );

  const showLobby = !snapshot || snapshot.room.status === "lobby";
  const showVsFullscreen = Boolean(
    snapshot && snapshot.room.status === "vs" && !activeClash && !vsPreviewOpen,
  );
  const showBoard = Boolean(
    snapshot &&
      (snapshot.room.status === "playing" ||
        snapshot.room.status === "finished"),
  );

  if (restoringSession) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[var(--bg)] p-6">
        <div className="flex flex-col items-center gap-3 rounded border border-[var(--border)] bg-[var(--surface)] px-6 py-5 text-center">
          <RefreshCw className="h-6 w-6 animate-spin text-[var(--accent-text)]" />
          <p className="font-sheet text-lg font-black uppercase tracking-wider text-[var(--text)]">
            Reconectando sala táctica...
          </p>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[var(--bg)] text-[var(--text)]">
      {showLobby ? (
        <div className="pb-10">
          <div className="border-b border-[var(--border)] bg-[#0c0a09]">
            <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-semibold text-[var(--dim)]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--amber)]" />
                  <span>
                    Reglas actualizadas a{" "}
                    <strong className="text-[var(--text)]">
                      {rulesStatus?.activeVersion.version ??
                        DEFAULT_RULES_VERSION.version}
                    </strong>
                  </span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => setDicePreviewOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded border border-[var(--amber)] bg-[var(--surface-2)] px-3.5 text-xs font-black uppercase tracking-wider text-[var(--amber)] hover:bg-[var(--accent)] hover:text-[var(--on-accent)]"
              >
                <Dices className="h-4 w-4" />
                <span>Ver dado 3D</span>
              </button>
            </div>
          </div>

          <RoomLobby
            factions={FACTIONS}
            getRoster={buildOperativeSeedsForFaction}
            room={snapshot?.room ?? null}
            players={snapshot?.players ?? []}
            currentPlayerId={session?.playerId ?? null}
            initialRoomCode={initialRoomCode}
            errorMessage={lobbyError}
            busy={lobbyBusy}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            onToggleReady={handleToggleReady}
            onChangeTeamGroup={handleChangeTeamGroup}
            onLaunchVs={handleLaunchVs}
            onLeaveRoom={handleLeaveRoom}
            onOpenLibrary={() => handleOpenLibrary(null)}
            onOpenHistory={() => handleOpenHistory("history")}
          />
        </div>
      ) : null}

      {showBoard && snapshot && session ? (
        <TacticalBoard
          snapshot={snapshot}
          currentPlayerId={session.playerId}
          factionsById={FACTION_MAP}
          connectionState={connectionState}
          latestFxEvent={latestFxEvent}
          onSnapshotChange={setSnapshot}
          onOpenLibrary={handleOpenLibrary}
          onOpenHistory={handleOpenHistory}
          onOpenVs={() => setVsPreviewOpen(true)}
          onTriggerClash={(clash) => setActiveClash(clash)}
          onLeaveRoom={handleLeaveRoom}
        />
      ) : null}

      {(showVsFullscreen || vsPreviewOpen || activeClash) && snapshot ? (
        <VsHyperFrames
          players={snapshot.players}
          factionsById={FACTION_MAP}
          teamFormat={snapshot.room.teamFormat}
          isHost={
            activeClash || vsPreviewOpen ? true : Boolean(currentPlayer?.isHost)
          }
          clashAgents={activeClash}
          onContinue={() => {
            if (activeClash) {
              setActiveClash(null);
            } else if (vsPreviewOpen) {
              setVsPreviewOpen(false);
            } else {
              void handleStartFromVs();
            }
          }}
        />
      ) : null}

      {libraryOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Biblioteca de Facciones Kill Team"
          className="fixed inset-0 z-50 overflow-y-auto bg-[var(--bg)]"
        >
          <FactionLibrary
            factions={FACTIONS}
            initialFactionId={libraryFactionId}
            onClose={() => setLibraryOpen(false)}
            onSelectFaction={
              snapshot?.room.status === "lobby" &&
              currentPlayer &&
              !currentPlayer.isSpectator
                ? (fid) => void handleSelectFactionFromLibrary(fid)
                : undefined
            }
          />
        </div>
      ) : null}

      <MatchHistoryModal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        matches={matchHistory}
        factionsById={FACTION_MAP}
        rulesVersion={
          snapshot?.rulesVersion ??
          rulesStatus?.activeVersion ??
          DEFAULT_RULES_VERSION
        }
        rulesReviewQueue={mappedReviewQueue}
        onApproveReviewItem={handleApproveReview}
        onDismissReviewItem={handleDismissReview}
        onCheckRulesUpdate={loadRulesStatus}
        checkingRules={checkingRules}
        initialTab={historyInitialTab}
      />

      {dicePreviewOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Vista previa del dado Warhammer 3D"
          onClick={() => setDicePreviewOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#070606]/85 p-0 sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92dvh] w-full max-w-2xl flex-col gap-4 overflow-y-auto rounded-t-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:rounded-lg sm:p-5"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2.5">
                <Dices className="h-5 w-5 shrink-0 text-[var(--amber)]" />
                <div>
                  <h2 className="font-sheet text-xl font-black uppercase text-[var(--text)]">
                    Dado Warhammer 3D
                  </h2>
                  <p className="text-xs text-[var(--dim)]">
                    Prueba física 3D con calavera en el 6, críticos y
                    sobrecalentamiento
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDicePreviewOpen(false)}
                aria-label="Cerrar vista previa del dado"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-[var(--border)] bg-[var(--bg)] text-[var(--text)] hover:border-[var(--accent)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDicePreviewMode("combat")}
                className={`min-h-[44px] rounded border px-3 text-xs font-black uppercase ${
                  dicePreviewMode === "combat"
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"
                }`}
              >
                Combate 4D6 vs 3D6
              </button>
              <button
                type="button"
                onClick={() => setDicePreviewMode("initiative")}
                className={`min-h-[44px] rounded border px-3 text-xs font-black uppercase ${
                  dicePreviewMode === "initiative"
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--dim)]"
                }`}
              >
                Iniciativa D6
              </button>
            </div>

            {dicePreviewMode === "combat" ? (
              <WarhammerDice3D
                mode="combat"
                dice={dicePreviewData.attackDice}
                defenseDice={dicePreviewData.defenseDice}
                hotRoll={dicePreviewData.hotRoll}
                label="Plasma Sobrecarga (Letal 5+, Sobrecalentamiento)"
                seed={`preview-${dicePreviewRollKey}`}
                rollKey={dicePreviewRollKey}
              />
            ) : (
              <WarhammerDice3D
                mode="initiative"
                initiativePlayers={initiativePreviewPlayers}
                label="Duelo de Iniciativa 3D"
                seed={`preview-init-${dicePreviewRollKey}`}
                rollKey={dicePreviewRollKey}
              />
            )}

            <button
              type="button"
              onClick={() => setDicePreviewRollKey((k) => k + 1)}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded bg-[var(--accent)] px-5 text-sm font-black uppercase tracking-wider text-[var(--on-accent)] hover:opacity-95"
            >
              <Dices className="h-4 w-4" />
              <span>Lanzar dados de prueba</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default App;
