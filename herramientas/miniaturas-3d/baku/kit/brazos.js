import * as K from './base.js';
const { limb, bevel, box, ico, revolve, xf, solidify, mez, mas } = K;
const R = Math.PI/180;
// direccion del cañon (-Y local) y del filo (+Z local) para una rotacion XYZ
const dirY = (rx, rz) => [Math.sin(rz*R)*Math.cos(rx*R), -Math.cos(rz*R)*Math.cos(rx*R), -Math.sin(rx*R)];
const dirZ = (rx, ry) => { const y0 = -Math.sin(rx*R), z0 = Math.cos(rx*R); return [Math.sin(ry*R)*z0, y0, Math.cos(ry*R)*z0]; };
export function mano(at, rot, m, mat, abierta = false) {
  K.grupo(() => {
    if (!abierta) { box(m, m*1.05, m*0.95, [0,0,0], mat, [0,0,0], m*0.28, 1); for (let i = 0; i < 4; i++) box(m*0.8, m*0.24, m*0.2, [-m*0.04,-m*0.54,m*(0.33-i*0.22)], mat, [0,0,0], m*0.07, 1); }
    else { box(m*0.95, m*1.0, m*0.42, [0,0,0], mat, [0,0,0], m*0.16, 2); [-0.36,-0.12,0.12,0.36].forEach((x, i) => { const a = [x*m,-m*0.5,0], b = [x*m*1.25,-m*(0.95+(i%3?0.1:0)),m*0.16], c = [x*m*1.3,-m*(1.15+(i%3?0.12:0)),m*0.42]; K.liso(K.capsula(a,b,m*0.14,m*0.12,mat,6)); K.liso(K.capsula(b,c,m*0.12,m*0.09,mat,6)); }); K.liso(K.capsula([m*0.45,-m*0.1,0],[m*0.8,-m*0.4,m*0.3],m*0.15,m*0.1,mat,6)); }
  }, at, rot);
}
// estilos de brazo: dibuja hombro-codo-muñeca
const ESTILOS = {
  placa(sh, el, wr, c) { const r = c.r; limb(sh, el, r[0], r[1], 'metal', undefined, 10); limb(mez(sh,el,0.35), mez(sh,el,0.86), r[0]*1.2, r[1]*1.24, c.a, [[0,0.85],[0.06,0.97],[0.4,1.06],[0.94,0.98],[1,0.86]], 10); K.liso(ico(r[1]*1.12, el, c.t, 1));
    limb(mez(el,wr,0.08), mez(el,wr,0.86), r[1]*1.24, r[2]*1.12, c.a, [[0,0.82],[0.06,0.95],[0.4,1.14],[1,1]], 10); limb(mez(el,wr,0.78), mez(el,wr,0.9), r[2]*1.32, r[2]*1.3, c.t, [[0,0.92],[0.2,1],[0.8,1],[1,0.92]], 10); },
  tela(sh, el, wr, c) { const r = c.r; K.liso(limb(sh, el, r[0], r[1], c.a, [[-0.1,0.7],[0.1,1.12],[0.35,1.0],[0.5,1.1],[0.72,0.98],[0.88,1.12],[1.03,0.95]], 10)); K.liso(K.elip(el, [r[1]*1.02,r[1]*1.02,r[1]*1.02], c.a)); K.liso(limb(el, mez(el,wr,0.7), r[1], r[2]*1.1, c.a, [[0,0.95],[0.2,1.14],[0.45,1.0],[0.7,1.16],[1,1.05]], 10)); limb(mez(el,wr,0.62), mez(el,wr,0.95), r[2]*1.2, r[2]*1.32, c.g || 'leather', [[0,0.95],[0.12,1.1],[0.3,0.95],[1,1.05]], 10); if (c.codera) bevel(limb(mez(sh,el,0.8), mez(el,wr,0.2), r[1]*1.05, r[1]*1.05, c.codera, [[0,0.7],[0.5,1.25],[1,0.7]], 8), 0.01); },
  manga(sh, el, wr, c) { const r = c.r; K.liso(limb(sh, el, r[0], r[1]*1.1, c.a, [[-0.1,0.7],[0.1,1.1],[0.5,1.12],[1.05,1.05]], 12)); K.liso(K.elip(el, [r[1]*1.12,r[1]*1.12,r[1]*1.12], c.a)); K.liso(limb(el, mez(el,wr,0.86), r[1], r[2]*2.0, c.a, [[0,1.05],[0.4,1.0],[0.75,1.02],[1,1.05]], 12)); limb(mez(el,wr,0.80), mez(el,wr,0.875), r[2]*1.9, r[2]*2.12, c.t, undefined, 12); K.liso(limb(mez(el,wr,0.6), wr, r[2]*0.8, r[2]*0.8, c.piel || 'skin', undefined, 8)); },
  musculo(sh, el, wr, c) { const r = c.r; K.organico(c.a, () => { K.capsula(sh, el, r[0], r[1]*0.9, 'skin'); K.elip(mas(mez(sh,el,0.45), [0,-r[0]*0.25,0]), [r[0]*1.12,r[0]*1.12,r[0]*1.3], 'skin'); K.elip(sh, [r[0]*1.35,r[0]*1.35,r[0]*1.25], 'skin'); K.capsula(el, wr, r[1]*0.95, r[2]*0.85, 'skin'); const m = mez(el,wr,0.32); K.elip(m, [r[1]*1.12,r[1]*1.12,r[1]*1.12], 'skin'); }, { voxel: r[2]*0.36, tris: c.tris || 620, suave: 3 }); if (c.b) (x => x)(limb(mez(el,wr,0.55), mez(el,wr,0.93), r[2]*1.15, r[2]*1.1, c.b, [[0,1],[0.2,1.08],[0.5,0.98],[0.8,1.08],[1,1]], 10), 0); },
  fino(sh, el, wr, c) { const r = c.r; K.liso(limb(sh, el, r[0], r[1], c.s || 'metal', undefined, 8)); K.liso(limb(mez(sh,el,0.1), mez(sh,el,0.92), r[0]*1.1, r[1]*1.05, c.a, [[0,0.7],[0.3,1.2],[0.8,1.0],[1,0.8]], 10)); K.liso(ico(r[1]*1.08, el, c.t, 2)); K.liso(limb(mez(el,wr,0.04), mez(el,wr,0.9), r[1]*1.1, r[2], c.a, [[0,0.8],[0.3,1.32],[0.8,1.05],[1,1.25]], 10)); if (c.puas) { const q = mez(el,wr,0.15), n = [Math.sign(sh[0])*0.05, 0.05, 0.02]; K.cono(q, mas(q, n.map(v => v*2.2)), r[1]*0.5, c.t, 5); } },
  metal(sh, el, wr, c) { const r = c.r; limb(sh, el, r[0]*0.7, r[1]*0.7, 'metal', undefined, 8); bevel(limb(mez(sh,el,0.12), mez(sh,el,0.62), r[0], r[0]*0.86, c.a, [[0,0.8],[0.3,1.1],[1,0.9]], 8), 0.008); K.liso(ico(r[1]*0.98, el, c.t, 2)); bevel(limb(mez(el,wr,0.14), mez(el,wr,0.84), r[1]*1.02, r[2]*0.95, c.a, [[0,0.75],[0.25,1.18],[1,0.9]], 8), 0.008); for (const s of [1,-1]) limb(mas(mez(el,wr,0.05),[0,0,s*r[1]*0.7]), mas(mez(el,wr,0.9),[0,0,s*r[2]*0.7]), r[2]*0.3, r[2]*0.3, 'metal', undefined, 6); },
};
// c: {S:[x,y,z] hombro izquierdo, k escala de alcance, l1, l2, r, estilo, m tamaño de mano, h ranura de mano, e escala de arma}
export function brazos(c, poses = ['rifle','apunta','dos','alto','guardia','frente','baston','escudo','abajo','abierta','guardia_i','frente_i']) {
  const [sx, sy, sz] = c.S, k = c.k, e = c.arma, l1 = c.l1, l2 = c.l2, m = c.m, D = [-sx, sy, sz], I = [sx, sy, sz], dib = ESTILOS[c.estilo];
  const medio = c.medio || 0; // adelanta el arma para barrigas grandes
  const brazo = (nombre, sh, obj, polo, rot, arma, abierta) => { const { codo, mano: w } = K.codo(sh, obj, l1, l2, polo); K.pieza(nombre, () => { const f = mez(codo, w, 1 - m*0.35/l2); dib(sh, codo, f, c); mano(w, rot, m, c.h, abierta); }); return w; };
  const A = { // [mano derecha, rotacion del arma]
    rifle: [[-0.17*k-medio*0.4, sy-0.27*k-medio, sz-0.27*k], [10,0,62]], apunta: [[-0.13*k, sy-0.30*k-medio*0.5, sz+0.05*k], [-2,0,70]], dos: [[-0.17*k-medio*0.5, sy-0.31*k-medio, sz-0.34*k], [6,54,0]] };
  if (poses.includes('rifle')) for (const p of ['rifle','apunta']) { const [g, rot] = A[p], d = dirY(rot[0], rot[2]); const w = brazo('brazo_d_'+p, D, g, p === 'rifle' ? [-1,0.5,-0.7] : [-1,0,-0.5], rot); const q = w.map((v, i) => v + d[i]*0.29*e + (i === 2 ? -0.05*e : 0)); brazo('brazo_i_'+p, I, q, [0.8,-0.1,-1], rot); K.ancla('mano_d.'+p, w, rot); }
  if (poses.includes('dos')) { const [g, rot] = A.dos, d = dirZ(rot[0], rot[1]); const w = brazo('brazo_d_dos', D, g, [-1,0.5,-0.6], rot); brazo('brazo_i_dos', I, w.map((v, i) => v + d[i]*0.27*e), [0.9,0,-0.9], rot); K.ancla('mano_d.dos', w, rot); }
  const uno = (n, lado, v, polo, rot, ab, rotA) => { if (!poses.includes(n)) return; const sh = lado < 0 ? D : I; const w = brazo(`brazo_${lado<0?'d':'i'}_${n.replace('_i','')}`, sh, [sh[0]+v[0]*k*lado, sh[1]+v[1]*k, sh[2]+v[2]*k], [polo[0]*lado, polo[1], polo[2]], rot, null, ab); K.ancla(`mano_${lado<0?'d':'i'}.${n.replace('_i','')}`, w, rotA || rot); };
  uno('alto', -1, [0.20,-0.22,0.10], [1,0.3,-0.8], [18,-22,0]);
  uno('guardia', -1, [0.20,-0.26,-0.34], [1,0.6,0], [35,-108,0]);
  uno('frente', -1, [0.06,-0.52,-0.03], [1,0.2,-0.8], [0,0,-22]);
  uno('baston', -1, [0.22,-0.26,-0.12], [1,0.4,-0.6], [0,-3,0]);
  uno('escudo', 1, [0.05,-0.34,-0.28], [1,0.4,-0.6], [0,0,16]);
  uno('abajo', 1, [0.17,-0.12,-0.50], [0.6,1,0], [0,0,10]);
  uno('abierta', 1, [0.20,-0.38,0.04], [1,0.2,-0.8], [-12,0,24], true, [0,0,0]);
  uno('guardia_i', 1, [0.20,-0.26,-0.34], [1,0.6,0], [35,108,0]);
  uno('frente_i', 1, [0.06,-0.50,-0.05], [1,0.2,-0.8], [0,0,22]);
}
