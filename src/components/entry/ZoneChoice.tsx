import { useMemo, useState } from "react";
import { assignZones } from "../../lib/deployment";
import type { PlayerRecord, RoomSnapshot } from "../../types/game";
import { HudButton } from "../hud";
import { Segments } from "../map/Segments";
import { dropZoneCount } from "./deploymentState";
import { ZonePlan } from "./ZonePlan";

interface ZoneChoiceProps {
  snapshot: RoomSnapshot;
  winner: PlayerRecord;
  isMine: boolean;
  busy: boolean;
  onConfirm: (zones: Record<string, number>) => void;
}

export function ZoneChoice({ snapshot, winner, isMine, busy, onConfirm }: ZoneChoiceProps) {
  const [zone, setZone] = useState<number | null>(null);
  const { players, room } = snapshot;
  const count = dropZoneCount(snapshot);
  const zones = useMemo(
    () => (zone === null ? null : assignZones(players, room.teamFormat, count, winner.id, zone)),
    [players, room.teamFormat, count, winner.id, zone],
  );
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[15px] leading-snug text-[var(--dim)]">
        {isMine ? "Eliges zona y despliegas primero." : `${winner.displayName} despliega primero.`} Luego se tira otra vez para ver
        quién empieza la ronda 1.
        {count > 2 ? " Los demás ocupan las otras zonas; el plano muestra cómo quedan." : ""}
      </p>
      <ZonePlan record={snapshot.map ?? null} players={players} zoneCount={count} zones={zones} />
      <Segments
        legend="Zona de despliegue"
        options={Array.from({ length: count }, (_, index) => ({ value: index, label: `Zona ${index + 1}` }))}
        value={zone}
        onChange={setZone}
      />
      <HudButton
        tone="primary"
        size="lg"
        className="w-full"
        disabled={busy || zones === null}
        onClick={() => {
          if (zones) onConfirm(zones);
        }}
      >
        {zone === null ? "Elige una zona" : `Desplegar en la zona ${zone + 1}`}
      </HudButton>
    </div>
  );
}
