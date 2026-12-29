# Esquema de los archivos por equipo

Cada equipo tiene dos archivos con el mismo nombre (slug de la app):

- `<slug>.json`: datos que la app puede importar. Atributos y números exactos.
- `<slug>.md`: lo mismo legible para personas, con redacción propia.

## Reglas de redacción

- Nombres oficiales en inglés (para cotejar con la app oficial) y nombre en español.
- Textos de reglas: resumen propio en español, nunca copia del texto de Games Workshop.
- Reglas de arma: cadena canónica en inglés tal como la lee `parseWeaponRules` en
  `src/lib/kt24Rules.ts` ("Piercing Crits 1", "Lethal 5+", "Torrent 1\"", "Range 8\"",
  "Heavy (Dash only)", "Devastating 3", "1\" Devastating 2", "Blast 2\"", "Hot", "Limited 1", ...).
- `hit` y `save` como número (3 = 3+). `mov` en pulgadas.
- Si un dato no se pudo leer con seguridad en la fuente oficial, va con `"inferido": true`
  y una línea en `dudas`. Nunca inventar.

## JSON

```json
{
  "slug": "angels-of-death",
  "nombre_oficial": "Angels of Death",
  "nombre_es": "Ángeles de la Muerte",
  "competitivo": "classified | declassified",
  "temporada": "Volkus",
  "fuentes": [
    {"documento": "Angels of Death Team Rules", "version": "Errata Oct 2025",
     "url": "https://assets.warhammer-community.com/...pdf", "tipo": "oficial", "consultado": "2026-12-23"}
  ],
  "seleccion": {
    "total_operativos": 6,
    "lider": ["Intercessor Sergeant", "..."],
    "reglas": ["resumen propio de las reglas de selección"],
    "limites": [{"operativo": "Eliminator Sniper", "max": 1}]
  },
  "reglas_faccion": [{"nombre": "Astartes", "nombre_es": "Astartes", "resumen": "..."}],
  "ardides_estrategia": [{"nombre": "Combat Doctrine", "nombre_es": "...", "pc": 1, "resumen": "..."}],
  "ardides_tiroteo": [{"nombre": "...", "nombre_es": "...", "pc": 1, "resumen": "..."}],
  "equipo_faccion": [{"nombre": "...", "nombre_es": "...", "resumen": "..."}],
  "operativos": [
    {
      "nombre": "Intercessor Sergeant",
      "nombre_es": "Sargento Intercesor",
      "apl": 3, "mov": 6, "save": 3, "wounds": 15, "base_mm": 40,
      "palabras_clave": ["LEADER", "..."],
      "opciones_armas": ["una de: auto bolt rifle, bolt rifle, stalker bolt rifle", "y una de: ..."],
      "armas": [
        {"nombre": "Bolt rifle", "kind": "ranged", "atk": 4, "hit": 3,
         "dmg_normal": 3, "dmg_crit": 4, "rules": ["Piercing Crits 1"]}
      ],
      "habilidades": [{"nombre": "Doctrine Warfare", "nombre_es": "...", "pa": null, "resumen": "..."}]
    }
  ],
  "dudas": ["qué no se pudo confirmar y por qué"],
  "diferencias_con_app": ["qué trae hoy src/data (factions.ts o factionRealRosters.ts) distinto a la fuente"]
}
```

`pa` es el coste en PA de una acción única (null si es una habilidad pasiva).
`base_mm` puede ser null si la ficha oficial no lo dice (la app tiene su propio cotejo de peanas).
