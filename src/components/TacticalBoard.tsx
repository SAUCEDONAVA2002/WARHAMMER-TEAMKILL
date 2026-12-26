import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BookOpen, RefreshCw, Trophy } from "lucide-react";
import type { ConnectionState } from "../lib/backend";
import type {
  BroadcastFxEvent,
  FactionData,
  OperativeOrder,
  OperativeState,
  RoomSnapshot,
  WeaponProfile,
} from "../types/game";
import "../styles/board.css";
import { AgentSheet } from "./board/AgentSheet";
import { MomentLayer, Toast } from "./board/BoardMoments";
import { BoardNav } from "./board/BoardNav";
import {
  isStanding,
  LAST_ROUND,
  pendingText,
  resolveAgentAction,
  resolvePortrait,
  splitAgentName,
  TAB_ORDER,
  type BoardTab,
} from "./board/boardUtils";
import { CombatStage } from "./board/combat/CombatStage";
import { useCombatFlow } from "./board/combat/useCombatFlow";
import { CombatTab } from "./board/CombatTab";
import { ConfirmSheet, type ConfirmKind } from "./board/ConfirmSheet";
import { EndScreen } from "./board/EndScreen";
import { MoreTab } from "./board/MoreTab";
import { ObjectivesSheet } from "./board/ObjectivesSheet";
import { OrderSheet } from "./board/OrderSheet";
import { PloySheet } from "./board/PloySheet";
import { RoomInvite } from "./board/RoomInvite";
import { Scorebug } from "./board/Scorebug";
import { ScoreSheet } from "./board/ScoreSheet";
import { SquadTab } from "./board/SquadTab";
import { ActivationHurt } from "./board/Tokens";
import { useBoardMoments } from "./board/useBoardMoments";
import { useBoardState } from "./board/useBoardState";
import { useFallNotices } from "./board/useFallNotices";
import { useTurnTimer } from "./board/useTurnTimer";
import { HudButton, HudChip } from "./hud";
import { canCounteract } from "../lib/kt24Rules";
import { counteractsWithAnyOrder } from "../data/combatRules";
import { isSoundOn, saveSoundOn } from "../lib/sound";
import { QuickRulesPanel } from "./QuickRulesPanel";
import type { ClashAgentsInfo } from "./VsHyperFrames";

export interface TacticalBoardProps {
  snapshot: RoomSnapshot;
  currentPlayerId: string;
  factionsById: Record<string, FactionData>;
  connectionState: ConnectionState;
  latestFxEvent: BroadcastFxEvent | null;
  onSnapshotChange: (snapshot: RoomSnapshot) => void;
  onOpenLibrary: (initialFactionId?: string | null) => void;
  onOpenHistory: (initialTab?: "history" | "rules") => void;
  onOpenVs: () => void;
  /** `roll` lanza el ataque que se ve en el choque. */
  onTriggerClash: (clash: ClashAgentsInfo, roll: () => void) => void;
  onLeaveRoom: () => void;
}

const NOTICE_MS = 2600;
const COMBAT_HINT_MS = 6000;

export function TacticalBoard({
  snapshot,
  currentPlayerId,
  factionsById,
  connectionState,
  onSnapshotChange,
  onOpenLibrary,
  onOpenHistory,
  onOpenVs,
  onTriggerClash,
  onLeaveRoom,
}: TacticalBoardProps) {
  const board = useBoardState({ snapshot, currentPlayerId, factionsById, onSnapshotChange });
  const { room, viewPlayer, rivals, canEdit, isSpectator, isMyTurn } = board;
  const timer = useTurnTimer(room.activePlayerId);

  const [tab, setTab] = useState<BoardTab>("command");
  const [direction, setDirection] = useState<"fx-next" | "fx-prev">("fx-next");
  const [rivalId, setRivalId] = useState<string | null>(null);
  const [agentId, setAgentId] = useState<string | null>(null);
  const [orderFor, setOrderFor] = useState<string | null>(null);
  const [scoreOpen, setScoreOpen] = useState(false);
  const [ploysOpen, setPloysOpen] = useState(false);
  const [objectivesOpen, setObjectivesOpen] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmKind | null>(null);
  const [resultHidden, setResultHidden] = useState(false);
  const [soundOn, setSoundOn] = useState(isSoundOn);
  const [callEndTurn, setCallEndTurn] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [seenCombatId, setSeenCombatId] = useState<string | null>(null);

  const flow = useCombatFlow(board, setLocalError, setNotice);
  const moment = useBoardMoments(board, soundOn);
  const falls = useFallNotices(board);
  const scrollRef = useRef<HTMLElement>(null);
  const scrollByTab = useRef<Partial<Record<BoardTab, number>>>({});

  const finished = room.status === "finished";
  const showResult = finished && !resultHidden;
  const rival = rivals.find((p) => p.id === rivalId) ?? rivals[0] ?? null;
  const combatHint = flow.live && !flow.stageOpen ? flow.live : null;

  useEffect(() => setCallEndTurn(false), [room.activePlayerId, room.round]);
  useEffect(() => {
    if (!finished) setResultHidden(false);
    else setAgentId(null);
  }, [finished]);
  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  // El aviso flota sobre los filtros: se retira solo y el botón de Combate sigue en ámbar.
  const combatHintId = combatHint?.id ?? null;
  useEffect(() => {
    if (!combatHintId) return;
    const timeout = window.setTimeout(() => setSeenCombatId(combatHintId), COMBAT_HINT_MS);
    return () => window.clearTimeout(timeout);
  }, [combatHintId]);

  const goTo = (next: BoardTab) => {
    if (next === tab) {
      scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    scrollByTab.current[tab] = scrollRef.current?.scrollTop ?? 0;
    setDirection(TAB_ORDER.indexOf(next) > TAB_ORDER.indexOf(tab) ? "fx-next" : "fx-prev");
    setTab(next);
  };

  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = tab === "combat" ? 0 : (scrollByTab.current[tab] ?? 0);
  }, [tab]);

  // Cada paso del combate empieza arriba aunque la lista anterior estuviera a medias.
  const combatView = flow.live?.id ?? (flow.outcome ? "resultado" : flow.freeRoll ? "libre" : flow.step);
  useLayoutEffect(() => {
    if (tab === "combat" && scrollRef.current) scrollRef.current.scrollTop = 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [combatView]);

  const actionFor = (op: OperativeState) => {
    const squad = board.opsOf(op.playerId);
    const enemies = board.enemiesOf(op.playerId);
    const standing = squad.filter(isStanding);
    const reactionMode =
      standing.length > 0 &&
      standing.every((o) => o.activated) &&
      enemies.some((o) => isStanding(o) && !o.activated);
    const anyOrder = counteractsWithAnyOrder(board.playersById[op.playerId]?.factionId ?? "", op.templateId);
    return resolveAgentAction(op, reactionMode, canCounteract(squad, enemies, op, anyOrder));
  };

  const runAgentAction = (op: OperativeState) => {
    const action = actionFor(op);
    if (action.kind === "play") setOrderFor(op.id);
    else if (action.kind === "played") board.unmarkPlayed(op);
    else if (action.kind === "react" || action.kind === "reacted") board.toggleReaction(op);
  };

  const pickOrder = (op: OperativeState, order: OperativeOrder) => {
    setOrderFor(null);
    board.markPlayed(op, order);
    navigator.vibrate?.(30);
    if (isMyTurn) setCallEndTurn(true);
    if (tab === "combat") {
      flow.restart();
      goTo("command");
    }
  };

  const undo = async () => {
    const label = board.undoEntry?.label;
    if (label && (await board.undo())) setNotice(`Deshecho: ${label}`);
  };

  const attackWith = (op: OperativeState, weapon: WeaponProfile) => {
    setAgentId(null);
    flow.openWith(op, weapon);
    goTo("combat");
  };

  // El choque queda abierto un rato: al tirar vale la sala de ese momento, no la de cuando se abrió.
  const launchNow = useRef(flow.launch);
  useEffect(() => {
    launchNow.current = flow.launch;
  });

  const previewClash = () => {
    const { attacker, target, selected } = flow;
    if (!attacker || !target || !selected) return;
    const clash = {
      attackerName: attacker.op.customName || attacker.template.name,
      attackerPortrait: resolvePortrait(attacker.op, attacker.template) ?? "",
      defenderName: target.op.customName || target.template.name,
      defenderPortrait: resolvePortrait(target.op, target.template) ?? "",
      weaponName: selected.weapon.name,
    };
    onTriggerClash(clash, () => void launchNow.current());
  };

  const requestEndRound = () => setConfirm(room.round >= LAST_ROUND ? "finish" : "endRound");

  const runConfirm = (kind: ConfirmKind) => {
    setConfirm(null);
    if (kind === "endRound") void board.advanceRound();
    else if (kind === "finish") void board.finishMatch();
    else onLeaveRoom();
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    if (!saveSoundOn(next)) setNotice("El teléfono no dejó guardar esta preferencia.");
  };

  const agent = agentId ? board.operatives.find((op) => op.id === agentId) : undefined;
  const agentOwner = agent ? board.playersById[agent.playerId] : undefined;
  const orderOp = board.operatives.find((op) => op.id === orderFor) ?? null;
  const viewFaction = viewPlayer ? factionsById[viewPlayer.factionId] : undefined;

  const rivalSwitch = useMemo(
    () =>
      rivals.length > 1 ? (
        <div role="group" aria-label="Elegir comando" className="scroll-strip flex gap-1.5 overflow-x-auto">
          {rivals.map((p) => (
            <HudChip key={p.id} selected={p.id === rival?.id} onClick={() => setRivalId(p.id)} className="font-sheet px-3! text-base! uppercase">
              <span aria-hidden="true" className="h-3 w-3 border border-[var(--bg)]" style={{ backgroundColor: p.colorHex }} />
              {p.displayName}
            </HudChip>
          ))}
        </div>
      ) : undefined,
    [rivals, rival?.id],
  );

  return (
    <div className="board fixed inset-0 flex h-[100dvh] flex-col overflow-hidden bg-[var(--bg)] text-[var(--text)]">
      <div className="contents" inert={showResult}>
        <h1 className="sr-only">Partida {room.code}</h1>
        <header className="relative z-20 shrink-0 border-b border-[var(--border)] bg-[var(--surface)] pt-[env(safe-area-inset-top)]">
          <Scorebug
            board={board}
            factionsById={factionsById}
            timer={timer}
            callEndTurn={callEndTurn}
            onOpenScore={() => setScoreOpen(true)}
            onOpenPloys={() => setPloysOpen(true)}
            onEndRound={requestEndRound}
          />
          {(snapshot.gameMode ?? "deathmatch") !== "deathmatch" ? (
            <div className="flex items-center gap-1.5 overflow-x-auto px-2 pb-1.5">
              <HudChip selected={false} onClick={() => setObjectivesOpen(true)}>Objetivos</HudChip>
              {(snapshot.objectives ?? []).map((o) => {
                const owner = snapshot.players.find((p) => p.id === o.playerId);
                return <span key={o.objective} className="shrink-0 border border-[var(--border)] px-2 py-1 text-sm font-bold" style={owner ? { borderColor: owner.colorHex, color: owner.colorHex } : undefined}>{o.objective}</span>;
              })}
            </div>
          ) : null}
          <div className="pointer-events-none absolute inset-x-0 top-full mx-auto flex max-w-2xl flex-col gap-1.5 p-2">
            {connectionState !== "connected" ? (
              <Toast tone="info">
                {connectionState === "reconnecting"
                  ? "Reconectando. Lo que toques se guardará al volver."
                  : "Sin conexión. Revisa la red del teléfono."}
              </Toast>
            ) : null}
            {board.error || localError ? (
              <Toast
                tone="error"
                onClose={() => {
                  board.clearError();
                  setLocalError(null);
                }}
              >
                {localError ?? board.error}
              </Toast>
            ) : null}
            {combatHint && combatHint.id !== seenCombatId ? (
              <Toast tone="combat" action={{ label: "Ver dados", run: flow.openStage }}>
                {combatHint.defenderPlayerId === currentPlayerId ? "Te atacan con " : "Ataque en curso con "}
                {combatHint.weaponName}
              </Toast>
            ) : null}
            {falls.notices.map((fall) => (
              <Toast
                key={fall.id}
                tone="info"
                action={
                  fall.commandPoints > 0
                    ? {
                        label: `+${fall.commandPoints} PM`,
                        run: () => {
                          board.adjustCp(fall.commandPoints);
                          falls.dismiss(fall.id);
                        },
                      }
                    : undefined
                }
                onClose={() => falls.dismiss(fall.id)}
              >
                {fall.text}
              </Toast>
            ))}
            {notice ? <Toast tone="info">{notice}</Toast> : null}
          </div>
        </header>

        <main ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
          <div key={tab} className={`mx-auto min-h-full w-full max-w-6xl px-3 pt-2.5 ${direction} ${tab === "combat" ? "flex flex-col [&>div]:flex-1" : "pb-9"}`}>
            {tab === "command" && viewPlayer ? (
              <SquadTab
                key={viewPlayer.id}
                board={board}
                owner={viewPlayer}
                faction={viewFaction}
                editable={canEdit}
                onOpenAgent={(op) => setAgentId(op.id)}
                onAgentAction={runAgentAction}
                onUndo={() => void undo()}
                onOpenPloys={() => setPloysOpen(true)}
                onOpenLibrary={() => onOpenLibrary(viewPlayer.factionId)}
              />
            ) : null}

            {tab === "rivals" ? (
              rival ? (
                <SquadTab
                  key={rival.id}
                  board={board}
                  owner={rival}
                  faction={factionsById[rival.factionId]}
                  editable={false}
                  ownerSwitch={rivalSwitch}
                  onOpenAgent={(op) => setAgentId(op.id)}
                  onAgentAction={runAgentAction}
                  onUndo={() => void undo()}
                  onOpenLibrary={() => onOpenLibrary(rival.factionId)}
                />
              ) : (
                <div className="mx-auto flex max-w-md flex-col gap-4 py-10 text-center">
                  <h2 className="text-3xl font-bold uppercase leading-none">Falta el rival</h2>
                  <p className="text-[var(--dim)]">Pásale el código y su comando aparecerá aquí.</p>
                  <RoomInvite code={room.code} onError={setLocalError} />
                </div>
              )
            ) : null}

            {tab === "combat" ? (
              <CombatTab
                board={board}
                flow={flow}
                factionsById={factionsById}
                onPreviewClash={previewClash}
              />
            ) : null}

            {tab === "rules" ? (
              <div className="flex flex-col gap-3">
                <QuickRulesPanel />
                <HudButton
                  onClick={() => onOpenLibrary(viewPlayer?.factionId ?? null)}
                  icon={<BookOpen aria-hidden="true" className="h-5 w-5" />}
                  className="self-center"
                >
                  Biblioteca de facciones
                </HudButton>
              </div>
            ) : null}

            {tab === "more" ? (
              <MoreTab
                board={board}
                snapshot={snapshot}
                currentPlayerId={currentPlayerId}
                connectionState={connectionState}
                timer={timer}
                soundOn={soundOn}
                onToggleSound={toggleSound}
                onOpenScore={() => setScoreOpen(true)}
                onConfirm={setConfirm}
                onOpenLibrary={() => onOpenLibrary(viewPlayer?.factionId ?? null)}
                onOpenHistory={onOpenHistory}
                onOpenVs={onOpenVs}
                onSnapshotChange={onSnapshotChange}
                onError={setLocalError}
              />
            ) : null}
          </div>
        </main>

        {finished && resultHidden ? (
          <div className="fx-rise relative z-20 flex shrink-0 gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-3 pb-7 pt-2">
            <HudButton onClick={() => setResultHidden(false)} icon={<Trophy aria-hidden="true" className="h-5 w-5" />} className="flex-1">
              Resultado
            </HudButton>
            {isSpectator ? null : (
              <HudButton
                tone="primary"
                disabled={board.busy}
                onClick={() => void board.rematch(false)}
                icon={<RefreshCw aria-hidden="true" className="h-5 w-5" />}
                className="flex-1"
              >
                Revancha
              </HudButton>
            )}
          </div>
        ) : null}

        <BoardNav
          tab={tab}
          commandLabel={isSpectator ? "Comando 1" : "Mi comando"}
          rivalLabel={isSpectator ? (rivals.length > 1 ? "Los demás" : "Comando 2") : rivals.length > 1 ? "Rivales" : "Rival"}
          combatPending={combatHint !== null}
          onChange={goTo}
        />

        <ScoreSheet
          open={scoreOpen}
          board={board}
          factionsById={factionsById}
          onClose={() => setScoreOpen(false)}
          onOpenRival={(playerId) => {
            setScoreOpen(false);
            if (playerId === viewPlayer?.id) goTo("command");
            else {
              setRivalId(playerId);
              goTo("rivals");
            }
          }}
        />
        <ObjectivesSheet open={objectivesOpen} onClose={() => setObjectivesOpen(false)} snapshot={snapshot} currentPlayerId={currentPlayerId} onSnapshotChange={onSnapshotChange} />
        <PloySheet open={ploysOpen} ploys={viewFaction?.ploys ?? []} board={board} onClose={() => setPloysOpen(false)} />
        <ConfirmSheet
          kind={confirm}
          round={room.round}
          code={room.code}
          pending={pendingText(board.activePlayers, board.operatives, currentPlayerId)}
          onCancel={() => setConfirm(null)}
          onConfirm={runConfirm}
        />

        {agent && agentOwner ? (
          <AgentSheet
            op={agent}
            squad={board.opsOf(agent.playerId)}
            owner={agentOwner}
            faction={factionsById[agentOwner.factionId]}
            board={board}
            action={actionFor(agent)}
            editable={canEdit && agent.playerId === currentPlayerId}
            onSelect={setAgentId}
            onAction={() => runAgentAction(agent)}
            onAttack={(weapon) => attackWith(agent, weapon)}
            onOpenLibrary={() => {
              setAgentId(null);
              onOpenLibrary(agentOwner.factionId);
            }}
            onClose={() => setAgentId(null)}
          />
        ) : null}
        <OrderSheet op={orderOp} onClose={() => setOrderFor(null)} onPick={pickOrder}>
          {orderOp ? <ActivationHurt op={orderOp} board={board} /> : null}
        </OrderSheet>
      </div>

      {flow.stageOpen && !showResult ? (
        <CombatStage board={board} flow={flow} onMarkPlayed={(op) => setOrderFor(op.id)} />
      ) : null}
      <MomentLayer moment={moment} />
      {showResult ? (
        <EndScreen
          board={board}
          factionsById={factionsById}
          onHide={() => setResultHidden(true)}
          onOpenHistory={() => onOpenHistory("history")}
          onLeave={onLeaveRoom}
        />
      ) : null}
    </div>
  );
}
