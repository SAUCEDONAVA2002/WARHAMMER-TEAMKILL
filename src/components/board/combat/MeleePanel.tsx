import { useState, type ReactNode } from "react";
import { Shield, Swords } from "lucide-react";
import type { MeleeOrder } from "../../../lib/combatStages";
import {
  dieDamage,
  legalBlocks,
  nextActor,
  rivalOf,
  shockTarget,
  strikeDamage,
  unresolved,
  type CombatSide,
  type Fight,
} from "../../../lib/fight";
import type { DiceDieResult } from "../../../types/game";
import { HudButton, HudChip } from "../../hud";
import type { DicePick } from "./DiceRow";

const count = (amount: number, one: string, many: string): string[] =>
  amount > 0 ? [`${amount} ${amount === 1 ? one : many}`] : [];

function targetText(targets: DiceDieResult[]): string {
  const crits = targets.filter((die) => die.isCrit).length;
  return [...count(crits, "crítico", "críticos"), ...count(targets.length - crits, "normal", "normales")].join(" y ");
}

const damageOf = (fight: Fight, owner: CombatSide, targets: DiceDieResult[]): number =>
  targets.reduce((sum, die) => sum + dieDamage(fight, owner, die), 0);

/** Dado y bloqueo elegidos por quien tiene el turno. Vive aquí para que las filas y los botones los compartan. */
export function useMelee(fight: Fight | null, side: CombatSide | null) {
  const [dieId, setDieId] = useState<string | null>(null);
  const [blockIndex, setBlockIndex] = useState(0);
  if (!fight || !side) return null;

  const open = unresolved(fight, side);
  const die = open.find((own) => own.id === dieId) ?? open.find((own) => own.isCrit) ?? open[0];
  const blocks = die ? legalBlocks(fight, side, die) : [];
  const pick: DicePick = {
    verb: "Usar",
    selected: new Set(die ? [die.id] : []),
    canPick: (own) => open.includes(own),
    onToggle: (own) => {
      setDieId(own.id);
      setBlockIndex(0);
    },
  };
  return { fight, side, open, die, blocks, block: blocks[blockIndex] ?? blocks[0], chooseBlock: setBlockIndex, pick };
}

export type Melee = NonNullable<ReturnType<typeof useMelee>>;

interface MeleePanelProps {
  melee: Melee;
  busy: boolean;
  onOrder: (order: MeleeOrder) => Promise<boolean>;
  /** Botón de descartar, solo para quien atacó. */
  discard: ReactNode;
}

export function MeleePanel({ melee, busy, onOrder, discard }: MeleePanelProps) {
  const { fight, side, open, die, blocks, block, chooseBlock } = melee;
  const rival = rivalOf(side);
  const rivalOpen = unresolved(fight, rival);

  if (!die || !nextActor(fight)) {
    return (
      <HudButton tone="primary" size="lg" disabled={busy} onClick={() => void onOrder({ action: "auto" })} className="w-full">
        Ver el resultado
      </HudButton>
    );
  }

  const send = async (order: MeleeOrder) => {
    if (await onOrder(order)) chooseBlock(0);
  };
  const blockNote = !block
    ? fight.noBlocks
      ? "Zurra: en este combate no se puede bloquear."
      : rivalOpen.length > 0 && rivalOpen.every((own) => own.isCrit)
      ? "Un éxito normal no bloquea críticos."
      : "Brutal: contra esta arma solo se bloquea con críticos."
    : block.length === 0
      ? "Al rival no le quedan éxitos: bloquear solo gasta el dado."
      : blocks.length === 1
        ? `Bloquear anula ${targetText(block)} y evita ${damageOf(fight, rival, block)} de daño.`
        : null;

  return (
    <div className="fx-rise flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-sheet text-xl font-bold uppercase leading-tight">Te toca: ¿golpeas o bloqueas?</h3>
        <p className="font-sheet shrink-0 text-base font-bold tabular-nums text-[var(--accent-text)]">
          {open.length === 1 ? "Último dado" : `${open.length} dados`}
        </p>
      </div>
      {blockNote ? <p className="text-sm leading-snug text-[var(--dim)]">{blockNote}</p> : null}
      {blocks.length > 1 ? (
        <div role="group" aria-label="Qué bloqueas" className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm text-[var(--dim)]">Bloquear evita {damageOf(fight, rival, block)} de daño</span>
          {blocks.map((targets, index) => (
            <HudChip key={targets.map((own) => own.id).join()} selected={targets === block} onClick={() => chooseBlock(index)}>
              {targetText(targets)}
            </HudChip>
          ))}
        </div>
      ) : null}
      {shockTarget(fight, side, die) ? (
        <p className="text-sm leading-snug text-[var(--amber)]">Choque: al golpear, el rival pierde otro éxito.</p>
      ) : null}
      <div className="flex gap-2">
        <HudButton
          size="lg"
          disabled={busy || !block}
          onClick={() => void send({ action: "block", dieId: die.id, targetDieIds: (block ?? []).map((own) => own.id) })}
          icon={<Shield aria-hidden="true" className="h-6 w-6 shrink-0" />}
          className="flex-1 px-2!"
        >
          Bloquear
        </HudButton>
        <HudButton
          tone="primary"
          size="lg"
          disabled={busy}
          onClick={() => void send({ action: "strike", dieId: die.id })}
          icon={<Swords aria-hidden="true" className="h-6 w-6 shrink-0" />}
          className="flex-[1.6] px-2!"
        >
          Golpear, {strikeDamage(fight, side, die)} de daño
        </HudButton>
      </div>
      <div className="flex gap-2">
        {discard}
        <HudButton disabled={busy} onClick={() => void send({ action: "autoRest" })} className="flex-1">
          Que la app decida el resto
        </HudButton>
      </div>
    </div>
  );
}
