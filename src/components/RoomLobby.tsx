import type { Squad } from "../data/rosterLimits";
import type { OperativeSeedInput } from "../lib/backend";
import type { FactionData, RoomSnapshot } from "../types/game";
import { EntryFlow } from "./entry/EntryFlow";
import type { CreateRoomInput, EntryError, JoinRoomInput } from "./entry/entryData";
import { WaitingRoom } from "./entry/WaitingRoom";

export interface RoomLobbyProps {
  factions: FactionData[];
  factionsById: Readonly<Record<string, FactionData>>;
  getRoster: (factionId: string, squad?: Squad) => OperativeSeedInput[];
  snapshot: RoomSnapshot | null;
  currentPlayerId: string | null;
  initialRoomCode: string;
  error: EntryError | null;
  busy: boolean;
  offline: boolean;
  rulesVersionLabel: string;
  onDismissError: () => void;
  onCreateRoom: (input: CreateRoomInput) => void;
  onJoinRoom: (input: JoinRoomInput) => void;
  onToggleReady: (ready: boolean) => void;
  onStart: () => void;
  onLeaveRoom: () => void;
  onSnapshotChange: (snapshot: RoomSnapshot) => void;
  onOpenLibrary: () => void;
  onOpenHistory: () => void;
  onPreviewDice: () => void;
}

export function RoomLobby(props: RoomLobbyProps) {
  const { snapshot, currentPlayerId } = props;
  if (snapshot && currentPlayerId) {
    return (
      <WaitingRoom
        snapshot={snapshot}
        factionsById={props.factionsById}
        currentPlayerId={currentPlayerId}
        error={props.error}
        busy={props.busy}
        offline={props.offline}
        onToggleReady={props.onToggleReady}
        onStart={props.onStart}
        onLeave={props.onLeaveRoom}
        onSnapshotChange={props.onSnapshotChange}
        onOpenLibrary={props.onOpenLibrary}
        onOpenHistory={props.onOpenHistory}
      />
    );
  }
  return (
    <EntryFlow
      factions={props.factions}
      getRoster={props.getRoster}
      initialRoomCode={props.initialRoomCode}
      error={props.error}
      busy={props.busy}
      rulesVersionLabel={props.rulesVersionLabel}
      onDismissError={props.onDismissError}
      onCreateRoom={props.onCreateRoom}
      onJoinRoom={props.onJoinRoom}
      onOpenLibrary={props.onOpenLibrary}
      onOpenHistory={props.onOpenHistory}
      onPreviewDice={props.onPreviewDice}
    />
  );
}
