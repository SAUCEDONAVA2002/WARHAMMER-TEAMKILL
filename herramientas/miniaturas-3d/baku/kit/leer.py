import sys,json,struct
d=open(sys.argv[1],'rb').read();n=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+n]);print(j['nodes'],[ (m['name'],[ (list(p['attributes']),j['materials'][p['material']]['name']) for p in m['primitives']]) for m in j['meshes']])
