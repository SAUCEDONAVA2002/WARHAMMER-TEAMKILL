import bpy from 'bpy';
import { Vector, Matrix, Euler } from 'mathutils';
import * as L from './lib.js';
export const { mesh, oct, loft, bevel, subsurf, solidify, xf, limb, revolve, box, cyl, ico } = L;
const D = bpy.data, C = bpy.context;
export const RANURAS = ['armor','armor2','trim','metal','cloth','cloth2','leather','skin','hair','bone','glow'];
export function inicio() {
  for (const o of Array.from(D.objects)) D.objects.remove(o, {do_unlink: true});
  for (const m of Array.from(D.meshes)) D.meshes.remove(m);
  for (const n of RANURAS) if (!D.materials.get(n)) D.materials.new(n);
}
export const objs = () => new Set(Array.from(D.objects).map(o => o.name));
export const desde = antes => Array.from(D.objects).filter(o => !antes.has(o.name));
let serie = 0;
// Cada pieza acaba como objetos "nombre~n"; el empaquetador los une en una sola malla.
export function pieza(nombre, fn) { const a = objs(); fn(); for (const o of desde(a)) if (o.type === 'MESH') o.name = `${nombre}~${serie++}${o.name.startsWith('liso') ? 's' : ''}`; }
export function ancla(nombre, loc, rot = [0,0,0]) {
  const e = D.objects.new('@' + nombre, null); C.scene.collection.objects.link(e); e.location = loc; e.rotation_euler = rot.map(d => d*Math.PI/180); return e;
}
export const liso = o => { o.name = 'liso' + serie++; return o; };
export const mez = (a, b, t) => a.map((v, i) => v + (b[i]-v)*t);
export const mas = (a, b) => a.map((v, i) => v + b[i]);
export const esp = (p, s) => [p[0]*s, p[1], p[2]];
// Aplica una transformacion rigida (loc, rot en grados, escala) a todo lo creado por fn.
export function grupo(fn, loc = [0,0,0], rot = [0,0,0], esc = 1) {
  const a = objs(); fn();
  const e = Array.isArray(esc) ? esc : [esc,esc,esc];
  const M = Matrix.LocRotScale(Vector(loc), Euler(rot.map(d => d*Math.PI/180)), Vector(e));
  for (const o of desde(a)) o.matrix_basis = M.matmul(o.matrix_basis);
}
// superelipse: seccion suave para torsos y ropa
export const sup = (rx, ry, cx = 0, cy = 0, n = 16, p = 2.5) => [...Array(n).keys()].map(i => { const a = (i+0.5)/n*Math.PI*2, c = Math.cos(a), s = Math.sin(a);
  return [cx + rx*Math.sign(c)*Math.abs(c)**(2/p), cy + ry*Math.sign(s)*Math.abs(s)**(2/p)]; });
export function capsula(p0, p1, r0, r1, mat, lados = 10) {
  const d = Math.hypot(...p1.map((v, i) => v-p0[i])) || 1e-4, u = p1.map((v, i) => (v-p0[i])/d);
  const a = p0.map((v, i) => v - u[i]*r0), b = p1.map((v, i) => v + u[i]*r1), T = d + r0 + r1;
  const prof = [[0,0.02,r0]]; for (const g of [35,65]) { const c = 1-Math.cos(g*Math.PI/180), s = Math.sin(g*Math.PI/180); prof.push([r0*c/T, s, r0]); }
  prof.push([r0/T,1,r0],[(r0+d)/T,1,r1]); for (const g of [65,35]) { const c = 1-Math.cos(g*Math.PI/180), s = Math.sin(g*Math.PI/180); prof.push([1-r1*c/T, s, r1]); } prof.push([1,0.02,r1]);
  return limb(a, b, 1, 1, mat, prof.map(([t, s, r]) => [t, s*r]), lados);
}
export const elip = (at, r, mat, rot = [0,0,0], sub = 2) => { const o = ico(1, [0,0,0], mat, sub, 0, r); return xf(o, at, rot); };
// Funde volumenes solapados en una malla organica continua y la reduce a unos `tris` triangulos.
export function organico(mat, fn, { voxel = 0.022, tris = 1800, suave = 4 } = {}) {
  const a = objs(); fn();
  const v = [], f = [];
  for (const o of desde(a)) { const b = v.length, me = o.data, M = o.matrix_basis;
    for (const q of me.vertices) v.push(M.matmul(q.co).toArray()); for (const p of me.polygons) f.push(Array.from(p.vertices).map(i => b+i)); }
  for (const o of desde(a)) D.objects.remove(o, {do_unlink: true});
  const o = liso(mesh(v, f, mat));
  const r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = true;
  if (suave) { const s = o.modifiers.new('s', 'SMOOTH'); s.factor = 0.5; s.iterations = suave; }
  C.view_layer.update();
  const n = o.evaluated_get(C.evaluated_depsgraph_get()).data.polygons.length*2;
  if (n > tris) { const d = o.modifiers.new('d', 'DECIMATE'); d.ratio = tris/n; C.view_layer.update(); }
  const fijo = D.meshes.new_from_object(o.evaluated_get(C.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = fijo; return o;
}
// codo por cinematica inversa de dos huesos; polo indica hacia donde se dobla
export function codo(h, m, l1, l2, polo) {
  const H = Vector(h), W = Vector(m).sub(H); let d = W.length; const u = W.normalized(); d = Math.min(d, (l1+l2)*0.995);
  const a = (l1*l1 - l2*l2 + d*d)/(2*d), k = Math.sqrt(Math.max(0, l1*l1 - a*a)); const p = Vector(polo); const q = p.sub(u.mul(p.dot(u))).normalized();
  return { codo: H.add(u.mul(a)).add(q.mul(k)).toArray(), mano: H.add(u.mul(d)).toArray() };
}
export function prisma(pts, w, mat, b = 0.012, seg = 1) { const k = pts.length, v = [...pts.map(([y,z]) => [-w/2,y,z]), ...pts.map(([y,z]) => [w/2,y,z])];
  let ar = 0; for (let i = 0; i < k; i++) { const [y1,z1] = pts[i], [y2,z2] = pts[(i+1)%k]; ar += y1*z2 - y2*z1; }
  let f = [[...Array(k).keys()], [...Array(k).keys()].map(i => k+i).reverse()]; for (let i = 0; i < k; i++) f.push([i,i+k,(i+1)%k+k,(i+1)%k]); if (ar > 0) f = f.map(x => [...x].reverse());
  const o = mesh(v, f, mat); if (b) bevel(o, b, seg); return o; }
// lamina con grosor: fn(u,t) -> [x,y,z], u en [-1,1], t en [0,1]
export function lamina(fn, W, H, mat, g = 0.014) { const v = [], f = []; for (let i = 0; i <= H; i++) for (let j = 0; j <= W; j++) v.push(fn(j/W*2-1, i/H));
  for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) { const a = i*(W+1)+j; f.push([a,a+1,a+W+2,a+W+1]); } return liso(solidify(mesh(v, f, mat), g)); }
export const cono = (p0, p1, r, mat, lados = 8) => limb(p0, p1, r, r*0.04, mat, [[0,1],[1,1]], lados);
// tubo que sigue una lista de puntos (cables, cuernos, tentaculos)
export function tubo(pts, r0, r1, mat, lados = 8, suave = 3) {
  const P = pts.map(p => Vector(p)), out = []; const cr = (a,b,c,d,t) => [0,1,2].map(i => 0.5*((2*b[i]) + (-a[i]+c[i])*t + (2*a[i]-5*b[i]+4*c[i]-d[i])*t*t + (-a[i]+3*b[i]-3*c[i]+d[i])*t*t*t));
  const A = pts; for (let i = 0; i < A.length-1; i++) for (let k = 0; k < suave; k++) out.push(cr(A[Math.max(0,i-1)],A[i],A[i+1],A[Math.min(A.length-1,i+2)],k/suave)); out.push(A[A.length-1]);
  const V = out.map(p => Vector(p)); let n = null; const v = [], f = [];
  V.forEach((c, i) => { const t = V[Math.min(i+1,V.length-1)].sub(V[Math.max(i-1,0)]).normalized(); if (!n) n = t.cross(Math.abs(t.z) < 0.9 ? Vector([0,0,1]) : Vector([0,1,0])).normalized(); n = n.sub(t.mul(n.dot(t))).normalized(); const b = t.cross(n);
    const r = r0+(r1-r0)*i/(V.length-1); for (let j = 0; j < lados; j++) { const a = j/lados*Math.PI*2; v.push(c.add(n.mul(Math.cos(a)*r)).add(b.mul(Math.sin(a)*r)).toArray()); } });
  const m = V.length; for (let i = 0; i < m-1; i++) for (let j = 0; j < lados; j++) f.push([i*lados+j, i*lados+(j+1)%lados, (i+1)*lados+(j+1)%lados, (i+1)*lados+j]);
  f.push([...Array(lados).keys()].reverse()); f.push([...Array(lados).keys()].map(j => (m-1)*lados+j)); return liso(mesh(v, f, mat));
}
export async function exporta(ba, nombre) { const r = await ba.export.glb({path: `crudo/${nombre}.glb`}); return [nombre, r.triangles, r.non_manifold_edges, r.degenerate_tris]; }
