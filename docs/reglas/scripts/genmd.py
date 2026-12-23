import json, glob, os, sys
d = sys.argv[1]
def inf(x): return " *(inferido)*" if isinstance(x,dict) and x.get("inferido") else ""
def dmg(v): return "-" if v is None else str(v)
def plus(v): return "-" if v is None else f"{v}+"
for f in sorted(glob.glob(os.path.join(d,"*.json"))):
    j = json.load(open(f)); L=[]
    L.append(f"# {j['nombre_es']} ({j['nombre_oficial']})\n")
    L.append(f"- Slug: `{j['slug']}`\n- Competitivo (Approved Ops 2026, formato Classified): **{j['competitivo']}**\n- Temporada: {j['temporada']}\n- Datos: [{j['slug']}.json]({j['slug']}.json)\n")
    L.append("## Fuentes\n")
    for s in j["fuentes"]:
        L.append(f"- [{s.get('tipo')}] {s.get('documento')} — {s.get('version')} — {s.get('url')} (consultado {s.get('consultado','2026-12-23')})" + (f" — {s['nota']}" if s.get('nota') else ""))
    sel=j.get("seleccion",{})
    L.append("\n## Selección del equipo\n")
    if sel.get("total_operativos"): L.append(f"- Operativos: {sel['total_operativos']}")
    if sel.get("lider"): L.append(f"- Líder: {', '.join(map(str,sel['lider']))}")
    for r in sel.get("reglas",[]): L.append(f"- {r}")
    for l in sel.get("limites",[]):
        L.append(f"- Límite: {l.get('operativo')} máx. {l.get('max')}" + (f" ({l['nota']})" if l.get('nota') else "") if isinstance(l,dict) else f"- Límite: {l}")
    def block(title,items,cost=False):
        L.append(f"\n## {title}\n")
        if not items: L.append("- (ninguno)"); return
        for it in items:
            c = f" — {it.get('pc')} PM" + (" (coste inferido)" if it.get("inferido") else "") if cost else ""
            n = it.get('nombre'); ne = it.get('nombre_es')
            L.append(f"- **{n}**" + (f" ({ne})" if ne and ne!=n else "") + f"{c}: {it.get('resumen','')}")
    block("Reglas de facción", j["reglas_faccion"])
    block("Ardides de estrategia", j["ardides_estrategia"], True)
    block("Ardides de tiroteo", j["ardides_tiroteo"], True)
    block("Equipo de facción", j["equipo_faccion"])
    if j.get("perfiles_extra"):
        L.append("\n## Perfiles extra (equipo o apoyo)\n")
        for a in j["perfiles_extra"]:
            if isinstance(a,dict) and "atk" in a:
                L.append(f"- {a.get('nombre')}: ATQ {a.get('atk')} / IMP {plus(a.get('hit'))} / DÑ {dmg(a.get('dmg_normal'))}/{dmg(a.get('dmg_crit'))} — {', '.join(a.get('rules',[])) or '-'}")
            else: L.append(f"- {json.dumps(a, ensure_ascii=False)}")
    L.append("\n## Operativos\n")
    for o in j["operativos"]:
        L.append(f"### {o['nombre']}" + (f" ({o['nombre_es']})" if o.get('nombre_es') and o['nombre_es']!=o['nombre'] else "") + inf(o) + "\n")
        L.append(f"APL {o['apl']} · MOV {o['mov']}\" · SALV {plus(o['save'])} · HERIDAS {o['wounds']} · PEANA {o.get('base_mm') or o.get('base_texto') or 's/d'}" + (f" mm" if isinstance(o.get('base_mm'),(int,float)) else "") + "\n")
        if o.get("palabras_clave"): L.append(f"Palabras clave: {', '.join(o['palabras_clave'])}\n")
        if o.get("opciones_armas"): L.append("Opciones: " + "; ".join(map(str,o["opciones_armas"])) + "\n")
        if o.get("armas"):
            L.append("| Arma | Tipo | ATQ | IMP | DÑ | Reglas |\n|---|---|---|---|---|---|")
            for a in o["armas"]:
                L.append(f"| {a['nombre']}{inf(a)} | {'distancia' if a['kind']=='ranged' else 'cuerpo a cuerpo'} | {a['atk']} | {plus(a['hit'])} | {dmg(a['dmg_normal'])}/{dmg(a['dmg_crit'])} | {', '.join(a.get('rules',[])) or '-'} |")
            L.append("")
        for h in o.get("habilidades",[]):
            pa = f" ({h['pa']} PA)" if h.get('pa') is not None else ""
            L.append(f"- **{h['nombre']}**{pa}{inf(h)}: {h.get('resumen','')}")
        if o.get("nota_heridas"): L.append(f"- Nota heridas: {o['nota_heridas']}")
        L.append("")
    L.append("## Dudas\n"); L += [f"- {x}" for x in j["dudas"]] or ["- (ninguna)"]
    L.append("\n## Diferencias con la app (src/data, main 98ef30e)\n"); L += [f"- {x}" for x in j["diferencias_con_app"]] or ["- (ninguna)"]
    L.append("\n---\nResúmenes con redacción propia. El texto oficial está en el PDF citado; este archivo no lo reproduce.\n")
    open(f[:-5]+".md","w").write("\n".join(L))
print("ok")
