import { describe, it, expect } from 'vitest';
import { resolveShootingBlocks, resolveMeleeBlocks, applyObscured, OnceUse } from './officialRules';
describe('officialRules', () => {
  it('defensa crítica bloquea solo 1', () =>
    expect(resolveShootingBlocks(['normal','normal'], ['critical'])).toEqual({unblockedCritical:0,unblockedNormal:1}));
  it('2 normales bloquean 1 crítico en disparo, no en melee', () => {
    expect(resolveShootingBlocks(['critical'], ['normal','normal']).unblockedCritical).toBe(0);
    expect(resolveMeleeBlocks(['critical'], ['normal','normal']).unblockedCritical).toBe(1);
  });
  it('oscurecido degrada y descarta 1', () =>
    expect(applyObscured(['critical','normal'])).toEqual(['normal']));
  it('1 uso se apaga', () => { const o = new OnceUse(); expect(o.use('x')).toBe(true); expect(o.use('x')).toBe(false); });
});
