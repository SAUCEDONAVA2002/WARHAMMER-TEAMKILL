import { lazy, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { backend } from "../../lib/backend";
import type { FactionData, RoomSnapshot } from "../../types/game";
import { describeError } from "./entryData";
import { deriveInitiative, type InitiativeState } from "./initiativeState";
import { LoadBoundary } from "./LoadBoundary";
import { LoadingScreen } from "./StatusScreen";

export const loadInitiative = () => import("./InitiativeScreen");
const InitiativeScreen = lazy(() => loadInitiative().then((m) => ({ default: m.InitiativeScreen })));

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

/** Muestra la iniciativa sobre el tablero mientras la ronda actual no tenga quién empiece. */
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
  const [busy, setBusy] = useState<"rolling" | "choosing" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [watchedKey, setWatchedKey] = useState<string | null>(null);
  const [held, setHeld] = useState<InitiativeState | null>(null);
  const rerolled = useRef<string | null>(null);

  const { code, round } = snapshot.room;
  const isOpen = state.stage !== "done" && state.key !== watchedKey;
  // Al resolverse conserva la última tirada para que la pantalla se despida sin volver a montarse.
  if (isOpen && held !== state) setHeld(state);

  const run = useCallback(
    async (kind: "rolling" | "choosing", action: () => Promise<RoomSnapshot>) => {
      setBusy(kind);
      setErrorMessage(null);
      try {
        onSnapshotChange(await action());
      } catch (err: unknown) {
        setErrorMessage(describeError(err, "No se pudo registrar la iniciativa."));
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

  const visible = isOpen ? state : held && { ...held, starterId: state.starterId };
  return (
    <>
      <div className="isolate" inert={isOpen}>
        {children}
      </div>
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
            key={visible.key}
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
            onLeaveRoom={onLeaveRoom}
            onWatchBoard={() => setWatchedKey(state.key)}
          />
        </LoadBoundary>
      ) : null}
    </>
  );
}
