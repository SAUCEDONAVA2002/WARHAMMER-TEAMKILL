import json, glob, os, re, sys, unicodedata
base = sys.argv[1]               # docs/reglas
eqdir = os.path.join(base, "equipos")
nodes, edges = {}, []
def slugify(s):
    s = unicodedata.normalize("NFD", s).encode("ascii","ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+","-",s).strip("-")[:80]
def node(id, label, tipo, fuente, resumen="", equipo=None, **extra):
    if id not in nodes:
        nodes[id] = dict(id=id, label=label, tipo=tipo, fuente=fuente, resumen=resumen, equipo=equipo, **extra)
    return id
def edge(a, b, rel):
    if a != b and a in nodes and b in nodes: edges.append(dict(source=a, target=b, rel=rel))

G = "docs/reglas/reglas-generales.md"
# ---------- conceptos generales ----------
C = {
 "partida":("Partida (Approved Ops 2026)","Secuencia de misión: selección, equipo, despliegue y 4 puntos de inflexión.","WAHA-AO26"),
 "punto-de-inflexion":("Punto de inflexión","Ronda; la partida tiene 4. Cada uno: fase de estrategia y fase de tiroteo.","LITE"),
 "fase-de-estrategia":("Fase de estrategia","Iniciativa, preparación (PM) y gambitos alternados.","LITE"),
 "iniciativa":("Iniciativa","Tirada al inicio de cada fase de estrategia desde el punto 2; empate para quien no la tenía.","WAHA-CORE"),
 "preparacion":("Preparación (Ready)","+1 PM a cada uno; +2 al que no tiene iniciativa desde el punto 2; se preparan los operativos.","WAHA-CORE"),
 "gambitos":("Gambitos","Paso alternado de ardides de estrategia hasta que ambos pasan seguidos.","LITE"),
 "fase-de-tiroteo":("Fase de tiroteo","Activaciones alternadas empezando por quien tiene iniciativa.","LITE"),
 "activacion":("Activación","Elegir orden, gastar PA en acciones hasta el APL, quedar agotado.","LITE"),
 "contraactuar":("Contraactuar","Con todo lo tuyo agotado: un operativo agotado con Enfrentar hace 1 acción de 1 PA gratis, máx. 2\" de movimiento.","CRUL-N26"),
 "ordenes":("Órdenes","Enfrentar u Ocultarse; se eligen al activar.","LITE"),
 "enfrentar":("Enfrentar (Engage)","Actúa normal y puede contraactuar; objetivo válido si es visible.","LITE"),
 "ocultarse":("Ocultarse (Conceal)","No Dispara ni Carga; no es objetivo válido en cobertura.","LITE"),
 "pa":("PA (puntos de acción)","Se gastan en acciones durante la activación.","LITE"),
 "apl":("APL","Límite de PA por activación.","LITE"),
 "pm":("PM (puntos de mando)","Se gastan en ardides; 2 al inicio, +1/+2 en cada preparación.","LITE"),
 "ardides":("Ardides (ploys)","Cuestan 1 PM salvo que digan otra cosa; uno de cada uno por punto, salvo Command Re-roll.","LITE"),
 "ardid-estrategia":("Ardid de estrategia","Se usa en el paso de gambitos.","LITE"),
 "ardid-tiroteo":("Ardid de tiroteo","Se usa en el momento que dice durante la fase de tiroteo.","LITE"),
 "command-re-roll":("Command Re-roll","Ardid universal de tiroteo, 1 PM: repite un dado de ataque o defensa; se puede usar varias veces por punto.","LITE"),
 "dados":("Dados (D6)","6 siempre crítico, 1 siempre falla.","LITE"),
 "exito-critico":("Éxito crítico","6 natural o lo que diga Lethal; hace daño crítico; bloquea un normal o un crítico.","LITE"),
 "exito-normal":("Éxito normal","Resultado ≥ atributo; un normal bloquea un normal; dos bloquean un crítico en disparo.","LITE"),
 "repeticion":("Repetición de dados","Cada dado se repite una sola vez; los retenidos automáticos no se repiten.","WAHA-CORE"),
 "retener":("Retener dados","Un dado se retiene una vez; retener no cambia su número.","CRUL-N26"),
 "visible":("Visible","Línea sin obstáculos de la cabeza a cualquier parte del objetivo.","LITE"),
 "rango-de-control":("Rango de control","A 1\" o menos y visible; mutuo.","LITE"),
 "objetivo-valido":("Objetivo válido","Visible, sin amigos del tirador en su rango de control; con Ocultarse, además sin cobertura.","LITE"),
 "cobertura":("Cobertura","Terreno interpuesto a 1\" del objetivo y tirador a más de 2\": retiene 1 éxito normal de defensa.","LITE"),
 "oscurecido":("Oscurecido","Heavy interpuesto a más de 1\" de ambos: se descarta 1 éxito y los críticos pasan a normales.","WAHA-CORE"),
 "disparo":("Secuencia de disparo","Arma, objetivo, ataque, defensa (3 dados), bloqueo, daño.","LITE"),
 "dados-ataque":("Dados de ataque","Tantos como ATQ; éxito con ≥ IMP.","LITE"),
 "dados-defensa":("Dados de defensa","3 dados contra SALV; la cobertura retiene uno sin tirar.","LITE"),
 "bloqueo-disparo":("Bloqueo en disparo","1 normal bloquea 1 normal; 2 normales bloquean 1 crítico; 1 crítico bloquea 1 cualquiera.","LITE"),
 "combate":("Secuencia de combate","Ambos tiran; alternando desde el atacante, cada dado golpea o bloquea.","LITE"),
 "replica":("Réplica","El enemigo atacado en combate contraataca en la misma acción.","LITE"),
 "bloqueo-combate":("Bloqueo en combate","Normal bloquea normal; crítico bloquea cualquiera; 2 normales NO bloquean un crítico.","LITE"),
 "golpear":("Golpear","Resolver un éxito como daño.","LITE"),
 "dano":("Daño","Normal o crítico según el arma.","LITE"),
 "herido":("Herido (wounded)","Por debajo de sus heridas iniciales.","LITE"),
 "lesionado":("Lesionado (injured)","Menos de la mitad de heridas: −2\" MOV y +1 al IMP.","LITE"),
 "incapacitado":("Incapacitado","0 heridas o menos; máx. una acción gratis antes de retirarse.","CRUL-N26"),
 "precedencia":("Precedencia","Primero el jugador del operativo activo, luego el de la iniciativa.","CRUL-N26"),
 "marcadores":("Marcadores","Objetivos y fichas; el cargado está a la distancia de su portador.","CRUL-N26"),
 "terreno":("Terreno","Tipos y movimiento por la killzone.","WAHA-KZ"),
 "heavy":("Heavy (terreno)","Puede oscurecer.","WAHA-KZ"),"light":("Light (terreno)","Pequeño, sin reglas propias.","WAHA-KZ"),
 "blocking":("Blocking","Huecos que cortan la vista; interpuestos.","CRUL-N26"),"vantage":("Vantage","Niveles superiores: Accurate por altura y reglas contra Ocultarse.","WAHA-KZ"),
 "accessible":("Accessible","Se atraviesa pagando 1\" extra.","WAHA-KZ"),"insignificant":("Insignificant","Se ignora al escalar y caer.","WAHA-KZ"),
 "exposed":("Exposed","Nunca interpuesto.","WAHA-KZ"),"ceiling":("Ceiling","Peanas pequeñas pasan por debajo (nov 2026).","CRUL-N26"),
 "wall":("Wall","Infranqueable; Gallowdark y Tomb World.","WAHA-KZ"),
 "escalar":("Escalar","A 1\" horizontal y 3\" vertical; mínimo 2\" por escalada.","WAHA-KZ"),"caer":("Caer","Se ignoran los primeros 2\".","WAHA-KZ"),
 "saltar":("Saltar","Desde Vantage alta, hasta 4\" en horizontal.","CRUL-N26"),
 "killzone-volkus":("Killzone Volkus","Escenario por defecto de TeamKill: 11 piezas.","CRUL-N26"),
 "stronghold":("Stronghold","Ceiling y Vantage arriba; huecos y vent Blocking; puerta Accessible y Heavy.","CRUL-N26"),
 "large-ruin":("Large Ruin","Nivel superior Ceiling y Vantage; puerta Accessible y Heavy.","CRUL-N26"),
 "small-ruin":("Small Ruin","Heavy.","WAHA-KZ"),"heavy-rubble":("Heavy Rubble","Heavy.","WAHA-KZ"),"light-rubble":("Light Rubble","Light.","WAHA-KZ"),
 "door-fight":("Door Fight","1 PA: combatir a través de una puerta en Volkus.","CRUL-N26"),
 "condensed-stronghold":("Condensed Stronghold","Blast, Torrent y Devastating con distancia ganan Lethal 5+ dentro del Stronghold.","WAHA-KZ"),
 "close-quarters":("Close Quarters","Reglas de Gallowdark y Tomb World: Guard, hatchways, breach.","WAHA-KZ"),
 "guard":("Guard (En guardia)","1 PA, cuenta como Disparar; interrumpe una vez por activación enemiga; solo Close Quarters.","CRUL-N26"),
 "breach":("Breach","2 PA para abrir un punto de brecha; 1 menos con breach marker, grenadier, mine o Piercing 2.","WAHA-KZ"),
 "operate-hatch":("Operate Hatch","1 PA: abrir o cerrar una escotilla.","WAHA-KZ"),
 "equipo":("Equipo","Hasta 4 opciones (universal + facción), cada una una vez.","WAHA-AO26"),
 "equipo-universal":("Equipo universal","Disponible para todos los equipos.","UE-N26"),
 "equipo-faccion":("Equipo de facción","4 piezas propias de cada equipo.","WAHA-AO26"),
 "granadas-explosivas":("Granadas explosivas","Elegir 2 entre frag y krak.","UE-N26"),
 "frag-grenade":("Frag grenade","ATQ 4, IMP 4+, DÑ 2/4, Range 6\", Blast 2\", Saturate.","UE-N26"),
 "krak-grenade":("Krak grenade","ATQ 4, IMP 4+, DÑ 4/5, Range 6\", Piercing 1, Saturate.","UE-N26"),
 "granadas-utilidad":("Granadas de utilidad","Elegir 2 entre humo y aturdidora.","UE-N26"),
 "smoke-grenade":("Smoke grenade","1 PA: humo de 1\"; oscurece a más de 2\"; Piercing 2 baja a 1.","UE-N26"),
 "stun-grenade":("Stun grenade","1 PA: prueba 3+ (2+ si objetivo válido) o pierde 1 APL.","UE-N26"),
 "ammo-cache":("Ammo Cache","Repetir un dado de ataque tras Ammo Resupply.","UE-N26"),"comms-device":("Comms Device","+3\" a reglas SUPPORT.","UE-N26"),
 "mines":("Mines","D3+3 de daño al primero que lo tenga en rango de control.","UE-N26"),"razor-wire":("Razor Wire","Cruzarlo cuesta 1\" extra.","UE-N26"),
 "light-barricades":("Light Barricades","2 piezas de terreno Light.","UE-N26"),"heavy-barricade":("Heavy Barricade","Terreno Heavy cerca de tu zona.","UE-N26"),
 "ladders":("Ladders","Escalar junto a ella cuenta 1\".","UE-N26"),"portable-barricade":("Portable Barricade","Light, Protective y Portable; Move With Barricade.","UE-N26"),
 "breaching-charge":("Breaching Charge","Una vez, Breach cuesta 1 PA menos.","UE-N26"),
 "mision":("Misión y PV","Crit op, tac op y kill op; máximo 6 PV cada una; bonus de la primaria.","WAHA-AO26"),
 "crit-op":("Crit op","Misión común de objetivos.","WAHA-AO26"),"tac-op":("Tac op","Misión secreta del arquetipo.","WAHA-AO26"),
 "kill-op":("Kill op","PV por grados de bajas según tamaño del enemigo.","WAHA-AO26"),"op-primaria":("Operación primaria","Suma la mitad de sus PV al final.","WAHA-AO26"),
 "dominate":("Dominate","Tac op: 2 fichas por operativos de 13+ heridas (dic 2026).","WHC-DIC26"),
 "despliegue":("Despliegue","Por tercios, alternando, con orden Ocultarse.","LITE"),
 "seleccion":("Selección del equipo","Operativos, opciones de armas y equipo en secreto antes de desplegar.","WAHA-AO26"),
 "lider":("Líder","Operativo con la palabra clave LEADER; casi todos los equipos llevan uno.","LITE"),
 "palabras-clave":("Palabras clave","Etiquetas de ficha que activan reglas.","LITE"),
 "regla-casa-pv":("Regla de casa: +1 PV por baja","No es oficial; opción de sala.","WAHA-AO26"),
 "reglas-de-arma":("Reglas de arma","Modificadores de los perfiles de armas.","LITE"),
}
acts = {"reposition":("Reposition","1 PA: mover hasta MOV.",1),"dash":("Dash","1 PA: mover 3\", sin escalar.",1),"fall-back":("Fall Back (destrabar)","2 PA: salir del rango de control enemigo.",2),
 "charge":("Charge","1 PA: MOV+2\" hasta rango de control enemigo; no con Ocultarse.",1),"pick-up-marker":("Pick Up Marker","1 PA: tomar un marcador.",1),
 "place-marker":("Place Marker","1 PA: dejar un marcador.",1),"shoot":("Shoot (Disparar)","1 PA: secuencia de disparo.",1),"fight":("Fight (Combatir)","1 PA: secuencia de combate.",1)}
for k,(l,r,s) in C.items(): node("c/"+k, l, "concepto", s, r)
for k,(l,r,pa) in acts.items(): node("a/"+k, l, "accion", "LITE", r, pa=pa)
WR = {"accurate":("Accurate","Retiene x dados de ataque como normales sin tirar.",["c/dados-ataque","c/retener","c/vantage"]),
 "balanced":("Balanced","Repite un dado de ataque.",["c/repeticion","c/dados-ataque"]),
 "blast":("Blast","Dispara también a cada operativo visible a x\" del primario.",["c/objetivo-valido","c/disparo","c/cobertura","c/oscurecido"]),
 "brutal":("Brutal","Solo se bloquea con críticos.",["c/bloqueo-combate","c/exito-critico","c/combate"]),
 "ceaseless":("Ceaseless","Repite todos los dados de un mismo resultado.",["c/repeticion","c/dados-ataque"]),
 "devastating":("Devastating","Cada crítico retenido hace x de daño inmediato.",["c/exito-critico","c/dano"]),
 "heavy":("Heavy (arma)","No se usa si se movió en la activación.",["a/reposition","a/dash","c/activacion"]),
 "hot":("Hot","1D6 tras usarla: si sale menos que IMP, el portador sufre el doble.",["c/dano","c/lesionado"]),
 "lethal":("Lethal","Éxitos de x+ son críticos.",["c/exito-critico"]),
 "limited":("Limited","Se pierde tras x usos.",[]),
 "piercing":("Piercing","Quita x dados de defensa.",["c/dados-defensa"]),
 "piercing-crits":("Piercing Crits","Piercing solo si retiene un crítico.",["c/dados-defensa","c/exito-critico"]),
 "punishing":("Punishing","Con un crítico, retiene un fallo como normal.",["c/exito-critico","c/retener"]),
 "range":("Range","Alcance máximo.",["c/objetivo-valido"]),
 "relentless":("Relentless","Repite cualquier dado de ataque.",["c/repeticion","c/dados-ataque"]),
 "rending":("Rending","Con un crítico, convierte un normal en crítico.",["c/exito-critico","c/retener"]),
 "saturate":("Saturate","El defensor no retiene salvación por cobertura.",["c/cobertura","c/dados-defensa"]),
 "seek":("Seek","Ocultarse no usa terreno como cobertura.",["c/cobertura","c/ocultarse"]),
 "seek-light":("Seek Light","Ocultarse no usa terreno Light como cobertura.",["c/cobertura","c/ocultarse","c/light"]),
 "severe":("Severe","Sin críticos, convierte un normal en crítico.",["c/exito-critico","c/retener"]),
 "shock":("Shock","El primer crítico que golpea descarta un éxito rival.",["c/combate","c/golpear"]),
 "silent":("Silent","Se dispara con orden Ocultarse.",["c/ocultarse","a/shoot"]),
 "stun":("Stun","Con un crítico, el objetivo pierde 1 APL.",["c/apl","c/exito-critico"]),
 "torrent":("Torrent","Dispara a varios objetivos a x\" del primario.",["c/objetivo-valido","c/disparo"]),
 "poison":("Poison","Regla de equipo (Plague Marines): da fichas de veneno.",[])}
for k,(l,r,_) in WR.items(): node("r/"+k, l, "regla_arma", "LITE", r)
WR_RX = [("piercing-crits",r"piercing crits?"),("seek-light",r"seek light"),("accurate",r"accurate"),("balanced",r"balanced"),("blast",r"blast"),("brutal",r"brutal"),("ceaseless",r"ceaseless"),("devastating",r"devastating"),("heavy",r"^heavy"),("hot",r"^hot"),("lethal",r"lethal"),("limited",r"limited"),("piercing",r"^piercing(?! crits)"),("punishing",r"punishing"),("range",r"^range"),("relentless",r"relentless"),("rending",r"rending"),("saturate",r"saturate"),("seek",r"^seek(?! light)"),("severe",r"severe"),("shock",r"shock"),("silent",r"silent"),("stun",r"stun"),("torrent",r"torrent"),("poison",r"poison")]
def wr_ids(rule):
    t = rule.lower().strip()
    t = re.sub(r"^\d+\s*[\"”″]\s*", "", t)
    return ["r/"+k for k,rx in WR_RX if re.search(rx, t)]
# aristas fijas de conceptos
fixed = [("c/partida","c/seleccion","incluye"),("c/partida","c/equipo","incluye"),("c/partida","c/despliegue","incluye"),("c/partida","c/punto-de-inflexion","4 veces"),
 ("c/punto-de-inflexion","c/fase-de-estrategia","fase"),("c/punto-de-inflexion","c/fase-de-tiroteo","fase"),("c/fase-de-estrategia","c/iniciativa","paso 1"),("c/fase-de-estrategia","c/preparacion","paso 2"),
 ("c/fase-de-estrategia","c/gambitos","paso 3"),("c/preparacion","c/pm","da"),("c/gambitos","c/ardid-estrategia","usa"),("c/fase-de-tiroteo","c/activacion","alterna"),("c/fase-de-tiroteo","c/contraactuar","permite"),
 ("c/fase-de-tiroteo","c/ardid-tiroteo","usa"),("c/activacion","c/ordenes","elige"),("c/activacion","c/pa","gasta"),("c/pa","c/apl","limitado por"),("c/ordenes","c/enfrentar","opción"),("c/ordenes","c/ocultarse","opción"),
 ("c/contraactuar","c/enfrentar","requiere"),("c/contraactuar","c/guard","excluye"),("c/ardides","c/pm","cuesta"),("c/ardides","c/ardid-estrategia","tipo"),("c/ardides","c/ardid-tiroteo","tipo"),("c/command-re-roll","c/ardid-tiroteo","es"),
 ("c/command-re-roll","c/repeticion","usa"),("c/dados","c/exito-critico","resultado"),("c/dados","c/exito-normal","resultado"),("c/dados","c/repeticion","regla"),("c/repeticion","c/retener","antes de"),
 ("c/objetivo-valido","c/visible","requiere"),("c/objetivo-valido","c/rango-de-control","sin amigos en"),("c/objetivo-valido","c/ocultarse","limita"),("c/objetivo-valido","c/cobertura","limita"),
 ("c/rango-de-control","c/visible","requiere"),("c/cobertura","c/dados-defensa","retiene 1"),("c/oscurecido","c/dados-ataque","descarta 1"),("c/oscurecido","c/exito-critico","anula"),("c/oscurecido","c/heavy","causado por"),
 ("c/cobertura","c/terreno","causado por"),("a/shoot","c/disparo","sigue"),("c/disparo","c/objetivo-valido","paso 2"),("c/disparo","c/dados-ataque","paso 3"),("c/disparo","c/dados-defensa","paso 4"),
 ("c/disparo","c/bloqueo-disparo","paso 5"),("c/disparo","c/dano","paso 6"),("c/bloqueo-disparo","c/exito-normal","usa"),("c/bloqueo-disparo","c/exito-critico","usa"),("a/fight","c/combate","sigue"),
 ("c/combate","c/replica","provoca"),("c/combate","c/golpear","opción"),("c/combate","c/bloqueo-combate","opción"),("c/bloqueo-combate","c/exito-critico","usa"),("c/golpear","c/dano","hace"),
 ("c/dano","c/herido","produce"),("c/herido","c/lesionado","a menos de la mitad"),("c/lesionado","c/incapacitado","a 0"),("c/incapacitado","a/place-marker","0 PA"),("c/incapacitado","c/precedencia","ordena"),
 ("c/incapacitado","c/kill-op","cuenta para"),("a/charge","c/ocultarse","prohibido con"),("a/shoot","c/ocultarse","prohibido con"),("a/fall-back","c/rango-de-control","sale de"),("a/charge","c/rango-de-control","termina en"),
 ("a/pick-up-marker","c/marcadores","usa"),("a/place-marker","c/marcadores","usa"),("c/terreno","c/heavy","tipo"),("c/terreno","c/light","tipo"),("c/terreno","c/blocking","tipo"),("c/terreno","c/vantage","tipo"),
 ("c/terreno","c/accessible","tipo"),("c/terreno","c/insignificant","tipo"),("c/terreno","c/exposed","tipo"),("c/terreno","c/ceiling","tipo"),("c/terreno","c/wall","tipo"),("c/terreno","c/escalar","movimiento"),
 ("c/terreno","c/caer","movimiento"),("c/terreno","c/saltar","movimiento"),("c/saltar","c/vantage","desde"),("c/vantage","r/accurate","da"),("c/vantage","c/ocultarse","afecta"),("c/vantage","c/light","cuenta como"),
 ("c/killzone-volkus","c/stronghold","pieza x2"),("c/killzone-volkus","c/large-ruin","pieza x2"),("c/killzone-volkus","c/small-ruin","pieza x2"),("c/killzone-volkus","c/heavy-rubble","pieza x2"),
 ("c/killzone-volkus","c/light-rubble","pieza x3"),("c/killzone-volkus","c/door-fight","regla"),("c/killzone-volkus","c/condensed-stronghold","regla"),("c/stronghold","c/ceiling","nivel superior"),
 ("c/stronghold","c/vantage","nivel superior"),("c/stronghold","c/blocking","huecos"),("c/stronghold","c/accessible","puerta"),("c/stronghold","c/heavy","resto"),("c/large-ruin","c/vantage","nivel superior"),
 ("c/large-ruin","c/ceiling","nivel superior"),("c/large-ruin","c/accessible","puerta"),("c/small-ruin","c/heavy","es"),("c/heavy-rubble","c/heavy","es"),("c/light-rubble","c/light","es"),
 ("c/condensed-stronghold","r/lethal","da"),("c/condensed-stronghold","r/blast","afecta"),("c/condensed-stronghold","r/torrent","afecta"),("c/condensed-stronghold","r/devastating","afecta"),("c/door-fight","a/fight","variante de"),
 ("c/close-quarters","c/guard","regla"),("c/close-quarters","c/breach","regla"),("c/close-quarters","c/operate-hatch","regla"),("c/close-quarters","c/wall","usa"),("c/guard","a/shoot","cuenta como"),
 ("c/guard","c/contraactuar","impide tras interrumpir"),("c/guard","c/ocultarse","prohibido con"),("c/equipo","c/equipo-universal","tipo"),("c/equipo","c/equipo-faccion","tipo"),
 ("c/equipo-universal","c/granadas-explosivas","opción"),("c/equipo-universal","c/granadas-utilidad","opción"),("c/granadas-explosivas","c/frag-grenade","elige"),("c/granadas-explosivas","c/krak-grenade","elige"),
 ("c/granadas-utilidad","c/smoke-grenade","elige"),("c/granadas-utilidad","c/stun-grenade","elige"),("c/frag-grenade","r/blast","regla"),("c/frag-grenade","r/saturate","regla"),("c/krak-grenade","r/piercing","regla"),
 ("c/krak-grenade","r/saturate","regla"),("c/smoke-grenade","c/oscurecido","causa"),("c/smoke-grenade","r/piercing","reduce"),("c/stun-grenade","c/apl","reduce"),("c/stun-grenade","c/objetivo-valido","2+ si"),
 ("c/mines","c/dano","causa"),("c/razor-wire","c/exposed","es"),("c/light-barricades","c/light","es"),("c/heavy-barricade","c/heavy","es"),("c/ladders","c/escalar","ayuda"),("c/portable-barricade","c/cobertura","da"),
 ("c/breaching-charge","c/breach","abarata"),("c/ammo-cache","c/repeticion","da"),("c/mision","c/crit-op","op"),("c/mision","c/tac-op","op"),("c/mision","c/kill-op","op"),("c/mision","c/op-primaria","bonus"),
 ("c/tac-op","c/dominate","ejemplo"),("c/partida","c/mision","objetivo"),("c/regla-casa-pv","c/kill-op","sustituye (no oficial)"),("c/despliegue","c/ocultarse","con orden"),("c/iniciativa","c/activacion","primero"),
 ("c/reglas-de-arma","c/disparo","modifican"),("c/reglas-de-arma","c/combate","modifican"),("c/lider","c/palabras-clave","es")]
for k in ["ammo-cache","comms-device","mines","razor-wire","light-barricades","heavy-barricade","ladders","portable-barricade","breaching-charge"]: fixed.append(("c/equipo-universal","c/"+k,"opción"))
for k in acts: fixed.append(("c/activacion","a/"+k,"acción"))
for k,(l,r,links) in WR.items():
    fixed.append(("c/reglas-de-arma","r/"+k,"incluye"))
    for t in links: fixed.append(("r/"+k,t,"afecta"))
# menciones en texto libre -> conceptos
MENT = [(r"\bcontra(?:atac|actu)", "c/contraactuar"),(r"\bcobertura|\bin cover|\bcover\b","c/cobertura"),(r"oscurec|obscured","c/oscurecido"),(r"\bapl\b","c/apl"),
 (r"lesionad|injured|cambios? de atributos por (?:estar )?herid|por herida","c/lesionado"),(r"incapacit","c/incapacitado"),(r"command re-?roll|repetici[oó]n de mando","c/command-re-roll"),
 (r"\brepet|re-?roll","c/repeticion"),(r"fall back|destrab","a/fall-back"),(r"\bdash\b|impulso","a/dash"),(r"\bcharge\b|\bcarg","a/charge"),(r"reposition|reposicion","a/reposition"),
 (r"\bdisparar\b|\bshoot\b|al disparar|dispara","a/shoot"),(r"\bcombat(?:ir|e)\b|\bfight\b|cuerpo a cuerpo|\bcac\b","a/fight"),(r"\bpreparad[oa]s?\b|\bready\b","c/preparacion"),
 (r"marcador|marker","c/marcadores"),(r"\bconceal\b|ocult","c/ocultarse"),(r"\bengage\b|enfrent","c/enfrentar"),(r"vantage|elevad","c/vantage"),(r"\bpm\b|\bcp\b|puntos de mando","c/pm"),
 (r"cr[ií]tic","c/exito-critico"),(r"defensa","c/dados-defensa"),(r"rango de control|control range","c/rango-de-control"),(r"\bvisible","c/visible"),(r"replic|retaliat","c/replica"),
 (r"bloque","c/bloqueo-combate"),(r"objetivo v[aá]lido|valid target","c/objetivo-valido"),(r"granada|grenade","c/granadas-explosivas"),(r"\bbreach\b|brecha","c/breach"),(r"\bguard\b|en guardia","c/guard"),
 (r"iniciativa|initiative","c/iniciativa"),(r"\bheavy\b|pesad","c/heavy"),(r"\blight\b","c/light"),(r"accessible","c/accessible"),(r"herid","c/herido"),(r"punto de inflexi","c/punto-de-inflexion")]
for k,rx in WR_RX: MENT.append((r"\b"+rx.lstrip("^"), "r/"+k))
def mentions(src, text):
    t = (text or "").lower(); seen=set()
    for rx, tgt in MENT:
        if tgt not in seen and re.search(rx, t):
            seen.add(tgt); edge(src, tgt, "menciona")
team_rows=[]
for f in sorted(glob.glob(os.path.join(eqdir,"*.json"))):
    j = json.load(open(f)); s = j["slug"]
    of = [x for x in j["fuentes"] if x.get("tipo")=="oficial"]
    src = (of[0]["url"] if of else (j["fuentes"][0]["url"] if j["fuentes"] else ""))
    tid = node("t/"+s, j["nombre_oficial"], "equipo", src, f"{j['nombre_es']}. {'Competitivo (Classified)' if j['competitivo']=='classified' else 'Fuera de Classified'}; temporada {j['temporada']}.", equipo=s, competitivo=j["competitivo"], temporada=j["temporada"])
    node("s/"+slugify(j["temporada"] or "sin"), f"Temporada {j['temporada']}", "temporada", "AO26-TC", "Temporada de rotación del formato Classified.")
    edges.append(dict(source=tid, target="s/"+slugify(j["temporada"] or "sin"), rel="temporada"))
    edge(tid, "c/seleccion", "selección")
    for r in j["reglas_faccion"]:
        rid = node(f"fr/{s}/{slugify(r['nombre'])}", r["nombre"], "regla_faccion", src, r.get("resumen",""), equipo=s)
        edge(tid, rid, "regla de facción"); mentions(rid, r.get("resumen",""))
    for kind, lst in (("estrategia", j["ardides_estrategia"]), ("tiroteo", j["ardides_tiroteo"])):
        for p in lst:
            pid = node(f"p/{s}/{slugify(p['nombre'])}", p["nombre"], "ardid_"+kind, src, p.get("resumen",""), equipo=s, pc=p.get("pc"))
            edge(tid, pid, "ardid"); edge(pid, "c/ardid-"+kind, "es"); edge(pid, "c/pm", f"cuesta {p.get('pc')}")
            mentions(pid, p.get("resumen",""))
    for e in j["equipo_faccion"]:
        eid = node(f"e/{s}/{slugify(e['nombre'])}", e["nombre"], "equipo_faccion", src, e.get("resumen",""), equipo=s)
        edge(tid, eid, "equipo de facción"); edge(eid, "c/equipo-faccion", "es"); mentions(eid, e.get("resumen",""))
    for o in j["operativos"]:
        oid = node(f"o/{s}/{slugify(o['nombre'])}", o["nombre"], "operativo", src, f"APL {o['apl']}, MOV {o['mov']}\", SALV {o['save']}+, HERIDAS {o['wounds']}", equipo=s, apl=o["apl"], mov=o["mov"], save=o["save"], wounds=o["wounds"], base_mm=o.get("base_mm"))
        edge(tid, oid, "operativo")
        for kw in o.get("palabras_clave",[]):
            kid = node("k/"+slugify(kw), kw.upper(), "palabra_clave", "LITE", "Palabra clave de ficha.")
            edge(oid, kid, "palabra clave"); edge(kid, "c/palabras-clave", "es")
            if kw.upper()=="LEADER": edge(oid, "c/lider", "es")
        for a in o.get("armas",[]):
            wid = node(f"w/{s}/{slugify(a['nombre'])}", a["nombre"], "arma", src, f"{'Distancia' if a['kind']=='ranged' else 'Cuerpo a cuerpo'}: ATQ {a['atk']}, IMP {a['hit']}+, DÑ {a['dmg_normal']}/{a['dmg_crit']}. {', '.join(a.get('rules',[]))}", equipo=s, kind=a["kind"], atk=a["atk"], hit=a["hit"], dmg=[a["dmg_normal"],a["dmg_crit"]], rules=a.get("rules",[]))
            edge(oid, wid, "lleva"); edge(wid, "a/shoot" if a["kind"]=="ranged" else "a/fight", "se usa con")
            for rule in a.get("rules",[]):
                for rid in wr_ids(rule): edge(wid, rid, "regla")
        for h in o.get("habilidades",[]):
            hid = node(f"h/{s}/{slugify(o['nombre'])}/{slugify(h['nombre'])}", h["nombre"], "accion_unica" if h.get("pa") is not None else "habilidad", src, h.get("resumen",""), equipo=s, pa=h.get("pa"))
            edge(oid, hid, "habilidad"); mentions(hid, h.get("resumen",""))
            if h.get("pa") is not None: edge(hid, "c/pa", f"cuesta {h['pa']}")
    # ardides/equipo/habilidades que nombran otras piezas del mismo equipo
    own = [n for n in nodes.values() if n.get("equipo")==s and n["tipo"] in ("ardid_estrategia","ardid_tiroteo","equipo_faccion","regla_faccion","operativo")]
    texts = [n for n in nodes.values() if n.get("equipo")==s and n.get("resumen")]
    for t in texts:
        for o2 in own:
            if o2["id"]!=t["id"] and len(o2["label"])>4 and o2["label"].lower() in t["resumen"].lower():
                edge(t["id"], o2["id"], "nombra")
for a,b,r in fixed: edge(a,b,r)
# dedupe
seen=set(); E=[]
for e in edges:
    k=(e["source"],e["target"],e["rel"])
    if k not in seen and e["source"] in nodes and e["target"] in nodes: seen.add(k); E.append(e)
out = dict(generado="2026-12-23", nota="Resúmenes con redacción propia; ver docs/reglas/FUENTES.md. Campo fuente: clave de FUENTES.md o URL del PDF oficial del equipo.", nodos=list(nodes.values()), aristas=E)
os.makedirs(os.path.join(base,"grafo"), exist_ok=True)
json.dump(out, open(os.path.join(base,"grafo","grafo.json"),"w"), ensure_ascii=False)
import collections
print(len(nodes), len(E)); print(collections.Counter(n["tipo"] for n in nodes.values())); print(collections.Counter(e["rel"] for e in E).most_common(12))
