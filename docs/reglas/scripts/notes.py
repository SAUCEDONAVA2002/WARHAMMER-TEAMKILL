import json, os, re, sys, collections, shutil
base = sys.argv[1]
g = json.load(open(os.path.join(base,"grafo","grafo.json")))
N = {n["id"]:n for n in g["nodos"]}
folder = {"concepto":"conceptos","accion":"acciones","regla_arma":"reglas-de-arma","temporada":"temporadas","equipo":"equipos","regla_faccion":"reglas-faccion",
 "ardid_estrategia":"ardides","ardid_tiroteo":"ardides","equipo_faccion":"equipo-faccion","operativo":"operativos","arma":"armas","habilidad":"habilidades","accion_unica":"habilidades","palabra_clave":"palabras-clave"}
root = os.path.join(base,"grafo","notas")
if os.path.isdir(root): shutil.rmtree(root)
path = {}
for i,n in N.items():
    fn = re.sub(r"[^a-z0-9]+","-", i.split("/",1)[1].lower()).strip("-")
    path[i] = f"{folder[n['tipo']]}/{fn}"
out = collections.defaultdict(list); inc = collections.defaultdict(list)
for e in g["aristas"]:
    out[e["source"]].append(e); inc[e["target"]].append(e)
def link(i): 
    n=N[i]; lab=n["label"] + (f" ({n['equipo']})" if n.get("equipo") and n["tipo"] not in ("equipo",) else "")
    return f"[[{path[i]}|{lab.replace('|','/')}]]"
for i,n in N.items():
    p = os.path.join(root, path[i]+".md"); os.makedirs(os.path.dirname(p), exist_ok=True)
    L=["---", f"id: \"{i}\"", f"tipo: {n['tipo']}"]
    if n.get("equipo"): L.append(f"equipo: {n['equipo']}")
    L.append(f"fuente: \"{n.get('fuente','')}\"")
    L.append(f"tags: [kill-team, {n['tipo']}" + (f", {n['equipo']}" if n.get('equipo') else "") + "]")
    L.append("---\n"); L.append(f"# {n['label']}\n")
    if n.get("resumen"): L.append(n["resumen"]+"\n")
    if n["tipo"]=="arma" and n.get("rules") is not None:
        L.append(f"| ATQ | IMP | DÑ | Reglas |\n|---|---|---|---|\n| {n['atk']} | {n['hit']}+ | {n['dmg'][0]}/{n['dmg'][1]} | {', '.join(n['rules']) or '-'} |\n")
    if n.get("equipo") and n["tipo"]!="equipo": L.append(f"Equipo: [[{path['t/'+n['equipo']]}|{N['t/'+n['equipo']]['label']}]]\n")
    grp = collections.defaultdict(list)
    for e in out[i]: grp[e["rel"]].append(e["target"])
    if grp:
        L.append("## Enlaces")
        for rel, ts in grp.items(): L.append(f"- **{rel}:** " + ", ".join(link(t) for t in ts))
        L.append("")
    if inc[i]:
        L.append("## Enlazado desde")
        ig = collections.defaultdict(list)
        for e in inc[i]: ig[e["rel"]].append(e["source"])
        for rel, ss in ig.items():
            more = f" … y {len(ss)-40} más" if len(ss)>40 else ""
            L.append(f"- **{rel}:** " + ", ".join(link(s) for s in ss[:40]) + more)
        L.append("")
    src = n.get("fuente","")
    L.append(f"Fuente: {src if src.startswith('http') else '`'+src+'` (ver docs/reglas/FUENTES.md)'}. Resumen con redacción propia.")
    open(p,"w").write("\n".join(L)+"\n")
# índice raíz
idx=["# Grafo de reglas de Kill Team (bóveda Obsidian)","",
 "Abre la carpeta `docs/reglas/grafo/notas` como bóveda en Obsidian para ver el grafo. Cada nota es un concepto y enlaza a los demás con `[[enlaces]]`.","",
 f"- {len(N)} notas, {len(g['aristas'])} enlaces.","- Datos máquina: [grafo.json](../grafo.json) (`nodos` con `id`, `label`, `tipo`, `fuente`, `resumen`, `equipo`; `aristas` con `source`, `target`, `rel`).","",
 "## Entradas","", "- [[conceptos/partida|Partida]] · [[conceptos/punto-de-inflexion|Punto de inflexión]] · [[conceptos/disparo|Disparo]] · [[conceptos/combate|Combate]] · [[conceptos/reglas-de-arma|Reglas de arma]] · [[conceptos/terreno|Terreno]] · [[conceptos/killzone-volkus|Volkus]] · [[conceptos/equipo|Equipo]] · [[conceptos/mision|Misión y PV]]","","## Equipos",""]
for i,n in sorted(N.items(), key=lambda x:x[1]["label"]):
    if n["tipo"]=="equipo": idx.append(f"- [[{path[i]}|{n['label']}]] ({'competitivo' if n.get('competitivo')=='classified' else 'fuera de Classified'})")
open(os.path.join(root,"00-INICIO.md"),"w").write("\n".join(idx)+"\n")
print(sum(len(f) for _,_,f in os.walk(root)))
