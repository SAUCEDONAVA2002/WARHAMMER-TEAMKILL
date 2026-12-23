import { useMemo } from "react";
import type { PlayerRecord, RoomMapRecord } from "../../types/game";
import { BoardPlan } from "../map/BoardPlan";
import { zoneDimensions } from "../map/dimensions";
import { seatsFor, type Seat } from "../map/planText";
import { useGeneratedMap } from "../map/useGeneratedMap";
import "../../styles/map.css";

const NO_COLOR = "var(--text)";

/** Zonas con su número, como en los botones, y el jugador que ocupa cada una si ya se sabe. */
function zoneSeats(players: PlayerRecord[], count: RoomMapRecord["players"], zones: Record<string, number> | null): Seat[] {
  return seatsFor(players, count, zones).map((seat) => {
    const zone = `Zona ${seat.index + 1}`;
    const isTaken = zones !== null && Object.values(zones).includes(seat.index);
    return {
      ...seat,
      tag: `Z${seat.index + 1}`,
      name: isTaken ? `${zone}: ${seat.name}` : zone,
      color: isTaken ? seat.color : NO_COLOR,
    };
  });
}

interface ZonePlanProps {
  record: RoomMapRecord | null;
  players: PlayerRecord[];
  zoneCount: number;
  zones: Record<string, number> | null;
}

export function ZonePlan({ record, players, zoneCount, zones }: ZonePlanProps) {
  const { current, isDrawing, hasFailed } = useGeneratedMap(record);
  const map = current?.map;
  const seats = useMemo(() => (map ? zoneSeats(players, map.players, zones) : []), [map, players, zones]);
  const dimensions = useMemo(() => (map ? zoneDimensions(map) : []), [map]);

  if (!record || record.players !== zoneCount) {
    return (
      <p className="text-[15px] leading-snug text-[var(--dim)]">
        Esta partida no tiene un mapa para {zoneCount} zonas. Digan en la mesa qué lado es cada una.
      </p>
    );
  }
  if (!map) {
    return (
      <p role="status" className="text-[15px] leading-snug text-[var(--dim)]">
        {hasFailed ? "Este navegador no pudo dibujar el mapa. Las zonas son las del plano de los demás." : "Dibujando el mapa"}
      </p>
    );
  }
  return (
    <div className="map-planner" data-mode="zones">
      <BoardPlan
        map={map}
        seats={seats}
        focus="zones"
        dimensions={dimensions}
        pieceState={() => "normal"}
        isObjectiveShown={() => true}
        isLarge={false}
        frameTo={null}
        frameKey="zones"
        isBusy={isDrawing}
        onPickPiece={null}
      />
    </div>
  );
}
