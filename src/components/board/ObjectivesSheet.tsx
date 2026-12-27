import { useState } from "react";
import { backend } from "../../lib/backend";
import { GAME_MODES, gameModeLabel } from "../../lib/gameModes";
import type { RoomSnapshot } from "../../types/game";
import { BottomSheet, HudButton } from "../hud";

export function ObjectivesSheet({ open, onClose, snapshot, currentPlayerId, onSnapshotChange }: {
  open: boolean; onClose: () => void; snapshot: RoomSnapshot; currentPlayerId: string;
  onSnapshotChange: (s: RoomSnapshot) => void;
}) {
  const mode = snapshot.gameMode ?? "deathmatch";
  const objectives = snapshot.objectives ?? [];
  const mine = snapshot.operatives.filter((op) => op.playerId === currentPlayerId && op.damage < op.maxWounds);
  const [operativeId, setOperativeId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selected = mine.find((op) => op.id === operativeId) ?? mine[0];
  const blocked = mode === "toma-objetivo" && snapshot.room.round < 2;

  const capture = async (objective: number) => {
    if (!selected || busy) return;
    setBusy(true); setError(null);
    try {
      onSnapshotChange(await backend.logAction(snapshot.room.code, {
        playerId: currentPlayerId, operativeId: selected.id, kind: "system", apCost: 1,
        summary: `${selected.customName || selected.role} toma el objetivo ${objective} (1 PA).`,
        payload: { objectiveCapture: { objective, playerId: currentPlayerId, operativeId: selected.id, operativeName: selected.customName || selected.role } },
      }));
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo tomar el objetivo."); }
    finally { setBusy(false); }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={`Objetivos · ${gameModeLabel(mode)}`}>
      <p className="mb-3 text-sm text-[var(--dim)]">{GAME_MODES.find((m) => m.id === mode)?.rules}</p>
      {mode === "deathmatch" ? <p className="text-sm">Este modo no usa objetivos.</p> : (
        <>
          <label className="mb-3 block text-sm font-bold">Agente que toma el objetivo (1 PA)
            <select className="mt-1 w-full border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-base"
              value={selected?.id ?? ""} onChange={(e) => setOperativeId(e.target.value)}>
              {mine.map((op) => <option key={op.id} value={op.id}>{op.customName || op.role}</option>)}
            </select>
          </label>
          {blocked ? <p className="mb-3 text-sm text-[var(--amber)]">No se puede tomar objetivo en el primer punto de inflexión.</p> : null}
          <ul className="grid grid-cols-2 gap-2">
            {objectives.map((o) => {
              const owner = snapshot.players.find((p) => p.id === o.playerId);
              return (
                <li key={o.objective} className="border border-[var(--border)] bg-[var(--surface)] p-3">
                  <p className="font-sheet text-2xl font-bold">Objetivo {o.objective}</p>
                  <p className="mb-2 flex items-center gap-1.5 text-sm text-[var(--dim)]">
                    {owner ? <><span aria-hidden="true" className="inline-block h-3 w-3 shrink-0 rounded-full" style={{ background: owner.colorHex }} />{owner.displayName}{o.operativeName ? ` · ${o.operativeName}` : ""}</> : "Sin controlar"}
                  </p>
                  <HudButton className="w-full" disabled={busy || blocked || !selected || o.playerId === currentPlayerId} onClick={() => void capture(o.objective)}>
                    Tomar objetivo
                  </HudButton>
                </li>
              );
            })}
          </ul>
          {error ? <p role="alert" className="mt-3 text-sm text-[var(--danger-text)]">{error}</p> : null}
        </>
      )}
    </BottomSheet>
  );
}
