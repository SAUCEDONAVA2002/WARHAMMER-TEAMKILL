import { lazy, useMemo, useState } from "react";
import { Dices } from "lucide-react";
import { seededRollD6 } from "../../lib/kt24Rules";
import type { CombatRollState, DiceDieResult } from "../../types/game";
import { BottomSheet, HudButton, HudChip } from "../hud";
import type { InitiativeDiceEntry } from "../WarhammerDice3D";
import { TEAM_COLORS } from "./entryData";
import { LoadBoundary, LoadFailure } from "./LoadBoundary";
import { TeamDie } from "./pieces";

const WarhammerDice3D = lazy(() =>
  import("../WarhammerDice3D").then((m) => ({ default: m.WarhammerDice3D })),
);

type PreviewMode = "combat" | "initiative";

const HOT_THRESHOLD = 3;

function buildCombatDemo(seed: string): {
  attackDice: DiceDieResult[];
  defenseDice: DiceDieResult[];
  hotRoll: CombatRollState["hotRoll"];
} {
  const attack = seededRollD6(`${seed}:atk`, 4);
  // La prueba existe para enseñar la calavera: siempre sale al menos un 6.
  if (!attack.includes(6)) attack[0] = 6;

  const attackDice = attack.map<DiceDieResult>((value, index) => ({
    id: `preview-atk-${index}`,
    value,
    isSuccess: value >= 3,
    isCrit: value >= 5,
    cancelledBy: null,
  }));
  const defenseDice = seededRollD6(`${seed}:def`, 3).map<DiceDieResult>((value, index) => ({
    id: `preview-def-${index}`,
    value,
    isSuccess: value >= 3,
    isCrit: value === 6,
    cancelledBy: null,
  }));

  for (const save of defenseDice.filter((die) => die.isSuccess)) {
    const open = attackDice.filter((die) => die.isSuccess && !die.cancelledBy);
    const target = save.isCrit
      ? (open.find((die) => die.isCrit) ?? open[0])
      : open.find((die) => !die.isCrit);
    if (target) target.cancelledBy = save.id;
  }

  const dieValue = seededRollD6(`${seed}:hot`, 1)[0] ?? 4;
  const triggered = dieValue < HOT_THRESHOLD;
  return {
    attackDice,
    defenseDice,
    hotRoll: { triggered, dieValue, selfDamage: triggered ? 2 * dieValue : 0, threshold: HOT_THRESHOLD },
  };
}

function buildInitiativeDemo(seed: string): InitiativeDiceEntry[] {
  return seededRollD6(seed, 2).map((roll, index) => ({
    id: `demo-${index + 1}`,
    displayName: `Jugador ${index + 1}`,
    colorHex: TEAM_COLORS[index]?.hex ?? TEAM_COLORS[0].hex,
    roll,
  }));
}

export function DicePreview({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mode, setMode] = useState<PreviewMode>("combat");
  const [throwCount, setThrowCount] = useState(1);
  const combat = useMemo(() => buildCombatDemo(`lobby-preview-${throwCount}`), [throwCount]);
  const initiative = useMemo(() => buildInitiativeDemo(`lobby-init-${throwCount}`), [throwCount]);

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Probar los dados"
      footer={
        <HudButton
          tone="primary"
          size="lg"
          className="w-full"
          icon={<Dices aria-hidden="true" className="h-6 w-6" />}
          onClick={() => setThrowCount((n) => n + 1)}
        >
          Lanzar otra vez
        </HudButton>
      }
    >
      <div className="mb-3 flex gap-2">
        <HudChip selected={mode === "combat"} onClick={() => setMode("combat")}>Combate</HudChip>
        <HudChip selected={mode === "initiative"} onClick={() => setMode("initiative")}>Iniciativa</HudChip>
      </div>
      <LoadBoundary
        label="Cargando los dados"
        failure={<LoadFailure title="Los dados no se pudieron abrir" />}
        loading={
          <div role="status" className="flex h-[300px] items-center justify-center">
            <TeamDie colorHex={TEAM_COLORS[0].hex} size={96} motion="shake" />
            <span className="sr-only">Cargando los dados</span>
          </div>
        }
      >
        {mode === "combat" ? (
          <WarhammerDice3D
            mode="combat"
            dice={combat.attackDice}
            defenseDice={combat.defenseDice}
            hotRoll={combat.hotRoll}
            label="Plasma sobrecargado"
            seed={`preview-${throwCount}`}
            rollKey={throwCount}
          />
        ) : (
          <WarhammerDice3D
            mode="initiative"
            initiativePlayers={initiative}
            label="Tirada de iniciativa"
            seed={`preview-init-${throwCount}`}
            rollKey={throwCount}
          />
        )}
      </LoadBoundary>
      <p className="mt-3 text-sm text-[var(--dim)]">Tirada de muestra: no cuenta para ninguna partida.</p>
    </BottomSheet>
  );
}
