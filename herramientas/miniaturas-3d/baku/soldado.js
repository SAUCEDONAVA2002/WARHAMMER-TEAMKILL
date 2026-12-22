import bpy from 'bpy';
import * as L from './lib.js';
const { oct, loft, bevel, subsurf, solidify, xf, limb, revolve, box, cyl, ico, mesh } = L;
const melee = params.melee;
L.reset();
// peana
revolve([[0.70,0],[0.70,0.025],[0.65,0.135],[0.635,0.155],[0.60,0.155],[0.595,0.148],[0.001,0.152]], 48, 'base');
revolve([[0.652,0.133],[0.668,0.128],[0.652,0.15],[0.636,0.158]], 48, 'metal', true);
ico(0.11, [-0.33,-0.27,0.16], 'base', 2, 0.28, [1.35,1,0.6]); ico(0.07, [0.12,0.43,0.165], 'base', 2, 0.3); ico(0.05,[-0.45,0.05,0.16],'base',1,0.3); ico(0.04,[0.05,-0.52,0.16],'base',1,0.3);
box(0.30,0.16,0.085,[0.40,0.22,0.18],'base',[4,-3,28],0.02);
for (const [x,y,a] of [[0.45,-0.15,30],[0.38,-0.27,100],[-0.12,0.5,70]]) cyl(0.018,0.07,[x,y,0.17],'trim',[90,0,a],8,0.003);
// piernas: s = lado
const LEG = { '1': {hip:[0.15,0.01,0.86], knee:[0.25,-0.17,0.54], ankle:[0.29,-0.17,0.27], foot:[0.29,-0.23,0]}, '-1': {hip:[-0.15,0.02,0.86], knee:[-0.25,0.065,0.53], ankle:[-0.30,0.17,0.27], foot:[-0.31,0.12,0]} };
for (const s of [1,-1]) {
  const {hip,knee,ankle,foot} = LEG[s]; const [fx,fy] = foot;
  bevel(loft([[0.155,oct(0.135,0.205,fx,fy-0.005)],[0.19,oct(0.135,0.205,fx,fy-0.005)]],'metal'), 0.01);
  bevel(loft([[0.19,oct(0.12,0.185,fx,fy)],[0.245,oct(0.118,0.175,fx,fy+0.01)],[0.31,oct(0.09,0.105,fx,fy+0.055)]],'armor'), 0.022, 2, 0.4);
  bevel(loft([[0.16,oct(0.10,0.055,fx,fy-0.17)],[0.215,oct(0.095,0.05,fx,fy-0.165)],[0.245,oct(0.07,0.025,fx,fy-0.14)]],'trim'), 0.012);
  const lerp = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);
  bevel(limb(ankle, knee, 0.105, 0.10, 'armor', [[0,0.95],[0.12,1.12],[0.2,0.92],[0.62,1.18],[0.92,0.95]]), 0.012);
  bevel(limb(lerp(ankle,knee,0.02), lerp(ankle,knee,0.12), 0.125, 0.125, 'trim'), 0.008);
  limb(lerp(knee,ankle,0.18), lerp(knee,hip,0.2), 0.072, 0.072, 'metal');
  bevel(limb(lerp(knee,hip,0.14), hip, 0.098, 0.118, 'armor', [[0,0.9],[0.15,1.08],[0.7,1.1],[1,0.85]]), 0.014);
  limb(lerp(knee,hip,0.45), lerp(knee,hip,0.53), 0.12, 0.123, 'metal');
  bevel(loft([[knee[2]-0.075,oct(0.062,0.032,knee[0],knee[1]-0.095)],[knee[2]+0.02,oct(0.098,0.055,knee[0],knee[1]-0.105)],[knee[2]+0.11,oct(0.048,0.028,knee[0],knee[1]-0.07)]],'trim'), 0.018, 2, 0.4);
  cyl(0.034,0.035,[knee[0],knee[1]-0.162,knee[2]+0.02],'armor',[90,0,0],6);
}
// cadera, abdomen y peto
loft([[0.76,oct(0.13,0.11)],[0.86,oct(0.22,0.14)],[0.99,oct(0.18,0.125)]],'metal');
for (const [z,w] of [[0.945,0.20],[0.995,0.205]]) bevel(loft([[z,oct(w,0.158,0,-0.008)],[z+0.038,oct(w+0.012,0.168,0,-0.012)]],'metal'),0.01);
bevel(loft([[0.875,oct(0.238,0.165)],[0.945,oct(0.232,0.162)]],'trim'), 0.012);
box(0.14,0.05,0.12,[0,-0.172,0.91],'trim',[0,0,0],0.022); cyl(0.028,0.02,[0,-0.2,0.91],'energy',[90,0,0],8);
for (const [x,y,a] of [[-0.22,-0.095,-35],[0.225,0.075,-55],[-0.205,0.11,40]]) { box(0.11,0.085,0.13,[x,y,0.835],'cloth',[0,0,a],0.026); box(0.118,0.093,0.035,[x,y,0.895],'cloth',[0,0,a],0.012); }
const pecho = bevel(loft([[1.04,oct(0.215,0.165,0,-0.012)],[1.12,oct(0.285,0.215,0,-0.025)],[1.23,oct(0.33,0.23,0,-0.02)],[1.35,oct(0.305,0.185,0,0.002)],[1.43,oct(0.18,0.125,0,0.012)]],'armor'), 0.028, 3, 0.3);
for (const s of [1,-1]) { limb([0.001*s,-0.262,1.165],[0.185*s,-0.228,1.29],0.028,0.016,'trim',[[0,1],[1,1]],4); limb([0.02*s,-0.245,1.11],[0.13*s,-0.232,1.165],0.016,0.01,'trim',[[0,1],[1,1]],4); }
cyl(0.052,0.04,[0,-0.262,1.245],'trim',[90,0,0],8); ico(0.03,[0,-0.282,1.245],'energy',2);
bevel(revolve([[0.125,0],[0.195,0],[0.18,0.085],[0.135,0.095]],24,'trim',true), 0.008).location = [0,0.005,1.385];
// faldar y tabardo
for (const s of [1,-1]) bevel(loft([[0.70,oct(0.06,0.085,0.255*s,0.0)],[0.80,oct(0.05,0.11,0.25*s,0.0)],[0.90,oct(0.03,0.095,0.22*s,0.0)]],'armor'),0.016);
{ const W=8, H=9, v=[], f=[];
  for (let i=0;i<=H;i++) { const t=i/H; for (let j=0;j<=W;j++) { const u=j/W*2-1; v.push([u*(0.11+0.03*t), -0.172-0.085*Math.sin(t*Math.PI*0.62) - 0.018*Math.sin(u*7.5)*t + 0.02*u*u, 0.89-t*0.40 + (i===H ? 0.04*Math.abs(u)+0.02*Math.sin(u*11) : 0)]); } }
  for (let i=0;i<H;i++) for (let j=0;j<W;j++) { const a=i*(W+1)+j; f.push([a,a+1,a+W+2,a+W+1]); }
  solidify(mesh(v,f,'cloth'), 0.014);
  const rv=[], rf=[]; for (let j=0;j<=W;j++) { const p=v[H*(W+1)+j]; rv.push([p[0],p[1]-0.004,p[2]+0.06],[p[0],p[1]-0.004,p[2]+0.025]); } for (let j=0;j<W;j++) rf.push([2*j,2*j+2,2*j+3,2*j+1]); solidify(mesh(rv,rf,'trim'),0.024); }
// mochila
box(0.44,0.22,0.42,[0,0.28,1.22],'metal',[0,0,0],0.055); box(0.30,0.09,0.30,[0,0.40,1.20],'armor',[0,0,0],0.04);
for (const s of [1,-1]) {
  cyl(0.078,0.22,[0.19*s,0.31,1.49],'metal'); revolve([[0.062,0],[0.092,0],[0.092,0.028],[0.062,0.038]],18,'trim',true).location=[0.19*s,0.31,1.575];
  cyl(0.05,0.012,[0.19*s,0.31,1.594],'energy'); box(0.035,0.02,0.17,[0.065*s,0.448,1.2],'energy',[0,0,0],0.006);
  for (const z of [1.40,1.47]) cyl(0.09,0.022,[0.19*s,0.31,z],'metal');
  limb([0.12*s,0.33,1.06],[0.16*s,0.08,0.98],0.028,0.028,'metal');
}
// cabeza
const antes = new Set(Array.from(bpy.data.objects).map(o => o.name));
const casco = subsurf(revolve([[0.001,0.195],[0.10,0.185],[0.155,0.11],[0.16,0.02],[0.14,-0.05],[0.09,-0.08]],14,'armor'), 1); casco.location=[0,-0.035,1.54];
bevel(loft([[1.42,oct(0.06,0.04,0,-0.158)],[1.465,oct(0.118,0.075,0,-0.133)],[1.525,oct(0.132,0.065,0,-0.125)]],'metal'),0.014);
for (const s of [1,-1]) { box(0.09,0.03,0.034,[0.054*s,-0.198,1.548],'energy',[0,9*s,0],0.008); box(0.14,0.06,0.04,[0.068*s,-0.172,1.592],'trim',[14,11*s,0],0.014);
  cyl(0.03,0.07,[0.06*s,-0.202,1.458],'trim',[90,0,25*s],10); cyl(0.05,0.045,[0.155*s,-0.035,1.54],'trim',[0,90,0],12); cyl(0.028,0.055,[0.16*s,-0.035,1.54],'metal',[0,90,0],10); }
for (const x of [-0.018,0.018]) box(0.012,0.02,0.06,[x,-0.215,1.462],'trim',[0,0,0],0.003);
bevel(loft([[1.69,oct(0.02,0.11,0,-0.03)],[1.755,oct(0.014,0.08,0,0.0)]],'trim'),0.01);
for (const o of Array.from(bpy.data.objects)) if (!antes.has(o.name)) {
  const l = o.location.toArray(), c = [0,-0.035,1.50];
  o.location = [0,1,2].map(i => c[i]+(l[i]-c[i])*1.09 + (i===2 ? 0.025 : 0)); o.scale = [1.09,1.09,1.09];
}
// hombreras
for (const s of [1,-1]) {
  const at=[0.385*s,0.015,1.34], rot=[0,30*s,0];
  const dome = revolve([[0.001,0.20],[0.11,0.185],[0.185,0.13],[0.225,0.04],[0.232,-0.035]],24,'armor',false,false); solidify(dome,0.035,-1); bevel(dome,0.008); xf(dome,at,rot,[0.95,1.045,0.95]);
  const rim = revolve([[0.212,-0.06],[0.25,-0.058],[0.246,-0.004],[0.214,0.004]],24,'trim',true); bevel(rim,0.008); xf(rim,at,rot,[0.95,1.045,0.95]);
  const ridge = revolve([[0.175,0.142],[0.19,0.152],[0.16,0.174],[0.148,0.163]],24,'trim',true); xf(ridge,at,rot,[0.95,1.045,0.95]);
  const a = 30*Math.PI/180; const up=[Math.sin(a)*s,0,Math.cos(a)];
  for (const dy of [-1,1]) ico(0.022,[at[0]+up[0]*0.09, at[1]+dy*0.195, at[2]+up[2]*0.09],'trim',2);
}
// brazos
const ARM = melee ? { '-1': [[-0.38,0.02,1.30],[-0.52,-0.07,1.07],[-0.467,-0.36,1.14]], '1': [[0.38,0.02,1.30],[0.47,-0.08,1.04],[0.40,-0.32,1.06]] }
  : { '-1': [[-0.38,0.02,1.30],[-0.47,0.02,1.04],[-0.20,-0.20,1.035]], '1': [[0.38,0.02,1.30],[0.45,-0.19,1.08],[0.20,-0.44,1.125]] };
const lerp = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);
for (const s of [1,-1]) {
  const [sh,el,wr] = ARM[s];
  limb(sh,el,0.078,0.07,'metal'); bevel(limb(lerp(sh,el,0.4),lerp(sh,el,0.85),0.09,0.085,'armor'),0.012);
  ico(0.078,el,'trim',2);
  bevel(limb(lerp(el,wr,0.08),lerp(el,wr,0.88),0.09,0.078,'armor',[[0,0.95],[0.45,1.15],[1,1]]),0.012);
  bevel(limb(lerp(el,wr,0.80),lerp(el,wr,0.92),0.092,0.092,'trim'),0.008);
}
const mano = (at, rot) => { box(0.11,0.12,0.11,at,'metal',rot,0.035); box(0.118,0.05,0.035,[at[0],at[1],at[2]+0.045],'armor',rot,0.012); };
const empty = (loc, rot) => { const e = bpy.data.objects.new('e', null); bpy.context.scene.collection.objects.link(e); e.location = loc; e.rotation_euler = rot.map(d=>d*Math.PI/180); return e; };
if (!melee) {
  mano([-0.155,-0.245,1.04],[0,0,39]); mano([0.15,-0.485,1.13],[0,0,39]);
  const before = new Set(Array.from(bpy.data.objects).map(o=>o.name));
  const prism = (pts, w, mat) => { const k=pts.length, v=[...pts.map(([y,z])=>[-w/2,y,z]), ...pts.map(([y,z])=>[w/2,y,z])];
    const f=[[...Array(k).keys()], [...Array(k).keys()].map(i=>k+i).reverse()]; for (let i=0;i<k;i++) f.push([i,i+k,(i+1)%k+k,(i+1)%k]); return bevel(mesh(v,f,mat),0.016); };
  prism([[0.19,-0.09],[0.19,0.05],[0.05,0.085],[-0.36,0.085],[-0.42,0.04],[-0.42,-0.07],[-0.06,-0.085],[0.02,-0.05]], 0.12, 'metal');
  prism([[-0.02,-0.04],[0.02,-0.17],[0.09,-0.17],[0.07,-0.04]], 0.07, 'metal');
  prism([[-0.28,-0.04],[-0.31,-0.23],[-0.20,-0.24],[-0.17,-0.04]], 0.085, 'metal');
  prism([[-0.60,-0.055],[-0.60,0.04],[-0.56,0.062],[-0.38,0.062],[-0.34,-0.055]], 0.14, 'armor');
  cyl(0.036,0.34,[0,-0.62,0.01],'metal',[90,0,0]); cyl(0.058,0.11,[0,-0.80,0.01],'metal',[90,0,0],8); cyl(0.052,0.03,[0,-0.71,0.01],'trim',[90,0,0]);
  cyl(0.035,0.20,[0,-0.14,0.14],'metal',[90,0,0]); cyl(0.04,0.03,[0,-0.245,0.14],'trim',[90,0,0]); cyl(0.028,0.01,[0,-0.262,0.14],'energy',[90,0,0]);
  for (const y of [-0.08,-0.2]) box(0.03,0.025,0.05,[0,y,0.1],'metal',[0,0,0],0.005);
  box(0.128,0.20,0.03,[0,-0.17,0.02],'energy',[0,0,0],0.006); cyl(0.024,0.015,[0,-0.858,0.01],'energy',[90,0,0],10,0);
  for (const y of [-0.54,-0.49,-0.44]) box(0.148,0.02,0.05,[0,y,0.0],'metal',[0,0,0],0.004);
  const g = empty([-0.10,-0.18,1.10],[10,0,39]);
  for (const o of Array.from(bpy.data.objects)) if (!before.has(o.name) && o !== g) o.parent = g;
} else {
  mano([-0.465,-0.41,1.155],[20,0,0]); mano([0.39,-0.36,1.065],[0,0,0]);
  const before = new Set(Array.from(bpy.data.objects).map(o=>o.name));
  cyl(0.027,0.22,[0,0,-0.01],'cloth'); ico(0.05,[0,0,-0.135],'trim',1); for (const z of [-0.07,-0.02,0.03]) cyl(0.032,0.014,[0,0,z],'trim');
  box(0.14,0.075,0.055,[0,0,0.11],'trim',[0,0,0],0.018); for (const s of [1,-1]) limb([0.05*s,0,0.11],[0.165*s,0,0.155],0.03,0.014,'trim');
  { const pr=[[0.13,0.066],[0.20,0.054],[0.66,0.056],[0.82,0.001]], v=[], f=[];
    for (const [z,w] of pr) v.push([-w,0,z],[0,-0.022,z],[w,0,z],[0,0.022,z]);
    for (let i=0;i<pr.length-1;i++) for (let j=0;j<4;j++) f.push([i*4+j,i*4+(j+1)%4,(i+1)*4+(j+1)%4,(i+1)*4+j]);
    f.push([3,2,1,0]); mesh(v,f,'metal'); }
  for (const y of [-0.024,0.024]) box(0.018,0.006,0.46,[0,y,0.40],'energy',[0,0,0],0);
  for (const s of [1,-1]) box(0.012,0.012,0.47,[0.056*s,0,0.43],'energy',[0,0,0],0);
  const sw = empty([-0.465,-0.41,1.155],[28,-12,0]);
  for (const o of Array.from(bpy.data.objects)) if (!before.has(o.name) && o !== sw) o.parent = sw;
  const b2 = new Set(Array.from(bpy.data.objects).map(o=>o.name));
  const plate = (w, z0, z1, y0, y1, mat, curve) => { const half=[[0,z0],[w*0.6,z0+0.11],[w,z0+0.26],[w,z1-0.03],[w*0.72,z1],[0,z1+0.025]];
    const pts=[...half, ...half.slice(1,-1).reverse().map(([x,z])=>[-x,z])]; const k=pts.length, bend = x => curve*(x/w)*(x/w);
    const v=[...pts.map(([x,z])=>[x,y0+bend(x),z]), ...pts.map(([x,z])=>[x,y1+bend(x),z])];
    const f=[[...Array(k).keys()], [...Array(k).keys()].map(i=>k+i).reverse()]; for (let i=0;i<k;i++) f.push([i,i+k,(i+1)%k+k,(i+1)%k]); return bevel(mesh(v,f,mat),0.012); };
  plate(0.215,-0.39,0.29,-0.035,0.01,'armor',0.055); plate(0.255,-0.445,0.33,-0.012,0.028,'trim',0.065);
  for (const z of [-0.09,-0.22]) for (const s of [1,-1]) box(0.19,0.035,0.055,[0.075*s,-0.038+0.008,z+0.04],'trim',[0,-32*s,0],0.012);
  cyl(0.072,0.045,[0,-0.058,0.09],'trim',[90,0,0],8); ico(0.045,[0,-0.082,0.09],'energy',2);
  for (const [x,z] of [[-0.15,0.23],[0.15,0.23],[-0.14,-0.14],[0.14,-0.14]]) ico(0.022,[x,-0.012,z],'trim',2);
  const sh = empty([0.40,-0.45,0.98],[0,0,18]);
  for (const o of Array.from(bpy.data.objects)) if (!before.has(o.name) && !b2.has(o.name) && o !== sh) o.parent = sh;
}
bpy.context.view_layer.update();
for (const o of Array.from(bpy.data.objects)) if (o.type === 'MESH' && o.parent) { const m = o.matrix_world.copy(); o.parent = null; o.matrix_world = m; }
for (const o of Array.from(bpy.data.objects)) if (o.type !== 'MESH') bpy.data.objects.remove(o, {do_unlink: true});
L.merge();
return (await ba.export.glb({path: params.out}));
