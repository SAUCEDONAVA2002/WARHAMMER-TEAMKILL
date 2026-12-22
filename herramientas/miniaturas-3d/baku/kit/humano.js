import * as K from './base.js';
const { loft, bevel, limb, box, cyl, liso, mez, sup, elip, lamina, revolve } = K;
// Pierna vestida: L = {hip,knee,ankle,foot:[x,y],giro}, r = [muslo, rodilla, tobillo], c = ranuras
export function pierna(L, r, c = {}) {
  const { hip, knee, ankle, foot, giro = 0 } = L, b = c.bota || 'leather', t = c.tela || 'cloth2', p = c.pie || 1;
  liso(limb(knee, hip, r[1], r[0], t, [[-0.06,0.9],[0.12,1.12],[0.28,1.0],[0.5,1.12],[0.8,1.08],[1.05,0.95]], 12)); liso(limb(ankle, knee, r[2], r[1], t, [[0.1,1.0],[0.35,1.1],[0.45,1.2],[0.6,1.06],[0.8,1.14],[1.04,0.95]], 12));
  liso(limb(ankle, mez(ankle,knee,0.48), r[2]*1.06, r[2]*1.22, b, [[-0.2,1.0],[0.15,0.96],[0.5,1.04],[0.86,1.02],[0.9,1.14],[1,1.12]], 12));
  K.grupo(() => { bevel(loft([[0,sup(0.068*p,0.128*p,0,-0.01,12,3)],[0.028,sup(0.068*p,0.128*p,0,-0.01,12,3)]],'metal'),0.005); liso(loft([[0.028,sup(0.062*p,0.12*p,0,-0.01,12,3)],[0.07,sup(0.062*p,0.108*p,0,-0.003,12,2.6)],[0.11,sup(0.054*p,0.07*p,0,0.03,12)],[0.15,sup(0.05*p,0.056*p,0,0.038,12)]],b)); }, [foot[0],foot[1],0], [0,0,giro]);
}
export const rodillera = (k, r, mat = 'armor') => bevel(loft([[k[2]-0.055,sup(r*0.6,0.02,k[0],k[1]-r*0.98,8)],[k[2]+0.005,sup(r*0.92,0.036,k[0],k[1]-r*1.0,8)],[k[2]+0.065,sup(r*0.6,0.02,k[0],k[1]-r*0.8,8)]],mat),0.008);
// Falda o tunica con pliegues: anillos [z, rx, ry, cy], n pliegues, a amplitud
export function tela(anillos, mat, { n = 9, a = 0.06, m = 30, fase = 0, bajo = 0.012 } = {}) { const T = anillos.length-1;
  return liso(loft(anillos.map(([z, rx, ry, cy = 0], i) => { const q = 1 - i/T; return [z, [...Array(m).keys()].map(j => { const t = (j+0.5)/m*Math.PI*2, f = 1 + a*q*(Math.cos(n*t+fase)+0.4*Math.cos((n-2)*t+1)); return [rx*f*Math.cos(t), cy+ry*f*Math.sin(t)]; })]; }), mat)); }
// Faldon abierto por delante: ang = media apertura angular trasera
export const faldon = (z0, z1, r0, r1, ang, mat, { pl = 8, a = 0.02, W = 18, H = 7, cy = 0, g = 0.014 } = {}) => lamina((u, t) => { const f = u*ang, r = [r0[0]+(r1[0]-r0[0])*t, r0[1]+(r1[1]-r0[1])*t], w = 1 + a*t*Math.cos(f*pl)*4; return [Math.sin(f)*r[0]*w, cy+Math.cos(f)*r[1]*w, z0+(z1-z0)*t+(t>0.99?0.015*Math.cos(f*pl*1.3):0)]; }, W, H, mat, g);
export const capa = (z0, z1, w0, w1, y0, y1, mat, { a = 0.03, W = 16, H = 10 } = {}) => lamina((u, t) => [u*(w0+(w1-w0)*t), y0+(y1-y0)*t*t+0.07*(1-u*u)*(1-t*0.4)+a*Math.sin(u*9+0.4)*t, z0+(z1-z0)*t+0.015*Math.sin(u*8)*t], W, H, mat, 0.016);
export const hombrera = (at, r, giro, mat, borde = 'trim') => { const d = K.liso(revolve([[0.001,r*0.82],[r*0.5,r*0.74],[r*0.85,r*0.42],[r,-r*0.1]],16,mat,false,false)); K.solidify(d,r*0.12,-1); K.xf(d,at,[0,giro,0],[1,1.12,1]); if (borde) K.xf(revolve([[r*0.92,-r*0.24],[r*1.09,-r*0.22],[r*1.08,-r*0.02],[r*0.93,0]],16,borde,true),at,[0,giro,0],[1,1.12,1]); };
export const bolsas = (z, rx, ry, e = 1, lista = [-150,-120,-60,-30,30,150]) => { for (const a of lista) { const t = a*Math.PI/180; box(0.062*e,0.045*e,0.075*e,[Math.cos(t)*rx,Math.sin(t)*ry,z],'leather',[0,0,a+90],0.012); } };
