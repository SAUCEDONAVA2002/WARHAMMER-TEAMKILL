// Reglas oficiales Kill Team (edición actual), cotejadas con Lite Rules,
// Core Rules Update Log y Universal Equipment de Warhammer Community.
// Módulo puro y aditivo: no cambia UI ni salas existentes.
export type DieResult = 'critical' | 'normal' | 'fail';
export const classify = (roll: number, hit: number, lethal?: number): DieResult =>
  roll === 1 ? 'fail' : roll === 6 || (lethal !== undefined && roll >= lethal) ? 'critical' : roll >= hit ? 'normal' : 'fail';

/** Disparo: crítico defensa bloquea 1 normal o 1 crítico (NO 2);
 *  2 normales bloquean 1 crítico. Devuelve éxitos de ataque sin bloquear. */
export function resolveShootingBlocks(atk: DieResult[], def: DieResult[]) {
  let aCrit = atk.filter(d => d === 'critical').length;
  let aNorm = atk.filter(d => d === 'normal').length;
  let dCrit = def.filter(d => d === 'critical').length;
  let dNorm = def.filter(d => d === 'normal').length;
  while (dCrit > 0 && (aCrit > 0 || aNorm > 0)) { if (aCrit > 0) aCrit--; else aNorm--; dCrit--; }
  while (dNorm >= 2 && aCrit > 0) { aCrit--; dNorm -= 2; }
  while (dNorm > 0 && aNorm > 0) { aNorm--; dNorm--; }
  return { unblockedCritical: aCrit, unblockedNormal: aNorm };
}
/** Melee: atacante resuelve primero alternando; 2 normales NO bloquean crítico. */
export function resolveMeleeBlocks(atk: DieResult[], def: DieResult[]) {
  let aCrit = atk.filter(d => d === 'critical').length;
  let aNorm = atk.filter(d => d === 'normal').length;
  let dCrit = def.filter(d => d === 'critical').length;
  let dNorm = def.filter(d => d === 'normal').length;
  while (dCrit > 0 && (aCrit > 0 || aNorm > 0)) { if (aCrit > 0) aCrit--; else aNorm--; dCrit--; }
  while (dNorm > 0 && aNorm > 0) { aNorm--; dNorm--; }
  return { unblockedCritical: aCrit, unblockedNormal: aNorm };
}
/** Cobertura: terreno a <=1" del objetivo y tirador a >2" => retener 1 normal.
 *  Oculto + cobertura = no es objetivo válido. Oscurecido: Pesado interpuesto
 *  a >1" de ambos => descartar 1 éxito y críticos cuentan como normales.
 *  Misma pieza no da ambas: el defensor elige. */
export const coverSave = (terrainWithin1: boolean, shooterDist: number) => terrainWithin1 && shooterDist > 2;
export const validTarget = (order: 'engage' | 'conceal', inCover: boolean) => !(order === 'conceal' && inCover);
export function applyObscured(atk: DieResult[]): DieResult[] {
  const downgraded = atk.map(d => d === 'critical' ? 'normal' as DieResult : d);
  const i = downgraded.indexOf('normal');
  if (i >= 0) downgraded.splice(i, 1);
  return downgraded;
}
/** Destrabar (Fall Back): 2AP, solo con enemigo en rango de control,
 *  no terminar en rango de control, no con Reposition/Charge en la activación. */
export const FALL_BACK_AP = 2;
export const canFallBack = (enemyInControl: boolean, moved: 'none'|'reposition'|'charge') =>
  enemyInControl && moved === 'none';
/** En guardia: solo Close Quarters (o regla de equipo), 1AP, orden Enfrentar,
 *  fuera de rango de control enemigo; interrumpir impide contraactuar ese turno. */
export const canGuard = (closeQuartersOrTeamRule: boolean, order: string, enemyInControl: boolean) =>
  closeQuartersOrTeamRule && order === 'engage' && !enemyInControl;
/** Contraactuar: todos los propios agotados, rival con listos, Enfrentar,
 *  1 acción de 1AP gratis (excepto Guard), máx 1 vez, mover <=2". */
export const canCounteract = (allOwnExpended: boolean, enemyHasReady: boolean, order: string, already: boolean) =>
  allOwnExpended && enemyHasReady && order === 'engage' && !already;
/** Granadas equipo universal: explosivas 2 usos totales frag/krak; utilidad 2. */
export const GRENADE_USES = 2;
export const fragProfile = { atk: 4, hit: 4, dmg: '2/4', range: 6, rules: ['Blast 2"', 'Saturate'] };
export const krakProfile = { atk: 4, hit: 4, dmg: '4/5', range: 6, rules: ['Piercing 1', 'Saturate'] };
/** Acciones/ardides de 1 uso: al usarse se apagan (no reutilizables). */
export class OnceUse {
  private used = new Set<string>();
  use(id: string) { if (this.used.has(id)) return false; this.used.add(id); return true; }
  isOff(id: string) { return this.used.has(id); }
  resetRound() { this.used.clear(); }
}
/** Muerte manual +1PV: house rule de Emil, no oficial general (Kill Op va por grados). */
export const MANUAL_KILL_VP_HOUSE_RULE = 1;
