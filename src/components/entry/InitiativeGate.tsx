import { lazy, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { backend } from "../../lib/backend";
import { deployDoneEntry, groupEntry, zoneEntry } from "../../lib/deployment";
import { loadoutDoneEntry, loadoutEntry, type Loadout } from "../../lib/loadout";
import type { FactionData, PlayerRecord, RoomSnapshot } from "../../types/game";
import { deriveDeployment, type Deployment, type DeploymentStep } from "./deploymentState";
import { describeError } from "./entryData";
import { deriveInitiative, type InitiativeState } from "./initiativeState";
import { LoadBoundary } from "./LoadBoundary";
import { LoadingScreen } from "./StatusScreen";

export const loadInitiative = () => import("./InitiativeScreen");
const InitiativeScreen = lazy(() => loadInitiative().then((m) => ({ default: m.InitiativeScreen })));
const LoadoutScreen = lazy(() => import("./LoadoutScreen").then((m) => ({ default: m.LoadoutScreen })));
const DeploymentScreen = lazy(() => import("./DeploymentScreen").then((m) => ({ default: m.DeploymentScreen })));

const LEAVE_MS = 960;

interface InitiativeGateProps {
  snapshot: RoomSnapshot;
  currentPlayerId: string;
  factionsById: Readonly<Record<string, FactionData>>;
  offline: boolean;
  onSnapshotChange: (snapshot: RoomSnapshot) => void;
  onLeaveRoom: () => void;
  children: ReactNode;
}

/** Sobre el tablero: en la ronda 1, equipo, sorteo de zona y despliegue; en todas, la iniciativa mientras no haya quién empiece. */
export function InitiativeGate({
  snapshot,
  currentPlayerId,
  factionsById,
  offline,
  onSnapshotChange,
  onLeaveRoom,
  children,
}: InitiativeGateProps) {
  const state = useMemo(() => deriveInitiative(snapshot), [snapshot]);
  const deployment = useMemo(() => deriveDeployment(snapshot), [snapshot]);
  const [busy, setBusy] = useState<"rolling" | "choosing" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [watchedKey, setWatchedKey] = useState<string | null>(null);
  const [held, setHeld] = useState<InitiativeState | null>(null);
  const [heldDeployment, setHeldDeployment] = useState<Deployment | null>(null);
  const rerolled = useRef<string | null>(null);

  const { code, round } = snapshot.room;
  const isUndecided = state.stage !== "done" && state.key !== watchedKey;
  const isSelecting = isUndecided && round === 1 && snapshot.loadouts?.revealed === null;
  const isDeploying = deployment !== null && state.key !== watchedKey;
  // La segunda tirada de la ronda 1 espera a que el despliegue termine y se despida.
  const isOpen = isUndecided && !isSelecting && !isDeploying && !heldDeployment;
  // Al resolverse conserva la última tirada para que la pantalla se despida sin volver a montarse.
  if (isOpen && held !== state) setHeld(state);
  if (isDeploying && heldDeployment !== deployment) setHeldDeployment(deployment);

  const run = useCallback(
    async (
      kind: "rolling" | "choosing",
      action: () => Promise<RoomSnapshot>,
      fallback = "No se pudo registrar la iniciativa.",
    ) => {
      setBusy(kind);
      setErrorMessage(null);
      try {
        onSnapshotChange(await action());
      } catch (err: unknown) {
        setErrorMessage(describeError(err, fallback));
      } finally {
        setBusy(null);
      }
    },
    [onSnapshotChange],
  );

  const roll = useCallback(
    () => void run("rolling", () => backend.rollInitiative(code, currentPlayerId)),
    [run, code, currentPlayerId],
  );

  const choose = (starterId: string, how: "winner" | "skip") => {
    const name = snapshot.players.find((p) => p.id === starterId)?.displayName ?? "Jugador";
    void run("choosing", async () => {
      await backend.updateRoom(code, { actorPlayerId: currentPlayerId, activePlayerId: starterId });
      await backend.grantRoundCp(code, currentPlayerId, starterId);
      return backend.logAction(code, {
        playerId: currentPlayerId,
        kind: "initiative",
        summary: `${name} empieza la ronda ${round}.`,
        payload: { starterId, how },
      });
    });
  };

  const chooseZone = (winner: PlayerRecord, zones: Record<string, number>, how: "winner" | "skip") =>
    void run("choosing", async () => {
      await backend.updateRoom(code, { actorPlayerId: currentPlayerId, activePlayerId: winner.id });
      await backend.grantRoundCp(code, currentPlayerId, winner.id);
      return backend.logAction(code, zoneEntry(currentPlayerId, winner, zones, how));
    });

  const placeGroup = (step: DeploymentStep) => {
    const player = snapshot.players.find((p) => p.id === step.playerId);
    if (!player) return;
    void run(
      "choosing",
      () => backend.logAction(code, groupEntry(currentPlayerId, player, step.group, step.count)),
      "No se pudo guardar el despliegue.",
    );
  };

  const confirmLoadout = (loadout: Loadout) => {
    const player = snapshot.players.find((p) => p.id === currentPlayerId);
    if (!player) return;
    void run("choosing", () => backend.logAction(code, loadoutEntry(player, loadout)), "No se pudo guardar tu equipo.");
  };

  const finishLoadouts = () =>
    void run(
      "choosing",
      () => backend.logAction(code, loadoutDoneEntry(currentPlayerId)),
      "No se pudo cerrar la selección de equipo.",
    );

  const finishDeployment = () =>
    void run(
      "choosing",
      () => backend.logAction(code, deployDoneEntry(currentPlayerId)),
      "No se pudo guardar el despliegue.",
    );

  const voidedKey = state.voidedPlayerId === currentPlayerId ? state.voidedKey : null;
  useEffect(() => {
    if (!voidedKey || busy || rerolled.current === voidedKey) return;
    rerolled.current = voidedKey;
    roll();
  }, [voidedKey, busy, roll]);

  useEffect(() => {
    if (isOpen || !held) return;
    const timer = window.setTimeout(() => setHeld(null), LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [isOpen, held]);

  useEffect(() => {
    if (isDeploying || !heldDeployment) return;
    const timer = window.setTimeout(() => setHeldDeployment(null), LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [isDeploying, heldDeployment]);

  const isZoneSettled = held !== null && held.zoneWinnerId !== state.zoneWinnerId;
  const visible = isOpen ? state : held && { ...held, starterId: isZoneSettled ? state.zoneWinnerId : state.starterId };
  return (
    <>
      <div className="isolate" inert={isUndecided || isDeploying}>
        {children}
      </div>
      {isSelecting ? (
        <LoadBoundary
          label="Preparando el equipo"
          loading={
            <div className="fixed inset-0 z-40 bg-[var(--bg)]">
              <LoadingScreen label="Preparando el equipo" />
            </div>
          }
        >
          <LoadoutScreen
            key={state.key}
            snapshot={snapshot}
            currentPlayerId={currentPlayerId}
            busy={busy !== null}
            errorMessage={errorMessage}
            offline={offline}
            onConfirm={confirmLoadout}
            onFinish={finishLoadouts}
            onLeaveRoom={onLeaveRoom}
            onWatchBoard={() => setWatchedKey(state.key)}
          />
        </LoadBoundary>
      ) : null}
      {heldDeployment ? (
        <LoadBoundary
          label="Preparando el despliegue"
          loading={
            <div className="fixed inset-0 z-40 bg-[var(--bg)]">
              <LoadingScreen label="Preparando el despliegue" />
            </div>
          }
        >
          <DeploymentScreen
            snapshot={snapshot}
            deployment={heldDeployment}
            currentPlayerId={currentPlayerId}
            busy={busy !== null}
            errorMessage={errorMessage}
            offline={offline}
            leaving={!isDeploying}
            isComplete={deployment === null}
            rollsNext={state.stage !== "done"}
            onPlace={placeGroup}
            onFinish={finishDeployment}
            onLeaveRoom={onLeaveRoom}
            onWatchBoard={() => setWatchedKey(state.key)}
          />
        </LoadBoundary>
      ) : null}
      {visible ? (
        <LoadBoundary
          label="Preparando los dados"
          loading={
            <div className="fixed inset-0 z-40 bg-[var(--bg)]">
              <LoadingScreen label="Preparando los dados" />
            </div>
          }
        >
          <InitiativeScreen
            key={`${visible.key}:${visible.zoneWinnerId ?? ""}`}
            snapshot={snapshot}
            state={visible}
            factionsById={factionsById}
            currentPlayerId={currentPlayerId}
            busy={busy}
            errorMessage={errorMessage}
            offline={offline}
            leaving={!isOpen}
            onRoll={roll}
            onChoose={choose}
            onChooseZone={chooseZone}
            onLeaveRoom={onLeaveRoom}
            onWatchBoard={() => setWatchedKey(state.key)}
          />
        </LoadBoundary>
      ) : null}
    </>
  );
}
