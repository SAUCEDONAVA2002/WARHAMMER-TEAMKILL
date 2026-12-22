# Diseño unico de la ruina en L: lo consumen Sculta (gen_ruina.py) y Baku (ruina.js)
import json, math, random
random.seed(7); it=[]
def box(mat,size,at,rot=(0,0,0),bw=.02): it.append(dict(k='box',m=mat,s=size,at=at,r=rot,b=bw))
def prism(mat,pl,pts,a,b,holes=(),bw=.025): it.append(dict(k='prism',m=mat,pl=pl,p=pts,a=a,z=b,h=list(holes),b=bw))
def cyl(mat,r,h,at,rot=(0,0,0),segs=12,bw=.01): it.append(dict(k='cyl',m=mat,r=r,h=h,at=at,rot=rot,n=segs,b=bw))
def rock(r,at,sc=(1,1,.6),mat='base'): it.append(dict(k='ico',m=mat,r=r,at=at,sc=sc,rz=random.uniform(0,360)))
def arch(cx,z0,w,zs,n=8): return [(cx-w,z0),(cx+w,z0)]+[(cx+w*math.cos(math.pi*i/n),zs+w*1.15*math.sin(math.pi*i/n)) for i in range(n+1)]
def rnd(p): return [(round(x,3),round(z,3)) for x,z in p]
# plataforma del suelo
prism('base','xy',[(-2.5,-1.85),(1.9,-1.85),(2.45,-1.3),(2.45,1.95),(-2.5,1.95)],0,.14,bw=.04)
for i in range(6):
    for j in range(5):
        if random.random()<.72: box('base',(.62,.56,.035),(-2.0+i*.74,-1.45+j*.68,.15),(0,0,random.uniform(-4,4)),.012)
# muro trasero (x) y lateral (y) con coronacion rota
back=rnd([(-2.3,.14),(2.2,.14),(2.2,1.15),(1.92,1.3),(1.85,1.75),(1.55,1.62),(1.42,2.35),(1.1,2.5),(.92,2.2),(.55,2.95),(.28,2.8),(.12,3.5),(-.35,3.38),(-.55,3.72),(-1.2,3.6),(-1.35,3.25),(-1.75,3.55),(-2.3,3.6)])
prism('base','xz',back,1.35,1.65,holes=[rnd(arch(-1.1,2.25,.34,2.75)),rnd(arch(.95,.5,.38,1.2)),rnd(arch(-1.1,.2,.45,1.15))])
side=rnd([(-1.55,.14),(1.4,.14),(1.4,3.6),(.85,3.45),(.7,3.0),(.25,3.15),(.1,2.45),(-.35,2.6),(-.55,1.9),(-.95,1.95),(-1.1,1.2),(-1.55,1.05)])
prism('base','yz',side,-2.3,-2.0,holes=[rnd(arch(.55,2.2,.27,2.55)),rnd(arch(.0,.55,.33,1.15))])
# pilastras, capiteles, zocalos y molduras
for x,y,h in [(-2.15,1.5,3.75),(-.15,1.5,3.55),(2.08,1.5,1.3),(-2.15,-1.42,1.25),(-2.15,-.05,2.0)]:
    box('base',(.42,.42,h),(x,y,.14+h/2),bw=.05); box('trim',(.52,.52,.1),(x,y,.14+h+.02),bw=.02); box('base',(.54,.54,.2),(x,y,.24),bw=.04)
box('trim',(1.75,.1,.09),(-1.15,1.32,1.93),bw=.02); box('trim',(.1,1.2,.09),(-1.97,.72,1.93),bw=.02)
# marcos de arco (dovelas)
for cx,zs,w in [(-1.1,2.75,.34),(.95,1.2,.38),(-1.1,1.15,.45)]:
    for i in range(7):
        a=math.pi*(i+.5)/7
        box('trim' if i==3 else 'base',(.19,.36,.11),(cx+(w+.05)*math.cos(a),1.5,zs+(w*1.15+.05)*math.sin(a)),(0,90-math.degrees(a),0),.02)
for x in (-1.1,.95):
    box('base',(.9 if x<0 else .86,.42,.09),(x,1.45,2.21 if x<0 else .47),bw=.02)
for x in (-1.23,-1.1,-.97): box('metal',(.03,.03,.9),(x,1.5,2.68),bw=.006)
box('metal',(.68,.035,.035),(-1.1,1.5,2.62),bw=.006)
# ladrillos sueltos en relieve
for _ in range(22):
    x=random.uniform(-.0,1.9); z=random.uniform(.3,1.5)
    if not (.45<x<1.45 and z<1.75): box('base',(.26,.07,.12),(x,1.33,z),(0,random.uniform(-3,3),0),.015)
for _ in range(16):
    y=random.uniform(-1.35,-.5); z=random.uniform(.3,.95); box('base',(.07,.26,.12),(-1.98,y,z),(random.uniform(-3,3),0,0),.015)
# nivel superior
prism('metal','xy',[(-2.02,-.15),(-1.05,-.2),(-.85,.12),(-.45,.05),(-.2,.45),(.25,.5),(.45,.95),(.3,1.36),(-2.02,1.36)],1.82,1.94,bw=.02)
for i in range(5): box('base',(.36,.62,.035),(-1.78+i*.39,.55+(.12 if i>2 else 0),1.955),bw=.01)
for x,y in [(-.55,.2),(.2,.75)]:
    box('metal',(.16,.16,1.7),(x,y,.98),bw=.02); box('trim',(.26,.26,.08),(x,y,.19),bw=.015); box('trim',(.24,.24,.07),(x,y,1.8),bw=.015)
    for s in (-1,1): box('metal',(.06,.06,.62),(x+s*.19,y,1.6),(0,s*42,0),.008)
# barandilla
for x in (-1.9,-1.5,-1.1): box('metal',(.05,.05,.44),(x,-.12,2.15),bw=.008)
box('trim',(.92,.06,.06),(-1.5,-.12,2.39),bw=.012); box('metal',(.88,.03,.03),(-1.5,-.12,2.18),bw=.006)
# escalera
for s in (-.2,.2): box('metal',(.055,.055,2.05),(-.55+s,-.42,1.14),(-14,0,0),.01)
for i in range(8): cyl('metal',.022,.4,(-.55,-.655+i*.062,.3+i*.245),(0,90,0),8,0)
# panel blindado, consola y cables (energy)
box('armor',(.78,.07,.62),(1.62,1.32,.72),bw=.03); box('trim',(.62,.03,.045),(1.62,1.275,.92),bw=.008)
box('armor',(.07,.7,.85),(-1.97,-.02,1.42),bw=.03)
box('armor',(.56,.34,.48),(-1.55,.95,2.2),bw=.05); box('metal',(.44,.05,.26),(-1.55,.77,2.29),(-22,0,0),.015); box('energy',(.34,.02,.17),(-1.55,.742,2.3),(-22,0,0),.006)
for dx in (-.14,0,.14): box('energy',(.05,.03,.05),(-1.55+dx,.77,2.05),bw=.006)
for z in (.42,.52): cyl('metal',.045,2.2,(-1.93,-.3,z),(90,0,0),10)
for y in (-1.2,-.5,.4): cyl('trim',.065,.07,(-1.93,y,.47),(90,0,0),10)
cyl('energy',.055,.22,(-1.93,.82,.47),(90,0,0),10)
box('energy',(.06,.05,.34),(2.08,1.28,.85),bw=.01); box('energy',(.06,.05,.34),(-.15,1.28,2.55),bw=.01)
# estandarte
box('trim',(.82,.06,.06),(-.15,1.24,3.22),bw=.012)
it.append(dict(k='banner',m='cloth',x=-.15,y=1.25,z=3.2,w=.33,h=.9))
box('trim',(.16,.02,.16),(-.15,1.212,2.82),(0,45,0),.004)
# bidones y caja
for x,y in [(1.55,.75),(1.85,.45)]:
    cyl('armor',.23,.55,(x,y,.45),segs=14,bw=.025)
    for z in (.28,.62): cyl('metal',.245,.045,(x,y,z),segs=14)
box('metal',(.5,.42,.36),(.9,-1.15,.34),(0,0,24),.04); box('trim',(.52,.07,.38),(.9,-1.15,.345),(0,0,24),.012)
# escombros
for cx,cy,n,r in [(1.9,1.0,9,.2),(-1.9,-1.25,8,.19),(.3,.95,7,.16),(1.2,-.1,5,.12),(-.9,-1.4,5,.13)]:
    for _ in range(n): rock(random.uniform(.05,r),(cx+random.uniform(-.4,.4),cy+random.uniform(-.3,.3),.17+random.uniform(0,.07)),(1,random.uniform(.7,1.2),random.uniform(.5,.8)))
for _ in range(6): box('base',(.3,.16,.12),(random.uniform(-1.2,2),random.uniform(-1.5,.3),.2),(random.uniform(-12,12),random.uniform(-12,12),random.uniform(0,180)),.02)
