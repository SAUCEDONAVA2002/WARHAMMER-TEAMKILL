# revisor comun: suelda vertices por posicion dentro de cada malla y cuenta aristas abiertas/no-manifold y triangulos degenerados
import struct,json,sys,glob,os,collections
def cargar(p):
    d=open(p,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); bin_=d[28+n:]
    def acc(i):
        a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; fmt={5126:'f',5125:'I',5123:'H',5121:'B'}[a['componentType']]
        k={'SCALAR':1,'VEC3':3}[a['type']]; sz=struct.calcsize(fmt)*k; st=bv.get('byteStride',sz); o=bv.get('byteOffset',0)+a.get('byteOffset',0)
        return [struct.unpack_from('<%d%s'%(k,fmt),bin_,o+x*st) for x in range(a['count'])]
    return j,acc,len(d)
def medir(p):
    j,acc,size=cargar(p); tris=open_=nm=deg=0
    for m in j['meshes']:
        edges=collections.Counter(); ids={}
        for pr in m['primitives']:
            pos=acc(pr['attributes']['POSITION']); idx=[x[0] for x in acc(pr['indices'])] if 'indices' in pr else range(len(pos))
            idx=list(idx)
            for t in range(0,len(idx),3):
                tris+=1; P=[pos[idx[t+k]] for k in range(3)]
                w=[ids.setdefault(tuple(round(c,5) for c in q),len(ids)) for q in P]
                u=[P[1][c]-P[0][c] for c in range(3)]; v=[P[2][c]-P[0][c] for c in range(3)]
                cr=(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])
                if len(set(w))<3 or sum(c*c for c in cr)<1e-16: deg+=1; continue
                for k in range(3): edges[frozenset((w[k],w[(k+1)%3]))]+=1
        open_+=sum(1 for c in edges.values() if c==1); nm+=sum(1 for c in edges.values() if c>2)
    return dict(bytes=size,tris=tris,mallas=len(j['meshes']),materiales=len(j.get('materials',[])),abiertas=open_,no_manifold=nm,degenerados=deg)
if __name__=='__main__':
    for p in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'glb','*.glb'))): print(os.path.basename(p),json.dumps(medir(p)))
