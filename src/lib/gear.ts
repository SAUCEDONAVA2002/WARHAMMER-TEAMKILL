import { GEAR_CHANGES } from "../data/gear";
import type { OperativeTemplate, WeaponProfile } from "../types/game";

/** La ficha con lo que cambia el equipo de su comando. `used`, lo ya gastado en este punto de inflexión. */
export function withGear(
  template: OperativeTemplate,
  equipment: readonly string[],
  used: ReadonlySet<string>,
): OperativeTemplate {
  return equipment.reduce((sheet, id) => {
    const change = GEAR_CHANGES[id];
    if (!change || change.except?.includes(template.id)) return sheet;
    const { weapon, shared, ownGains, save = 0, mov = 0 } = change;
    const given = weapon && { ...weapon, id: `gear-${id}`, ...(shared ? { sharedGear: id } : {}) };
    return {
      ...sheet,
      save: sheet.save - save,
      mov: sheet.mov + mov,
      weapons: given && !(shared && used.has(id)) ? addWeapon(sheet.weapons, given, ownGains) : sheet.weapons,
    };
  }, template);
}

function addWeapon(weapons: WeaponProfile[], given: WeaponProfile, ownGains: readonly string[] = []): WeaponProfile[] {
  if (!weapons.some(({ name }) => name === given.name)) return [...weapons, given];
  return weapons.map((weapon) =>
    weapon.name === given.name
      ? { ...weapon, rules: [...weapon.rules, ...ownGains.filter((rule) => !weapon.rules.includes(rule))] }
      : weapon,
  );
}
