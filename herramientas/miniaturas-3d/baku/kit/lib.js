import bpy from 'bpy';
import { Vector, Matrix, Euler } from 'mathutils';
const D = bpy.data, C = bpy.context;
export const PAL = {
  armor: [[0.34,0.035,0.012],0.3,0.4], trim: [[0.60,0.36,0.07],0.6,0.34], cloth: [[0.36,0.29,0.19],0,0.88],
  metal: [[0.11,0.125,0.145],0.5,0.4], energy: [[0.05,0.75,1.0],0,0.2,[0.1,0.85,1.0],1.25], base: [[0.075,0.06,0.048],0.05,0.92] };
export function reset() {
  for (const o of Array.from(D.objects)) D.objects.remove(o, {do_unlink: true});
  for (const m of Array.from(D.meshes)) D.meshes.remove(m);
  for (const [n, [col, met, rough, emi, es]] of Object.entries(PAL)) {
    let m = D.materials.get(n) || D.materials.new(n);
    m.use_nodes = true;
    const s = m.node_tree.nodes.get('Principled BSDF');
    s.inputs.get('Base Color').default_value = [...col, 1];
    s.inputs.get('Metallic').default_value = met;
    s.inputs.get('Roughness').default_value = rough;
    if (emi) { s.inputs.get('Emission Color').default_value = [...emi, 1]; s.inputs.get('Emission Strength').default_value = es; }
    m.diffuse_color = [...col, 1];
  }
}
let n = 0;
export function mesh(verts, faces, mat) {
  const me = D.meshes.new('m' + n);
  me.from_pydata(verts, [], faces); me.update();
  me.materials.append(D.materials.get(mat));
  const o = D.objects.new('p' + (n++), me);
  C.scene.collection.objects.link(o);
  return o;
}
export const oct = (rx, ry, cx = 0, cy = 0, k = 0.45) => [[cx-rx*k,cy-ry],[cx+rx*k,cy-ry],[cx+rx,cy-ry*k],[cx+rx,cy+ry*k],[cx+rx*k,cy+ry],[cx-rx*k,cy+ry],[cx-rx,cy+ry*k],[cx-rx,cy-ry*k]];
function skin(rings, capped = true, closed = false) {
  const k = rings[0].length, v = rings.flat(), f = [];
  const m = rings.length;
  for (let i = 0; i < (closed ? m : m - 1); i++) { const a = i*k, b = ((i+1)%m)*k; for (let j = 0; j < k; j++) f.push([a+j, a+(j+1)%k, b+(j+1)%k, b+j]); }
  if (capped && !closed) { f.push([...Array(k).keys()].reverse()); f.push([...Array(k).keys()].map(j => (m-1)*k+j)); }
  return [v, f];
}
export function loft(secs, mat) { const [v, f] = skin(secs.map(([z, pts]) => pts.map(([x, y]) => [x, y, z]))); return mesh(v, f, mat); }
export function bevel(o, w = 0.012, seg = 2, angle = 0.6) {
  const m = o.modifiers.new('b', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = angle; return o;
}
export function subsurf(o, l = 1) { const m = o.modifiers.new('s', 'SUBSURF'); m.levels = l; m.render_levels = l; return o; }
export function solidify(o, t, off = 0) { const m = o.modifiers.new('so', 'SOLIDIFY'); m.thickness = t; m.offset = off; return o; }
export function xf(o, loc = [0,0,0], rot = [0,0,0], scale = [1,1,1]) {
  o.location = loc; o.rotation_euler = rot.map(d => d*Math.PI/180); o.scale = scale; return o;
}
// octagonal tapered segment between two points; prof = [[t, radiusMultiplier]]
export function limb(p0, p1, r0, r1, mat, prof = [[0,1],[1,1]], sides = 8) {
  const a = Vector(p0), d = Vector(p1).sub(a), dir = d.normalized();
  const u = dir.cross(Math.abs(dir.z) < 0.9 ? Vector([0,0,1]) : Vector([0,1,0])).normalized(), w = dir.cross(u);
  const rings = prof.map(([t, s]) => { const c = a.add(d.mul(t)), r = (r0 + (r1-r0)*t)*s;
    return [...Array(sides).keys()].map(j => { const an = (j+0.5)/sides*Math.PI*2; return c.add(u.mul(Math.cos(an)*r)).add(w.mul(Math.sin(an)*r)).toArray(); }); });
  const [v, f] = skin(rings); return mesh(v, f, mat);
}
export function revolve(prof, segs, mat, closed = false, cap = true) {
  const v = [], rings = prof.map(([r, z]) => {
    if (r <= 0.001) { v.push([0, 0, z]); return Array(segs).fill(v.length-1); }
    return [...Array(segs).keys()].map(j => { const a = j/segs*Math.PI*2; v.push([r*Math.cos(a), r*Math.sin(a), z]); return v.length-1; });
  });
  const f = [], m = rings.length;
  for (let i = 0; i < (closed ? m : m-1); i++) for (let j = 0; j < segs; j++) {
    const q = [rings[i][j], rings[i][(j+1)%segs], rings[(i+1)%m][(j+1)%segs], rings[(i+1)%m][j]];
    const u = q.filter((x, k) => q.indexOf(x) === k); if (u.length > 2) f.push(u);
  }
  if (!closed && cap) { // tapa los extremos abiertos para que la malla sea cerrada
    if (prof[0][0] > 0.001) f.push([...rings[0]].reverse());
    if (prof[m-1][0] > 0.001) f.push([...rings[m-1]]);
  }
  // normales hacia fuera: se invierte si el perfil (r,z) recorre en sentido horario
  let area = 0; for (let i = 0; i < m; i++) { const [r1,z1] = prof[i], [r2,z2] = prof[(i+1)%m]; area += r1*z2 - r2*z1; }
  return mesh(v, area < 0 ? f.map(x => x.reverse()) : f, mat);
}
export function box(sx, sy, sz, at, mat, rot = [0,0,0], bw = 0.012, seg = 2) {
  const h = [sx/2, sy/2, sz/2];
  const v = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(p => p.map((c, i) => c*h[i]));
  const o = mesh(v, [[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]], mat);
  xf(o, at, rot); if (bw) bevel(o, bw, seg); return o;
}
export function cyl(r, h, at, mat, rot = [0,0,0], segs = 14, bw = 0.006) {
  const ring = z => [...Array(segs).keys()].map(j => { const a = j/segs*Math.PI*2; return [r*Math.cos(a), r*Math.sin(a), z]; });
  const [v, f] = skin([ring(-h/2), ring(h/2)]); const o = mesh(v, f, mat); xf(o, at, rot); if (bw) bevel(o, bw, 1); return o;
}
export function ico(r, at, mat, sub = 1, jit = 0, scale = [1,1,1]) {
  const t = (1+Math.sqrt(5))/2;
  let v = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(p => Vector(p).normalized());
  let f = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  for (let s = 1; s < sub; s++) { const mid = new Map(); const m = (a, b) => { const k = a < b ? a+'_'+b : b+'_'+a; if (!mid.has(k)) { v.push(v[a].add(v[b]).normalized()); mid.set(k, v.length-1); } return mid.get(k); };
    f = f.flatMap(([a,b,c]) => { const x = m(a,b), y = m(b,c), z = m(c,a); return [[a,x,z],[b,y,x],[c,z,y],[x,y,z]]; }); }
  const out = v.map((p, i) => p.mul(r*(1 + jit*Math.sin(i*12.9898)*Math.cos(i*4.1))).toArray().map((c, k) => c*scale[k]));
  const o = mesh(out, f, mat); o.location = at; return o;
}
// merge all evaluated parts into one mesh per material (keeps draw calls low on phones)
export function merge(angle = 38, cutters = []) {
  C.view_layer.update();
  const dg = C.evaluated_depsgraph_get(), acc = {}, old = Array.from(D.objects), skip = new Set(cutters.map(c => c.name));
  for (const o of old) {
    if (skip.has(o.name)) continue;
    const me = o.evaluated_get(dg).data, mw = o.matrix_world, mn = o.data.materials[0].name;
    const g = acc[mn] || (acc[mn] = {v: [], f: []}), base = g.v.length;
    const flip = mw.determinant() < 0;
    for (const vert of me.vertices) g.v.push(mw.matmul(vert.co).toArray());
    for (const p of me.polygons) { const ids = Array.from(p.vertices).map(i => base + i); g.f.push(flip ? ids.reverse() : ids); }
  }
  for (const o of old) D.objects.remove(o, {do_unlink: true});
  for (const [mn, g] of Object.entries(acc)) {
    const o = mesh(g.v, g.f, mn); o.name = mn; o.data.name = mn;
    o.data.shade_smooth(); o.data.set_sharp_from_angle({angle: angle*Math.PI/180});
  }
}
