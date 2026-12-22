// uso: bun empaca.mjs cuerpo|equipo nombre...   crudo/<n>.glb -> E:/TEAM KILL/public/models/<carpeta>/<n>.glb
// Une cada pieza en una malla, calcula normales, oclusion y filo por vertice, cuantiza y comprime con meshopt.
import fs from 'node:fs';
import { MeshoptEncoder } from 'E:/TEAM KILL/node_modules/meshoptimizer/meshopt_encoder.module.js';
await MeshoptEncoder.ready;
const S = new URL('.', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const RANURAS = ['armor','armor2','trim','metal','cloth','cloth2','leather','skin','hair','bone','glow'];
const mul = (a, b) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j*4+i] += a[k*4+i]*b[j*4+k]; return r; };
const trs = n => { if (n.matrix) return n.matrix; const [x,y,z,w] = n.rotation||[0,0,0,1], [a,b,c] = n.scale||[1,1,1], [p,q,r] = n.translation||[0,0,0];
  return [(1-2*(y*y+z*z))*a,2*(x*y+z*w)*a,2*(x*z-y*w)*a,0, 2*(x*y-z*w)*b,(1-2*(x*x+z*z))*b,2*(y*z+x*w)*b,0, 2*(x*z+y*w)*c,2*(y*z-x*w)*c,(1-2*(x*x+y*y))*c,0, p,q,r,1]; };
function leer(p) {
  const d = fs.readFileSync(p), n = d.readUInt32LE(12), j = JSON.parse(d.subarray(20, 20+n)), bin = d.subarray(28+n);
  const acc = i => { const a = j.accessors[i], bv = j.bufferViews[a.bufferView], T = {5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType], k = {SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
    const o = (bv.byteOffset||0)+(a.byteOffset||0), st = bv.byteStride||T.BYTES_PER_ELEMENT*k, out = new T(a.count*k); const dv = new DataView(bin.buffer, bin.byteOffset);
    const g = {5126:'getFloat32',5125:'getUint32',5123:'getUint16',5121:'getUint8'}[a.componentType];
    for (let e = 0; e < a.count; e++) for (let c = 0; c < k; c++) out[e*k+c] = dv[g](o+e*st+c*T.BYTES_PER_ELEMENT, true); return out; };
  const piezas = new Map(), anclas = [];
  const visita = (i, M) => { const nd = j.nodes[i], W = mul(M, trs(nd));
    if (nd.name.startsWith('@')) anclas.push({ name: 'ancla_'+nd.name.slice(1).replace(/\W/g,'_'), matrix: W });
    if (nd.mesh !== undefined) { const nombre = nd.name.split('~')[0], suave = /s(\.\d+)?$/.test(nd.name.split('~')[1]||''); const det = W[0]*(W[5]*W[10]-W[6]*W[9]) - W[4]*(W[1]*W[10]-W[2]*W[9]) + W[8]*(W[1]*W[6]-W[2]*W[5]);
      const g = piezas.get(nombre) || piezas.set(nombre, []).get(nombre);
      for (const pr of j.meshes[nd.mesh].primitives) { const P = acc(pr.attributes.POSITION), I = pr.indices !== undefined ? acc(pr.indices) : [...Array(P.length/3).keys()];
        const pos = []; for (let k = 0; k < P.length; k += 3) pos.push([0,1,2].map(r => W[r]*P[k]+W[4+r]*P[k+1]+W[8+r]*P[k+2]+W[12+r]));
        const ran = RANURAS.indexOf(j.materials[pr.material].name); if (ran < 0) throw Error('material '+j.materials[pr.material].name);
        g.push({ pos, idx: Array.from(I), ran, suave, inv: det < 0 }); } }
    for (const c of nd.children||[]) visita(c, W); };
  for (const r of j.scenes[j.scene||0].nodes) visita(r, [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  return { piezas, anclas };
}
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]], cruz = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len = a => Math.hypot(...a), norm = a => { const l = len(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; };
function pieza(trozos) { // vertices finales con normal por pliegue
  const V = [], T = [];
  for (const t of trozos) {
    const ids = new Map(), W = [], w = t.pos.map(p => { const k = p.map(c => Math.round(c*2e4)).join(); if (!ids.has(k)) { ids.set(k, W.length); W.push(p); } return ids.get(k); });
    const tri = []; for (let i = 0; i < t.idx.length; i += 3) { let q = [w[t.idx[i]],w[t.idx[i+1]],w[t.idx[i+2]]]; if (t.inv) q.reverse(); if (q[0]===q[1]||q[1]===q[2]||q[0]===q[2]) continue; const n = cruz(sub(W[q[1]],W[q[0]]),sub(W[q[2]],W[q[0]])); if (len(n) < 1e-9) continue; tri.push({ q, n, u: norm(n) }); }
    const inc = W.map(() => []); tri.forEach((f, i) => f.q.forEach(v => inc[v].push(i)));
    // filo: positivo si los vecinos quedan por debajo de la tangente
    const filo = W.map((p, v) => { let n = [0,0,0]; const vec = new Set(); for (const i of inc[v]) { const f = tri[i]; n = [n[0]+f.u[0],n[1]+f.u[1],n[2]+f.u[2]]; f.q.forEach(x => x !== v && vec.add(x)); } n = norm(n); let m = 0; for (const x of vec) m -= dot(n, norm(sub(W[x], p))); return Math.max(0, m/(vec.size||1)); });
    const cs = Math.cos((t.suave ? 75 : 40)*Math.PI/180), mapa = new Map();
    for (const [i, f] of tri.entries()) { const r = f.q.map(v => { let n = [0,0,0]; for (const k of inc[v]) if (dot(tri[k].u, f.u) > cs) n = [n[0]+tri[k].n[0],n[1]+tri[k].n[1],n[2]+tri[k].n[2]]; n = norm(n);
        const o = n.map(c => Math.round(c*127)), key = v+'_'+o.join(); if (!mapa.has(key)) { mapa.set(key, V.length); V.push({ p: W[v], n, o, ran: t.ran, filo: filo[v] }); } return mapa.get(key); }); T.push(r); }
  }
  return { V, T };
}
function bvh(tris) {
  const N = tris.length, A = new Float64Array(N*9), cen = new Float64Array(N*3); tris.forEach((t, i) => { for (let v = 0; v < 3; v++) for (let k = 0; k < 3; k++) { A[i*9+v*3+k] = t[v][k]; cen[i*3+k] += t[v][k]/3; } });
  const ord = Uint32Array.from({ length: N }, (_, i) => i), cajas = [], nod = [];
  const hacer = (a, b) => { const id = nod.length/4; nod.push(0,0,0,0); const lo = [9e9,9e9,9e9], hi = [-9e9,-9e9,-9e9]; for (let i = a; i < b; i++) for (let v = 0; v < 9; v++) { const c = A[ord[i]*9+v], k = v%3; if (c < lo[k]) lo[k] = c; if (c > hi[k]) hi[k] = c; } cajas.push(...lo, ...hi);
    if (b-a <= 4) { nod[id*4] = a; nod[id*4+1] = b; nod[id*4+2] = -1; return id; } let e = 0; for (let k = 1; k < 3; k++) if (hi[k]-lo[k] > hi[e]-lo[e]) e = k; ord.subarray(a, b).sort((x, y) => cen[x*3+e]-cen[y*3+e]); const m = (a+b)>>1, l = hacer(a, m), r = hacer(m, b); nod[id*4+2] = l; nod[id*4+3] = r; return id; };
  if (N) hacer(0, N); const B = Float64Array.from(cajas), Q = Int32Array.from(nod), pila = new Int32Array(128);
  return (ox, oy, oz, dx, dy, dz, max) => { if (!N) return max; const ix = 1/(dx||1e-12), iy = 1/(dy||1e-12), iz = 1/(dz||1e-12); let best = max, n = 1; pila[0] = 0;
    while (n) { const q = pila[--n], c = q*6; let a = (B[c]-ox)*ix, b = (B[c+3]-ox)*ix, t0 = Math.min(a,b), t1 = Math.max(a,b); a = (B[c+1]-oy)*iy; b = (B[c+4]-oy)*iy; t0 = Math.max(t0, Math.min(a,b)); t1 = Math.min(t1, Math.max(a,b)); a = (B[c+2]-oz)*iz; b = (B[c+5]-oz)*iz; t0 = Math.max(t0, Math.min(a,b), 0); t1 = Math.min(t1, Math.max(a,b), best); if (t0 > t1) continue;
      const l = Q[q*4+2]; if (l >= 0) { pila[n++] = l; pila[n++] = Q[q*4+3]; continue; }
      for (let i = Q[q*4]; i < Q[q*4+1]; i++) { const t = ord[i]*9, x = A[t], y = A[t+1], z = A[t+2], ax = A[t+3]-x, ay = A[t+4]-y, az = A[t+5]-z, bx = A[t+6]-x, by = A[t+7]-y, bz = A[t+8]-z; const px = dy*bz-dz*by, py = dz*bx-dx*bz, pz = dx*by-dy*bx, det = ax*px+ay*py+az*pz; if (det < 1e-12 && det > -1e-12) continue; const sx = ox-x, sy = oy-y, sz = oz-z, u = (sx*px+sy*py+sz*pz)/det; if (u < 0 || u > 1) continue; const qx = sy*az-sz*ay, qy = sz*ax-sx*az, qz = sx*ay-sy*ax, v = (dx*qx+dy*qy+dz*qz)/det; if (v < 0 || u+v > 1) continue; const h = (bx*qx+by*qy+bz*qz)/det; if (h > 1e-4 && h < best) best = h; } }
    return best; };
}
const RAYOS = [...Array(32).keys()].map(i => { const u = (i+0.5)/32, f = i*2.39996; const r = Math.sqrt(u); return [r*Math.cos(f), r*Math.sin(f), Math.sqrt(1-u)]; });
function oclusion(m, traza, alcance) { for (const v of m.V) { const n = v.n, t = norm(cruz(Math.abs(n[1])<0.9?[0,1,0]:[1,0,0], n)), b = cruz(n, t); let s = 0; for (const r of RAYOS) { const h = traza(v.p[0]+n[0]*0.004, v.p[1]+n[1]*0.004, v.p[2]+n[2]*0.004, t[0]*r[0]+b[0]*r[1]+n[0]*r[2], t[1]*r[0]+b[1]*r[1]+n[1]*r[2], t[2]*r[0]+b[2]*r[1]+n[2]*r[2], alcance); s += h < alcance ? 1-h/alcance : 0; } v.ao = Math.max(0, 1-s/RAYOS.length*1.55); } }
const [carpeta, ...nombres] = process.argv.slice(2); const dir = `E:/TEAM KILL/public/models/${carpeta}`; fs.mkdirSync(dir, { recursive: true });
for (const nombre of nombres) {
  const { piezas, anclas } = leer(`${S}crudo/${nombre}.glb`), M = [...piezas].map(([n, t]) => ({ n, ...pieza(t) }));
  const fijo = M.filter(m => /^(cuerpo|torso|piernas)/.test(m.n)); const triDe = m => m.T.map(t => t.map(i => m.V[i].p));
  for (const m of M) oclusion(m, bvh([...triDe(m), ...fijo.filter(f => f !== m && /^(cuerpo|torso)$/.test(f.n)).flatMap(triDe)]), carpeta === 'equipo' ? 0.12 : 0.3);
  const lo = [9e9,9e9,9e9], hi = [-9e9,-9e9,-9e9]; for (const m of M) for (const v of m.V) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v.p[k]); hi[k] = Math.max(hi[k], v.p[k]); }
  const c = lo.map((l, k) => (l+hi[k])/2), esc = Math.max(...hi.map((h, k) => h-c[k])) || 1;
  const vistas = [], accs = [], meshes = [], nodes = []; let bin = Buffer.alloc(0), crudo = 0;
  const vista = (bytes, count, size, mode, target) => { const e = Buffer.from(MeshoptEncoder.encodeGltfBuffer(bytes, count, size, mode)); const off = bin.length; bin = Buffer.concat([bin, e, Buffer.alloc((4-e.length%4)%4)]);
    vistas.push({ buffer: 1, byteOffset: crudo, byteLength: count*size, ...(target === 34962 ? { byteStride: size } : {}), target, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: off, byteLength: e.length, byteStride: size, count, mode } } }); crudo += count*size + (4-(count*size)%4)%4; return vistas.length-1; };
  let tris = 0; const det = [];
  for (const m of M) {
    const idx = new Uint32Array(m.T.flat()), [remap, unicos] = MeshoptEncoder.reorderMesh(idx, true, true); if (unicos > 65535) throw Error('demasiados vertices');
    const P = new Int16Array(unicos*4), N = new Int8Array(unicos*4), Q = new Uint8Array(unicos*4), mn = [32767,32767,32767], mx = [-32767,-32767,-32767];
    m.V.forEach((v, i) => { const r = remap[i]; if (r === 0xffffffff) return; for (let k = 0; k < 3; k++) { const q = Math.round((v.p[k]-c[k])/esc*4095); P[r*4+k] = q; mn[k] = Math.min(mn[k], q); mx[k] = Math.max(mx[k], q); N[r*4+k] = v.o[k]; } Q.set([v.ran, Math.round(v.ao*255), Math.round(Math.min(1, v.filo*2.2)*255), 0], r*4); });
    const u8 = a => new Uint8Array(a.buffer), I16 = new Uint16Array(idx);
    const a0 = accs.length; accs.push({ bufferView: vista(u8(P), unicos, 8, 'ATTRIBUTES', 34962), componentType: 5122, normalized: true, count: unicos, type: 'VEC3', min: mn, max: mx }, { bufferView: vista(u8(N), unicos, 4, 'ATTRIBUTES', 34962), componentType: 5120, normalized: true, count: unicos, type: 'VEC3' }, { bufferView: vista(Q, unicos, 4, 'ATTRIBUTES', 34962), componentType: 5121, count: unicos, type: 'VEC4' }, { bufferView: vista(u8(I16), idx.length, 2, 'TRIANGLES', 34963), componentType: 5123, count: idx.length, type: 'SCALAR' });
    meshes.push({ name: m.n, primitives: [{ attributes: { POSITION: a0, NORMAL: a0+1, _PINTURA: a0+2 }, indices: a0+3 }] }); nodes.push({ name: m.n, mesh: meshes.length-1, translation: c, scale: [esc,esc,esc].map(e => e*32767/4095) }); tris += m.T.length; det.push(m.n+':'+m.T.length);
  }
  for (const a of anclas) nodes.push(a);
  const ext = ['EXT_meshopt_compression','KHR_mesh_quantization'];
  let j = Buffer.from(JSON.stringify({ asset: { version: '2.0', generator: 'kit-miniaturas' }, extensionsUsed: ext, extensionsRequired: ext, scene: 0, scenes: [{ nodes: nodes.map((_, i) => i) }], nodes, meshes, accessors: accs, bufferViews: vistas, buffers: [{ byteLength: bin.length }, { byteLength: crudo, extensions: { EXT_meshopt_compression: { fallback: true } } }] }));
  j = Buffer.concat([j, Buffer.alloc((4-j.length%4)%4, 32)]); const h = Buffer.alloc(20), h2 = Buffer.alloc(8); h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28+j.length+bin.length, 8); h.writeUInt32LE(j.length, 12); h.writeUInt32LE(0x4e4f534a, 16); h2.writeUInt32LE(bin.length, 0); h2.writeUInt32LE(0x4e4942, 4);
  const out = Buffer.concat([h, j, h2, bin]); fs.writeFileSync(`${dir}/${nombre}.glb`, out); console.log(nombre, (out.length/1024).toFixed(1)+'KB', tris+'t', det.join(' '));
}
