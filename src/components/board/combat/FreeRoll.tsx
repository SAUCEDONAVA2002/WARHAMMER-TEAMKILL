import { useEffect, useState } from "react";
import { ArrowLeft, Dices, Minus, Plus } from "lucide-react";
import { seededRollD6 } from "../../../lib/kt24Rules";
import type { DiceDieResult } from "../../../types/game";
import { HudButton, HudChip, IconButton } from "../../hud";
import {
  DICE_THEME_ORDER,
  DICE_THEMES,
  resolveCombatThemes,
  WarhammerDice3D,
  type DiceTheme,
} from "../../WarhammerDice3D";
import type { BoardState } from "../useBoardState";
import { createCombatSeed } from "./buildCombat";
import { NO_INITIATIVE } from "./CombatLive";
import { DiceRow } from "./DiceRow";

const DEFENSE_DICE = 3;
const DEFENSE_HIT = 3;
const REVEAL_FALLBACK_MS = 4200;

interface Roll {
  id: number;
  seed: string;
  attack: DiceDieResult[];
  defense: DiceDieResult[];
}

function toDice(prefix: string, values: number[], hit: number): DiceDieResult[] {
  return values.map((value, i) => ({
    id: `${prefix}-${i}`,
    value,
    isCrit: value === 6,
    isSuccess: value >= hit,
    cancelledBy: null,
  }));
}

function buildRoll(id: number, seed: string, count: number, hit: number, versus: boolean): Roll {
  const attack = toDice(`libre-atq-${id}`, seededRollD6(`${seed}:atk`, count), hit);
  const defense = versus
    ? toDice(`libre-def-${id}`, seededRollD6(`${seed}:def`, DEFENSE_DICE), DEFENSE_HIT)
    : [];
  for (const def of defense) {
    if (!def.isSuccess) continue;
    const open = attack.filter((a) => a.isSuccess && !a.cancelledBy);
    const target = def.isCrit
      ? (open.find((a) => a.isCrit) ?? open[0])
      : open.find((a) => !a.isCrit);
    if (target) target.cancelledBy = def.id;
  }
  return { id, seed, attack, defense };
}

function Stepper({
  label,
  shown,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  shown: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex items-center justify-between bg-[var(--surface)] p-1">
      <IconButton label={`Menos ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Minus aria-hidden="true" className="h-5 w-5" />
      </IconButton>
      <p className="font-sheet text-center leading-none">
        <span className="block text-2xl font-bold tabular-nums">{shown}</span>
        <span className="text-[13px] font-bold uppercase text-[var(--dim)]">{label}</span>
      </p>
      <IconButton label={`Más ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus aria-hidden="true" className="h-5 w-5" />
      </IconButton>
    </div>
  );
}

function ThemePicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: DiceTheme;
  onChange: (theme: DiceTheme) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="font-sheet w-[62px] shrink-0 text-base font-bold uppercase text-[var(--dim)]">{label}</span>
      <div role="group" aria-label={`Color de ${label.toLowerCase()}`} className="scroll-strip flex gap-1 overflow-x-auto">
        {DICE_THEME_ORDER.map((id) => DICE_THEMES[id]).map((theme) => (
          <button
            key={theme.id}
            type="button"
            aria-pressed={theme.id === value}
            aria-label={theme.label}
            onClick={() => onChange(theme.id)}
            className="hud-press flex h-11 w-11 shrink-0 items-center justify-center"
          >
            <span
              className={`h-8 w-8 transition-transform duration-200 ${
                theme.id === value ? "scale-110 shadow-[0_0_0_3px_var(--bg),0_0_0_5px_var(--text)]" : ""
              }`}
              style={{ backgroundColor: theme.swatchHex }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export function FreeRoll({ board, onClose }: { board: BoardState; onClose: () => void }) {
  const [count, setCount] = useState(4);
  const [hit, setHit] = useState(3);
  const [versus, setVersus] = useState(true);
  const [roll, setRoll] = useState<Roll | null>(null);
  const [revealedId, setRevealedId] = useState(0);
  const [themes, setThemes] = useState(() =>
    resolveCombatThemes({
      attackerSlot: board.viewPlayer?.teamSlot,
      attackerColor: board.viewPlayer?.colorHex,
      defenderSlot: board.rivals[0]?.teamSlot,
      defenderColor: board.rivals[0]?.colorHex,
    }),
  );

  useEffect(() => {
    if (!roll) return;
    const timer = window.setTimeout(() => setRevealedId(roll.id), REVEAL_FALLBACK_MS);
    return () => window.clearTimeout(timer);
  }, [roll]);

  const throwDice = () => setRoll((prev) => buildRoll((prev?.id ?? 0) + 1, createCombatSeed("libre"), count, hit, versus));
  const changeHit = (next: number) => {
    setHit(next);
    setRoll((prev) => (prev ? buildRoll(prev.id, prev.seed, prev.attack.length, next, prev.defense.length > 0) : prev));
  };
  const pickAttack = (theme: DiceTheme) =>
    setThemes(({ attackerTheme, defenderTheme }) => ({
      attackerTheme: theme,
      defenderTheme: theme === defenderTheme ? attackerTheme : defenderTheme,
    }));
  const pickDefense = (theme: DiceTheme) =>
    setThemes(({ attackerTheme, defenderTheme }) => ({
      attackerTheme: theme === attackerTheme ? defenderTheme : attackerTheme,
      defenderTheme: theme,
    }));
  const revealed = roll !== null && revealedId === roll.id;

  return (
    <div className="fx-next flex min-h-full flex-col gap-2.5">
      <header className="flex items-center gap-2">
        <IconButton label="Volver al combate" onClick={onClose}>
          <ArrowLeft aria-hidden="true" className="h-5 w-5" />
        </IconButton>
        <h2 className="min-w-0 flex-1 text-[26px] font-bold uppercase leading-none">Tirada libre</h2>
        <HudChip selected={versus} onClick={() => setVersus((on) => !on)} className="font-sheet text-base! uppercase">
          Con defensa
        </HudChip>
      </header>
      <p className="text-sm leading-snug text-[var(--dim)]">No afecta a la partida ni la ve el rival.</p>

      <div className="grid grid-cols-2 gap-2">
        <Stepper label="Dados" shown={String(count)} value={count} min={1} max={6} onChange={setCount} />
        <Stepper label="Éxito con" shown={`${hit}+`} value={hit} min={2} max={6} onChange={changeHit} />
      </div>
      <div>
        <ThemePicker label={versus ? "Ataque" : "Color"} value={themes.attackerTheme} onChange={pickAttack} />
        {versus ? <ThemePicker label="Defensa" value={themes.defenderTheme} onChange={pickDefense} /> : null}
      </div>

      <div className="hud-reticle relative h-[clamp(150px,30dvh,340px)] shrink-0 overflow-hidden border-y border-[var(--border-subtle)]">
        {roll ? (
          <WarhammerDice3D
            bare
            mode="combat"
            initiativePlayers={NO_INITIATIVE}
            dice={roll.attack}
            defenseDice={roll.defense}
            hasCriticalBanner={null}
            attackerDiceTheme={themes.attackerTheme}
            defenderDiceTheme={themes.defenderTheme}
            seed={roll.seed}
            rollKey={roll.id}
            onRollComplete={() => setRevealedId(roll.id)}
          />
        ) : (
          <p className="absolute inset-0 flex items-center justify-center text-[var(--dim)]">Lanza para ver los dados aquí.</p>
        )}
      </div>

      {roll ? (
        <div aria-live="polite">
          <DiceRow title="Ataque" dice={roll.attack} revealed={revealed} />
          {roll.defense.length > 0 ? (
            <DiceRow title="Defensa" dice={roll.defense} revealed={revealed} offset={roll.attack.length} />
          ) : null}
        </div>
      ) : null}

      <div className="combat-cta mt-auto">
        <HudButton tone="primary" size="lg" onClick={throwDice} icon={<Dices aria-hidden="true" className="h-7 w-7" />} className="w-full">
          {roll ? "Volver a lanzar" : `Lanzar ${count} ${count === 1 ? "dado" : "dados"}`}
        </HudButton>
      </div>
    </div>
  );
}
