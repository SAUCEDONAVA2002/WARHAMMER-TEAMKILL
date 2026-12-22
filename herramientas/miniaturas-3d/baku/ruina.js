import bpy from 'bpy';
import * as L from './lib.js';
L.reset();
const bm = bpy.data.materials.get('base').node_tree.nodes.get('Principled BSDF').inputs;
bm.get('Base Color').default_value = [0.20,0.17,0.14,1]; bm.get('Roughness').default_value = 0.93; bm.get('Metallic').default_value = 0.02;
const map = { xy: (x,y,d) => [x,y,d], xz: (x,z,d) => [x,d,z], yz: (y,z,d) => [d,y,z] };
function prism(pl, pts, a, b, mat) {
  const k = pts.length, v = [...pts.map(([p,q]) => map[pl](p,q,a)), ...pts.map(([p,q]) => map[pl](p,q,b))];
  let f = [[...Array(k).keys()].reverse(), [...Array(k).keys()].map(i => k+i)];
  for (let i=0;i<k;i++) f.push([i,(i+1)%k,(i+1)%k+k,i+k]);
  let area = 0; for (let i=0;i<k;i++) { const [x1,y1]=pts[i], [x2,y2]=pts[(i+1)%k]; area += x1*y2-x2*y1; }
  if ((area < 0) !== (pl === 'xz')) f = f.map(x => x.reverse());
  return L.mesh(v, f, mat);
}
const cutters = [];
for (const o of params.items) {
  if (o.k === 'box') L.box(o.s[0], o.s[1], o.s[2], o.at, o.m, o.r, o.b ? Math.min(o.b, 0.45*Math.min(...o.s)) : 0, 1);
  else if (o.k === 'prism') {
    const wall = prism(o.pl, o.p, o.a, o.z, o.m);
    for (const h of o.h) { const c = prism(o.pl, h, o.a-0.2, o.z+0.2, o.m); cutters.push(c);
      const md = wall.modifiers.new('h','BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = c; md.solver = 'EXACT'; }
    L.bevel(wall, o.b, 1);
  } else if (o.k === 'cyl') L.cyl(o.r, o.h, o.at, o.m, o.rot, o.n, o.b);
  else if (o.k === 'ico') L.ico(o.r, o.at, o.m, 1, 0.3, o.sc).rotation_euler = [0,0,o.rz*Math.PI/180];
  else {
    const v=[], f=[];
    for (let i=0;i<7;i++) { const t=i/6; for (let j=0;j<7;j++) v.push([o.x+o.w*(j/3-1)*(1-0.04*t), o.y-0.035*Math.sin(j*1.7+t*3)*t-0.01, o.z-o.h*t+(i===6 ? -0.16*Math.abs(j/3-1)+0.08 : 0)]); }
    for (let i=0;i<6;i++) for (let j=0;j<6;j++) { const a=i*7+j; f.push([a,a+1,a+8,a+7]); }
    L.solidify(L.mesh(v,f,o.m), 0.016);
  }
}
L.merge(32, cutters);
return (await ba.export.glb({path: params.out}));
