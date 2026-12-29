# Fuentes de las reglas (corte: 23 de diciembre de 2026)

Jerarquía cuando dos fuentes no coinciden:

1. **Kill Team: The App** y los documentos en línea de Games Workshop. El Tournament Companion de Approved Ops 2026 dice que la regla en línea manda sobre la impresa.
2. Registros de actualización oficiales (Core Rules Update Log, Universal Equipment, reglas de equipo) en `assets.warhammer-community.com`: el más reciente gana.
3. Artículos oficiales de Warhammer Community que anuncian los cambios.
4. Wahapedia y otras wikis: **solo apoyo, no oficial**. Sirven para ubicar un dato cuando el PDF oficial se lee desordenado. Todo dato que solo sale de ahí va marcado como `apoyo` o `inferido`.

Ningún documento de esta carpeta reproduce texto de Games Workshop: son resúmenes con redacción propia. Para el texto exacto, abre el PDF citado.

## Clave de citas

Las demás páginas citan con estas claves, por ejemplo `[CRUL-N26 §Guard]`.

| Clave | Documento | Versión | Publicado | Enlace | Tipo |
|---|---|---|---|---|---|
| LITE | Kill Team Lite Rules | 2024 (archivo jul25) | jul 2025 | https://assets.warhammer-community.com/eng_jul25_kt_lite_rules-jmjv4hdamy-qlsqxdf83p.pdf | oficial |
| CRUL-N26 | Core Rules: Update Log | Errata y Rules Commentary "November '26" | 2 dic 2026 | https://assets.warhammer-community.com/eng_02-12_kt_key_downloads_core_rules_update_log-jkflhrcqzs-zcnt2bj4j3.pdf | oficial |
| CRUL-O26 | Core Rules: Update Log | October 2026 | 28 oct 2026 | https://assets.warhammer-community.com/eng_28-10_kill_team_key_downloads_core_rules_update_log-dfm8jfakdu-tof0hqcm78.pdf | oficial (sustituido por CRUL-N26) |
| UE-N26 | Universal Equipment | Errata "November '26" | 2 dic 2026 | https://assets.warhammer-community.com/eng_02-12_kt_key_downloads_universal_equipment-nyrjml8iwn-h7nplz9nod.pdf | oficial |
| AO26-TC | Approved Ops 2026 Tournament Companion | sin número | 9 dic 2026 | https://assets.warhammer-community.com/eng_09-12_kill_team_approved_ops_2026_key_downloads_tournament_companion-vhztk7wb6x-msxmxtfjb5.pdf | oficial |
| WHC-DIC26 | The Kill Team rules update – December 2026 | artículo | 2 dic 2026 | https://www.warhammer-community.com/en-gb/articles/nvmk1oyg/the-kill-team-rules-update-december-2026/ | oficial |
| WHC-AO26 | Shake up your games with Kill Team Approved Ops 2026 | artículo | 4 dic 2026 | https://www.warhammer-community.com/en-gb/articles/kgxjgcwa/shake-up-your-games-with-kill-team-approved-ops-2026/ | oficial |
| WHC-OCT26 | Kill Team: October Update | artículo | 28 oct 2026 | https://www.warhammer-community.com/en-gb/articles/k04goqrk/kill-team-october-update/ | oficial |
| WHC-DL | Página de descargas de Kill Team | — | — | https://www.warhammer-community.com/en-gb/downloads/kill-team/ | oficial (se carga con JavaScript; los PDF se ubicaron por sus enlaces directos) |
| WAHA-CORE | Wahapedia, Core Rules (Kill Team 3.ª ed.) | dic 2026 | — | https://wahapedia.ru/kill-team3/the-rules/core-rules/ | apoyo |
| WAHA-KZ | Wahapedia, Killzones | dic 2026 | — | https://wahapedia.ru/kill-team3/the-rules/killzones | apoyo |
| WAHA-UE | Wahapedia, Universal Equipment | dic 2026 | — | https://wahapedia.ru/kill-team3/the-rules/universal-equipment | apoyo |
| WAHA-AO26 | Wahapedia, Approved Ops 2026 | dic 2026 | — | https://wahapedia.ru/kill-team3/the-rules/approved-ops-2026/ | apoyo |
| ROT | Can I Shoot It? (rotación por temporada) | consultado dic 2026 | — | https://canishoot.it/rotation | apoyo |

El **Core Book** completo no es descarga gratuita. Lo que no está en LITE ni en CRUL-N26 se tomó de WAHA-CORE/WAHA-KZ y va marcado como apoyo en `reglas-generales.md`.

## Reglas de equipo

Cada archivo de `equipos/<slug>.json` lista en `fuentes` el PDF oficial de reglas de equipo usado (con su fecha de archivo y su errata) y, cuando hizo falta, la página de Wahapedia como apoyo. El resumen por equipo está en [equipos/INDICE.md](equipos/INDICE.md).

## Qué equipos son competitivos

Formato **Classified** de Approved Ops 2026 (AO26-TC). Los equipos de una temporada salen de Classified cuando rota; siguen recibiendo erratas.

- **Bheta-Decima:** Blades of Khaine, Brood Brothers, Chaos Cult, Hernkyn Yaegirs, Inquisitorial Agents, Mandrakes, Nemesis Claw, Scout Squad.
- **Volkus:** Angels of Death, Battleclade, Goremongers, Plague Marines, Ratlings, Raveners, Sanctifiers, Tempestus Aquilons, Vespid Stingwings, Wrecka Krew.
- **Tomb World:** Canoptek Circle, Celestian Insidiants, Deathwatch, Exodite Dragon Masters, Murderwing, Spectre Squad, Wolf Scouts, XV26 Stealth Battlesuits.
- **Armageddon:** Legion of the Damned, Nobz Mob.

Fuera de Classified (siguen en la app): Octarius (Blooded, Corsair Voidscarred, Death Korps, Elucidian Starstriders, Gellerpox Infected, Hunter Clade, Kommandos, Legionaries, Novitiates, Pathfinders, Phobos Strike Team, Void-Dancer Troupe, Warpcoven, Wyrmblade) y Gallowdark (Exaction Squad, Farstalker Kinband, Fellgor Ravagers, Hand of the Archon, Hearthkyn Salvagers, Hierotek Circle, Imperial Navy Breachers, **Kasrkin**).

El reparto por temporada viene de ROT (apoyo); los nombres de las temporadas y la lista vienen de AO26-TC, cuyo PDF se lee desordenado. Nota: Kasrkin ya no es Classified desde la rotación de diciembre de 2026, pero un Agente Inquisitorial puede requisar operativos Kasrkin.
