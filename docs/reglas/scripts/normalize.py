import json, glob, os, sys
d = sys.argv[1]
season = {}
for s, teams in {
 "Bheta-Decima": "blades-of-khaine brood-brothers chaos-cult hernkyn-yaegirs inquisitorial-agents mandrakes nemesis-claw scout-squad",
 "Volkus": "angels-of-death battleclade goremongers plague-marines ratlings raveners sanctifiers tempestus-aquilons vespid-stingwings wrecka-krew",
 "Tomb World": "canoptek-circle celestian-insidiants deathwatch exodite-dragon-masters murderwing spectre-squad wolf-scouts xv26-stealth-battlesuits",
 "Armageddon": "legion-of-the-damned nobz-mob",
 "Octarius": "blooded corsair-voidscarred death-korps elucidian-starstriders gellerpox-infected hunter-clade kommandos legionaries novitiates pathfinders phobos-strike-team void-dancer-troupe warpcoven wyrmblade",
 "Gallowdark": "exaction-squad farstalker-kinband fellgor-ravagers hand-of-the-archon hearthkyn-salvagers hierotek-circle imperial-navy-breachers kasrkin",
}.items():
    for t in teams.split(): season[t] = s
classified = {"Bheta-Decima","Volkus","Tomb World","Armageddon"}
rows=[]
for f in sorted(glob.glob(os.path.join(d,"*.json"))):
    j = json.load(open(f))
    slug = os.path.basename(f)[:-5]
    s = season.get(slug)
    j["temporada"] = s
    j["competitivo"] = "classified" if s in classified else "declassified"
    json.dump(j, open(f,"w"), ensure_ascii=False, indent=2)
    ops = j.get("operativos",[])
    fu = [x for x in j.get("fuentes",[]) if x.get("tipo")=="oficial"]
    v = (fu[0].get("version") if fu else "sin PDF oficial") or ""
    rows.append((slug, j.get("nombre_oficial"), j["competitivo"], s, len(ops), len(j.get("ardides_estrategia",[]))+len(j.get("ardides_tiroteo",[])), len(j.get("equipo_faccion",[])), v, len(j.get("dudas",[])), len(j.get("diferencias_con_app",[]))))
for r in rows: print("|".join(map(str,r)))
