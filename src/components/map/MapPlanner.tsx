import type { RoomSnapshot } from "../../types/game";

export interface MapPlannerProps {
  snapshot: RoomSnapshot;
  currentPlayerId: string;
  canEdit: boolean;
  onSnapshotChange: (snapshot: RoomSnapshot) => void;
}

export function MapPlanner(_props: MapPlannerProps) {
  return null;
}
