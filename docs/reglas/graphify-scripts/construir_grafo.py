"""Construye el grafo de graphify de las reglas de Kill Team (docs/reglas/graphify-out/).

Uso, desde la raíz del repo (necesita graphify instalado, paquete PyPI `graphifyy`):

    uvx --from graphifyy python docs/reglas/graphify-scripts/construir_grafo.py

Pasos (los mismos de la skill /graphify, sin llamadas a ningún modelo):
1. detect de graphify sobre docs/reglas (respeta docs/reglas/.graphifyignore).
2. Extracción estructural de graphify sobre los .md (encabezados -> nodos; `graphify section` los lee).
3. Prosa (reglas-generales, discrepancias, FUENTES, README): extracción semántica ya hecha con el
   prompt oficial de graphify y guardada en prosa.extraccion.json. Si cambia esa prosa, rehazla
   con /graphify en Claude Code y reemplaza ese archivo.
4. Fichas de equipo: se mapean de equipos/*.json de forma determinista (números y reglas exactos,
   sin LLM). Cada nodo apunta a la ficha .md legible y a su encabezado.
5. build + cluster + reporte de graphify; nombres de comunidad sin LLM.
"""
from __future__ import annotations

import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent          # docs/reglas
OUT = ROOT / "graphify-out"
HERE = Path(__file__).resolve().parent

# Reglas de arma universales (tabla de la sección 11 de reglas-generales.md).
UNIVERSALES = {
    "Accurate", "Balanced", "Blast", "Brutal", "Ceaseless", "Devastating", "Heavy", "Hot",
    "Lethal", "Limited", "Piercing", "Piercing Crits", "Punishing", "Range", "Relentless",
    "Rending", "Saturate", "Seek", "Seek Light", "Severe", "Shock", "Silent", "Stun", "Torrent",
}


def norm(s: str) -> str:
    """Normaliza como pide el spec de graphify: minúsculas, solo caracteres de palabra."""
    s = unicodedata.normalize("NFC", s).casefold()
    s = re.sub(r"[^\w]+", "_", s)
    return re.sub(r"_+", "_", s).strip("_")


def regla_base(r: str) -> str:
    """'1" Devastating 2' -> 'Devastating'; 'Lethal 5+' -> 'Lethal'; 'Heavy (Dash only)' -> 'Heavy'."""
    s = r.strip().rstrip("*").strip()
    s = re.sub(r'^\d+"\s*', "", s)
    s = re.sub(r"\s*\(.*\)$", "", s)
    s = re.sub(r'\s+[\d"+]+$', "", s)
    return s.strip()


def mas(x):
    return f"{x}+" if isinstance(x, int) else x


def fichas(ast_nodes: list[dict]) -> dict:
    """Fragmento de extracción (esquema de graphify) a partir de equipos/*.json."""
    heads = defaultdict(list)   # source_file -> [(label, id)]
    for n in ast_nodes:
        if n.get("node_kind") in ("heading", "page"):
            heads[n["source_file"]].append((n["label"], n["id"]))

    def heading(sf: str, prefijo: str) -> str | None:
        for label, nid in heads.get(sf, []):
            if label == prefijo or label.startswith(prefijo + " ("):
                return nid
        for label, nid in heads.get(sf, []):
            if label.lower().startswith(prefijo.lower()):
                return nid
        return None

    nodes, edges, ids = [], [], set()

    def nodo(nid, label, sf, ftype="concept", loc=None, **attrs):
        if nid in ids:
            return nid
        ids.add(nid)
        n = {"id": nid, "label": label, "file_type": ftype, "source_file": sf,
             "source_location": f"§{loc}" if loc else "", "_origin": "semantic"}
        attrs = {k: v for k, v in attrs.items() if v not in (None, "", [])}
        if attrs:
            n["attributes"] = attrs
        nodes.append(n)
        return nid

    vistas = set()

    def arista(a, b, rel, sf, conf="EXTRACTED", score=1.0):
        if a and b and a != b and frozenset((a, b)) not in vistas:
            vistas.add(frozenset((a, b)))
            edges.append({"source": a, "target": b, "relation": rel, "confidence": conf,
                          "confidence_score": score, "source_file": sf, "source_location": None,
                          "weight": 1.0, "_origin": "semantic"})

    archivos = sorted((ROOT / "equipos").glob("*.json"))
    # Nombres de operativo repetidos entre equipos llevan el equipo en la etiqueta.
    cuenta_op = Counter()
    datos = []
    for f in archivos:
        d = json.loads(f.read_text(encoding="utf-8"))
        datos.append(d)
        for op in d.get("operativos", []):
            cuenta_op[op["nombre"]] += 1

    for d in datos:
        slug = d["slug"]
        sf = f"equipos/{slug}.md"
        st = norm(f"equipos/{slug}")
        equipo = d["nombre_oficial"]
        pagina = norm(f"equipos/{slug}") if any(i == st for _, i in heads.get(sf, [])) else None
        t = nodo(f"{st}_equipo", f"{equipo} (equipo)", sf,
                 nombre_es=d.get("nombre_es"), competitivo=d.get("competitivo"),
                 temporada=d.get("temporada"),
                 operativos=(d.get("seleccion") or {}).get("total_operativos"),
                 datos=f"equipos/{slug}.json", ficha=sf, loc=equipo)
        arista(t, pagina, "described_in", sf)

        bloques = [
            ("reglas_faccion", "regla", "has_faction_rule", "Reglas de facción"),
            ("ardides_estrategia", "ardid", "has_strategy_ploy", "Ardides de estrategia"),
            ("ardides_tiroteo", "ardid", "has_firefight_ploy", "Ardides de tiroteo"),
            ("equipo_faccion", "equipo", "has_faction_equipment", "Equipo de facción"),
        ]
        for campo, pref, rel, titulo in bloques:
            h = heading(sf, titulo)
            for it in d.get(campo, []) or []:
                tipo = {"reglas_faccion": "regla de facción", "ardides_estrategia": "ardid de estrategia",
                        "ardides_tiroteo": "ardid de tiroteo", "equipo_faccion": "equipo de facción"}[campo]
                es = it.get("nombre_es")
                label = f"{it['nombre']} ({es})" if es and es != it["nombre"] else it["nombre"]
                n = nodo(f"{st}_{pref}_{norm(it['nombre'])}", f"{label} · {equipo}", sf, loc=titulo,
                         tipo=tipo, pm=it.get("pc"),
                         coste_inferido=True if it.get("inferido") else None,
                         seccion=f"{sf}::{titulo}")
                arista(t, n, rel, sf)
                arista(n, h, "described_in", sf)

        h_ops = heading(sf, "Operativos")
        armas_vistas = {}
        for op in d.get("operativos", []):
            on = op["nombre"]
            lab = on if cuenta_op[on] == 1 else f"{on} · {equipo}"
            if not op.get("nombre_es") or norm(op["nombre_es"]) == norm(on):
                # Si no, graphify lo fusiona con el encabezado "### Magus (Magus)" y pierde los atributos.
                lab = f"{lab} (operativo)"
            sec = f"{on} ({op['nombre_es']})" if op.get("nombre_es") else on
            o = nodo(f"{st}_op_{norm(on)}", lab, sf, loc=sec,
                     nombre_es=op.get("nombre_es"), apl=op.get("apl"), mov=op.get("mov"),
                     salvacion=mas(op.get("save")), heridas=op.get("wounds"),
                     peana_mm=op.get("base_mm"), equipo=equipo,
                     lider=True if "LEADER" in (op.get("palabras_clave") or []) else None,
                     seccion=f"{sf}::{on} ({op['nombre_es']})" if op.get("nombre_es") else f"{sf}::{on}")
            arista(t, o, "has_operative", sf)
            arista(o, heading(sf, on) or h_ops, "described_in", sf)
            for hab in op.get("habilidades", []) or []:
                hid = f"{st}_hab_{norm(hab['nombre'])}"
                es = hab.get("nombre_es")
                hl = f"{hab['nombre']} ({es})" if es and es != hab["nombre"] else hab["nombre"]
                nodo(hid, f"{hl} · {equipo}", sf, loc=sec, tipo="habilidad", pa=hab.get("pa"))
                arista(o, hid, "has_ability", sf)
            for w in op.get("armas", []) or []:
                perfil = (w.get("kind"), w.get("atk"), w.get("hit"), w.get("dmg_normal"),
                          w.get("dmg_crit"), tuple(w.get("rules") or []))
                base = f"{st}_arma_{norm(w['nombre'])}"
                wid = base
                k = 2
                while wid in armas_vistas and armas_vistas[wid] != perfil:
                    wid = f"{base}_{k}"
                    k += 1
                nuevo = wid not in armas_vistas
                armas_vistas[wid] = perfil
                reglas = w.get("rules") or []
                nodo(wid, f"{w['nombre']} · {equipo}", sf, loc=sec,
                     tipo="distancia" if w.get("kind") == "ranged" else "cuerpo a cuerpo",
                     atq=w.get("atk"), imp=mas(w.get("hit")),
                     dano=f"{w.get('dmg_normal')}/{w.get('dmg_crit')}",
                     reglas=", ".join(reglas).replace('"', "″") if reglas else "-",
                     inferido=True if w.get("inferido") else None)
                arista(o, wid, "uses_weapon", sf)
                if not nuevo:
                    continue
                for r in reglas:
                    b = regla_base(r)
                    if b in UNIVERSALES:
                        rid = f"reglas_generales_{norm(b)}"
                    else:
                        rid = nodo(f"{st}_regla_arma_{norm(b)}", f"{b} (regla de arma · {equipo})", sf, loc="Operativos",
                                   tipo="regla de arma propia del equipo")
                        arista(rid, t, "defined_by_team", sf)
                    arista(wid, rid, "has_weapon_rule", sf)
    return {"nodes": nodes, "edges": edges, "hyperedges": []}


def etiquetas(G, communities) -> dict:
    """Nombre de cada comunidad sin LLM: equipo dominante o los conceptos más conectados."""
    out = {}
    for cid, miembros in communities.items():
        archivos = Counter(G.nodes[n].get("source_file", "") for n in miembros)
        sf, c = archivos.most_common(1)[0]
        if sf.startswith("equipos/") and c >= 0.6 * len(miembros) and sf.endswith(".md"):
            slug = Path(sf).stem
            js = ROOT / "equipos" / f"{slug}.json"
            nombre = json.loads(js.read_text(encoding="utf-8"))["nombre_oficial"] if js.exists() else slug
            out[cid] = f"Equipo {nombre}"
            continue
        top = sorted(miembros, key=lambda n: G.degree(n), reverse=True)[:3]
        out[cid] = " / ".join(str(G.nodes[n].get("label", n))[:28] for n in top)
    return out


def main() -> int:
    from graphify.detect import detect
    from graphify.extract import extract
    from graphify.build import build_from_json
    from graphify.cluster import cluster, score_all
    from graphify.analyze import god_nodes, surprising_connections, suggest_questions
    from graphify.report import generate
    from graphify.export import to_json
    from graphify.watch import _read_build_excludes, _read_build_gitignore
    from graphify.paths import out_path
    import os

    os.chdir(ROOT)
    OUT.mkdir(exist_ok=True)
    det = detect(ROOT, extra_excludes=_read_build_excludes(out_path()), gitignore=_read_build_gitignore(out_path()))
    docs = [Path(f) for f in det["files"]["document"]]
    print(f"detect: {len(docs)} documentos")

    ast = extract(docs, cache_root=ROOT, root=ROOT)
    print(f"estructura (.md): {len(ast['nodes'])} nodos, {len(ast['edges'])} aristas")

    prosa = json.loads((HERE / "prosa.extraccion.json").read_text(encoding="utf-8"))
    fich = fichas(ast["nodes"])
    print(f"prosa: {len(prosa['nodes'])} nodos; fichas: {len(fich['nodes'])} nodos, {len(fich['edges'])} aristas")

    seen = {n["id"] for n in ast["nodes"]}
    nodes = list(ast["nodes"])
    for part in (prosa, fich):
        for n in part["nodes"]:
            n.setdefault("_origin", "semantic")
            if n["id"] not in seen:
                seen.add(n["id"])
                nodes.append(n)
        for e in part["edges"]:
            e.setdefault("_origin", "semantic")
    edges = ast["edges"] + prosa["edges"] + fich["edges"]
    # Une los equipos que nombra la prosa (p. ej. "Kasrkin" en discrepancias.md) con su ficha.
    por_nombre = {n["label"].removesuffix(" (equipo)").casefold(): n["id"] for n in fich["nodes"] if n["id"].endswith("_equipo")}
    for n in prosa["nodes"]:
        tid = por_nombre.get(n["label"].casefold())
        if tid:
            edges.append({"source": n["id"], "target": tid, "relation": "same_as", "confidence": "EXTRACTED",
                          "confidence_score": 1.0, "source_file": n["source_file"], "source_location": None,
                          "weight": 1.0, "_origin": "semantic"})
    extraction = {"nodes": nodes, "edges": edges, "hyperedges": prosa.get("hyperedges", []),
                  "input_tokens": 0, "output_tokens": 0}
    (OUT / ".graphify_extract.json").write_text(json.dumps(extraction, ensure_ascii=False), encoding="utf-8")

    G = build_from_json(extraction, root=str(ROOT), directed=False, dedup=False)
    communities = cluster(G)
    cohesion = score_all(G, communities)
    gods = god_nodes(G)
    surprises = surprising_connections(G, communities)
    labels = etiquetas(G, communities)
    questions = suggest_questions(G, communities, labels)
    if not to_json(G, communities, str(OUT / "graph.json"), force=True, community_labels=labels):
        print("ERROR: graphify no escribió graph.json")
        return 1
    report = generate(G, communities, cohesion, labels, gods, surprises, det,
                      {"input": 0, "output": 0}, str(ROOT), suggested_questions=questions)
    (OUT / "GRAPH_REPORT.md").write_text(report, encoding="utf-8")
    (OUT / ".graphify_labels.json").write_text(json.dumps({str(k): v for k, v in labels.items()}, ensure_ascii=False), encoding="utf-8")
    (OUT / ".graphify_extract.json").unlink(missing_ok=True)
    print(f"grafo: {G.number_of_nodes()} nodos, {G.number_of_edges()} aristas, {len(communities)} comunidades")
    return 0


if __name__ == "__main__":
    sys.exit(main())
