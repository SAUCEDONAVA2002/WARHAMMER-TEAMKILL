import { lookupWeaponRule } from "../../../data/glossary";
import { parseWeaponRules } from "../../../lib/kt24Rules";
import { TOKENS } from "../../../data/tokens";
import type { WeaponProfile } from "../../../types/game";

/** Reglas propias que la app ya resuelve con fichas. */
const isAutomatic = (rule: string): boolean => /^tóxica/i.test(rule) || TOKENS.some(({ gain }) => gain?.rule?.test(rule));

function heavyNotice(rules: string[]): string {
  const only = rules.map((rule) => rule.match(/^Pesada \(solo ([^)]+)\)/)?.[1]).find(Boolean);
  return only
    ? `Pesada: en esta activación solo puedes moverte con ${only}.`
    : "Pesada: no puedes moverte en la activación en que la usas.";
}

/** Lo que hay que comprobar en la mesa antes de atacar: la app no conoce distancias ni movimientos. */
export function weaponNotices(weapon: WeaponProfile): string[] {
  const rules = parseWeaponRules(weapon.rules);
  const manual = weapon.rules
    .filter((rule) => rule.endsWith("*") && !isAutomatic(rule))
    .map((rule) => {
      const known = lookupWeaponRule(rule);
      return known ? `${rule.replace("*", "")}: ${known.entry.shortSummary} Se aplica a mano.` : null;
    });
  return [
    rules.range ? `Alcance: el objetivo debe estar a ${rules.range}" o menos.` : null,
    rules.heavy ? heavyNotice(weapon.rules) : null,
    rules.limited > 0
      ? `Limitada: ${rules.limited} ${rules.limited === 1 ? "uso" : "usos"} en toda la batalla. Lleva la cuenta.`
      : null,
    rules.seek === "full" ? "Buscar: el objetivo no puede usar la cobertura para no ser elegido." : null,
    rules.seek === "light" ? "Buscar ligera: la cobertura ligera no evita que lo elijas." : null,
    rules.stun ? "Aturdidor: con algún crítico, el objetivo gana la ficha de Aturdido (1 LPA menos)." : null,
    ...manual,
  ].filter((notice): notice is string => notice !== null);
}
