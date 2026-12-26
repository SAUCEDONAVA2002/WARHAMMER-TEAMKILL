import type { AutoEffect, EffectOption } from "../lib/effectDraft";
import { DEFENCE_EFFECTS, OPENING_EFFECTS } from "./effects/defences";
import { POWER_EFFECTS, REROLL_BANS } from "./effects/powers";
import { SHEET_EFFECTS } from "./effects/sheets";
import { WEAPON_EFFECTS } from "./effects/weapons";
import { FACTION_LOADOUTS } from "./loadouts";

/** Reglas que la app aplica sola en un ataque. Solo están las cotejadas con su ficha oficial. */
export const AUTO_EFFECTS: readonly AutoEffect[] = [
  ...OPENING_EFFECTS,
  ...WEAPON_EFFECTS,
  ...SHEET_EFFECTS,
  ...DEFENCE_EFFECTS,
  ...REROLL_BANS,
  ...POWER_EFFECTS,
];

const DOCTRINES: readonly EffectOption[] = [
  { id: "devastator", label: 'Devastadora: disparar a más de 6"' },
  { id: "tactical", label: 'Táctica: disparar a 6" o menos' },
  { id: "assault", label: "Asalto: combatir o replicar" },
];

/** Lo que hay que elegir al usar cada ardid. */
export const PLOY_OPTIONS: Readonly<Record<string, readonly EffectOption[]>> = {
  "angels-of-death-strat-1": DOCTRINES,
  "angels-of-death-fire-5": DOCTRINES,
  "angels-of-death-strat-4": (FACTION_LOADOUTS["angels-of-death"]?.choices?.find(({ id }) => id === "secondary")?.options ?? []).map(
    ({ id, name }) => ({ id, label: name }),
  ),
  "dw-strat-tacticas-mision": [
    { id: "conceal", label: "Oculto" },
    { id: "engage", label: "En guardia" },
  ],
  "inquisitorial-agents-fire-5": [
    { id: "firefight", label: "Cancela uno de tiroteo" },
    { id: "strategy", label: "Cancela uno de estrategia" },
  ],
  "nemesis-claw-fire-5": [
    { id: "held", label: "El D6 supera su LPA" },
    { id: "failed", label: "No lo supera" },
  ],
};

/** Ardides que solo tienen sentido si antes se usó otro en el mismo punto de inflexión. */
export const PLOY_NEEDS: Readonly<Record<string, string>> = { "angels-of-death-fire-5": "angels-of-death-strat-1" };
