import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { backend } from "../../lib/backend";
import type { FactionData, RoomSnapshot } from "../../types/game";
import { describeError } from "./entryData";
import { InitiativeScreen } from "./InitiativeScreen";
import { deriveInitiative, type InitiativeState } from "./initiativeState";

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
  const [closing, setClosing] = useState<InitiativeState | null>(null);
  const lastOpen = useRef<InitiativeState | null>(null);
  const rerolled = useRef<string | null>(null);

  const { code, round } = snapshot.room;
  const isOpen = state.stage !== "done" && state.key !== watchedKey;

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
    if (isOpen) {
      lastOpen.current = state;
      setClosing(null);
      return;
    }
    if (!lastOpen.current) return;
    setClosing({ ...lastOpen.current, starterId: state.starterId });
    lastOpen.current = null;
  }, [isOpen, state]);

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => setClosing(null), LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [closing]);

  const visible = isOpen ? state : closing;
  return (
    <>
      <div className="isolate" inert={isOpen}>
        {children}
      </div>
      {visible ? (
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
      ) : null}
    </>
  );
}
