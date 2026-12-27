import type {
  FactionPloy,
  OperativeRule,
  OperativeTemplate,
} from "../types/game";
import { FACTION_IMAGES_MANIFEST } from "./factionImagesManifest";

export interface RealFactionRosterBundle {
  slug: string;
  teamSize: number;
  archetypesEs: string;
  factionRules: OperativeRule[];
  ploys: FactionPloy[];
  operatives: OperativeTemplate[];
}

function validateManifestPortraits(
  slug: string,
  operatives: OperativeTemplate[],
): OperativeTemplate[] {
  const list = FACTION_IMAGES_MANIFEST[slug] ?? [];
  if (list.length === 0) return operatives;
  return operatives.map((op, idx) => ({
    ...op,
    portraitUrl: !op.portraitUrl || list.includes(op.portraitUrl)
      ? op.portraitUrl
      : list[idx % list.length],
  }));
}

const RAW_ROSTERS: Record<string, RealFactionRosterBundle> = {
  "angels-of-death": {
    "slug": "angels-of-death",
    "teamSize": 6,
    "archetypesEs": "Seguridad / Buscar y Destruir",
    "factionRules": [
      {
        "name": "Astartes",
        "description": "En cada activación puede hacer dos acciones de Disparar o dos de Combatir. Si dispara dos veces, al menos una debe ser con arma bólter (arma a distancia con «bólter» en el nombre); si las dos son con rifle bólter de francotirador o con bólter pesado, la segunda cuesta 1 PA más. Puede contraactuar con cualquier orden."
      },
      {
        "name": "Tácticas de Capítulo",
        "description": "Al elegir el comando seleccionas una táctica primaria y una secundaria para todos tus Ángeles de la Muerte durante la batalla. Repetir la misma no se acumula. En campaña o torneo se mantienen las mismas en todas las batallas. Agresivos: sus armas cuerpo a cuerpo tienen Desgarradora. Duelistas: al combatir o replicar, cada éxito normal puede bloquear un crítico sin resolver, salvo que el arma enemiga tenga Brutal. Resueltos: puedes ignorar los cambios a su LPA y no les afecta Choque. Sigilosos: al dispararles, si retienen alguna salvación por cobertura, retienen una más o convierten una en crítica (no se suma a la mejora por terreno elevado). Móviles: Retirarse cuesta 1 PA menos y pueden Cargar estando en contacto con un enemigo y salir de ese contacto. Resistentes: al dispararles, sus dados de defensa de 5+ son críticos. Tiradores: si en la activación no cargaron, se retiraron ni se reposicionaron, sus armas bólter tienen Preciso 1 y Severo al disparar. Especialistas en asedio: sus armas a distancia tienen Saturación y, al combatir o replicar, los enemigos no pueden apoyar."
      }
    ],
    "ploys": [
      { "id": "angels-of-death-strat-1", "name": "Doctrina de combate", "kind": "strategy", "cpCost": 1, "description": "Elige una doctrina; las armas de tus Ángeles de la Muerte tienen Equilibrado mientras la cumplan. Devastadora: al disparar a un agente a más de 6″. Táctica: al disparar a un agente a 6″ o menos. Asalto: al combatir o replicar." },
      { "id": "angels-of-death-strat-2", "name": "Indomitus", "kind": "strategy", "cpCost": 1, "description": "Cuando disparen a uno de tus Ángeles de la Muerte, si sacas dos o más fallos puedes descartar uno para retener otro como éxito normal." },
      { "id": "angels-of-death-strat-3", "name": "Y no conocerán el miedo", "kind": "strategy", "cpCost": 1, "description": "Puedes ignorar los cambios a las estadísticas de tus Ángeles de la Muerte por estar Heridos, incluidas las de sus armas." },
      { "id": "angels-of-death-strat-4", "name": "Tácticas adaptativas", "kind": "strategy", "cpCost": 1, "description": "Cambia tu Táctica de Capítulo secundaria. Al final del punto de inflexión vuelve la original." },
      { "id": "angels-of-death-fire-5", "name": "Ajustar doctrina", "kind": "firefight", "cpCost": 1, "description": "En la activación de un Ángel de la Muerte, antes o después de una acción: si ya usaste Doctrina de combate en este punto de inflexión, cambia la doctrina elegida." },
      { "id": "angels-of-death-fire-6", "name": "Ira de la venganza", "kind": "firefight", "cpCost": 1, "description": "Cuando un Ángel de la Muerte contraactúa, puede hacer gratis una acción adicional de 1 PA, distinta de la otra." },
      { "id": "angels-of-death-fire-7", "name": "Fisiología transhumana", "kind": "firefight", "cpCost": 1, "description": "Cuando disparen a un Ángel de la Muerte, al tirar los dados de defensa puedes retener uno de tus éxitos normales como crítico." },
      { "id": "angels-of-death-fire-8", "name": "Asalto de choque", "kind": "firefight", "cpCost": 1, "description": "Al combatir con un Ángel de la Muerte que cargó en la misma activación, antes de resolver los dados: hasta el final de la acción su arma cuerpo a cuerpo tiene Choque y su primer golpe hace 1 de daño más (máximo 7)." }
    ],
    "operatives": [
      {
        "id": "aod-captain",
        "name": "Capitán Marine Espacial",
        "codename": "",
        "role": "Líder de choque frontal",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 15,
        "baseMm": 40,
        "portraitUrl": "/operatives/angels-of-death/op-01.jpg",
        "weapons": [
          {
            "id": "aod-captain-w1",
            "name": "Pistola de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "aod-captain-w2",
            "name": "Pistola de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "aod-captain-w3",
            "name": "Puño de energía",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 7,
            "rules": [
              "Brutal"
            ]
          }
        ],
        "rules": [
          {
            "name": "Líder heroico",
            "description": "Una vez por punto de inflexión puedes hacer una de estas cosas: usar por 0 PM un ardid de tiroteo sobre este agente (no Repetición de mando); usar Doctrina de combate al activar a un Ángel de la Muerte pagando su coste, si no la usaste ya en este punto de inflexión; o usar Ajustar doctrina por 0 PM. Las dos últimas exigen que esté en la zona de aniquilación y sin enemigos en contacto."
          },
          {
            "name": "Halo de Hierro",
            "description": "Una vez por batalla, cuando un dado de ataque le inflija daño normal, puedes ignorar ese daño."
          }
        ],
        "keywords": [
          "Ángeles de la Muerte",
          "Imperium",
          "Líder de choque frontal"
        ]
      },
      {
        "id": "aod-assault-sgt",
        "name": "Sargento Intercesor de Asalto",
        "codename": "",
        "role": "Líder de asalto cuerpo a cuerpo",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 15,
        "baseMm": 32,
        "portraitUrl": "/operatives/angels-of-death/op-02.jpg",
        "weapons": [
          {
            "id": "aod-assault-sgt-w1",
            "name": "Lanzallamas de mano",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Saturación",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "aod-assault-sgt-w2",
            "name": "Pistola bólter pesada",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "aod-assault-sgt-w3",
            "name": "Pistola de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "aod-assault-sgt-w4",
            "name": "Pistola de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "aod-assault-sgt-w5",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "aod-assault-sgt-w6",
            "name": "Puño de energía",
            "kind": "melee",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 7,
            "rules": [
              "Brutal"
            ]
          },
          {
            "id": "aod-assault-sgt-w7",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "aod-assault-sgt-w8",
            "name": "Martillo trueno",
            "kind": "melee",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Choque",
              "Aturdidor"
            ]
          }
        ],
        "rules": [
          {
            "name": "Guerra doctrinal",
            "description": "Si está en la zona de aniquilación, las opciones Asalto y Táctica de Doctrina de combate te cuestan 0 PM, una vez por batalla cada una."
          },
          {
            "name": "Veterano del Capítulo",
            "description": "Si despliegas a este agente, al final de la selección de agentes elige una Táctica de Capítulo adicional para él durante la batalla. No hace falta repetirla en campaña o torneo."
          }
        ],
        "keywords": [
          "Ángeles de la Muerte",
          "Imperium",
          "Líder de asalto cuerpo a cuerpo"
        ]
      },
      {
        "id": "aod-grenadier",
        "name": "Granadero Intercesor de Asalto",
        "codename": "",
        "role": "Especialista en granadas y asalto",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/angels-of-death/op-03.jpg",
        "weapons": [
          {
            "id": "aod-grenadier-w1",
            "name": "Pistola bólter pesada",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "aod-grenadier-w2",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Granadero",
            "description": "Puede usar granadas de fragmentación y krak (equipo universal) sin gastar los usos limitados del equipo. Con ellas mejora en 1 el Impacto."
          }
        ],
        "keywords": [
          "Ángeles de la Muerte",
          "Imperium",
          "Especialista en granadas y asalto"
        ]
      },
      {
        "id": "aod-eliminator",
        "name": "Francotirador Eliminador",
        "codename": "",
        "role": "Tirador sigiloso de largo alcance",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 12,
        "baseMm": 40,
        "portraitUrl": "/operatives/angels-of-death/op-04.jpg",
        "weapons": [
          {
            "id": "aod-eliminator-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "aod-eliminator-w2",
            "name": "Rifle bólter de francotirador (ejecutor)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Pesada (solo Carrera)",
              "Saturación",
              "Buscar ligera",
              "Silenciosa"
            ]
          },
          {
            "id": "aod-eliminator-w3",
            "name": "Rifle bólter de francotirador (hiperfragmentación)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Área 1\"",
              "Pesada (solo Carrera)",
              "Silenciosa"
            ]
          },
          {
            "id": "aod-eliminator-w4",
            "name": "Rifle bólter de francotirador (mortis)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada (solo Carrera)",
              "Penetración 1",
              "Silenciosa"
            ]
          },
          {
            "id": "aod-eliminator-w5",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Capa de Camuflaje",
            "description": "Al dispararle se ignora Saturación. Tiene la Táctica de Capítulo Sigilosos; si además la elegiste para el comando, puedes usar sus dos opciones: retener dos salvaciones por cobertura, una normal y una crítica."
          },
          {
            "name": "Ópticas",
            "description": "1 PA. Hasta el inicio de su siguiente activación, los enemigos no pueden estar oscurecidos cuando dispara. No puede hacerla en contacto con un enemigo."
          }
        ],
        "keywords": [
          "Ángeles de la Muerte",
          "Imperium",
          "Tirador sigiloso de largo alcance"
        ]
      },
      {
        "id": "aod-heavy-gunner",
        "name": "Artillero Intercesor Pesado",
        "codename": "",
        "role": "Fuego de supresión pesado",
        "apl": 3,
        "mov": 5,
        "save": 3,
        "wounds": 18,
        "baseMm": 40,
        "portraitUrl": "/operatives/angels-of-death/op-05.jpg",
        "weapons": [
          {
            "id": "aod-heavy-gunner-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "aod-heavy-gunner-w2",
            "name": "Bólter pesado (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "aod-heavy-gunner-w3",
            "name": "Bólter pesado (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Críticos de penetración 1",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "aod-heavy-gunner-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Ángeles de la Muerte",
          "Imperium",
          "Fuego de supresión pesado"
        ]
      },
      {
        "id": "aod-intercessor-gunner",
        "name": "Artillero Intercesor",
        "codename": "",
        "role": "Apoyo táctico y lanzagranadas",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/angels-of-death/op-06.jpg",
        "weapons": [
          {
            "id": "aod-intercessor-gunner-w1",
            "name": "Rifle bólter automático",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Ráfaga 1\""
            ]
          },
          {
            "id": "aod-intercessor-gunner-w2",
            "name": "Lanzagranadas auxiliar (fragmentación)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Área 2\""
            ]
          },
          {
            "id": "aod-intercessor-gunner-w3",
            "name": "Lanzagranadas auxiliar (perforante)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "aod-intercessor-gunner-w4",
            "name": "Rifle bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "aod-intercessor-gunner-w5",
            "name": "Rifle bólter Stalker (pesado)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Letal 5+",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "aod-intercessor-gunner-w6",
            "name": "Rifle bólter Stalker (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "aod-intercessor-gunner-w7",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Ángeles de la Muerte",
          "Imperium",
          "Apoyo táctico y lanzagranadas"
        ]
      },
      {
        "id": "aod-intercessor-warrior",
        "name": "Guerrero Intercesor",
        "codename": "",
        "role": "Infanteria táctica de linea",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/angels-of-death/op-07.jpg",
        "weapons": [
          {
            "id": "aod-intercessor-warrior-w1",
            "name": "Rifle bólter automático",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Ráfaga 1\""
            ]
          },
          {
            "id": "aod-intercessor-warrior-w2",
            "name": "Rifle bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "aod-intercessor-warrior-w3",
            "name": "Rifle bólter Stalker (pesado)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Letal 5+",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "aod-intercessor-warrior-w4",
            "name": "Rifle bólter Stalker (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "aod-intercessor-warrior-w5",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Ángeles de la Muerte",
          "Imperium",
          "Infanteria táctica de linea"
        ]
      },
      {
        "id": "aod-assault-warrior",
        "name": "Guerrero Intercesor de Asalto",
        "codename": "",
        "role": "Infanteria de choque cuerpo a cuerpo",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/angels-of-death/op-08.jpg",
        "weapons": [
          {
            "id": "aod-assault-warrior-w1",
            "name": "Pistola bólter pesada",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "aod-assault-warrior-w2",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Ángeles de la Muerte",
          "Imperium",
          "Infanteria de choque cuerpo a cuerpo"
        ]
      },
      {
        "id": "angels-of-death-intercessor-sergeant",
        "name": "Sargento Intercesor",
        "codename": "",
        "role": "Líder de fuego táctico",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 15,
        "baseMm": 32,
        "portraitUrl": "/operatives/angels-of-death/op-of-01.jpg",
        "weapons": [
          { "id": "angels-of-death-intercessor-sergeant-w1", "name": "Rifle bólter automático", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Ráfaga 1\""] },
          { "id": "angels-of-death-intercessor-sergeant-w2", "name": "Rifle bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Críticos de penetración 1"] },
          { "id": "angels-of-death-intercessor-sergeant-w3", "name": "Rifle bólter Stalker (pesado)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 5, "rules": ["Pesada (solo Carrera)", "Letal 5+", "Críticos de penetración 1"] },
          { "id": "angels-of-death-intercessor-sergeant-w4", "name": "Rifle bólter Stalker (en movimiento)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": [] },
          { "id": "angels-of-death-intercessor-sergeant-w5", "name": "Espada sierra", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": [] },
          { "id": "angels-of-death-intercessor-sergeant-w6", "name": "Puños", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": [] },
          { "id": "angels-of-death-intercessor-sergeant-w7", "name": "Puño de energía", "kind": "melee", "atk": 4, "hit": 4, "dmgNormal": 5, "dmgCrit": 7, "rules": ["Brutal"] },
          { "id": "angels-of-death-intercessor-sergeant-w8", "name": "Arma de energía", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 6, "rules": ["Letal 5+"] },
          { "id": "angels-of-death-intercessor-sergeant-w9", "name": "Martillo trueno", "kind": "melee", "atk": 4, "hit": 4, "dmgNormal": 5, "dmgCrit": 6, "rules": ["Choque", "Aturdidor"] }
        ],
        "rules": [
          { "name": "Guerra doctrinal", "description": "Si está en la zona de aniquilación, las opciones Devastadora y Táctica de Doctrina de combate te cuestan 0 PM, una vez por batalla cada una." },
          { "name": "Veterano del Capítulo", "description": "Si despliegas a este agente, al final de la selección de agentes elige una Táctica de Capítulo adicional para él durante la batalla. No hace falta repetirla en campaña o torneo." }
        ],
        "keywords": ["Ángeles de la Muerte", "Imperium", "Líder de fuego táctico"]
      }
    ]
  },
  "battleclade": {
    "slug": "battleclade",
    "teamSize": 10,
    "archetypesEs": "Infiltración / Reconocimiento",
    "factionRules": [
      { "name": "Red Noosférica", "description": "Una vez por activación de un servidor amigo, antes o después de una acción, puedes gastar 1 PA para TRANSFERIR ENERGÍA. Tras esa activación, otro servidor amigo puede hacer un CONTRAATAQUE DE RED antes de que actúe el rival: elige orden y hace gratis una acción de 1 PA sin moverse más de 2\". No necesita orden En guardia; nadie contraataca dos veces por punto de inflexión; operativos con LPA menor que 2 no pueden usar esta regla." }
    ],
    "ploys": [
      { "id": "battleclade-strat-1", "name": "Deber de Recuperación", "kind": "strategy", "cpCost": 1, "description": "Una vez por acción, la repetición de mando cuesta 0 PM si la tirada es de un operativo propio que disputa un objetivo o tu marcador de misión." },
      { "id": "battleclade-strat-2", "name": "Encantamiento del Alma de Hierro", "kind": "strategy", "cpCost": 1, "description": "Cuando un dado de ataque inflige 3 o más de daño a un operativo propio, tira 1D6: con 4+ resta 1 a ese daño." },
      { "id": "battleclade-strat-3", "name": "Posesión Noosférica", "kind": "strategy", "cpCost": 1, "description": "APOYO. Servidores propios a 6\" de un Auto-Proxy o del Supervisor amigos ganan Preciso 1 (alcance +3\" si ese operativo controla tu dispositivo de comunicaciones)." },
      { "id": "battleclade-strat-4", "name": "Adquisición Prioritaria", "kind": "strategy", "cpCost": 1, "description": "Elige un objetivo o tu marcador de misión: el LPA total de tus operativos que lo disputan cuenta 1 más para controlarlo, y los que estén a 3\" de él ganan +1 Atq cuerpo a cuerpo (máx. 4)." },
      { "id": "battleclade-fire-5", "name": "Acceso Remoto", "kind": "firefight", "cpCost": 1, "description": "Durante la activación de un Tecnosacerdote propio, una vez: puede hacer una acción de misión con el marcador a 4\" en vez de en su alcance de control, si ningún enemigo lo disputa (puedes ignorar a los enemigos en alcance de control de otros Battleclade), u Accionar escotilla a 4\" del acceso." },
      { "id": "battleclade-fire-6", "name": "Súplica Autoférrica", "kind": "firefight", "cpCost": 1, "description": "Cuando disparan a un Tecnosacerdote propio, ignora la regla Penetración en esa secuencia." },
      { "id": "battleclade-fire-7", "name": "Exorcismo de Sistema", "kind": "firefight", "cpCost": 1, "description": "Al ir a activar un operativo propio, quítale un efecto o cambio de atributo que le haya aplicado el rival; no cura heridas, ni ignora los efectos de estar herido, ni quita reglas del pack de misión." },
      { "id": "battleclade-fire-8", "name": "Sustitución Servil", "kind": "firefight", "cpCost": 1, "description": "Cuando atacan a un Tecnosacerdote propio (disparo o combate), un servidor propio visible y a 3\" pasa a ser el objetivo; en disparo solo tiene cobertura u oscurecimiento si el original lo tenía. No afecta a Área ni Ráfaga." }
    ],
    "operatives": [
      {
        "id": "bc-technoarcheologist",
        "name": "Tecnoarqueólogo",
        "codename": "",
        "role": "Líder tecnosacerdote y buscador de reliquias",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/battleclade/op-01.jpg",
        "weapons": [
          {
            "id": "bc-technoarcheologist-w1",
            "name": "Pistola de erradicación",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 2,
            "rules": [
              "Alcance 8\"",
              "1\" Devastadora 3",
              "Letal 5+"
            ]
          },
          {
            "id": "bc-technoarcheologist-w2",
            "name": "Garra servoarco",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Severo",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Buscador de Arcanos Divinos", "description": "Gambito estratégico: puede cambiar su orden y/o hacer gratis Omniescáner, Retroceder, Colocar marcador, Recoger marcador, Reposicionar o una acción de misión. Si Retrocede o Reposiciona sin llevar marcador, debe acabar en tu zona de despliegue (o lo más cerca posible) o con un objetivo o tu marcador de misión en su alcance de control." },
          { "name": "Omniescáner", "description": "Marca un enemigo visible o a 8\"; tus operativos que le disparan, combaten o responden ganan Incesante. No dentro de alcance de control enemigo." }
        ],
        "keywords": [
          "Clado de Batalla",
          "Imperium",
          "Líder tecnosacerdote y buscador de reliquias"
        ]
      },
      {
        "id": "bc-underseer",
        "name": "Subcapataz Servidor",
        "codename": "",
        "role": "Coordinador de red noética",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/battleclade/op-02.jpg",
        "weapons": [
          {
            "id": "bc-underseer-w1",
            "name": "Pistola de radio artesanal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Equilibrado",
              "Desgarradora"
            ]
          },
          {
            "id": "bc-underseer-w2",
            "name": "Púas de datos",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Acumulador Datacoronal", "description": "APOYO: tira 1D3 por los operativos propios a 6\" de él o de un Auto-Proxy; si el resultado no supera los objetivos que disputan, ganas 1 PM. No en alcance de control enemigo." },
          { "name": "Anulación de Red", "description": "APOYO: un servidor amigo a 6\" de él o de un Auto-Proxy hace al instante un Contraataque de Red (sin Transferir Energía) o un Correr gratis; hasta dos veces por activación, con un servidor distinto cada vez. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Clado de Batalla",
          "Imperium",
          "Coordinador de red noética"
        ]
      },
      {
        "id": "bc-autoproxy",
        "name": "Servidor Auto-Proxy",
        "codename": "",
        "role": "Retransmisor noético y choque cercano",
        "apl": 2,
        "mov": 5,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/battleclade/op-03.jpg",
        "weapons": [
          {
            "id": "bc-autoproxy-w1",
            "name": "Aguijón táser",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Ojo Aquiliano", "description": "Si un operativo propio dispara a un enemigo visible para este, sus armas a distancia ganan Saturación (no si este está en alcance de control enemigo)." },
          { "name": "Mirada del Omnissiah", "description": "Elige un enemigo visible: hasta fin del punto de inflexión, al dispararle tus operativos ganan Buscar ligera y el enemigo no puede estar oscurecido. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Clado de Batalla",
          "Imperium",
          "Retransmisor noético y choque cercano"
        ]
      },
      {
        "id": "bc-breacher",
        "name": "Servidor Breacher",
        "codename": "",
        "role": "Demolición de blindaje y asalto cerrado",
        "apl": 2,
        "mov": 5,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/battleclade/op-04.jpg",
        "weapons": [
          {
            "id": "bc-breacher-w1",
            "name": "Cortador láser (a quemarropa)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 2\"",
              "Letal 5+",
              "Penetración 2"
            ]
          },
          {
            "id": "bc-breacher-w2",
            "name": "Cortador láser (corto alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 6\"",
              "Letal 5+"
            ]
          },
          {
            "id": "bc-breacher-w3",
            "name": "Pinza hidráulica y cortador láser",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Brecha", "description": "Coloca un marcador de Brecha junto a un elemento de terreno en su alcance de control; partes de hasta 1\" de grosor a 1\" del marcador son accesibles. No en alcance de control enemigo ni sin terreno en su alcance de control." }
        ],
        "keywords": [
          "Clado de Batalla",
          "Imperium",
          "Demolición de blindaje y asalto cerrado"
        ]
      },
      {
        "id": "bc-technomedic",
        "name": "Servidor Tecnomédico",
        "codename": "",
        "role": "Reparacion cibernetica y soporte médico",
        "apl": 2,
        "mov": 5,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/battleclade/op-05.jpg",
        "weapons": [
          {
            "id": "bc-technomedic-w1",
            "name": "Garra servoquirúrgica",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Matriz de Mecanosutura", "description": "Una vez por punto de inflexión, si otro operativo propio visible a 3\" va a quedar incapacitado (y ninguno está en alcance de control enemigo), queda con 1 herida y no puede caer en esa acción; después hace un Correr gratis hasta el alcance de control de este. No si este es objetivo del mismo disparo. Si ocurre durante la activación del salvado, esta termina." },
          { "name": "Reparación Expeditiva", "description": "Un operativo propio en su alcance de control recupera 1D3+3 heridas (no el salvado por Matriz de Mecanosutura ese punto de inflexión). No en alcance de control enemigo." }
        ],
        "keywords": [
          "Clado de Batalla",
          "Imperium",
          "Reparacion cibernetica y soporte médico"
        ]
      },
      {
        "id": "bc-combat-servitor",
        "name": "Servidor de Combate",
        "codename": "",
        "role": "Asalto con armamento térmico y garra",
        "apl": 2,
        "mov": 5,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/battleclade/op-06.jpg",
        "weapons": [
          {
            "id": "bc-combat-servitor-w1",
            "name": "Ignitor incendina",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\"",
              "Saturación",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "bc-combat-servitor-w2",
            "name": "Rifle de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "bc-combat-servitor-w3",
            "name": "Bláster de fósforo",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Área 1\"",
              "Severo"
            ]
          },
          {
            "id": "bc-combat-servitor-w4",
            "name": "Servogarra",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Clado de Batalla",
          "Imperium",
          "Asalto con armamento térmico y garra"
        ]
      },
      {
        "id": "bc-gun-servitor",
        "name": "Servidor Artillero",
        "codename": "",
        "role": "Plataforma de fuego pesado",
        "apl": 2,
        "mov": 5,
        "save": 4,
        "wounds": 11,
        "baseMm": 32,
        "portraitUrl": "/operatives/battleclade/op-07.jpg",
        "weapons": [
          {
            "id": "bc-gun-servitor-w1",
            "name": "Rifle de arco pesado",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Pesada (solo Carrera)",
              "Penetración 1",
              "Aturdidor"
            ]
          },
          {
            "id": "bc-gun-servitor-w2",
            "name": "Bólter pesado (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "bc-gun-servitor-w3",
            "name": "Bólter pesado (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Críticos de penetración 1",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "bc-gun-servitor-w4",
            "name": "Garra augmética",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Brutal"
            ]
          }
        ],
        "rules": [],
        "keywords": [
          "Clado de Batalla",
          "Imperium",
          "Plataforma de fuego pesado"
        ]
      }
    ]
  },
  "blades-of-khaine": {
    "slug": "blades-of-khaine",
    "teamSize": 8,
    "archetypesEs": "Buscar y Destruir / Seguridad / Reconocimiento / Infiltración",
    "factionRules": [
      { "name": "Técnicas de Aspecto", "description": "Cada técnica pertenece a un Aspecto y solo la usa un operativo de ese Aspecto. Máximo una técnica por activación o contraacción, y cada técnica una vez por punto de inflexión (dos veces si todo el equipo es del mismo Aspecto)." },
      { "name": "La Aflicción (Banshee)", "description": "Si tras una Carga incapacita al enemigo y queda fuera de alcance de control de enemigos, puede hacer otra Carga gratis con el movimiento sobrante (hasta dos Cargas en la activación). Solo si no ha hecho otras acciones antes en esa activación." },
      { "name": "Grito que Roba (Banshee)", "description": "Al combatir o replicar, resuelve un éxito antes de empezar y debe usarse para bloquear." },
      { "name": "Alarido que Mata (Banshee)", "description": "Al Disparar puede usar un arma a distancia especial: Atq 5, Imp 3+, Daño 1/2, Alcance 6\", Saturación, Buscar ligera, Aturdidor, Ráfaga 1\"." },
      { "name": "Lluvia de Lágrimas (Banshee)", "description": "Cuando combate, tras golpear con un crítico a un enemigo que sobrevive, termina la secuencia y hace un Retroceder gratis de hasta 3\"." },
      { "name": "Acrobacia (Banshee)", "description": "Durante una acción de movimiento ignora distancia vertical, puede atravesar y moverse dentro del alcance de control enemigo y salir de él al Cargar; la Carga queda limitada a su Mov." },
      { "name": "Vigilancia del Vengador", "description": "Al Disparar con catapulta shuriken (o gemela), el arma gana Letal 5+ en esa acción." },
      { "name": "Inquebrantable, Inamovible (Vengador)", "description": "Cuando le disparan y saca dos o más fallos en defensa, descarta uno para convertir otro en éxito normal." },
      { "name": "Huracán Cortante (Vengador)", "description": "Durante un Reposicionar puede Disparar con un arma shuriken y luego seguir con el movimiento sobrante." },
      { "name": "Muerte de Mil Filos (Vengador)", "description": "Al Disparar con catapulta shuriken (o gemela), el arma gana Ráfaga 2\" pero solo un objetivo secundario." },
      { "name": "Furia de la Llama Moribunda (Vengador)", "description": "Hasta su siguiente activación ignora los cambios de atributos por estar herido (incluidas sus armas)." },
      { "name": "Golpear y Desvanecerse (Escorpión)", "description": "Si incapacita a un enemigo al combatir o replicar y queda a más de 3\" de enemigos, pasa a orden Oculto y hace un Correr gratis." },
      { "name": "Ojo del Escorpión", "description": "Al Disparar con pistola shuriken, el arma gana Buscar ligera en esa acción." },
      { "name": "Acecho Paciente, Golpe Súbito (Escorpión)", "description": "Al Reposicionar desde orden Oculto puede pasar por el alcance de control enemigo (sin terminar ahí) e infligir D3+2 de daño a un enemigo junto al que pasó." },
      { "name": "Golpes Despiadados (Escorpión)", "description": "La primera vez que golpea con un crítico en un combate, su arma cuerpo a cuerpo gana Choque hasta el final de la secuencia." },
      { "name": "Uno con la Penumbra (Escorpión)", "description": "Hasta su siguiente activación, con orden Oculto y en cobertura no puede ser elegido como objetivo válido salvo desde 2\" o menos." }
    ],
    "ploys": [
      { "id": "blades-of-khaine-strat-1", "name": "Prevenidos", "kind": "strategy", "cpCost": 1, "description": "Cuando disparan a un operativo amigo que está preparado, repites los dados de defensa que muestren un resultado elegido." },
      { "id": "blades-of-khaine-strat-2", "name": "Danza de la Muerte", "kind": "strategy", "cpCost": 1, "description": "Intercambia la posición de dos operativos amigos visibles entre sí y a 6\" o menos." },
      { "id": "blades-of-khaine-strat-3", "name": "Aplomo Implacable", "kind": "strategy", "cpCost": 1, "description": "Al combatir contra un enemigo preparado, las armas cuerpo a cuerpo amigas ganan Incesante." },
      { "id": "blades-of-khaine-strat-4", "name": "Venganza de Khaine", "kind": "strategy", "cpCost": 1, "description": "Al disparar a un enemigo ya activado, las armas a distancia amigas ganan Incesante." },
      { "id": "blades-of-khaine-fire-5", "name": "Viento de Filos", "kind": "firefight", "cpCost": 1, "description": "Un operativo amigo puede hacer dos acciones de Combatir en su activación." },
      { "id": "blades-of-khaine-fire-6", "name": "Lluvia de Estrellas", "kind": "firefight", "cpCost": 1, "description": "Un operativo amigo puede hacer dos acciones de Disparar en su activación." },
      { "id": "blades-of-khaine-fire-7", "name": "Luz Menguante", "kind": "firefight", "cpCost": 1, "description": "Durante la activación de un operativo amigo, antes o después de una acción, puede hacer Retroceder con 1 PA menos." },
      { "id": "blades-of-khaine-fire-8", "name": "Desdén", "kind": "firefight", "cpCost": 1, "description": "Cuando un operativo amigo replica o recibe disparos, el rival no puede repetir dados de ataque." }
    ],
    "operatives": [
      {
        "id": "bok-dire-avenger-exarch",
        "name": "Exarca Vengador Implacable",
        "codename": "",
        "role": "Líder táctico de fuego y defensa",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/blades-of-khaine/op-01.jpg",
        "weapons": [
          {
            "id": "bok-dire-avenger-exarch-w1",
            "name": "Catapulta shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora"
            ]
          },
          {
            "id": "bok-dire-avenger-exarch-w2",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "bok-dire-avenger-exarch-w3",
            "name": "Catapulta shuriken gemela",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Desgarradora"
            ]
          },
          {
            "id": "bok-dire-avenger-exarch-w4",
            "name": "Espada implacable",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Letal 5+",
              "Desgarradora"
            ]
          },
          {
            "id": "bok-dire-avenger-exarch-w5",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "bok-dire-avenger-exarch-w6",
            "name": "Culatas",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "bok-dire-avenger-exarch-w7",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Exarca", "description": "Puede hacer dos acciones de Disparar o dos de Combatir en su activación." },
          { "name": "Tácticas Defensivas", "description": "Sus armas ganan Equilibrado cuando disputa un objetivo o dispara a un enemigo que disputa uno." },
          { "name": "Escudo Destellante", "description": "Solo con esa opción: quien dispare a un amigo visible y a 2\" o menos del portador ignora Penetración." }
        ],
        "keywords": [
          "Filos de Khaine",
          "Xenos",
          "Líder táctico de fuego y defensa"
        ]
      },
      {
        "id": "bok-dire-avenger-warrior",
        "name": "Guerrero Vengador Implacable",
        "codename": "",
        "role": "Fusilero de Senda del Aspecto",
        "apl": 3,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/blades-of-khaine/op-02.jpg",
        "weapons": [
          {
            "id": "bok-dire-avenger-warrior-w1",
            "name": "Catapulta shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora"
            ]
          },
          {
            "id": "bok-dire-avenger-warrior-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Tácticas Defensivas", "description": "Sus armas ganan Equilibrado cuando disputa un objetivo o dispara a un enemigo que disputa uno." }
        ],
        "keywords": [
          "Filos de Khaine",
          "Xenos",
          "Fusilero de Senda del Aspecto"
        ]
      },
      {
        "id": "bok-banshee-exarch",
        "name": "Exarca Banshee Aullante",
        "codename": "",
        "role": "Líder duelista de asalto veloz",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/blades-of-khaine/op-03.jpg",
        "weapons": [
          {
            "id": "bok-banshee-exarch-w1",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "bok-banshee-exarch-w2",
            "name": "Triskele (lanzamiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\"",
              "Desgarradora",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "bok-banshee-exarch-w3",
            "name": "Ejecutora",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 7,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "bok-banshee-exarch-w4",
            "name": "Espadas espejo",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Incesante",
              "Letal 5+"
            ]
          },
          {
            "id": "bok-banshee-exarch-w5",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "bok-banshee-exarch-w6",
            "name": "Triskele (corte)",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Exarca", "description": "Puede hacer dos acciones de Disparar o dos de Combatir en su activación." },
          { "name": "Máscara Banshee", "description": "Mientras combate, las armas cuerpo a cuerpo del enemigo empeoran 1 su Imp (no acumulable con estar herido)." }
        ],
        "keywords": [
          "Filos de Khaine",
          "Xenos",
          "Líder duelista de asalto veloz"
        ]
      },
      {
        "id": "bok-banshee-warrior",
        "name": "Guerrera Banshee Aullante",
        "codename": "",
        "role": "Especialista de choque cuerpo a cuerpo",
        "apl": 3,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/blades-of-khaine/op-04.jpg",
        "weapons": [
          {
            "id": "bok-banshee-warrior-w1",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "bok-banshee-warrior-w2",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Máscara Banshee", "description": "Mientras combate, las armas cuerpo a cuerpo del enemigo empeoran 1 su Imp (no acumulable con estar herido)." }
        ],
        "keywords": [
          "Filos de Khaine",
          "Xenos",
          "Especialista de choque cuerpo a cuerpo"
        ]
      },
      {
        "id": "bok-scorpion-exarch",
        "name": "Exarca Escorpión Asesino",
        "codename": "",
        "role": "Líder infiltrador de emboscada",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/blades-of-khaine/op-05.jpg",
        "weapons": [
          {
            "id": "bok-scorpion-exarch-w1",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "bok-scorpion-exarch-w2",
            "name": "Pistolas shuriken gemelas",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Incesante",
              "Desgarradora"
            ]
          },
          {
            "id": "bok-scorpion-exarch-w3",
            "name": "Hoja mordiente",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Desgarradora"
            ]
          },
          {
            "id": "bok-scorpion-exarch-w4",
            "name": "Garra de escorpión y espada sierra",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Brutal",
              "Letal 5+"
            ]
          },
          {
            "id": "bok-scorpion-exarch-w5",
            "name": "Espadas sierra gemelas",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Incesante",
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Exarca", "description": "Puede hacer dos acciones de Disparar o dos de Combatir en su activación." },
          { "name": "Mandiblásters", "description": "Al Combatir, al inicio del paso de tirar dados de ataque, puede infligir 2 de daño al enemigo de esa secuencia." }
        ],
        "keywords": [
          "Filos de Khaine",
          "Xenos",
          "Líder infiltrador de emboscada"
        ]
      },
      {
        "id": "bok-scorpion-warrior",
        "name": "Guerrero Escorpión Asesino",
        "codename": "",
        "role": "Infiltrador y cazador cuerpo a cuerpo",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/blades-of-khaine/op-06.jpg",
        "weapons": [
          {
            "id": "bok-scorpion-warrior-w1",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "bok-scorpion-warrior-w2",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Mandiblásters", "description": "Al Combatir, al inicio del paso de tirar dados de ataque, puede infligir 2 de daño al enemigo de esa secuencia." }
        ],
        "keywords": [
          "Filos de Khaine",
          "Xenos",
          "Infiltrador y cazador cuerpo a cuerpo"
        ]
      }
    ]
  },
  "blooded": {
    "slug": "blooded",
    "teamSize": 14,
    "archetypesEs": "Buscar y Destruir / Infiltración",
    "factionRules": [
      {
        "name": "Los Sangrientos",
        "description": "Ganas una ficha Sangrienta: en el paso de Preparación de cada fase de Estrategia; la primera vez en cada punto de inflexión que un enemigo queda incapacitado; y la primera vez en cada punto de inflexión que un agente tuyo queda incapacitado a 6\" o menos de un enemigo. Como gambito de estrategia repartes tus fichas libres entre tus agentes Sangrientos (máximo una por agente). Después, si cuatro o más agentes tuyos en la zona de aniquilación tienen ficha, puedes poner a uno bajo la Mirada de los Dioses hasta el final del punto de inflexión. Las armas de un agente con ficha tienen Preciso 1; si además está bajo la Mirada de los Dioses, puedes retener como crítico uno de los éxitos normales que da Preciso 1."
      }
    ],
    "ploys": [
      {
        "id": "blooded-strat-1",
        "name": "Muerte gloriosa",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Elige un enemigo visible para un agente tuyo. Hasta el final del punto de inflexión, las armas de tus agentes al disparar, combatir o replicar contra él tienen Incesante, o Implacable si el agente tiene ficha Sangrienta."
      },
      {
        "id": "blooded-strat-2",
        "name": "Aspirante temerario",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Un agente tuyo sin ficha Sangrienta que está totalmente en territorio rival tiene Preciso 1 al disparar o combatir. Un agente tuyo con ficha totalmente en territorio rival tiene Castigador en sus armas."
      },
      {
        "id": "blooded-strat-5",
        "name": "Tesón malévolo",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo que tiene ficha Sangrienta o está totalmente en territorio rival, puedes repetir un dado de defensa."
      },
      {
        "id": "blooded-strat-6",
        "name": "Muerte amarga",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un agente tuyo queda incapacitado, antes de retirarlo tira 1D3: con 3 (2+ si tiene ficha Sangrienta), inflige ese daño a un enemigo visible a 2\" o menos."
      },
      {
        "id": "blooded-fire-3",
        "name": "Desprecio despiadado",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al Disparar y elegir blanco: tener otros agentes Sangrientos tuyos en la zona de control de un enemigo no impide elegirlo. Hasta el final de la acción, cada dado de ataque que descartes como fallo inflige su valor en daño a un agente tuyo (a tu elección) en la zona de control del blanco."
      },
      {
        "id": "blooded-fire-4",
        "name": "Favor oscuro",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un agente tuyo con ficha Sangrienta es elegido como blanco de Disparar o para Combatir: otro agente tuyo visible y a 3\" o menos pasa a ser el blanco o el combatido (aunque no fuese válido). Al Combatir se considera en la zona de control del atacante; al Disparar solo está a cubierto u oscurecido si el blanco original lo estaba. No tiene efecto contra armas con Área o Ráfaga."
      },
      {
        "id": "blooded-fire-7",
        "name": "Momento de renombre",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Durante la activación de un agente tuyo bajo la Mirada de los Dioses, antes o después de una acción: suma 1 a su LPA hasta el final de la activación."
      },
      {
        "id": "blooded-fire-8",
        "name": "Recompensa ganada",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un enemigo queda incapacitado por un agente tuyo con ficha Sangrienta a 2\" o menos de él: ganas una ficha Sangrienta."
      }
    ],
    "operatives": [
      {
        "id": "bl-chieftain",
        "name": "Caudillo Sangriento",
        "codename": "",
        "role": "Líder renegado del Caos",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/blooded/op-01.jpg",
        "weapons": [
          {
            "id": "bl-chieftain-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "bl-chieftain-w2",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "bl-chieftain-w3",
            "name": "Bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "bl-chieftain-w4",
            "name": "Pistola láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "bl-chieftain-w5",
            "name": "Pistola de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "bl-chieftain-w6",
            "name": "Pistola de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "bl-chieftain-w7",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "bl-chieftain-w8",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "bl-chieftain-w9",
            "name": "Hoja improvisada",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "bl-chieftain-w10",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Icono de los Sangrientos", "description": "Una vez por punto de inflexión, cuando cae un Sangriento propio que tenía una de tus fichas Sangriento, si este agente está a 6\" o menos, puedes recuperar la ficha." },
          { "name": "Liderar con fuerza", "description": "Mientras tenga una de tus fichas Sangriento o esté totalmente en el territorio rival, cuenta como bajo la Mirada de los Dioses." }
        ],
        "keywords": [
          "Sangrientos",
          "Caos",
          "Líder renegado del Caos"
        ]
      },
      {
        "id": "bl-butcher",
        "name": "Carnicero",
        "codename": "",
        "role": "Asaltante brutal cuerpo a cuerpo",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/blooded/op-02.jpg",
        "weapons": [
          {
            "id": "bl-butcher-w1",
            "name": "Arma de energía y cuchilla",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Incesante",
              "Letal 5+",
              "Ofrenda de sangre*"
            ]
          }
        ],
        "rules": [
          { "name": "Sustento impío", "description": "Al combatir o replicar, si incapacita al enemigo de esa secuencia, recupera hasta D3 heridas." },
          { "name": "Ofrenda de sangre", "description": "Regla de arma: al combatir o replicar con ella, la primera vez que golpea con un éxito crítico en la secuencia, ganas una ficha Sangriento." }
        ],
        "keywords": [
          "Sangrientos",
          "Caos",
          "Asaltante brutal cuerpo a cuerpo"
        ]
      },
      {
        "id": "bl-ogryn",
        "name": "Ogrete del Caos",
        "codename": "",
        "role": "Fuerza de choque mutante",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 16,
        "baseMm": 40,
        "portraitUrl": "/operatives/blooded/op-03.jpg",
        "weapons": [
          {
            "id": "bl-ogryn-w1",
            "name": "Maza de energía y garra mutante",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Desgarradora",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Avalancha de músculo", "description": "Al terminar el movimiento de una Carga, puede infligir D3 de daño a un enemigo en su zona de control." },
          { "name": "Potenciado químicamente", "description": "Ignora los cambios a su LPA y no le afectan Choque ni Aturdidor de las armas enemigas." },
          { "name": "Bruto", "description": "Con orden Oculto no puede usar terreno ligero como cobertura para no ser elegido (conserva sus salvaciones por cobertura)." },
          { "name": "Corto de luces", "description": "Recoger marcador y las acciones de misión (salvo Brecha y Accionar escotilla) le cuestan 1 PA más." }
        ],
        "keywords": [
          "Sangrientos",
          "Caos",
          "Fuerza de choque mutante"
        ]
      },
      {
        "id": "bl-enforcer",
        "name": "Ejecutor",
        "codename": "",
        "role": "Oficial disciplinario y choque",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/blooded/op-04.jpg",
        "weapons": [
          {
            "id": "bl-enforcer-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "bl-enforcer-w2",
            "name": "Puño de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 7,
            "rules": [
              "Brutal"
            ]
          }
        ],
        "rules": [
          { "name": "Disciplinario implacable", "description": "Los Sangrientos a 6\" o menos ignoran los cambios de atributos por estar heridos, también en sus armas; si uno se activa a 6\" o menos, los ignora hasta el final de su activación." },
          { "name": "Hacer cumplir", "description": "Otro Sangriento visible a 3\" o menos hace gratis una acción de 1 PA sin mover más de 2\" (un Operador de comunicaciones no puede hacer Activación sacrílega ni Señal). No en control de enemigos." }
        ],
        "keywords": [
          "Sangrientos",
          "Caos",
          "Oficial disciplinario y choque"
        ]
      },
      {
        "id": "bl-sharpshooter",
        "name": "Tirador Certero",
        "codename": "",
        "role": "Francotirador de largo alcance",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/blooded/op-05.jpg",
        "weapons": [
          {
            "id": "bl-sharpshooter-w1",
            "name": "Rifle láser largo (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "bl-sharpshooter-w2",
            "name": "Rifle láser largo (estático)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 1",
              "Pesada (solo Carrera)",
              "Silenciosa"
            ]
          },
          {
            "id": "bl-sharpshooter-w3",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Capa de camuflaje", "description": "Al dispararle, si puedes retener salvaciones por cobertura, retienes una más (no se suma a la mejora por terreno elevado)." },
          { "name": "Un nombre susurrado en sangre", "description": "GAMBITO ESTRATÉGICO en el primer punto de inflexión: elige un enemigo; al dispararle, cuenta como si tuviera una ficha Sangriento y estuviera bajo la Mirada de los Dioses." }
        ],
        "keywords": [
          "Sangrientos",
          "Caos",
          "Francotirador de largo alcance"
        ]
      },
      {
        "id": "bl-gunner",
        "name": "Artillero Sangriento",
        "codename": "",
        "role": "Especialista en armas pesadas",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/blooded/op-06.jpg",
        "weapons": [
          {
            "id": "bl-gunner-w1",
            "name": "Lanzallamas",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\"",
              "Saturación",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "bl-gunner-w2",
            "name": "Lanzagranadas (fragmentación)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Área 2\""
            ]
          },
          {
            "id": "bl-gunner-w3",
            "name": "Lanzagranadas (perforante)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "bl-gunner-w4",
            "name": "Rifle de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "bl-gunner-w5",
            "name": "Rifle de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "bl-gunner-w6",
            "name": "Rifle de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "bl-gunner-w7",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Sangrientos",
          "Caos",
          "Especialista en armas pesadas"
        ]
      },
      {
        "id": "bl-trench-sweeper",
        "name": "Barredor de Trincheras",
        "codename": "",
        "role": "Asalto acorazado de corto alcance",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 9,
        "baseMm": 25,
        "portraitUrl": "/operatives/blooded/op-07.jpg",
        "weapons": [
          {
            "id": "bl-trench-sweeper-w1",
            "name": "Escopeta",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "bl-trench-sweeper-w2",
            "name": "Bayoneta y escudo",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Escudo*"
            ]
          }
        ],
        "rules": [
          { "name": "Escudo", "description": "Regla de arma: al combatir o replicar con ella, cada uno de tus bloqueos puede anular dos éxitos sin resolver." },
          { "name": "Parapetarse", "description": "Al activarse puedes usarla: hasta el inicio de su siguiente activación resta 2\" a su Movimiento y, cuando le disparen, puedes repetir cualquiera de tus dados de defensa." }
        ],
        "keywords": [
          "Sangrientos",
          "Caos",
          "Asalto acorazado de corto alcance"
        ]
      },
      {
        "id": "bl-corpseman",
        "name": "Cadaverista",
        "codename": "",
        "role": "Médico de combate profano",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/blooded/op-08.jpg",
        "weapons": [
          {
            "id": "bl-corpseman-w1",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "bl-corpseman-w2",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "bl-corpseman-w3",
            "name": "Aguja estimulante",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Dosis regular", "description": "Al final de la selección de agentes, si está en el comando, puedes dar a otro Sangriento una regla de ESTIMULANTE para toda la batalla (no Rejuvenecido)." },
          { "name": "Estimulantes", "description": "Un Sangriento en su zona de control recibe Rejuvenecido (recupera hasta 2D3 heridas) u otra regla para la batalla: Enfurecido (sus armas cuerpo a cuerpo tienen Implacable) o Fortificado (cuando un dado le inflige 3 o más de daño, con 5+ en 1D6 resta 1). Cada regla, una vez por agente y batalla. No en control de enemigos." }
        ],
        "keywords": [
          "Sangrientos",
          "Caos",
          "Médico de combate profano"
        ]
      },
      {
        "id": "bl-brimstone-grenadier",
        "name": "Granadero de Azufre",
        "codename": "",
        "role": "Demoledor traidor",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/blooded/op-16.jpg",
        "weapons": [
          {
            "id": "bl-brimstone-grenadier-w1",
            "name": "Bomba diabólica",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Área 2\"",
              "Devastadora 2",
              "Limitada 1",
              "Pesada (solo Reposición)",
              "Penetración 1",
              "Saturación"
            ]
          },
          {
            "id": "bl-brimstone-grenadier-w2",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "bl-brimstone-grenadier-w3",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Granadero",
            "description": "Usa granadas frag y krak sin gastar los usos limitados del equipo, y mejora en 1 su Impacto."
          },
          {
            "name": "Muerte explosiva",
            "description": "Al quedar incapacitado, antes de retirarlo: tira 2D6 (1D6 si tiene un enemigo en su zona de control). Con algún 4+, cada agente visible a 2\" o menos sufre D3+2 de daño; si no había usado la bomba diabólica, D6+2."
          }
        ],
        "keywords": [
          "Sangrientos",
          "Caos",
          "Demoledor traidor"
        ]
      },
      {
        "id": "bl-commsman",
        "name": "Operador de Comunicaciones",
        "codename": "",
        "role": "Operador de vox traidor",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/blooded/op-17.jpg",
        "weapons": [
          {
            "id": "bl-commsman-w1",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "bl-commsman-w2",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Señal",
            "description": "APOYO. 1 PA: otro Sangriento (no Ogrete) visible y a 6\" o menos suma 1 a su LPA hasta el final de su siguiente activación. No en control de enemigos."
          },
          {
            "name": "Actuación sacrílega",
            "description": "1 PA: ganas una ficha de Sangriento. Solo si ya tiene una tuya y no está en control de enemigos."
          }
        ],
        "keywords": [
          "Sangrientos",
          "Caos",
          "Operador de vox traidor"
        ]
      },
      {
        "id": "bl-flenser",
        "name": "Desollador",
        "codename": "",
        "role": "Asesino cuerpo a cuerpo traidor",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/blooded/op-18.jpg",
        "weapons": [
          {
            "id": "bl-flenser-w1",
            "name": "Cuchillas de desollar",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Acecho*"
            ]
          }
        ],
        "rules": [
          {
            "name": "Acecho",
            "description": "Al combatir o replicar, si tiene terreno Ligero o Pesado en su zona de control, las cuchillas tienen Letal 5+."
          },
          {
            "name": "Desdichado",
            "description": "Puede Cargar con orden Oculto. Si queda incapacitado durante un Combatir, golpea con uno de sus éxitos sin resolver antes de retirarlo."
          }
        ],
        "keywords": [
          "Sangrientos",
          "Caos",
          "Asesino cuerpo a cuerpo traidor"
        ]
      },
      {
        "id": "bl-thug",
        "name": "Matón",
        "codename": "",
        "role": "Matón traidor",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/blooded/op-19.jpg",
        "weapons": [
          {
            "id": "bl-thug-w1",
            "name": "Garrote pesado",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Brutal"
            ]
          }
        ],
        "rules": [
          {
            "name": "Duro",
            "description": "Al combatir, replicar o ser disparado, el daño normal de 3 o más le inflige 1 menos. No se acumula con el estimulante Fortificado."
          }
        ],
        "keywords": [
          "Sangrientos",
          "Caos",
          "Matón traidor"
        ]
      },
      {
        "id": "bl-trooper",
        "name": "Soldado Traidor",
        "codename": "",
        "role": "Soldado traidor",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/blooded/op-20.jpg",
        "weapons": [
          {
            "id": "bl-trooper-w1",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "bl-trooper-w2",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Activación en grupo",
            "description": "Al agotarse, activa a continuación otro Soldado Traidor listo antes que el rival (como mucho dos seguidos)."
          }
        ],
        "keywords": [
          "Sangrientos",
          "Caos",
          "Soldado traidor"
        ]
      }
    ]
  },
  "brood-brothers": {
    "slug": "brood-brothers",
    "teamSize": 13,
    "archetypesEs": "Infiltración / Seguridad",
    "factionRules": [
      { "name": "Fuego Cruzado", "description": "Cuando un amigo dispara o combate (no al replicar) contra un enemigo que sobrevive, ese enemigo recibe una de tus fichas de Fuego Cruzado. Al disparar, combatir o replicar contra un enemigo con fichas, puedes retirar fichas: cada una permite repetir un dado de ataque." }
    ],
    "ploys": [
      { "id": "brood-brothers-strat-1", "name": "Omnipresentes", "kind": "strategy", "cpCost": 1, "description": "En cada activación amiga, ignora las primeras 2\" de distancia vertical en una escalada." },
      { "id": "brood-brothers-strat-2", "name": "Alzamiento", "kind": "strategy", "cpCost": 1, "description": "La primera vez que un amigo dispara o combate en una activación tras pasar de Oculto a En guardia, su objetivo recibe una ficha de Fuego Cruzado al ser elegido (no si se activó en alcance de control enemigo)." },
      { "id": "brood-brothers-strat-3", "name": "Atrincherados", "kind": "strategy", "cpCost": 1, "description": "Cuando disparan a un amigo que tiene salvación por cobertura de terreno Pesado, conserva una salvación por cobertura adicional." },
      { "id": "brood-brothers-strat-4", "name": "Devoción al Culto", "kind": "strategy", "cpCost": 1, "description": "Si un amigo (no Patriarca) queda incapacitado combatiendo o replicando y te quedan éxitos sin resolver, tira 1D6 como un dado de ataque de la misma arma (sin repeticiones): si es éxito, golpea con un éxito normal sin resolver (o con cualquiera si el D6 es crítico) antes de retirarlo." },
      { "id": "brood-brothers-fire-5", "name": "Coordinación Despiadada", "kind": "firefight", "cpCost": 1, "description": "Al disparar, determina terreno interpuesto y cobertura desde otro amigo visible para tirador y objetivo que no esté en alcance de control enemigo." },
      { "id": "brood-brothers-fire-6", "name": "Lealtad Incondicional", "kind": "firefight", "cpCost": 1, "description": "Cuando un LÍDER amigo es elegido como objetivo, otro BROODGUARD (no LÍDER) visible y a 3\" de él pasa a ser el objetivo; sin efecto contra Área o Ráfaga. El Veterano puede usarlo a 0 PM si es él quien recibe el ataque." },
      { "id": "brood-brothers-fire-7", "name": "Idolatría", "kind": "firefight", "cpCost": 1, "description": "Un amigo (no LÍDER) a 6\" o menos de un LÍDER o ICONWARD amigo que dispara, combate o replica convierte un fallo en éxito normal, o un éxito normal en crítico." },
      { "id": "brood-brothers-fire-8", "name": "Insidiosos", "kind": "firefight", "cpCost": 1, "description": "Tras una activación, un amigo que no sea objetivo válido ni al inicio ni al final puede hacer un Correr gratis. No en el primer punto de inflexión." }
    ],
    "operatives": [
      {
        "id": "bb-commander",
        "name": "Comandante del Culto",
        "codename": "",
        "role": "Líder táctico de insurgencia",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/brood-brothers/op-01.jpg",
        "weapons": [
          {
            "id": "bb-commander-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "bb-commander-w2",
            "name": "Rifle automático de tambor",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Incesante"
            ]
          },
          {
            "id": "bb-commander-w3",
            "name": "Pistola láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "bb-commander-w4",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "bb-commander-w5",
            "name": "Espada sierra y garra",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Equilibrado",
              "Desgarradora"
            ]
          },
          {
            "id": "bb-commander-w6",
            "name": "Arma de energía y garra",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Equilibrado",
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Coordinar", "description": "Gambito estratégico (si está en la zona de combate): un enemigo recibe una ficha de Fuego Cruzado." }
        ],
        "keywords": [
          "Hermanos de Progenie",
          "Xenos",
          "Líder táctico de insurgencia"
        ]
      },
      {
        "id": "bb-patriarch",
        "name": "Patriarca",
        "codename": "",
        "role": "Depredador alfa y líder psíquico",
        "apl": 4,
        "mov": 6,
        "save": 4,
        "wounds": 21,
        "baseMm": 50,
        "portraitUrl": "/operatives/brood-brothers/op-02.jpg",
        "weapons": [
          {
            "id": "bb-patriarch-w1",
            "name": "Garras",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Implacable",
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Depredador Alfa", "description": "Quien le dispara ignora Penetración. Puede activarse dos veces por punto de inflexión mientras tenga PA (sigue preparado tras la primera); por punto de inflexión no mueve más de 9\" ni gasta más de 4 PA." },
          { "name": "Monstruo", "description": "No usa armas ni acciones únicas ajenas a su ficha (salvo A las Sombras y Control Mental). Con orden Oculto no puede usar terreno Ligero para estar a cubierto." },
          { "name": "A las Sombras", "description": "Cambia su orden. No en alcance de control enemigo." },
          { "name": "Control Mental", "description": "Psíquica: tirada enfrentada 1D6 + LPA contra un enemigo visible a 2\" o menos; si ganas, ese enemigo pasa a ser amigo hasta el final de la activación, puedes cambiar su orden y hace una acción gratis (solo Correr como movimiento). Ese segundo efecto una vez por batalla. No en alcance de control enemigo, salvo que el único enemigo sea el elegido." }
        ],
        "keywords": [
          "Hermanos de Progenie",
          "Xenos",
          "Depredador alfa y líder psíquico"
        ]
      },
      {
        "id": "bb-primus",
        "name": "Primus",
        "codename": "",
        "role": "Estratega genético de emboscada",
        "apl": 3,
        "mov": 6,
        "save": 4,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/brood-brothers/op-03.jpg",
        "weapons": [
          {
            "id": "bb-primus-w1",
            "name": "Pistola aguja con mira (corto alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Letal 5+",
              "Silenciosa"
            ]
          },
          {
            "id": "bb-primus-w2",
            "name": "Pistola aguja con mira (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Silenciosa"
            ]
          },
          {
            "id": "bb-primus-w3",
            "name": "Espada ósea y garra inyectora de toxinas",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Letal 5+",
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Puño del Patriarca", "description": "Puede hacer dos acciones de Disparar o dos de Combatir en su activación." },
          { "name": "Cerebro", "description": "Una vez por punto de inflexión, tras la tirada de iniciativa (si está en la zona de combate): suma 1 a tu resultado, o repite si no tuviste la iniciativa el punto anterior. Cada opción una vez por batalla." },
          { "name": "Conspirar", "description": "Ganas 1 PM. Una vez por punto de inflexión; no en alcance de control enemigo." }
        ],
        "keywords": [
          "Hermanos de Progenie",
          "Xenos",
          "Estratega genético de emboscada"
        ]
      },
      {
        "id": "bb-magus",
        "name": "Magus",
        "codename": "",
        "role": "Psíquico e hipnotista del culto",
        "apl": 3,
        "mov": 6,
        "save": 4,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/brood-brothers/op-04.jpg",
        "weapons": [
          {
            "id": "bb-magus-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "bb-magus-w2",
            "name": "Biodaga",
            "kind": "melee",
            "atk": 2,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 6,
            "rules": [
              "Letal 4+"
            ]
          },
          {
            "id": "bb-magus-w3",
            "name": "Báculo de fuerza",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Psíquica",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Líder Espiritual", "description": "Gambito estratégico (si está en la zona de combate): hasta el final del punto de inflexión o hasta que caiga, los amigos ignoran los cambios de atributos por estar heridos (incluidas armas) o ignoran los cambios de LPA." },
          { "name": "Sobrecarga Telepática", "description": "Psíquica: un enemigo objetivo válido tiene -1 LPA hasta el final de su próxima activación. No en alcance de control enemigo." },
          { "name": "Asalto Mental", "description": "Psíquica: inflige 2 de daño (4 si está a 6\" o menos) y sigue tirando 1D6; cada resultado mayor que el LPA del objetivo repite ese daño, hasta 8 en total. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Hermanos de Progenie",
          "Xenos",
          "Psíquico e hipnotista del culto"
        ]
      },
      {
        "id": "bb-gunner",
        "name": "Artillero de Progenie",
        "codename": "",
        "role": "Soporte de armamento pesado",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/brood-brothers/op-05.jpg",
        "weapons": [
          {
            "id": "bb-gunner-w1",
            "name": "Lanzallamas",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\"",
              "Saturación",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "bb-gunner-w2",
            "name": "Lanzagranadas (fragmentación)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Área 2\""
            ]
          },
          {
            "id": "bb-gunner-w3",
            "name": "Lanzagranadas (perforante)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "bb-gunner-w4",
            "name": "Rifle de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "bb-gunner-w5",
            "name": "Rifle de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "bb-gunner-w6",
            "name": "Rifle de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "bb-gunner-w7",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Hermanos de Progenie",
          "Xenos",
          "Soporte de armamento pesado"
        ]
      },
      {
        "id": "bb-sapper",
        "name": "Zapador",
        "codename": "",
        "role": "Especialista en demoliciones",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/brood-brothers/op-06.jpg",
        "weapons": [
          {
            "id": "bb-sapper-w1",
            "name": "Carga de demolición",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Alcance 3\"",
              "Área 2\"",
              "Pesada (solo Reposición)",
              "Limitada 1",
              "Penetración 1",
              "Saturación"
            ]
          },
          {
            "id": "bb-sapper-w2",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Desafío Final", "description": "Si queda incapacitado, puede hacer una acción Explosivos gratis antes de retirarse." },
          { "name": "Granadero", "description": "Usa granadas frag y krak sin gastar su Limitada y con +1 al Imp." },
          { "name": "Explosivos", "description": "Primera vez: coloca el marcador de explosivos en su alcance de control. Segunda vez: 2D6 de daño (tirados por separado) a cada operativo a 2\" o menos del marcador salvo que haya terreno Pesado totalmente interpuesto. Máx. dos veces por batalla; no en alcance de control enemigo ni en una activación con Carga, Correr o Retroceder." }
        ],
        "keywords": [
          "Hermanos de Progenie",
          "Xenos",
          "Especialista en demoliciones"
        ]
      },
      {
        "id": "bb-sniper",
        "name": "Francotirador",
        "codename": "",
        "role": "Tirador oculto de precisión",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/brood-brothers/op-07.jpg",
        "weapons": [
          {
            "id": "bb-sniper-w1",
            "name": "Rifle de francotirador (oculto)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada",
              "Silenciosa",
              "Posición oculta*"
            ]
          },
          {
            "id": "bb-sniper-w2",
            "name": "Rifle de francotirador (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "bb-sniper-w3",
            "name": "Rifle de francotirador (estático)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada"
            ]
          },
          {
            "id": "bb-sniper-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Posición Oculta", "description": "El perfil oculto solo puede usarse la primera vez que dispara en la batalla." }
        ],
        "keywords": [
          "Hermanos de Progenie",
          "Xenos",
          "Tirador oculto de precisión"
        ]
      },
      {
        "id": "bb-knife-fighter",
        "name": "Luchador con Cuchillos",
        "codename": "",
        "role": "Asesino de combate cercano",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/brood-brothers/op-08.jpg",
        "weapons": [
          {
            "id": "bb-knife-fighter-w1",
            "name": "Cuchillos de combate envenenados",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Asesino", "description": "Puede Cargar con orden Oculto." },
          { "name": "Contraataque", "description": "Al combatir o replicar, cada vez que el rival resuelve un éxito normal, inflige 1 de daño al enemigo de esa secuencia." }
        ],
        "keywords": [
          "Hermanos de Progenie",
          "Xenos",
          "Asesino de combate cercano"
        ]
      },
      {
        "id": "brood-brothers-agitator",
        "name": "Agitador",
        "codename": "",
        "role": "Orador del culto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/brood-brothers/op-of-01.jpg",
        "weapons": [
          { "id": "brood-brothers-agitator-w1", "name": "Porra de choque", "kind": "melee", "atk": 4, "hit": 4, "dmgNormal": 4, "dmgCrit": 4, "rules": ["Choque"] }
        ],
        "rules": [
          { "name": "Devoto", "description": "Una vez por punto de inflexión, al combatir o replicar, ignora el daño de un éxito normal enemigo." },
          { "name": "Emisor Psiren", "description": "Cuando un amigo dispara, combate o replica contra un enemigo a 6\" o menos de este operativo, repite un dado de ataque." }
        ],
        "keywords": ["Hermanos de Progenie", "Xenos", "Orador del culto"]
      },
      {
        "id": "brood-brothers-iconward",
        "name": "Portaicono",
        "codename": "",
        "role": "Portador del icono del culto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/brood-brothers/op-of-02.jpg",
        "weapons": [
          { "id": "brood-brothers-iconward-w1", "name": "Cuchillo grande", "kind": "melee", "atk": 4, "hit": 4, "dmgNormal": 3, "dmgCrit": 5, "rules": [] }
        ],
        "rules": [
          { "name": "Icono del Culto", "description": "Al determinar el control de un marcador a 4\" o menos de él, el total de LPA amigo cuenta 1 más si al menos un amigo lo disputa." },
          { "name": "Devoción a la Mente de Progenie", "description": "Una vez por punto de inflexión, si un BROODGUARD preparado visible y a 6\" o menos queda incapacitado, puede hacer una acción gratuita de 1 PA (no Combatir ni Explosivos) y cambiar su orden antes de retirarse. No combinable con ¡Médico! sobre el mismo operativo." }
        ],
        "keywords": ["Hermanos de Progenie", "Xenos", "Portador del icono del culto"]
      },
      {
        "id": "brood-brothers-medic",
        "name": "Médico",
        "codename": "",
        "role": "Sanitario del culto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/brood-brothers/op-of-03.jpg",
        "weapons": [
          { "id": "brood-brothers-medic-w1", "name": "Rifle láser", "kind": "ranged", "atk": 4, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": [] },
          { "id": "brood-brothers-medic-w2", "name": "Bayoneta", "kind": "melee", "atk": 3, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": [] },
          { "id": "brood-brothers-medic-w3", "name": "Aguja génica", "kind": "melee", "atk": 1, "hit": 4, "dmgNormal": 5, "dmgCrit": 7, "rules": ["Letal 5+", "Limitada 1"] }
        ],
        "rules": [
          { "name": "¡Médico!", "description": "Una vez por punto de inflexión: si otro amigo (no Patriarca) visible y a 3\" o menos iba a quedar incapacitado (ninguno en alcance de control enemigo), se queda con 1 herida, hace un Correr gratis hasta el alcance de control del médico y ambos tienen -1 LPA hasta el final de su próxima activación; si ocurre durante la activación del salvado, esta termina. No si el médico está incapacitado o es objetivo de un Disparar." },
          { "name": "Botiquín", "description": "Un amigo (no Patriarca) en su alcance de control que no fue objetivo de ¡Médico! este punto de inflexión recupera hasta 2D3 heridas. No en alcance de control enemigo.", "apCost": 1 }
        ],
        "keywords": ["Hermanos de Progenie", "Xenos", "Sanitario del culto"]
      },
      {
        "id": "brood-brothers-trooper",
        "name": "Soldado",
        "codename": "",
        "role": "Infantería de línea del culto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/brood-brothers/op-of-04.jpg",
        "weapons": [
          { "id": "brood-brothers-trooper-w1", "name": "Rifle láser", "kind": "ranged", "atk": 4, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": [] },
          { "id": "brood-brothers-trooper-w2", "name": "Bayoneta", "kind": "melee", "atk": 3, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": [] }
        ],
        "rules": [
          { "name": "Activación en Grupo", "description": "Al terminar su activación, debes activar otro SOLDADO preparado (si puedes) antes que el rival; nunca más de dos seguidos." }
        ],
        "keywords": ["Hermanos de Progenie", "Xenos", "Infantería de línea del culto"]
      },
      {
        "id": "brood-brothers-veteran",
        "name": "Veterano",
        "codename": "",
        "role": "Guardaespaldas curtido",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/brood-brothers/op-of-05.jpg",
        "weapons": [
          { "id": "brood-brothers-veteran-w1", "name": "Escopeta de combate (a quemarropa)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 4, "rules": ["Alcance 6\""] },
          { "id": "brood-brothers-veteran-w2", "name": "Escopeta de combate (largo alcance)", "kind": "ranged", "atk": 4, "hit": 5, "dmgNormal": 2, "dmgCrit": 2, "rules": [] },
          { "id": "brood-brothers-veteran-w3", "name": "Bayoneta y garra", "kind": "melee", "atk": 3, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": ["Equilibrado"] }
        ],
        "rules": [
          { "name": "Resistente", "description": "El daño normal de 3 o más le hace 1 menos." },
          { "name": "Guardaespaldas", "description": "Puede usar Lealtad Incondicional a 0 PM si es él el BROODGUARD que recibe el ataque." }
        ],
        "keywords": ["Hermanos de Progenie", "Xenos", "Guardaespaldas curtido"]
      },
      {
        "id": "brood-brothers-vox-operator",
        "name": "Operador de vox",
        "codename": "",
        "role": "Especialista en comunicaciones",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/brood-brothers/op-of-06.jpg",
        "weapons": [
          { "id": "brood-brothers-vox-operator-w1", "name": "Rifle láser", "kind": "ranged", "atk": 4, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": [] },
          { "id": "brood-brothers-vox-operator-w2", "name": "Bayoneta", "kind": "melee", "atk": 3, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": [] }
        ],
        "rules": [
          { "name": "Señal", "description": "Acción de apoyo: otro BROODGUARD amigo visible a 6\" o menos gana +1 LPA hasta el final de su próxima activación. No en alcance de control enemigo.", "apCost": 1 },
          { "name": "Interferir", "description": "Tira 1D6: un enemigo objetivo válido (o uno visible pagando 2 PA) no puede activarse hasta ser el último enemigo o hasta que el rival complete tantas activaciones como el resultado. Una vez por punto de inflexión; no en alcance de control enemigo." }
        ],
        "keywords": ["Hermanos de Progenie", "Xenos", "Especialista en comunicaciones"]
      },
      {
        "id": "brood-brothers-psychic-familiar",
        "name": "Familiar Psíquico",
        "codename": "",
        "role": "Criatura vinculada",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 3,
        "baseMm": 25,
        "portraitUrl": "/operatives/brood-brothers/op-of-07.jpg",
        "weapons": [
          { "id": "brood-brothers-psychic-familiar-w1", "name": "Garras", "kind": "melee", "atk": 3, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": ["Desgarradora"] }
        ],
        "rules": [
          { "name": "Pequeño", "description": "No usa armas ni acciones únicas ajenas a su ficha; con orden Oculto y en cobertura no es objetivo válido salvo desde 2\" o menos; Retroceder cuesta 1 PA menos." },
          { "name": "Activación en Grupo", "description": "Al terminar su activación, debes activar el otro FAMILIAR PSÍQUICO preparado (si puedes) antes que el rival." },
          { "name": "Escurridizo", "description": "Puede hacer acciones de misión en alcance de control enemigo, moverse a través y dentro de él, y salir de él al Cargar." }
        ],
        "keywords": ["Hermanos de Progenie", "Xenos", "Criatura vinculada"]
      }
    ]
  },
  "canoptek-circle": {
    "slug": "canoptek-circle",
    "teamSize": 8,
    "archetypesEs": "Reconocimiento / Seguridad",
    "factionRules": [
      { "name": "Matriz de nodos obelisco", "description": "Gambito estratégico en el primer punto de inflexión: colocas 3 marcadores Obelisk Node totalmente en tu territorio; en cada punto de inflexión posterior, gambito para mover cada uno hasta 3\" en horizontal. Un nodo controla los demás marcadores a 1\" que ningún enemigo dispute (si dos jugadores lo harían, nadie). Dos nodos a 6\" o menos en horizontal forman una matriz (franja de 20 mm entre ellos; no atraviesa muros); los tres a distancia forman una combinada. Los operativos del Círculo dentro de tu matriz: armas de su ficha con Preciso 1 y +1 LPA (máx. 3)." }
    ],
    "ploys": [
      { "id": "canoptek-circle-strat-1", "name": "Hiperescudo", "kind": "strategy", "cpCost": 1, "description": "Cuando disparan a un operativo del Círculo y tu matriz se interpone o está dentro de ella, puedes repetir los dados de defensa que muestren un mismo resultado (por ejemplo, los 2)." },
      { "id": "canoptek-circle-strat-2", "name": "Repulsión criptogravítica", "kind": "strategy", "cpCost": 1, "description": "Una vez por acción, la primera vez que un enemigo entraría en tu matriz, ese movimiento cuenta 1\" más." },
      { "id": "canoptek-circle-strat-3", "name": "Amplificación transdinámica", "kind": "strategy", "cpCost": 1, "description": "Los del Círculo que disparan con la matriz interpuesta o a un objetivo dentro de ella ganan Incesante." },
      { "id": "canoptek-circle-strat-4", "name": "Drenaje de almas", "kind": "strategy", "cpCost": 1, "description": "Los enemigos dentro de tu matriz (o que combaten a amigos protegidos por ella) restan 1 a ambos daños de sus armas cuerpo a cuerpo (mínimo 2)." },
      { "id": "canoptek-circle-fire-5", "name": "Destello de escudo", "kind": "firefight", "cpCost": 1, "description": "Si un dado de ataque iba a infligir daño normal a un operativo del Círculo y la matriz se interpone o está dentro, ignora ese daño." },
      { "id": "canoptek-circle-fire-6", "name": "Respuesta nodal", "kind": "firefight", "cpCost": 1, "description": "Durante una activación del Círculo, cambia un ardid de estrategia usado este punto de inflexión o usa uno ahora a su coste." },
      { "id": "canoptek-circle-fire-7", "name": "Animar nodos obelisco", "kind": "firefight", "cpCost": 1, "description": "Al activar o contraactuar, en lugar de hacerlo, mueve los nodos hasta 6\" en total (redondeando a la pulgada); luego activa el rival." },
      { "id": "canoptek-circle-fire-8", "name": "Siervo sacrificial", "kind": "firefight", "cpCost": 1, "description": "Si eligen al Geomante como objetivo de Disparar o Combatir, pasa a serlo otro operativo CANOPTEK amigo visible a 3\" o menos; al dispararle solo tiene cobertura u oscurecimiento si el original lo tenía. No afecta a Área ni Ráfaga." }
    ],
    "operatives": [
      {
        "id": "canoptek-geomancer",
        "name": "Geomante",
        "codename": "",
        "role": "Criptecnólogo líder del círculo",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 50,
        "portraitUrl": "/operatives/canoptek-circle/op-01.jpg",
        "weapons": [
          {
            "id": "canoptek-geomancer-w1",
            "name": "Guja sísmica (dividir materia)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1",
              "Críticos de penetración 2"
            ]
          },
          {
            "id": "canoptek-geomancer-w2",
            "name": "Guja sísmica (temblor)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": [
              "Área 2\"",
              "Buscar ligera",
              "Aturdidor"
            ]
          },
          {
            "id": "canoptek-geomancer-w3",
            "name": "Guja sísmica (barrido)",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Severo",
              "Choque",
              "Aturdidor"
            ]
          }
        ],
        "rules": [
          { "name": "Control de nodos", "description": "Para acciones de misión que exigen controlar un marcador (salvo Recoger o Recuperar marcador) puede usar un nodo en vez de su posición; puede abrir/cerrar una escotilla cuyo acceso esté a 1\" de un nodo. Al determinar el control desde un nodo no se usa su LPA." },
          { "name": "Perturbación geomántica", "description": "Elige un punto de terreno visible a 8\" o menos: cada operativo a 2\" tira 2D6 y sufre daño igual a lo que el resultado supere sus heridas restantes. No con orden Oculto ni en control de enemigos." },
          { "name": "Control canóptico", "description": "APOYO. Un CANOPTEK del Círculo a 6\" (o en la matriz) hace gratis una acción de 1 PA sin mover más de 2\". No en control de enemigos ni al contraactuar." },
          { "name": "Brecha molecular", "description": "APOYO. Un operativo del Círculo a 6\" (o en la matriz) sustituye su siguiente acción de movimiento por retirarse y recolocarse dentro de su Mov (3\" si es Correr); en killzones cerrados puede atravesar muros. No en control de enemigos." }
        ],
        "keywords": [
          "Círculo Canoptek",
          "Xenos",
          "Criptecnólogo líder del círculo"
        ]
      },
      {
        "id": "canoptek-tomb-crawler",
        "name": "Acechatumbas",
        "codename": "",
        "role": "Constructo pesado de apoyo y supresión",
        "apl": 2,
        "mov": 5,
        "save": 3,
        "wounds": 18,
        "baseMm": 50,
        "portraitUrl": "/operatives/canoptek-circle/op-02.jpg",
        "weapons": [
          {
            "id": "canoptek-tomb-crawler-w1",
            "name": "Aislador transdimensional",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Destierro dimensional*"
            ]
          },
          {
            "id": "canoptek-tomb-crawler-w2",
            "name": "Segadoras gauss gemelas (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1",
              "Severo"
            ]
          },
          {
            "id": "canoptek-tomb-crawler-w3",
            "name": "Segadoras gauss gemelas (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1",
              "Severo",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "canoptek-tomb-crawler-w4",
            "name": "Garras",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Destierro dimensional", "description": "Tras usarla, si infligió daño o retuvo un crítico y el objetivo no estaba ya incapacitado, tira 2D6: si supera sus heridas restantes, queda incapacitado ignorando reglas que lo impidan (sin ficha de reanimación de Hierotek). No afecta a NEMESIS ni al NPO Red Terror." },
          { "name": "Centinela armado", "description": "Con orden Oculto no puede usar terreno ligero como cobertura (conserva otras salvaciones por cobertura)." },
          { "name": "Firme", "description": "Para el control de marcadores, su LPA cuenta como 3 (ignora cambios de LPA)." }
        ],
        "keywords": [
          "Círculo Canoptek",
          "Xenos",
          "Constructo pesado de apoyo y supresión"
        ]
      },
      {
        "id": "canoptek-accelerator",
        "name": "Acelerador",
        "codename": "",
        "role": "Nodo móvil de sobrecarga energética",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/canoptek-circle/op-03.jpg",
        "weapons": [
          {
            "id": "canoptek-accelerator-w1",
            "name": "Chispa",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 4\"",
              "Penetración 1"
            ]
          },
          {
            "id": "canoptek-accelerator-w2",
            "name": "Garras y chispa",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+",
              "Aturdidor"
            ]
          }
        ],
        "rules": [
          { "name": "Sobrecarga", "description": "Otro CANOPTEK del Círculo visible a 3\" o menos (o, si este agente está en la matriz, otro dentro de ella) gana +1 LPA hasta el final de su siguiente activación. No en control de enemigos." },
          { "name": "Sobrecarga craneal", "description": "Un enemigo visible a 3\" o menos (o, si este agente está en la matriz, uno dentro de ella) pierde 1 LPA hasta el final de su siguiente activación. No en control de enemigos." }
        ],
        "keywords": [
          "Círculo Canoptek",
          "Xenos",
          "Nodo móvil de sobrecarga energética"
        ]
      },
      {
        "id": "canoptek-reanimator",
        "name": "Reanimador",
        "codename": "",
        "role": "Constructo de reparación y protocolos de reanimación",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/canoptek-circle/op-04.jpg",
        "weapons": [
          {
            "id": "canoptek-reanimator-w1",
            "name": "Haz atomizador",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\"",
              "Letal 5+"
            ]
          },
          {
            "id": "canoptek-reanimator-w2",
            "name": "Garras y cola",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Reanimar", "description": "Una vez por punto de inflexión, si otro amigo del Círculo a 6\" (o ambos en la matriz, ninguno en control de enemigos) iba a quedar incapacitado, se queda con 1 herida y no puede caer en el resto de la acción; luego Correr gratis, y ambos tienen -1 LPA hasta sus siguientes activaciones." },
          { "name": "Haz de nanoescarabajos", "description": "Un amigo del Círculo a 6\" (o en la matriz) recupera hasta 3D3 heridas. Una vez por punto de inflexión; no sobre uno reanimado este punto de inflexión." }
        ],
        "keywords": [
          "Círculo Canoptek",
          "Xenos",
          "Constructo de reparación y protocolos de reanimación"
        ]
      },
      {
        "id": "canoptek-warrior",
        "name": "Guerrero Canoptek",
        "codename": "",
        "role": "Unidad de escolta y patrulla autómata",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/canoptek-circle/op-05.jpg",
        "weapons": [
          {
            "id": "canoptek-warrior-w1",
            "name": "Bisturí gauss",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "canoptek-warrior-w2",
            "name": "Lanzador tesla (concentrado)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "canoptek-warrior-w3",
            "name": "Lanzador tesla (relámpago viviente)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Área 2\""
            ]
          },
          {
            "id": "canoptek-warrior-w4",
            "name": "Garras y cola",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Defensa agresiva", "description": "Si un enemigo a 2\" o menos lo incapacita, antes de retirarlo tira 1D3: con 2+ inflige 1 de daño a ese enemigo." },
          { "name": "Constructo prescindible", "description": "Se ignora para las operaciones de eliminación del rival y ciertas condiciones de PV de escapar/sobrevivir." },
          { "name": "Correteo incesante", "description": "GAMBITO ESTRATÉGICO desde el segundo punto de inflexión: si tienes menos de 3 Macrocitos guerreros no incapacitados, despliega uno listo con orden Oculto en tu zona de despliegue (cuenta como operativo nuevo)." }
        ],
        "keywords": [
          "Círculo Canoptek",
          "Xenos",
          "Unidad de escolta y patrulla autómata"
        ]
      }
    ]
  },
  "celestian-insidiants": {
    "slug": "celestian-insidiants",
    "teamSize": 9,
    "archetypesEs": "Seguridad / Buscar y destruir",
    "factionRules": [
      { "name": "Inspiración", "description": "Una Insidiante que incapacita a un enemigo de 6+ heridas, o que Carga (antes de moverse), pasa a INSPIRANDO. Mientras lo es, sus armas tienen Severo." },
      { "name": "Martirio", "description": "Cuando incapacitan a una amiga INSPIRANDO, antes de retirarla, elige otra Insidiante visible para ella o a 6\" o menos: recibe una Bendición." },
      { "name": "Bendiciones", "description": "Ardor: +1 LPA hasta el final de la batalla (no a la Superior). Ira: sus armas tienen Incesante hasta el final de la batalla. Restauración: recupera hasta D3+2 heridas. Exigencia: Carga gratis (máx. 3\") o Correr gratis, acabando más cerca de la amiga INSPIRANDO caída." },
      { "name": "Armas de las cazadoras de brujas", "description": "Las armas a distancia PSÍQUICAS no pueden dañar a Insidiantes; no pueden ser elegidas por acciones PSÍQUICAS. A 3\" o menos de una Insidiante, ningún operativo puede hacer acciones PSÍQUICAS, usar reglas PSÍQUICAS ni armas a distancia PSÍQUICAS, y sus armas cuerpo a cuerpo PSÍQUICAS pierden sus reglas y tienen como máximo daño 3/4." },
      { "name": "Antipsíquico", "description": "Contra operativos PSÍQUICO, el arma gana Letal 5+." }
    ],
    "ploys": [
      { "id": "celestian-insidiants-strat-1", "name": "Sospechar y eliminar", "kind": "strategy", "cpCost": 1, "description": "Elige un enemigo (y los enemigos visibles a 2\" o menos de él) o un marcador (los enemigos que lo disputan): reciben tu ficha de Sospecha hasta el final del punto de inflexión. Las Insidiantes que disparan o combaten contra quien tenga ficha tienen Castigador." },
      { "id": "celestian-insidiants-strat-2", "name": "Sufrimiento y sacrificio", "kind": "strategy", "cpCost": 1, "description": "Una Insidiante herida que dispara, combate o replica tiene Equilibrado." },
      { "id": "celestian-insidiants-strat-3", "name": "Determinación iracunda", "kind": "strategy", "cpCost": 1, "description": "Si disparan a una Insidiante con orden En guardia, puedes repetir un dado de defensa." },
      { "id": "celestian-insidiants-strat-4", "name": "Resiliencia sagrada", "kind": "strategy", "cpCost": 1, "description": "Cuando una Insidiante INSPIRANDO combate o replica, el daño normal y crítico de 4+ que recibe se reduce en 1." },
      { "id": "celestian-insidiants-fire-5", "name": "Gloria a las mártires", "kind": "firefight", "cpCost": 1, "description": "Si incapacitan a una Insidiante mientras combate o replica, golpea con un éxito sin resolver antes de retirarla; si eso incapacita al enemigo, pasa a INSPIRANDO y se resuelve Martirio." },
      { "id": "celestian-insidiants-fire-6", "name": "Persecución inquebrantable", "kind": "firefight", "cpCost": 1, "description": "Durante la activación ignora cambios a su Mov; si es INSPIRANDO, +1\" de Mov (si se inspiró por Carga, úsalo antes de mover)." },
      { "id": "celestian-insidiants-fire-7", "name": "Fe y furia", "kind": "firefight", "cpCost": 1, "description": "Cuando golpea con un crítico en combate, tras resolverlo inflige D3 daños a cada otro enemigo visible y a 2\" o menos (tirada por separado)." },
      { "id": "celestian-insidiants-fire-8", "name": "Odio ferviente", "kind": "firefight", "cpCost": 1, "description": "Tras tirar ataques contra un enemigo no IMPERIUM, sus armas tienen Incesante; si además es CAOS o PSÍQUICO, Implacable." }
    ],
    "operatives": [
      {
        "id": "celestian-superior",
        "name": "Superiora Celestiana",
        "codename": "",
        "role": "Comandante cazabrujas de la escuadra",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/celestian-insidiants/op-01.jpg",
        "weapons": [
          {
            "id": "celestian-superior-w1",
            "name": "Pistola infernal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 2,
            "rules": [
              "Alcance 3\"",
              "Devastadora 3",
              "Penetración 2"
            ]
          },
          {
            "id": "celestian-superior-w2",
            "name": "Pistola bólter reliquia",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Letal 5+"
            ]
          },
          {
            "id": "celestian-superior-w3",
            "name": "Lanzaestacas Condemnor reliquia",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": [
              "Devastadora 2",
              "Letal 5+",
              "Críticos de penetración 1",
              "Silenciosa",
              "Antipsíquico*"
            ]
          },
          {
            "id": "celestian-superior-w4",
            "name": "Maza anuladora",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Choque",
              "Antipsíquico*"
            ]
          }
        ],
        "rules": [
          { "name": "Ejemplo sagrado", "description": "Una vez por punto de inflexión, si es INSPIRANDO, puede usar un ardid de tiroteo por 0 PM sobre ella (incluida la repetición de mando)." },
          { "name": "Mentora espiritual", "description": "APOYO. Una Insidiante amiga visible a 6\" o menos pasa a INSPIRANDO. No en control de enemigos; una vez por punto de inflexión." }
        ],
        "keywords": [
          "Celestianas Insidiantes",
          "Imperium",
          "Comandante cazabrujas de la escuadra"
        ]
      },
      {
        "id": "celestian-reliquarius",
        "name": "Relicario",
        "codename": "",
        "role": "Portadora del relicario sagrado y apoyo de fuego",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/celestian-insidiants/op-02.jpg",
        "weapons": [
          {
            "id": "celestian-reliquarius-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "celestian-reliquarius-w2",
            "name": "Lanzaestacas Condemnor",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": [
              "Devastadora 1",
              "Críticos de penetración 1",
              "Silenciosa",
              "Antipsíquico*"
            ]
          },
          {
            "id": "celestian-reliquarius-w3",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Portaestandarte del simulacro", "description": "Para el control de marcadores, si al menos un enemigo que lo disputa está a 3\" o menos, el LPA total enemigo cuenta 1 menos." },
          { "name": "Devoción", "description": "Al final de su activación, si es INSPIRANDO y controla un objetivo o tu marcador de misión, una Insidiante amiga visible a 6\" o menos pasa a INSPIRANDO." }
        ],
        "keywords": [
          "Celestianas Insidiantes",
          "Imperium",
          "Portadora del relicario sagrado y apoyo de fuego"
        ]
      },
      {
        "id": "celestian-censor",
        "name": "Censor",
        "codename": "",
        "role": "Purificadora espiritual con vara de admonición",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/celestian-insidiants/op-03.jpg",
        "weapons": [
          {
            "id": "celestian-censor-w1",
            "name": "Vara de admonición",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 5,
            "rules": [
              "Brutal",
              "Choque",
              "Antipsíquico*"
            ]
          }
        ],
        "rules": [
          { "name": "Portaestandarte", "description": "Para el control de marcadores cuenta su LPA como 1 más." },
          { "name": "Campo nulo", "description": "Empieza con alcance nulo de 1\". Los enemigos dentro tienen -2\" de Mov y empeoran su Impacto en 1 (no acumulable con herido)." },
          { "name": "Ritual anulador", "description": "Suma 1\" al alcance nulo (máx. 5\"). No en control de enemigos; una vez por punto de inflexión." }
        ],
        "keywords": [
          "Celestianas Insidiantes",
          "Imperium",
          "Purificadora espiritual con vara de admonición"
        ]
      },
      {
        "id": "celestian-abjuror",
        "name": "Abjuradora",
        "codename": "",
        "role": "Vanguardia de choque con escudo sagrado",
        "apl": 2,
        "mov": 6,
        "save": 2,
        "wounds": 11,
        "baseMm": 32,
        "portraitUrl": "/operatives/celestian-insidiants/op-04.jpg",
        "weapons": [
          {
            "id": "celestian-abjuror-w1",
            "name": "Espada bendita y praesidium protectiva (defensivo)",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Escudo*"
            ]
          },
          {
            "id": "celestian-abjuror-w2",
            "name": "Espada bendita y praesidium protectiva (ofensivo)",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Escudo", "description": "Al combatir o replicar con este perfil, cada bloqueo puede parar dos éxitos sin resolver." },
          { "name": "Defensora sagrada", "description": "Una vez por punto de inflexión, si eligen a una Insidiante amiga a 2\" o menos como objetivo de Disparar o Combatir, el objetivo pasa a ser esta. Al disparar solo cuenta cobertura/oscurecido si lo tenía la original; no sirve contra Área ni Ráfaga." }
        ],
        "keywords": [
          "Celestianas Insidiantes",
          "Imperium",
          "Vanguardia de choque con escudo sagrado"
        ]
      },
      {
        "id": "celestian-denuncia",
        "name": "Denuncia",
        "codename": "",
        "role": "Oradora de condena y supresión táctica",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/celestian-insidiants/op-05.jpg",
        "weapons": [
          {
            "id": "celestian-denuncia-w1",
            "name": "Voz de condena",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 1,
            "dmgCrit": 1,
            "rules": [
              "Alcance 6\"",
              "Buscar",
              "Aturdidor"
            ]
          },
          {
            "id": "celestian-denuncia-w2",
            "name": "Báculo de declamación",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Exorcista acusadora", "description": "Mientras sea INSPIRANDO, Sospechar y eliminar cuesta 0 PM si el enemigo o marcador elegido está visible o a 6\" o menos." },
          { "name": "Proclama sus hazañas", "description": "APOYO. Una Insidiante INSPIRANDO visible a 6\" o menos deja de serlo; otra Insidiante visible a 6\" o menos recibe una Bendición de Martirio (no Exigencia). No en control de enemigos." }
        ],
        "keywords": [
          "Celestianas Insidiantes",
          "Imperium",
          "Oradora de condena y supresión táctica"
        ]
      },
      {
        "id": "celestian-insidiants-cremator",
        "name": "Crematora",
        "codename": "",
        "role": "Purificadora con lanzallamas",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/celestian-insidiants/op-of-01.jpg",
        "weapons": [
          { "id": "celestian-insidiants-cremator-w1", "name": "Lanzallamas de mano (normal)", "kind": "ranged", "atk": 4, "hit": 2, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Alcance 6\"", "Saturación", "Ráfaga 1\""] },
          { "id": "celestian-insidiants-cremator-w2", "name": "Lanzallamas de mano (diluvio)", "kind": "ranged", "atk": 4, "hit": 2, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Alcance 4\"", "Saturación", "Buscar ligera", "Ráfaga 0\""] },
          { "id": "celestian-insidiants-cremator-w3", "name": "Maza anuladora", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 4, "rules": ["Choque", "Antipsíquico*"] }
        ],
        "rules": [
          { "name": "Pira inspiradora", "description": "Una vez por punto de inflexión, si daña a un enemigo con el lanzallamas sin incapacitarlo, una Insidiante amiga a 6\" o menos pasa a INSPIRANDO." },
          { "name": "Torrente 0", "description": "El perfil diluvio no tiene objetivos secundarios, pero sigue contando como Ráfaga para otras reglas." }
        ],
        "keywords": ["Celestianas Insidiantes", "Imperium", "Purificadora con lanzallamas"]
      },
      {
        "id": "celestian-insidiants-mortisanctus",
        "name": "Mortisanctus",
        "codename": "",
        "role": "Duelista con mandoble",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/celestian-insidiants/op-of-02.jpg",
        "weapons": [
          { "id": "celestian-insidiants-mortisanctus-w1", "name": "Mandoble bendito", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 6, "rules": ["Letal 5+", "Brutal"] }
        ],
        "rules": [
          { "name": "Ultimátum fanático", "description": "GAMBITO ESTRATÉGICO una vez por batalla: desafía a un enemigo a 8\" o menos. Si acepta (operativo no jugador: 4+ en D6), +1 Atq del mandoble contra él y +1 más tras la primera incapacitación (máx. 5). Si rechaza, sus armas tienen -1 Atq al combatir o replicar contra Insidiantes." },
          { "name": "Guardia de filo", "description": "Al combatir o replicar, resuelve un éxito antes del orden normal; debe usarse para bloquear." }
        ],
        "keywords": ["Celestianas Insidiantes", "Imperium", "Duelista con mandoble"]
      },
      {
        "id": "celestian-insidiants-warrior",
        "name": "Guerrera",
        "codename": "",
        "role": "Cazabrujas de línea",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/celestian-insidiants/op-of-03.jpg",
        "weapons": [
          { "id": "celestian-insidiants-warrior-w1", "name": "Pistola bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\""] },
          { "id": "celestian-insidiants-warrior-w2", "name": "Lanzaestacas Condemnor", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 2, "dmgCrit": 2, "rules": ["Devastadora 1", "Críticos de penetración 1", "Silenciosa", "Antipsíquico*"] },
          { "id": "celestian-insidiants-warrior-w3", "name": "Maza anuladora", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 4, "rules": ["Choque", "Antipsíquico*"] }
        ],
        "rules": [
          { "name": "Golpes inspirados", "description": "Mientras sea INSPIRANDO, +1 al daño crítico de las armas de su ficha." }
        ],
        "keywords": ["Celestianas Insidiantes", "Imperium", "Cazabrujas de línea"]
      }
    ]
  },
  "chaos-cult": {
    "slug": "chaos-cult",
    "teamSize": 14,
    "archetypesEs": "Infiltración / Buscar y destruir",
    "factionRules": [
      { "name": "Mutación", "description": "Gambito estratégico: muta tantos amigos como indique el punto de inflexión (punto de inflexión 1 = 2, punto de inflexión 2 = 2, punto de inflexión 3 = 3, punto de inflexión 4+ = 4). Además, un Devoto que incapacita a un enemigo en su alcance de control puede mutar. Opciones: Devoto → Mutante, Mutante → Tormento (máx. 2 por punto de inflexión) o recuperar D3+1 heridas. Cada operativo muta una vez por punto de inflexión. Máximo 5 Mutantes y 3 Tormentos a la vez; la nueva miniatura conserva posición y estado, pero usa la nueva ficha." },
      { "name": "Dones Malditos", "description": "La primera mutación Devoto→Mutante elige el don primario y la primera Mutante→Tormento el secundario (sin repetir). Los Mutantes tienen el primario; los Tormentos ambos." },
      { "name": "Alas Deformes (don)", "description": "Escalar cuenta como 2\" verticales; al descender ignora la distancia vertical." },
      { "name": "Veloz (don)", "description": "+1\" a Mov." },
      { "name": "Quitinoso (don)", "description": "Mejora 1 su Salv." },
      { "name": "Cornudo (don)", "description": "Tras mover en una Carga, inflige 1 de daño (D3 si es Tormento) a un enemigo en su alcance de control." },
      { "name": "Fibroso (don)", "description": "Sus armas cuerpo a cuerpo ignoran el empeoramiento de Imp por herida y ganan Brutal." },
      { "name": "Espinoso (don)", "description": "Al combatir o replicar el enemigo no recibe apoyo; en su primer golpe inflige además 1 de daño (D3 si es Tormento) a cada otro enemigo en su alcance de control." }
    ],
    "ploys": [
      { "id": "chaos-cult-strat-1", "name": "Éxtasis en el Dolor", "kind": "strategy", "cpCost": 1, "description": "Los amigos ignoran el empeoramiento de Imp por herida; cuando disparan a un amigo herido, repite un dado de defensa." },
      { "id": "chaos-cult-strat-2", "name": "Embate Ferviente", "kind": "strategy", "cpCost": 1, "description": "Las armas cuerpo a cuerpo amigas ganan Preciso 1 (Preciso 2 para Mutantes y Tormentos)." },
      { "id": "chaos-cult-strat-3", "name": "Criaturas de Pesadilla", "kind": "strategy", "cpCost": 1, "description": "Al disputar un marcador, el LPA enemigo cuenta 1 menos si alguno está a 2\" o menos de un Mutante o Tormento amigo (acumulable)." },
      { "id": "chaos-cult-strat-4", "name": "Aura Nauseabunda", "kind": "strategy", "cpCost": 1, "description": "Los enemigos dentro del alcance de control de un Mutante o Tormento amigo empeoran 1 el Imp de sus armas (no acumulable con estar herido)." },
      { "id": "chaos-cult-fire-5", "name": "Seguidor Fiel", "kind": "firefight", "cpCost": 1, "description": "Cuando un amigo COMUNIÓN OSCURA es objetivo de Disparar o Combatir, otro amigo (no COMUNIÓN OSCURA) visible y a 3\" o menos pasa a ser el objetivo; al dispararle solo tiene cobertura u oscurecimiento si el original lo tenía. No afecta a Área ni Ráfaga." },
      { "id": "chaos-cult-fire-6", "name": "Mutación Aberrante", "kind": "firefight", "cpCost": 1, "description": "Al activarse un amigo que no es COMUNIÓN OSCURA, gana un Don Maldito; cada operativo una vez por batalla." },
      { "id": "chaos-cult-fire-7", "name": "Muerte Frenética", "kind": "firefight", "cpCost": 1, "description": "Si un Mutante o Tormento queda incapacitado, antes de retirarlo inflige D3 de daño (D6 si es Tormento) a un enemigo visible a 2\" o menos." },
      { "id": "chaos-cult-fire-8", "name": "Desatar al Demonio", "kind": "firefight", "cpCost": 1, "description": "Un Mutante o Tormento puede hacer dos acciones de Combatir en su activación, una de ellas gratis." }
    ],
    "operatives": [
      {
        "id": "chaos-cult-demagogue",
        "name": "Demagogo del Culto",
        "codename": "",
        "role": "Profeta oscuro y líder fanático del culto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 32,
        "portraitUrl": "/operatives/chaos-cult/op-01.jpg",
        "weapons": [
          {
            "id": "chaos-cult-demagogue-w1",
            "name": "Báculo diabólico (a distancia)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 6,
            "rules": [
              "Alcance 2\"",
              "Aturdidor"
            ]
          },
          {
            "id": "chaos-cult-demagogue-w2",
            "name": "Pistola",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "chaos-cult-demagogue-w3",
            "name": "Báculo diabólico (cuerpo a cuerpo)",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 6,
            "rules": [
              "Choque",
              "Aturdidor"
            ]
          }
        ],
        "rules": [
          { "name": "Incitar a la Matanza", "description": "Otro amigo visible a 9\" o menos hace un Combatir gratis. No en alcance de control enemigo." },
          { "name": "Incitar a la Prisa", "description": "Otro amigo visible a 9\" o menos hace una Carga gratis (máx. 3\") o un Correr. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Culto del Caos",
          "Caos",
          "Profeta oscuro y líder fanático del culto"
        ]
      },
      {
        "id": "chaos-cult-iconarch",
        "name": "Iconarca",
        "codename": "",
        "role": "Portador del icono ardiente del Caos",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 32,
        "portraitUrl": "/operatives/chaos-cult/op-02.jpg",
        "weapons": [
          {
            "id": "chaos-cult-iconarch-w1",
            "name": "Incensario ardiente",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 5\"",
              "Saturación",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "chaos-cult-iconarch-w2",
            "name": "Pistola",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "chaos-cult-iconarch-w3",
            "name": "Arma tosca",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Portaestandarte", "description": "Su LPA cuenta 1 más para controlar marcadores." },
          { "name": "Icono Ruinoso", "description": "Elige Vigorizar (amigos a 4\" o menos reciben 1 menos de daño de golpes de 4+) o Deteriorar (enemigos a 4\" o menos reciben 1 más de daño), hasta su siguiente activación, hasta caer o hasta repetir la acción. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Culto del Caos",
          "Caos",
          "Portador del icono ardiente del Caos"
        ]
      },
      {
        "id": "chaos-cult-devotee",
        "name": "Devoto del Caos",
        "codename": "",
        "role": "Fanático de horda y carne de cañón mutante",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/chaos-cult/op-03.jpg",
        "weapons": [
          {
            "id": "chaos-cult-devotee-w1",
            "name": "Pistola",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "chaos-cult-devotee-w2",
            "name": "Arma tosca",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Activación en Grupo", "description": "Al terminar su activación, activa otro Devoto preparado antes que el rival; nunca más de dos seguidos." }
        ],
        "keywords": [
          "Culto del Caos",
          "Caos",
          "Fanático de horda y carne de cañón mutante"
        ]
      },
      {
        "id": "chaos-cult-blessed-blade",
        "name": "Hoja Bendita",
        "codename": "",
        "role": "Dualista fanático con espada maldita",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/chaos-cult/op-04.jpg",
        "weapons": [
          {
            "id": "chaos-cult-blessed-blade-w1",
            "name": "Hoja de comunión",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Abatirlos", "description": "Cuando un enemigo hace Retroceder desde su alcance de control, antes de que mueva inflige D3+1 de daño (2D3+2 si está en alcance de control de las dos Hojas)." },
          { "name": "Unidos en Propósito", "description": "Al activarse puede activar a la vez a la otra Hoja Bendita preparada a 6\" o menos." }
        ],
        "keywords": [
          "Culto del Caos",
          "Caos",
          "Dualista fanático con espada maldita"
        ]
      },
      {
        "id": "chaos-cult-mindwitch",
        "name": "Bruja Mental",
        "codename": "",
        "role": "Psíquica canalizadora de maleficios disformes",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 32,
        "portraitUrl": "/operatives/chaos-cult/op-05.jpg",
        "weapons": [
          {
            "id": "chaos-cult-mindwitch-w1",
            "name": "Mirada infernal",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 0,
            "dmgCrit": 0,
            "rules": [
              "Psíquica",
              "Alcance 6\"",
              "Devastadora 2",
              "Letal 3+"
            ]
          },
          {
            "id": "chaos-cult-mindwitch-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Diluvio Atroz", "description": "Psíquica: un enemigo que sea objetivo válido tiene -1 LPA hasta el final de su próxima activación. No en alcance de control enemigo." },
          { "name": "Vórtice Maléfico", "description": "Psíquica: retira tu marcador anterior y coloca el marcador visible para él (o en terreno elevado de una pieza visible). Cada enemigo que tenga el marcador en su alcance de control recibe 1 de daño al colocarlo y otra vez en cada paso de preparación de la fase de Estrategia. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Culto del Caos",
          "Caos",
          "Psíquica canalizadora de maleficios disformes"
        ]
      },
      {
        "id": "chaos-cult-mutant",
        "name": "Mutante del Caos",
        "codename": "",
        "role": "Devoto transformado",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/chaos-cult/op-of-01.jpg",
        "weapons": [
          { "id": "chaos-cult-mutant-w1", "name": "Apéndices blasfemos", "kind": "melee", "atk": 4, "hit": 4, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Incesante", "Desgarradora"] }
        ],
        "rules": [
          { "name": "Mutante Maldito", "description": "No hace acciones únicas; Recoger marcador y acciones de misión le cuestan 1 PA más (salvo Brecha y Accionar escotilla)." },
          { "name": "Regeneración Antinatural", "description": "Cuando un dado de ataque le inflige 3 o más de daño, tira 1D6: con 5+ reduce ese daño en 1." }
        ],
        "keywords": ["Culto del Caos", "Caos", "Devoto transformado"]
      },
      {
        "id": "chaos-cult-torment",
        "name": "Tormento del Caos",
        "codename": "",
        "role": "Abominación mutante",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 13,
        "baseMm": 40,
        "portraitUrl": "/operatives/chaos-cult/op-of-02.jpg",
        "weapons": [
          { "id": "chaos-cult-torment-w1", "name": "Mutaciones horrendas", "kind": "melee", "atk": 5, "hit": 4, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Incesante", "Desgarradora"] }
        ],
        "rules": [
          { "name": "Tormento Maldito", "description": "Solo usa armas de su ficha; no puede Recoger marcador ni hacer acciones únicas ni de misión (salvo Brecha y Accionar escotilla)." },
          { "name": "Bruto", "description": "Con orden Oculto no puede usar terreno Ligero para estar a cubierto (sí conserva su salvación por cobertura)." },
          { "name": "Regeneración Antinatural", "description": "Cuando un dado de ataque le inflige 3 o más de daño, tira 1D6: con 5+ reduce ese daño en 1." }
        ],
        "keywords": ["Culto del Caos", "Caos", "Abominación mutante"]
      }
    ]
  },
  "corsair-voidscarred": {
    "slug": "corsair-voidscarred",
    "teamSize": 9,
    "archetypesEs": "Infiltración / Reconocimiento",
    "factionRules": [
      {
        "name": "Rifles",
        "description": "Un agente que dispara un rifle shuriken o un rifle largo de explorador en una activación sin Cargar, Retroceder ni Reposicionar tiene Preciso 1 con él (después de disparar sí puede hacer esas acciones)."
      },
      {
        "name": "Saqueadores aeldari",
        "description": "Cada agente tuyo puede hacer un Correr gratis durante su activación."
      }
    ],
    "ploys": [
      {
        "id": "corsair-voidscarred-strat-1",
        "name": "Saqueadores",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Hasta 1D3 agentes tuyos hacen un Correr gratis, con la orden que elijas; esos no pueden Correr durante su activación este punto de inflexión. No se puede usar en el primer punto de inflexión."
      },
      {
        "id": "corsair-voidscarred-strat-2",
        "name": "Piratas codiciosos",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Al disparar, combatir o contraatacar, si tu agente o el enemigo disputa un marcador de objetivo o de tu misión, tus armas tienen Equilibrado."
      },
      {
        "id": "corsair-voidscarred-strat-5",
        "name": "Combate móvil",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo que hizo una acción en la que se movió este punto de inflexión, puedes repetir un dado de defensa."
      },
      {
        "id": "corsair-voidscarred-strat-6",
        "name": "Parias",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Las armas de un agente tuyo a más de 5\" de otros aliados tienen Castigador."
      },
      {
        "id": "corsair-voidscarred-fire-3",
        "name": "Combatientes oportunistas",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Úsalo cuando un enemigo Retrocede: antes de moverse recibe 2D3 de daño por cada agente tuyo en cuya zona de control esté."
      },
      {
        "id": "corsair-voidscarred-fire-4",
        "name": "Dedos ligeros",
        "kind": "firefight",
        "cpCost": 1,
        "description": "En la activación de un agente tuyo: tener enemigos en su zona de control no le impide Recoger marcador ni hacer acciones de misión."
      },
      {
        "id": "corsair-voidscarred-fire-7",
        "name": "Huida caprichosa",
        "kind": "firefight",
        "cpCost": 1,
        "description": "En la activación de un agente tuyo, antes o después de una acción: en esa activación Retroceder le cuesta 1 PA menos."
      },
      {
        "id": "corsair-voidscarred-fire-8",
        "name": "Aventurero desdeñoso",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Úsalo al activar tu primer agente del punto de inflexión, si está a más de 5\" de otros aliados: la primera vez que Dispare o Combata en esa activación, sus armas tienen Implacable."
      }
    ],
    "operatives": [
      {
        "id": "corsair-felarch",
        "name": "Felarca",
        "codename": "",
        "role": "Capitán corsario y estratega pirata",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/corsair-voidscarred/op-01.jpg",
        "weapons": [
          {
            "id": "corsair-felarch-w1",
            "name": "Disruptor neuronal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1",
              "Aturdidor"
            ]
          },
          {
            "id": "corsair-felarch-w2",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "corsair-felarch-w3",
            "name": "Rifle shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora"
            ]
          },
          {
            "id": "corsair-felarch-w4",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Incursor veterano", "description": "En su activación puede hacer gratis una acción de 1 PA por la regla de Incursores Aeldari, en vez de la acción Correr." },
          { "name": "Un paso por delante", "description": "Una vez por batalla, tras una acción enemiga, si está preparado, tira 1D6: si supera el LPA del enemigo, interrumpes y hace gratis Disparar o Combatir solo contra él (los blancos secundarios de Área sí cuentan). Después, -1 LPA hasta el final de su siguiente activación." }
        ],
        "keywords": [
          "Corsarios Marcavacío",
          "Xenos",
          "Capitán corsario y estratega pirata"
        ]
      },
      {
        "id": "corsair-fate-dealer",
        "name": "Tejedor del Destino",
        "codename": "",
        "role": "Francotirador sigiloso de larga distancia",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/corsair-voidscarred/op-02.jpg",
        "weapons": [
          {
            "id": "corsair-fate-dealer-w1",
            "name": "Rifle largo de explorador (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "corsair-fate-dealer-w2",
            "name": "Rifle largo de explorador (estático)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada",
              "Silenciosa"
            ]
          },
          {
            "id": "corsair-fate-dealer-w3",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "corsair-fate-dealer-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Capa de camuflaje", "description": "Cuando le disparan se ignora Saturación; si puedes retener salvaciones por cobertura, retienes una más o conviertes una en éxito crítico (no se suma a la mejora por terreno elevado)." }
        ],
        "keywords": [
          "Corsarios Marcavacío",
          "Xenos",
          "Francotirador sigiloso de larga distancia"
        ]
      },
      {
        "id": "corsair-shade-runner",
        "name": "Corredor Umbrío",
        "codename": "",
        "role": "Asesino acrobático con teletransportador de distorsión",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/corsair-voidscarred/op-03.jpg",
        "weapons": [
          {
            "id": "corsair-shade-runner-w1",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "corsair-shade-runner-w2",
            "name": "Hojas arrojadizas",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\"",
              "Silenciosa"
            ]
          },
          {
            "id": "corsair-shade-runner-w3",
            "name": "Hojas hekatarii",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Incesante",
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Salto disforme", "description": "Al Cargar, Retroceder o Reposicionar puede saltar: se retira y se coloca totalmente a 7\" o menos en horizontal (en killzones cerrados se mide a través de muros). Salvo al Cargar, no puede quedar en control de un enemigo." },
          { "name": "Ataque cortante", "description": "Al Reposicionar con salto, traza una línea de hasta 7\" entre la posición anterior y la nueva e inflige D3+2 de daño a un enemigo que cruce y que viera al empezar la acción." }
        ],
        "keywords": [
          "Corsarios Marcavacío",
          "Xenos",
          "Asesino acrobático con teletransportador de distorsión"
        ]
      },
      {
        "id": "corsair-gunner",
        "name": "Artillero Corsario",
        "codename": "",
        "role": "Especialista en armamento antiblindaje y lacerador",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/corsair-voidscarred/op-04.jpg",
        "weapons": [
          {
            "id": "corsair-gunner-w1",
            "name": "Bláster",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 2"
            ]
          },
          {
            "id": "corsair-gunner-w2",
            "name": "Despedazador",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "corsair-gunner-w3",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "corsair-gunner-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Corsarios Marcavacío",
          "Xenos",
          "Especialista en armamento antiblindaje y lacerador"
        ]
      },
      {
        "id": "corsair-kurnite-hunter",
        "name": "Cazador Kurnita",
        "codename": "",
        "role": "Explorador cetrero con halcón Faolchú",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/corsair-voidscarred/op-05.jpg",
        "weapons": [
          {
            "id": "corsair-kurnite-hunter-w1",
            "name": "Ataque del Faolchú",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": [
              "Desgarradora",
              "Saturación",
              "Buscar ligera",
              "Silenciosa"
            ]
          },
          {
            "id": "corsair-kurnite-hunter-w2",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "corsair-kurnite-hunter-w3",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Vínculo con Faolchú", "description": "La primera vez en cada punto de inflexión que replica, si está preparado, resuelve él el primer dado de ataque." },
          { "name": "Cazador erudito", "description": "GAMBITO ESTRATÉGICO: elige un enemigo a 9\" o menos. Una vez en el punto de inflexión, tras una acción suya con movimiento, puedes interrumpir: Reposicionar gratis (sin acabar más lejos de él) o Cargar gratis (puede cambiar de orden y debe acabar en su zona de control)." }
        ],
        "keywords": [
          "Corsarios Marcavacío",
          "Xenos",
          "Explorador cetrero con halcón Faolchú"
        ]
      },
      {
        "id": "corsair-kurnathi",
        "name": "Kurnathi",
        "codename": "",
        "role": "Duelista maestro de combate cuerpo a cuerpo",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/corsair-voidscarred/op-06.jpg",
        "weapons": [
          {
            "id": "corsair-kurnathi-w1",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "corsair-kurnathi-w2",
            "name": "Armas de energía dobles",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Incesante",
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Maestro de esgrima", "description": "Puede Correr en una activación en la que ha Cargado, solo con el movimiento que le sobrara de la Carga (máx. 3\")." },
          { "name": "Postura de hojas", "description": "Al combatir o replicar, puedes resolver un éxito antes del orden normal; debe usarse para bloquear." }
        ],
        "keywords": [
          "Corsarios Marcavacío",
          "Xenos",
          "Duelista maestro de combate cuerpo a cuerpo"
        ]
      },
      {
        "id": "corsair-soul-weaver",
        "name": "Tejealmas",
        "codename": "",
        "role": "Místico sanador de piedras espirituales",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/corsair-voidscarred/op-07.jpg",
        "weapons": [
          {
            "id": "corsair-soul-weaver-w1",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "corsair-soul-weaver-w2",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Canal de almas", "description": "PSÍQUICA. Otro corsario visible a 6\" o menos gana +1 LPA hasta el final de su siguiente activación. No en control de enemigos." },
          { "name": "Curación de almas", "description": "PSÍQUICA. Un corsario visible a 6\" o menos recupera hasta 2D3 heridas. No en control de enemigos." }
        ],
        "keywords": [
          "Corsarios Marcavacío",
          "Xenos",
          "Místico sanador de piedras espirituales"
        ]
      },
      {
        "id": "corsair-way-seeker",
        "name": "Buscacaminos",
        "codename": "",
        "role": "Psíquico navegante del vacío",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/corsair-voidscarred/op-08.jpg",
        "weapons": [
          {
            "id": "corsair-way-seeker-w1",
            "name": "Agarre gélido",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": [
              "Psíquica",
              "Severo",
              "Silenciosa",
              "Aturdidor"
            ]
          },
          {
            "id": "corsair-way-seeker-w2",
            "name": "Golpe de relámpago",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 3,
            "rules": [
              "Psíquica",
              "2\" Devastadora 2"
            ]
          },
          {
            "id": "corsair-way-seeker-w3",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "corsair-way-seeker-w4",
            "name": "Báculo brujo",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Psíquica",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Pliegue disforme", "description": "PSÍQUICA. Dos corsarios visibles a 5\" o menos intercambian sus posiciones. Si uno Cargó, Retrocedió o Reposicionó en este punto de inflexión y el otro está preparado, este no puede hacer esas acciones en su activación. No en control de enemigos." },
          { "name": "Escudo protector", "description": "PSÍQUICA. Un corsario visible a 6\" o menos ignora el primer daño normal que le inflija un dado de ataque, hasta la siguiente activación de este agente (o hasta que caiga o repita la acción). No en control de enemigos." }
        ],
        "keywords": [
          "Corsarios Marcavacío",
          "Xenos",
          "Psíquico navegante del vacío"
        ]
      },
      {
        "id": "corsair-heavy-gunner",
        "name": "Artillero Pesado Corsario",
        "codename": "",
        "role": "Artillero pesado corsario",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/corsair-voidscarred/op-15.jpg",
        "weapons": [
          {
            "id": "corsair-heavy-gunner-w1",
            "name": "Cañón shuriken (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Desgarradora"
            ]
          },
          {
            "id": "corsair-heavy-gunner-w2",
            "name": "Cañón shuriken (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Desgarradora",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "corsair-heavy-gunner-w3",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "corsair-heavy-gunner-w4",
            "name": "Cañón espectral",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 4",
              "Pesada (solo Carrera)",
              "Penetración 2"
            ]
          },
          {
            "id": "corsair-heavy-gunner-w5",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Corsarios Marcados por el Vacío",
          "Aeldari",
          "Artillero pesado corsario"
        ]
      },
      {
        "id": "corsair-starstorm-duellist",
        "name": "Duelista Tormenta Estelar",
        "codename": "",
        "role": "Pistolero corsario",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/corsair-voidscarred/op-16.jpg",
        "weapons": [
          {
            "id": "corsair-starstorm-duellist-w1",
            "name": "Pistola de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 3,
            "rules": [
              "Alcance 3\"",
              "Devastadora 3",
              "Penetración 2"
            ]
          },
          {
            "id": "corsair-starstorm-duellist-w2",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "corsair-starstorm-duellist-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Gatillo fácil",
            "description": "Puede Disparar estando en control de enemigos; entonces solo elige como blanco a un enemigo en su zona de control, aunque haya amigos en la de él."
          },
          {
            "name": "Ráfaga de pistolas",
            "description": "1 PA: dos acciones de Disparar gratis, una con la pistola de fusión y otra con la shuriken, en cualquier orden. No con orden Oculto ni en una activación en la que haya Disparado (ni al revés)."
          }
        ],
        "keywords": [
          "Corsarios Marcados por el Vacío",
          "Aeldari",
          "Pistolero corsario"
        ]
      },
      {
        "id": "corsair-warrior",
        "name": "Guerrero Corsario",
        "codename": "",
        "role": "Guerrero corsario",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/corsair-voidscarred/op-17.jpg",
        "weapons": [
          {
            "id": "corsair-warrior-w1",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "corsair-warrior-w2",
            "name": "Rifle shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora"
            ]
          },
          {
            "id": "corsair-warrior-w3",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "corsair-warrior-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Saqueadores al acecho",
            "description": "Los ardides de tiroteo Vuelo caprichoso y Dedos ligeros cuestan 0 PM si el agente elegido es un Guerrero."
          }
        ],
        "keywords": [
          "Corsarios Marcados por el Vacío",
          "Aeldari",
          "Guerrero corsario"
        ]
      }
    ]
  },
  "death-korps": {
    "slug": "death-korps",
    "teamSize": 14,
    "archetypesEs": "Seguridad / Buscar y destruir",
    "factionRules": [
      {
        "name": "Órdenes de la Guardia",
        "description": "Gambito de estrategia y regla de APOYO: un Maestro de Guardia tuyo emite una orden a los agentes tuyos a 6\" o menos, que dura hasta el final del punto de inflexión; solo vale la última recibida. ¡Apunten!: sus armas a distancia (salvo barrera de mortero y detonador remoto) tienen Incesante. ¡Calen bayonetas!: sus armas cuerpo a cuerpo tienen Incesante. ¡Atrincherarse!: cuando les disparan y pueden retener salvaciones de cobertura, pueden repetir todos los dados de defensa de un mismo resultado. ¡Moveos, moveos!: suman 1\" a su Movimiento al Reposicionar."
      },
      {
        "name": "Selección del comando",
        "description": "Hasta cuatro veces, en lugar de elegir uno de los Soldados obligatorios, puedes elegir un ardid Death Korps que te cueste 0 PM durante la batalla."
      }
    ],
    "ploys": [
      {
        "id": "death-korps-strat-1",
        "name": "Guerra de asedio",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Las armas a distancia de tus agentes tienen Saturación y Preciso 1."
      },
      {
        "id": "death-korps-strat-2",
        "name": "¡A cubierto!",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo que puede retener salvaciones de cobertura, mejora 1 su Salvación."
      },
      {
        "id": "death-korps-strat-5",
        "name": "Despejar la línea",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Las armas cuerpo a cuerpo de tus agentes tienen Preciso 1. Al combatir totalmente en tu territorio, o al replicar, además tienen Severo."
      },
      {
        "id": "death-korps-strat-6",
        "name": "Reagrupamiento",
        "kind": "strategy",
        "cpCost": 1,
        "description": "APOYO. Elige un agente tuyo a más de 3\" de los enemigos: cada otro agente tuyo a 5\" o menos de él y fuera de la zona de control enemiga puede Correr gratis, en el orden que quieras, acabando más cerca de él (el Dispositivo de comunicaciones solo afecta a esta segunda distancia). No se puede usar en el mismo punto de inflexión que el gambito del Cronómetro."
      },
      {
        "id": "death-korps-fire-3",
        "name": "En la vida, vergüenza",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al activar un agente tuyo y darle orden En guardia: recibe todas las órdenes de la Guardia a la vez."
      },
      {
        "id": "death-korps-fire-4",
        "name": "En la muerte, expiación",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un agente tuyo preparado queda incapacitado fuera de la zona de control enemiga, antes de retirarlo puede hacer una acción gratis (puedes cambiar su orden para ello); cuenta como herido durante ella."
      },
      {
        "id": "death-korps-fire-7",
        "name": "Liderazgo inspirador",
        "kind": "firefight",
        "cpCost": 1,
        "description": "APOYO. Durante la activación de un Maestro de Guardia o Confidente tuyo, antes o después de una acción: emite una orden de la Guardia."
      },
      {
        "id": "death-korps-fire-8",
        "name": "Armas combinadas",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Tras tirar tus dados de ataque, si disparas a un enemigo al que ya disparó otro agente tuyo en este punto de inflexión, puedes repetir los dados de ataque que quieras."
      }
    ],
    "operatives": [
      {
        "id": "death-korps-watchmaster",
        "name": "Sargento Vigía",
        "codename": "",
        "role": "Oficial de mando de trinchera del regimiento",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/death-korps/op-01.jpg",
        "weapons": [
          {
            "id": "death-korps-watchmaster-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "death-korps-watchmaster-w2",
            "name": "Bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "death-korps-watchmaster-w3",
            "name": "Pistola de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "death-korps-watchmaster-w4",
            "name": "Pistola de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "death-korps-watchmaster-w5",
            "name": "Pistola láser reliquia",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Letal 5+"
            ]
          },
          {
            "id": "death-korps-watchmaster-w6",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "death-korps-watchmaster-w7",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "death-korps-watchmaster-w8",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Órdenes adaptativas", "description": "Si no emite una Orden de Guardia como gambito estratégico, durante su activación puedes usar el ardid Liderazgo inspirador (Inspirational Leadership) por 0 PM." },
          { "name": "¡Derribadlo!", "description": "Gambito estratégico, si está en la zona de combate: elige un enemigo. Las armas de los Death Korps amigos ganan Castigador al disparar, combatir o contraatacar contra él." }
        ],
        "keywords": [
          "Korps de la Muerte de Krieg",
          "Imperium",
          "Oficial de mando de trinchera del regimiento"
        ]
      },
      {
        "id": "death-korps-bruiser",
        "name": "Camorrista",
        "codename": "",
        "role": "Soldado de asalto en combate cerrado de trinchera",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/death-korps/op-02.jpg",
        "weapons": [
          {
            "id": "death-korps-bruiser-w1",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "death-korps-bruiser-w2",
            "name": "Porra de trinchera",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Camorrista", "description": "Una vez por punto de inflexión, al combatir o contraatacar puede ignorar el daño de un éxito normal. Si cae durante Combatir, antes de retirarlo puede golpear al enemigo con uno de sus éxitos sin resolver." }
        ],
        "keywords": [
          "Korps de la Muerte de Krieg",
          "Imperium",
          "Soldado de asalto en combate cerrado de trinchera"
        ]
      },
      {
        "id": "death-korps-confidant",
        "name": "Confidente",
        "codename": "",
        "role": "Suboficial de disciplina y enlace de mando",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/death-korps/op-03.jpg",
        "weapons": [
          {
            "id": "death-korps-confidant-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "death-korps-confidant-w2",
            "name": "Bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "death-korps-confidant-w3",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "death-korps-confidant-w4",
            "name": "Pistola láser reliquia",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Letal 5+"
            ]
          },
          {
            "id": "death-korps-confidant-w5",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "death-korps-confidant-w6",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Segundo al mando", "description": "Si un Sargento Vigía amigo cae y sale de la zona de combate, puede usarla: hasta el final de la batalla emite Órdenes de Guardia como gambito estratégico." },
          { "name": "Directiva", "description": "Al activarse, si no ha usado Segundo al mando, elige otro Death Korps amigo listo, visible a 6\" o menos: cuando este termine su activación, activa al otro antes que el oponente (si es Soldado, ignora su Activación en Grupo)." }
        ],
        "keywords": [
          "Korps de la Muerte de Krieg",
          "Imperium",
          "Suboficial de disciplina y enlace de mando"
        ]
      },
      {
        "id": "death-korps-medic",
        "name": "Médico",
        "codename": "",
        "role": "Sanitario de campaña bajo fuego enemigo",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/death-korps/op-04.jpg",
        "weapons": [
          {
            "id": "death-korps-medic-w1",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "death-korps-medic-w2",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "¡Médico!", "description": "La primera vez en cada punto de inflexión que otro Death Korps visible a 3\" o menos fuera a caer, queda con 1 herida y no puede caer en el resto de la acción; después puede Correr gratis terminando en el alcance de control del Médico. Ambos restan 1 LPA hasta el final de su próxima activación y, si fue en la activación del herido, esta termina. No si alguno está en alcance de control enemigo, si el Médico cae o si también es blanco de ese disparo." },
          { "name": "Botiquín", "description": "Un Death Korps en su alcance de control que no recibió ¡Médico! en este punto de inflexión recupera hasta 2D3 heridas. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Korps de la Muerte de Krieg",
          "Imperium",
          "Sanitario de campaña bajo fuego enemigo"
        ]
      },
      {
        "id": "death-korps-sapper",
        "name": "Zapador",
        "codename": "",
        "role": "Especialista en demoliciones y cargas remotas",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/death-korps/op-05.jpg",
        "weapons": [
          {
            "id": "death-korps-sapper-w1",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "death-korps-sapper-w2",
            "name": "Detonador remoto",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Pesada (solo Carrera)",
              "Limitada 1",
              "Penetración 1",
              "Silenciosa",
              "Detonar*"
            ]
          },
          {
            "id": "death-korps-sapper-w3",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Minador", "description": "Lleva tu marcador de Mina. Puede Recogerlo y, al colocarlo, puede Correr gratis de inmediato." },
          { "name": "Detonador remoto", "description": "No se elige blanco: dispara contra cada agente a 2\" o menos de tu Mina (salvo que haya terreno pesado entero en medio), sin cobertura ni oscurecido. No se puede elegir sin la Mina en la zona de combate; al terminar la acción se retira la Mina. Gana Letal 5+ con las reglas de combate cercano (p. ej. Tomb World)." }
        ],
        "keywords": [
          "Korps de la Muerte de Krieg",
          "Imperium",
          "Especialista en demoliciones y cargas remotas"
        ]
      },
      {
        "id": "death-korps-sniper",
        "name": "Francotirador",
        "codename": "",
        "role": "Tirador selecto de largo alcance",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/death-korps/op-06.jpg",
        "weapons": [
          {
            "id": "death-korps-sniper-w1",
            "name": "Rifle láser largo (oculto)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada",
              "Silenciosa",
              "Posición oculta*"
            ]
          },
          {
            "id": "death-korps-sniper-w2",
            "name": "Rifle láser largo (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "death-korps-sniper-w3",
            "name": "Rifle láser largo (estático)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada"
            ]
          },
          {
            "id": "death-korps-sniper-w4",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Posición oculta", "description": "Solo puede usar el perfil oculto la primera vez que dispara en la batalla." }
        ],
        "keywords": [
          "Korps de la Muerte de Krieg",
          "Imperium",
          "Tirador selecto de largo alcance"
        ]
      },
      {
        "id": "death-korps-gunner",
        "name": "Artillero de Krieg",
        "codename": "",
        "role": "Operador de arma especial antiblindaje o asalto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/death-korps/op-07.jpg",
        "weapons": [
          {
            "id": "death-korps-gunner-w1",
            "name": "Lanzallamas",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\"",
              "Saturación",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "death-korps-gunner-w2",
            "name": "Lanzagranadas (fragmentación)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Área 2\""
            ]
          },
          {
            "id": "death-korps-gunner-w3",
            "name": "Lanzagranadas (perforante)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "death-korps-gunner-w4",
            "name": "Rifle de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "death-korps-gunner-w5",
            "name": "Rifle de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "death-korps-gunner-w6",
            "name": "Rifle de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "death-korps-gunner-w7",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Korps de la Muerte de Krieg",
          "Imperium",
          "Operador de arma especial antiblindaje o asalto"
        ]
      },
      {
        "id": "death-korps-trooper",
        "name": "Soldado",
        "codename": "",
        "role": "Infantería de línea disciplinada de Krieg",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/death-korps/op-08.jpg",
        "weapons": [
          {
            "id": "death-korps-trooper-w1",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "death-korps-trooper-w2",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Activación en Grupo", "description": "Al terminar su activación, activa otro Soldado amigo listo antes que el oponente. No más de dos seguidos." }
        ],
        "keywords": [
          "Korps de la Muerte de Krieg",
          "Imperium",
          "Infantería de línea disciplinada de Krieg"
        ]
      },
      {
        "id": "death-korps-spotter",
        "name": "Observador",
        "codename": "",
        "role": "Observador de artillería",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/death-korps/op-19.jpg",
        "weapons": [
          {
            "id": "death-korps-spotter-w1",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "death-korps-spotter-w2",
            "name": "Barrera de mortero",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Área 2\"",
              "Pesada (solo Carrera)",
              "Silenciosa"
            ]
          },
          {
            "id": "death-korps-spotter-w3",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Señalar",
            "description": "1 PA, Apoyo: elige un enemigo visible. Hasta el final del punto de inflexión, cuando un Death Korps a 3\" o menos de este agente le dispare, sus armas a distancia tienen Buscar (Ligero) y ese enemigo no puede quedar oscurecido. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Korps de la Muerte de Krieg",
          "Imperium",
          "Observador de artillería"
        ]
      },
      {
        "id": "death-korps-veteran",
        "name": "Veterano",
        "codename": "",
        "role": "Guardia veterano",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/death-korps/op-20.jpg",
        "weapons": [
          {
            "id": "death-korps-veteran-w1",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "death-korps-veteran-w2",
            "name": "Brazo biónico",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Guardia veterano",
            "description": "Al activarse puede recibir una Orden de la Guardia."
          },
          {
            "name": "Biónica",
            "description": "El daño Normal de 3 o más le inflige 1 menos."
          }
        ],
        "keywords": [
          "Korps de la Muerte de Krieg",
          "Imperium",
          "Guardia veterano"
        ]
      },
      {
        "id": "death-korps-vox-operator",
        "name": "Operador de Vox",
        "codename": "",
        "role": "Operador de comunicaciones",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/death-korps/op-21.jpg",
        "weapons": [
          {
            "id": "death-korps-vox-operator-w1",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "death-korps-vox-operator-w2",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Retransmitir órdenes",
            "description": "Una vez por punto de inflexión, al recibir una Orden de la Guardia fuera de zona de control enemiga, puede retransmitirla: la reciben todos los Death Korps de la zona y este agente resta 1 a su LPA hasta el final de su próxima activación."
          },
          {
            "name": "Señal",
            "description": "1 PA, Apoyo: otro Death Korps visible a 6\" o menos suma 1 a su LPA hasta el final de su próxima activación. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Korps de la Muerte de Krieg",
          "Imperium",
          "Operador de comunicaciones"
        ]
      },
      {
        "id": "death-korps-zealot",
        "name": "Fanático",
        "codename": "",
        "role": "Predicador del Emperador",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/death-korps/op-22.jpg",
        "weapons": [
          {
            "id": "death-korps-zealot-w1",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "death-korps-zealot-w2",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "El Emperador protege",
            "description": "Cuando le disparan puede repetir cualquiera de sus dados de defensa."
          },
          {
            "name": "Cartilla inspiradora",
            "description": "Apoyo: las armas de los Death Korps a 3\" o menos de este agente tienen Severo."
          }
        ],
        "keywords": [
          "Korps de la Muerte de Krieg",
          "Imperium",
          "Predicador del Emperador"
        ]
      }
    ]
  },
  "elucidian-starstriders": {
    "slug": "elucidian-starstriders",
    "teamSize": 10,
    "archetypesEs": "Reconocimiento / Seguridad",
    "factionRules": [
      {
        "name": "Patente de corso",
        "description": "Hasta 4 veces por batalla (5 con Reputación que mantener) usas una de estas opciones, cada una una sola vez. Consideración (al elegir agentes, tras revelar el equipo): eliges una opción de equipo más, distinta de las ya elegidas. Coordinación (al final de elegir agentes): ganas 1 PM. Coacción (al empezar a desplegar): el rival despliega todos sus agentes antes que tú; además, o coloca todo su equipo antes que tú o tú colocas todo el tuyo antes que él. Exploración (gambito de estrategia del primer punto de inflexión): D3 agentes tuyos totalmente en tu zona de despliegue hacen un Reposicionar gratis y acaban totalmente a 4\" o menos de ella. Soborno (cuando te toca activar): puedes saltarte esa activación. Aprovechar (fase de Estrategia, tras tirar la iniciativa): repites tu tirada. Términos adaptables (solo Approved Ops, al final del segundo punto de inflexión): eliges una nueva operación táctica (pierdes lo puntuado con la anterior) o una nueva operación principal."
      },
      {
        "name": "Apoyos corsarios de la nave",
        "description": "Una vez por fase de Tiroteo, cuando un agente NAVIS o Elucia Vhane Dispara, puede usar una de estas armas, cada una una sola vez por batalla. Rayo arqueotecnológico: 4 ataques, 3+, 6/7, Pesada (solo Reposicionar), Penetración 2, Silenciosa. Batería de plasma: 5 ataques, 4+, 5/6, Pesada (solo Reposicionar), Letal 5+, Penetración 1, Silenciosa. Macrocañón: 5 ataques, 4+, 4/5, Pesada (solo Reposicionar), Críticos de penetración 1, Saturación, Silenciosa, Ráfaga 2\". Proyectil guiado: 5 ataques, 4+, 3/4, Área 2\", Pesada (solo Reposicionar), Silenciosa. Bomba de racimo: 5 ataques, 4+, 2/3, Área 3\", Pesada (solo Reposicionar), Silenciosa. Con ellas el blanco solo tiene salvación de cobertura si alguna parte de su peana está bajo terreno Vantage; aun así debe ser un blanco válido."
      }
    ],
    "ploys": [
      {
        "id": "elucidian-starstriders-strat-1",
        "name": "Proximidad letal",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un agente tuyo dispara a un agente a 6\" o menos de él, sus armas a distancia tienen Equilibrado. No vale con las armas de apoyo de la nave."
      },
      {
        "id": "elucidian-starstriders-strat-2",
        "name": "Reclamar",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Coloca tu marcador de Reclamación. Cuando un agente tuyo dispara, combate o replica contra un enemigo a 3\" o menos del marcador, al tirar los dados de ataque puedes retener un fallo como éxito normal, o un éxito normal como crítico. No vale con las armas de apoyo de la nave. Retira el marcador al final del punto de inflexión."
      },
      {
        "id": "elucidian-starstriders-strat-5",
        "name": "Exploradores impávidos",
        "kind": "strategy",
        "cpCost": 1,
        "description": "La primera vez en el punto de inflexión que un dado de ataque inflige daño a cada agente tuyo al resolver los dados, puedes reducir ese daño a la mitad (redondeando hacia arriba, mínimo 2)."
      },
      {
        "id": "elucidian-starstriders-strat-6",
        "name": "Marcha rápida",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un agente tuyo hace Reposicionar durante su activación, puedes sumar 1\" a su Movimiento hasta el final de la activación: debe acabar más cerca de la zona de despliegue rival y no puede usar apoyos de la nave en esa activación."
      },
      {
        "id": "elucidian-starstriders-fire-3",
        "name": "Armas combinadas",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Tras tirar tus dados de ataque, si disparas a un enemigo al que ya disparó otro agente tuyo en este punto de inflexión, puedes repetir los dados de ataque que quieras. No vale con las armas de apoyo de la nave."
      },
      {
        "id": "elucidian-starstriders-fire-4",
        "name": "Superviviente",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al activar un agente tuyo: recupera hasta D3+2 heridas y durante esa activación puedes ignorar los cambios a su LPA."
      },
      {
        "id": "elucidian-starstriders-fire-7",
        "name": "Gran resistencia",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Durante la activación de un agente NAVIS tuyo: suma 1 a su LPA hasta que termine."
      },
      {
        "id": "elucidian-starstriders-fire-8",
        "name": "Bien adiestrados",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al activar un agente NAVIS tuyo, elige otro agente NAVIS tuyo preparado, visible y a 3\" o menos. Cuando el primero termine, puedes activar al otro antes de que active el rival."
      }
    ],
    "operatives": [
      {
        "id": "elucia-vhane",
        "name": "Elucia Vhane",
        "codename": "",
        "role": "Comerciante Independiente y líder del comando",
        "apl": 3,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/elucidian-starstriders/op-01.jpg",
        "weapons": [
          {
            "id": "elucia-vhane-w1",
            "name": "Pistola reliquia heredada",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Críticos de penetración 1",
              "Buscar ligera"
            ]
          },
          {
            "id": "elucia-vhane-w2",
            "name": "Bastón estoque monomolecular",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Láseres digitales", "description": "Al Combatir, al empezar a tirar los dados de ataque puede infligir 1 de daño al enemigo." },
          { "name": "Despiadada", "description": "Contra un enemigo que ya estaba herido al empezar la acción, sus armas ganan Equilibrado (o Incesante si ya lo tenían)." },
          { "name": "Campo disruptor", "description": "Al dispararle se ignora Penetración." },
          { "name": "Reputación que mantener", "description": "La primera vez que incapacite a un enemigo en la batalla, ganas 1 PM o un uso extra de Patente de Corso (hasta 5 por batalla en vez de 4, sin repetir la misma)." }
        ],
        "keywords": [
          "Corsarios Estelares Elucidianos",
          "Imperium",
          "Comerciante Independiente y líder del comando"
        ]
      },
      {
        "id": "canid",
        "name": "Cánido",
        "codename": "",
        "role": "Bestia cibernética de escolta y rastreo",
        "apl": 2,
        "mov": 8,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/elucidian-starstriders/op-02.jpg",
        "weapons": [
          {
            "id": "canid-w1",
            "name": "Mordisco feroz",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Bestia", "description": "Solo puede hacer Cargar, Correr, Retroceder, Combatir, Recoger, Guardia, Reposicionar, Recoger marcador y Colocar marcador. Solo usa las armas de su ficha." },
          { "name": "Compañero leal", "description": "Si es un blanco válido para combatir, puede obligar al enemigo que Combate a elegirlo. Cuando un enemigo termine de Cargar en el alcance de control de un amigo a 3\" o menos, puede Cargar gratis hasta el alcance de control de ese enemigo (puede cambiar su orden a En guardia para hacerlo), si no está ya en alcance de control enemigo." },
          { "name": "Recoger", "description": "Correr o Reposicionar gratis; durante ese movimiento puede Recoger o Colocar un marcador gratis y luego seguir con la distancia que le quede." }
        ],
        "keywords": [
          "Corsarios Estelares Elucidianos",
          "Imperium",
          "Bestia cibernética de escolta y rastreo"
        ]
      },
      {
        "id": "death-cult-executioner",
        "name": "Verdugo del Culto de la Muerte",
        "codename": "",
        "role": "Asesina especialista en combate cuerpo a cuerpo",
        "apl": 3,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/elucidian-starstriders/op-03.jpg",
        "weapons": [
          {
            "id": "death-cult-executioner-w1",
            "name": "Máscara de dardos",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 1,
            "dmgCrit": 1,
            "rules": [
              "Alcance 6\"",
              "Letal 5+",
              "Silenciosa",
              "Aturdidor"
            ]
          },
          {
            "id": "death-cult-executioner-w2",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Reflejos rápidos", "description": "Al dispararle se ignora Penetración." },
          { "name": "Postura de hojas", "description": "Al combatir o contraatacar puede resolver uno de sus éxitos antes del orden normal; ese éxito debe usarse para bloquear." },
          { "name": "Fanática", "description": "Si cae durante Combatir, antes de retirarla puede golpear al enemigo con uno de sus éxitos sin resolver." },
          { "name": "Asesino entrenado", "description": "Cambia su orden. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Corsarios Estelares Elucidianos",
          "Imperium",
          "Asesina especialista en combate cuerpo a cuerpo"
        ]
      },
      {
        "id": "lectro-maester",
        "name": "Lectro-Maestre",
        "codename": "",
        "role": "Tecnosacerdote de soporte electromagnético",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/elucidian-starstriders/op-04.jpg",
        "weapons": [
          {
            "id": "lectro-maester-w1",
            "name": "Pistola voltaica",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "1\" Devastadora 1",
              "Desgarradora"
            ]
          },
          {
            "id": "lectro-maester-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Misionero del credo marciano", "description": "Una vez por activación puede Recoger o Colocar un marcador, o hacer una acción de misión, por 1 PA menos." },
          { "name": "Matriz voltagheist", "description": "Al disparar a un amigo a 4\" o menos de él, puedes repetir un dado de defensa." },
          { "name": "Calibrar voltagheist", "description": "0 PA. Elige Carga (su pistola voltaica gana Letal 4+) o Campo (el enemigo que termine de Cargar, Correr, Retroceder o Reposicionar visible a 4\" o menos sufre 1D6 de daño). Dura hasta su próxima activación, hasta que caiga o repita la acción. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Corsarios Estelares Elucidianos",
          "Imperium",
          "Tecnosacerdote de soporte electromagnético"
        ]
      },
      {
        "id": "rejuvenat-adept",
        "name": "Adepta Rejuvenat",
        "codename": "",
        "role": "Médica de campo y especialista en sueros",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/elucidian-starstriders/op-05.jpg",
        "weapons": [
          {
            "id": "rejuvenat-adept-w1",
            "name": "Pistola láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "rejuvenat-adept-w2",
            "name": "Garra bisturí",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "¡Médico!", "description": "La primera vez en cada punto de inflexión que otro amigo visible a 3\" o menos fuera a caer, queda con 3 heridas y no puede caer en el resto de la acción; después puede Correr gratis terminando en el alcance de control de la Adepta. Si fue en la activación del herido, esta termina. No si alguno está en alcance de control enemigo, si la Adepta cae o si también es blanco de ese disparo." },
          { "name": "Yelmo normalizador", "description": "Los amigos a 6\" o menos pueden ignorar los cambios a sus estadísticas (y las de sus armas) por estar heridos." },
          { "name": "Suero curativo", "description": "Un amigo en su alcance de control que no recibió ¡Médico! en este punto de inflexión recupera hasta 1D3+3 heridas. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Corsarios Estelares Elucidianos",
          "Imperium",
          "Médica de campo y especialista en sueros"
        ]
      },
      {
        "id": "voidmaster",
        "name": "Maestro del Vacío",
        "codename": "",
        "role": "Suboficial táctico y veterano de abordaje",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/elucidian-starstriders/op-06.jpg",
        "weapons": [
          {
            "id": "voidmaster-w1",
            "name": "Escopeta artesanal (a quemarropa)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "voidmaster-w2",
            "name": "Escopeta artesanal (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": []
          },
          {
            "id": "voidmaster-w3",
            "name": "Pistola láser reliquia",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Letal 5+"
            ]
          },
          {
            "id": "voidmaster-w4",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Disciplinario", "description": "Apoyo. Las armas a distancia de otro Navis amigo a 3\" o menos (no las de apoyo orbital) ganan Equilibrado (o Incesante si ya lo tenían)." },
          { "name": "Resistente", "description": "Una vez por batalla puede ignorar el daño normal de un dado de ataque." },
          { "name": "Fuego implacable", "description": "Dispara dos veces gratis, una con la pistola láser reliquia y otra con la escopeta artesanal (a quemarropa), en cualquier orden. No con orden Oculto ni en una activación en la que ya disparó (o viceversa)." }
        ],
        "keywords": [
          "Corsarios Estelares Elucidianos",
          "Imperium",
          "Suboficial táctico y veterano de abordaje"
        ]
      },
      {
        "id": "voidsman",
        "name": "Navegante del Vacío",
        "codename": "",
        "role": "Soldado de línea de la flota corsaria",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/elucidian-starstriders/op-07.jpg",
        "weapons": [
          {
            "id": "voidsman-w1",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "voidsman-w2",
            "name": "Cañón rotor (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Desgarradora"
            ]
          },
          {
            "id": "voidsman-w3",
            "name": "Cañón rotor (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Desgarradora",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "voidsman-w4",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Tripulantes", "description": "Una vez por punto de inflexión, cuando podrías contraactuar y no has usado un apoyo orbital en él, contraactúas con un Navegante del Vacío con orden Oculto; solo puede Disparar y debe usar un apoyo orbital." }
        ],
        "keywords": [
          "Corsarios Estelares Elucidianos",
          "Imperium",
          "Soldado de línea de la flota corsaria"
        ]
      }
    ]
  },
  "exaction-squad": {
    "slug": "exaction-squad",
    "teamSize": 11,
    "archetypesEs": "Seguridad / Buscar y Destruir",
    "factionRules": [
      {
        "name": "Eficiencia implacable",
        "description": "Cuando un agente tuyo dispara (salvo con granadas de fragmentación o krak) y elige blanco, puedes hacer que tener otros agentes tuyos en la zona de control de un enemigo no impida elegirlo."
      },
      {
        "name": "Señalado por la justicia",
        "description": "Gambito de estrategia: elige un enemigo como tu señalado para el punto de inflexión. Las armas de tus agentes al disparar, combatir o replicar contra él tienen Castigador. Cuando quede incapacitado puedes elegir otro en ese mismo punto de inflexión."
      },
      {
        "name": "Reprimir",
        "description": "Regla de arma de algunas armas del equipo: cada bloqueo puede anular dos éxitos sin resolver (en vez de uno) y, al replicar, resuelves tú el primer dado de ataque."
      }
    ],
    "ploys": [
      {
        "id": "exaction-squad-strat-1",
        "name": "La culpa se revela",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Al elegir blanco para un agente tuyo, los enemigos a 4\" o menos de él (en vez de 2\") no pueden estar a cubierto. No elimina su salvación de cobertura, salvo que tu agente esté a 2\" o menos como de normal."
      },
      {
        "id": "exaction-squad-strat-2",
        "name": "Jurisdicción inviolable",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo que está a 2\" o menos de un marcador de objetivo o de un enemigo, puedes repetir un dado de defensa."
      },
      {
        "id": "exaction-squad-strat-5",
        "name": "Impartir justicia",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un agente tuyo combate o replica sin haber movido más que su Movimiento en la activación, o en una contraacción, sus armas cuerpo a cuerpo tienen Incesante."
      },
      {
        "id": "exaction-squad-strat-6",
        "name": "Decreto terminal",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Las armas a distancia de tus agentes tienen Equilibrado al disparar a un enemigo a 6\" o menos, y siempre las de tus Artilleros."
      },
      {
        "id": "exaction-squad-fire-3",
        "name": "El largo brazo de la ley del Emperador",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al Disparar con un arma con Alcance (salvo granadas de fragmentación o krak): suma 3\" a su Alcance hasta el final de la acción."
      },
      {
        "id": "exaction-squad-fire-4",
        "name": "Castigo exacto",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Después de que un enemigo a 6\" o menos dispare o combata contra un agente tuyo sin incapacitarlo: ese agente puede Disparar o Combatir gratis, solo contra ese enemigo (los blancos secundarios de Área sí cuentan)."
      },
      {
        "id": "exaction-squad-fire-7",
        "name": "Refuerzo brutal",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Durante la activación de un agente tuyo, antes o después de una acción, elige un enemigo en su zona de control: otro agente tuyo puede Combatir gratis, solo contra ese enemigo."
      },
      {
        "id": "exaction-squad-fire-8",
        "name": "Orden de ejecución",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un enemigo hace una acción de misión (salvo Derribar y Manipular escotilla); o bien al final de la fase de Tiroteo eligiendo un enemigo que controle un objetivo. La próxima vez que el rival fuese a activarlo, puedes interrumpir y activar un agente tuyo preparado, que debe disparar o combatir contra él antes que contra cualquier otro (si no es posible, se cancela). Después continúa la activación enemiga. No puedes volver a usarlo hasta que ese enemigo se active o quede incapacitado."
      }
    ],
    "operatives": [
      {
        "id": "proctor-exactant",
        "name": "Proctor-Exactante",
        "codename": "",
        "role": "Comandante del escuadrón del Adeptus Arbites",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/exaction-squad/op-01.jpg",
        "weapons": [
          {
            "id": "proctor-exactant-w1",
            "name": "Escopeta de combate (a quemarropa)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "proctor-exactant-w2",
            "name": "Escopeta de combate (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": []
          },
          {
            "id": "proctor-exactant-w3",
            "name": "Pistola de perdigones",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "proctor-exactant-w4",
            "name": "Maza dominadora y escudo de asalto",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+",
              "Choque",
              "Reprimir*"
            ]
          },
          {
            "id": "proctor-exactant-w5",
            "name": "Porra de represión",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Escudo de asalto", "description": "Con la maza dominator y el escudo de asalto tiene Salvación 3+." },
          { "name": "Nuncio-aquila", "description": "Los enemigos a 3\" o menos de tu marcador (o de él, si el marcador no está en la zona de combate) gastan 1 PA más para Recoger marcador y hacer acciones de misión y, al determinar el control, su LPA total cuenta como 1 menos." },
          { "name": "Desplegar Nuncio-aquila", "description": "0 PA. Coloca tu marcador a 6\" o menos en horizontal, o muévelo hasta 6\". Se retira si el Proctor sale de la zona de combate. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Escuadra de Exacción",
          "Imperium",
          "Comandante del escuadrón del Adeptus Arbites"
        ]
      },
      {
        "id": "castigator",
        "name": "Castigador",
        "codename": "",
        "role": "Especialista en contención y castigo cuerpo a cuerpo",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/exaction-squad/op-02.jpg",
        "weapons": [
          {
            "id": "castigator-w1",
            "name": "Escopeta de combate (a quemarropa)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "castigator-w2",
            "name": "Escopeta de combate (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": []
          },
          {
            "id": "castigator-w3",
            "name": "Maza excruciadora",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Concentración inculcada", "description": "Puede ignorar cualquier cambio a sus estadísticas y las de sus armas, salvo la Salvación." },
          { "name": "Dedicación fanática", "description": "Cuando un dado le inflija 3 o más de daño, tira 1D6: con 5+ sufre 1 menos." },
          { "name": "Arresto del Castigador", "description": "Si solo hay un enemigo en su alcance de control, ese enemigo no puede Retroceder." }
        ],
        "keywords": [
          "Escuadra de Exacción",
          "Imperium",
          "Especialista en contención y castigo cuerpo a cuerpo"
        ]
      },
      {
        "id": "chirurgant",
        "name": "Cirujante",
        "codename": "",
        "role": "Médico táctico de interrogatorio y campo",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/exaction-squad/op-03.jpg",
        "weapons": [
          {
            "id": "chirurgant-w1",
            "name": "Escopeta de combate (a quemarropa)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "chirurgant-w2",
            "name": "Escopeta de combate (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": []
          },
          {
            "id": "chirurgant-w3",
            "name": "Porra de represión",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "¡Médico!", "description": "La primera vez en cada punto de inflexión que otro Exaction Squad visible a 3\" o menos fuera a caer, queda con 1 herida y no puede caer en el resto de la acción; después puede Correr gratis terminando en el alcance de control del Cirujante. Ambos restan 1 LPA hasta el final de su próxima activación y, si fue en la activación del herido, esta termina. No si alguno está en alcance de control enemigo, si el Cirujante cae o si también es blanco de ese disparo." },
          { "name": "Botiquín", "description": "Un Exaction Squad en su alcance de control que no recibió ¡Médico! en este punto de inflexión recupera hasta 2D3 heridas. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Escuadra de Exacción",
          "Imperium",
          "Médico táctico de interrogatorio y campo"
        ]
      },
      {
        "id": "malocator",
        "name": "Malocator",
        "codename": "",
        "role": "Operador de auspex y rastreo forense",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/exaction-squad/op-04.jpg",
        "weapons": [
          {
            "id": "malocator-w1",
            "name": "Escopeta de combate (a quemarropa)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "malocator-w2",
            "name": "Escopeta de combate (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": []
          },
          {
            "id": "malocator-w3",
            "name": "Porra de represión",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Concentración aguda", "description": "Una vez por activación puede Recoger o Colocar un marcador, usar Veriscant o hacer una acción de misión por 1 PA menos." },
          { "name": "Veriscant", "description": "Elige un enemigo visible: hasta su próxima activación, las armas de los Exaction Squad amigos ganan Letal 5+ y Severo contra él. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Escuadra de Exacción",
          "Imperium",
          "Operador de auspex y rastreo forense"
        ]
      },
      {
        "id": "marksman",
        "name": "Tirador",
        "codename": "",
        "role": "Francotirador de munición guiada ejecutora",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/exaction-squad/op-05.jpg",
        "weapons": [
          {
            "id": "marksman-w1",
            "name": "Escopeta ejecutora (oculto)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 0,
            "rules": [
              "Devastadora 4",
              "Pesada",
              "Silenciosa",
              "Posición oculta*"
            ]
          },
          {
            "id": "marksman-w2",
            "name": "Escopeta ejecutora (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "marksman-w3",
            "name": "Escopeta ejecutora (estático)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 0,
            "rules": [
              "Devastadora 4",
              "Pesada"
            ]
          },
          {
            "id": "marksman-w4",
            "name": "Porra de represión",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Posición oculta", "description": "Solo puede usar el perfil oculto la primera vez que dispara en la batalla." },
          { "name": "Óptica", "description": "Hasta su próxima activación, los perfiles oculto y estático de su escopeta ejecutora tienen Letal 5+ y, al disparar con ella, los enemigos no pueden estar oscurecidos. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Escuadra de Exacción",
          "Imperium",
          "Francotirador de munición guiada ejecutora"
        ]
      },
      {
        "id": "gunner",
        "name": "Artillero de Exacción",
        "codename": "",
        "role": "Especialista en armamento pesado y control de masas",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/exaction-squad/op-06.jpg",
        "weapons": [
          {
            "id": "gunner-w1",
            "name": "Lanzagranadas",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "gunner-w2",
            "name": "Ametralladora pesada (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)"
            ]
          },
          {
            "id": "gunner-w3",
            "name": "Ametralladora pesada (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "gunner-w4",
            "name": "Lanzatelarañas",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 12\"",
              "Severo",
              "Aturdidor"
            ]
          },
          {
            "id": "gunner-w5",
            "name": "Porra de represión",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Escuadra de Exacción",
          "Imperium",
          "Especialista en armamento pesado y control de masas"
        ]
      },
      {
        "id": "subductor",
        "name": "Subductor",
        "codename": "",
        "role": "Infantería pesada de choque con escudo antidisturbios",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/exaction-squad/op-07.jpg",
        "weapons": [
          {
            "id": "subductor-w1",
            "name": "Pistola de perdigones",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "subductor-w2",
            "name": "Maza de choque y escudo de asalto",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Choque",
              "Reprimir*"
            ]
          }
        ],
        "rules": [
          { "name": "Sometedor obstinado", "description": "Puede ignorar cualquier cambio al Impacto de sus armas de combate." }
        ],
        "keywords": [
          "Escuadra de Exacción",
          "Imperium",
          "Infantería pesada de choque con escudo antidisturbios"
        ]
      },
      {
        "id": "vigilant",
        "name": "Vigilante",
        "codename": "",
        "role": "Árbitro de asalto estándar con escopeta de combate",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/exaction-squad/op-08.jpg",
        "weapons": [
          {
            "id": "vigilant-w1",
            "name": "Escopeta de combate (a quemarropa)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "vigilant-w2",
            "name": "Escopeta de combate (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": []
          },
          {
            "id": "vigilant-w3",
            "name": "Porra de represión",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Vigilancia en distancias cortas", "description": "Puede Disparar (salvo en Guardia) dentro de un alcance de control enemigo si no ha Cargado en la activación o es una contraacción. Puede Cargar después." }
        ],
        "keywords": [
          "Escuadra de Exacción",
          "Imperium",
          "Árbitro de asalto estándar con escopeta de combate"
        ]
      },
      {
        "id": "leashmaster",
        "name": "Maestro de traílla",
        "codename": "",
        "role": "Adiestrador de cibermastines",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/exaction-squad/op-17.jpg",
        "weapons": [
          {
            "id": "leashmaster-w1",
            "name": "Escopeta de combate (a quemarropa)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "leashmaster-w2",
            "name": "Escopeta de combate (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": []
          },
          {
            "id": "leashmaster-w3",
            "name": "Pistola de perdigones",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "leashmaster-w4",
            "name": "Porra de represión",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Adiestrador",
            "description": "Al activarse puede activar a la vez un R-VR listo; sus acciones se intercalan en cualquier orden."
          },
          {
            "name": "Patrón de ataque",
            "description": "Gambito estratégico en el primer punto de inflexión: un R-VR gana para toda la batalla dos de estos: Agresivo (cuerpo a cuerpo con Implacable), Veloz (+2\" de Movimiento) o Defensivo (mejora 1 su Salvación)."
          },
          {
            "name": "Mandato R-VR",
            "description": "0 PA: cambia uno de los patrones de ataque de un R-VR amigo."
          }
        ],
        "keywords": [
          "Escuadra de Exacción",
          "Imperium",
          "Adiestrador de cibermastines"
        ]
      },
      {
        "id": "cyber-mastiff",
        "name": "Cibermastín R-VR",
        "codename": "",
        "role": "Bestia cibernética",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/exaction-squad/op-18.jpg",
        "weapons": [
          {
            "id": "cyber-mastiff-w1",
            "name": "Mordisco mecánico",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          {
            "name": "Bestia",
            "description": "Solo puede hacer Apresar, Carga, Correr, Retirarse, Combatir, En guardia, Reposición, Recoger y Colocar marcador; no usa armas ajenas a su ficha."
          },
          {
            "name": "Apresar",
            "description": "0 PA: elige un enemigo en su zona de control. Mientras siga ahí (o hasta repetir la acción), empeora 1 el Impacto de sus armas (no se acumula con estar herido) y no puede Retirarse."
          }
        ],
        "keywords": [
          "Escuadra de Exacción",
          "Imperium",
          "Bestia cibernética"
        ]
      },
      {
        "id": "revelatum",
        "name": "Revelatum",
        "codename": "",
        "role": "Explorador y señalador",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/exaction-squad/op-19.jpg",
        "weapons": [
          {
            "id": "revelatum-w1",
            "name": "Pistola de perdigones con mira (corto alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\"",
              "Letal 5+"
            ]
          },
          {
            "id": "revelatum-w2",
            "name": "Pistola de perdigones con mira (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "revelatum-w3",
            "name": "Porra de represión",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Primero en el campo",
            "description": "Gambito estratégico en el primer punto de inflexión: si está completamente en tu zona de despliegue, puede Reposicionar gratis."
          },
          {
            "name": "Señalar",
            "description": "1 PA: elige un enemigo visible a 8\" o menos. Hasta el final del punto de inflexión, cuando un agente tuyo le dispare, sus armas a distancia pueden tener Buscar (Ligero) y el enemigo no queda oscurecido. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Escuadra de Exacción",
          "Imperium",
          "Explorador y señalador"
        ]
      },
      {
        "id": "vox-signifier",
        "name": "Vox-Signifer",
        "codename": "",
        "role": "Operador de comunicaciones",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/exaction-squad/op-20.jpg",
        "weapons": [
          {
            "id": "vox-signifier-w1",
            "name": "Escopeta de combate (a quemarropa)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "vox-signifier-w2",
            "name": "Escopeta de combate (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": []
          },
          {
            "id": "vox-signifier-w3",
            "name": "Porra de represión",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Señal",
            "description": "1 PA, Apoyo: otro agente tuyo visible suma 1 a su LPA hasta el final de su próxima activación. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Escuadra de Exacción",
          "Imperium",
          "Operador de comunicaciones"
        ]
      }
    ]
  },
  "exodite-dragon-masters": {
    "slug": "exodite-dragon-masters",
    "teamSize": 5,
    "archetypesEs": "Reconocimiento / Buscar y Destruir",
    "factionRules": [
      { "name": "Tácticas de caballería dracónica", "description": "Los Drakolitos se despliegan normal; los montados empiezan en reserva y entran en la primera fase de tiroteo tocando tu borde del killzone (cuenta como acción Giro). Cada montado se activa dos veces por punto de inflexión, con máximo 3 PA por activación y sin pasar de su LPA en el punto de inflexión. No pueden estar en cobertura ni oscurecidos por terreno ligero, partes de menos de 2\" de alto o terreno que no interponga por completo. Al combatir, su alcance de control es 1\" en horizontal y 4\" en vertical." },
      { "name": "Agilidad del corcel", "description": "Los montados no pueden hacer Carga, Correr, Retroceder ni Reposicionar; usan Sprint (0 PA: recto hacia delante hasta 9\" o atrás hasta 3\" por activación, máximo 12\" por punto de inflexión, incrementos redondeados a la pulgada, giro de hasta 45° antes o después de cada incremento; para el rival cuenta como Reposicionar, o Carga si acaba en control de un enemigo) y Giro (1 PA: giro de hasta 45° sin gastar movimiento; cuenta como Correr, o Carga si acaba en control). Con orden Oculto no pueden usar Sprint ni Giro para acabar en alcance de control de un enemigo." },
      { "name": "Velocidad mercurial", "description": "Cada montado tiene VELOCIDAD 3- (inicial), 4+ o 7+. Acaba Sprint tras avanzar 4\"+ → 4+; 7\"+ → 7+. Vuelve a 3- si retrocede, avanza menos de 4\" o termina la activación sin Sprint. Si le disparan con 4+, el defensor puede retener un dado de defensa como éxito normal sin tirarlo; con 7+, como crítico." }
    ],
    "ploys": [
      { "id": "exodite-dragon-masters-strat-1", "name": "Precisión veloz como el viento", "kind": "strategy", "cpCost": 1, "description": "Operativo amigo con VELOCIDAD 4+ que dispara: sus armas a distancia ganan Equilibrado." },
      { "id": "exodite-dragon-masters-strat-2", "name": "Furia dracónica", "kind": "strategy", "cpCost": 1, "description": "Al combatir: con VELOCIDAD 4+ las armas cuerpo a cuerpo ganan Equilibrado; con 7+ ganan Incesante." },
      { "id": "exodite-dragon-masters-strat-3", "name": "Flujo sinuoso", "kind": "strategy", "cpCost": 1, "description": "Si un enemigo dispara a un amigo con VELOCIDAD 4+ o 7+ desde más de 6\", no puede repetir dados de ataque." },
      { "id": "exodite-dragon-masters-strat-4", "name": "Arrollarlos", "kind": "strategy", "cpCost": 1, "description": "Una vez por activación, al acabar Sprint: si avanzó 4\"+, 1 daño a un enemigo en su alcance de control; si avanzó 7\"+ o es la Espada del Clan, D3 daños." },
      { "id": "exodite-dragon-masters-fire-5", "name": "Maestría de jinete", "kind": "firefight", "cpCost": 1, "description": "Durante un Sprint, el montado puede hacer además Recoger marcador, Colocar marcador o una acción de misión, y luego seguir con el movimiento restante." },
      { "id": "exodite-dragon-masters-fire-6", "name": "Espíritu superviviente", "kind": "firefight", "cpCost": 1, "description": "Antes o después de una acción de un montado, los atributos de sus armas ignoran el penalizador por herido hasta su siguiente activación." },
      { "id": "exodite-dragon-masters-fire-7", "name": "Salto", "kind": "firefight", "cpCost": 1, "description": "En lugar de moverse con Sprint, se retira y se vuelve a colocar a 1\" o menos en horizontal de su posición; no se mide a través de terreno de más de 2\" ni puede acabar en terreno elevado de más de 2\". Cuenta como si hubiera movido 4\" y queda con VELOCIDAD 3-." },
      { "id": "exodite-dragon-masters-fire-8", "name": "Hambre feral", "kind": "firefight", "cpCost": 1, "description": "Tras tirar dados de ataque de un Maestro Dragón que combate a un enemigo herido con las garras y colmillos, puede repetir cualquiera de ellos." }
    ],
    "operatives": [
      {
        "id": "clanblade",
        "name": "Espada del Clan",
        "codename": "",
        "role": "Campeón exodita montado en dragón",
        "apl": 4,
        "mov": 12,
        "save": 3,
        "wounds": 24,
        "baseMm": 75,
        "baseOval": [75, 42],
        "portraitUrl": "/operatives/exodite-dragon-masters/op-01.jpg",
        "weapons": [
          {
            "id": "clanblade-w1",
            "name": "Carabina solar",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 1"
            ]
          },
          {
            "id": "clanblade-w2",
            "name": "Colmillos y garras de corcel dracónico",
            "kind": "melee",
            "atk": 6,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Brutal"
            ]
          },
          {
            "id": "clanblade-w3",
            "name": "Espadas lunares",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Escudo de escamas", "description": "Si le disparan y no se retiene ningún crítico de ataque, la Penetración del arma empeora en 1 (Penetración 1 se ignora)." },
          { "name": "Reflejo concentrado", "description": "Mejora. Si le disparan a 6\" o menos y bloquea con críticos, tras la acción inflige 1 daño por crítico usado." },
          { "name": "Punta de lanza del clan", "description": "Mejora. Al combatir: con VELOCIDAD 4+ el primer éxito normal hace +1 daño; con 7+, +1 al daño normal cuerpo a cuerpo." },
          { "name": "Cosecha del canto lunar", "description": "Mejora. Una vez por activación, tras un Sprint hacia delante e incapacitar en un Combatir, si no quedan enemigos en su zona de control, Sprint gratis hacia delante (sin giro) con la distancia sobrante; suma para la VELOCIDAD." },
          { "name": "Nimbo espectral", "description": "Mejora. Una vez por punto de inflexión, al combatir o replicar, el rival no puede retener como crítico resultados menores de 6." },
          { "name": "Guardia de filo", "description": "Mejora. Al combatir o replicar con las hojas lunares, resuelve un éxito antes del orden normal; debe usarse para bloquear." }
        ],
        "keywords": [
          "Maestros Dragón Exoditas",
          "Xenos",
          "Campeón exodita montado en dragón"
        ]
      },
      {
        "id": "stonesinger",
        "name": "Cantor de Piedras",
        "codename": "",
        "role": "Vidente y cantor espiritual montado del Espíritu Mundial",
        "apl": 4,
        "mov": 12,
        "save": 3,
        "wounds": 24,
        "baseMm": 75,
        "baseOval": [75, 42],
        "portraitUrl": "/operatives/exodite-dragon-masters/op-02.jpg",
        "weapons": [
          {
            "id": "stonesinger-w1",
            "name": "Carabina solar",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 1"
            ]
          },
          {
            "id": "stonesinger-w2",
            "name": "Escupitajo de cresta venenosa",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Severo",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "stonesinger-w3",
            "name": "Colmillos y garras de corcel dracónico",
            "kind": "melee",
            "atk": 6,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Brutal"
            ]
          },
          {
            "id": "stonesinger-w4",
            "name": "Báculo de piedra",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Psíquica",
              "Letal 5+",
              "Choque",
              "Aturdidor"
            ]
          },
          {
            "id": "stonesinger-w5",
            "name": "Ira de la tierra",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 2",
              "Saturación",
              "Ira de la tierra*"
            ]
          }
        ],
        "rules": [
          { "name": "Canto de renovación", "description": "PSÍQUICA. Un Maestro Dragón amigo visible recupera hasta 2D3 heridas, o cada Maestro Dragón amigo recupera hasta D3. No en control de enemigos; una vez por punto de inflexión." },
          { "name": "Lamentos del mundo", "description": "Mejora. PSÍQUICA. Enemigo visible y enemigos a 2\" de él: -2\" de Mov hasta el final de su siguiente activación; luego 2D3 a cada uno, daño igual al resultado menos su nuevo Mov. No afecta a MONTADOS. No en control de enemigos; una vez por punto de inflexión." },
          { "name": "Gracia del viento", "description": "Mejora. PSÍQUICA. Un Maestro Dragón amigo visible sube un nivel de VELOCIDAD hasta la primera activación de este operativo en el siguiente punto de inflexión (o hasta que caiga o se repita la acción). Mismas restricciones." },
          { "name": "Purificación de la luna pálida", "description": "Mejora. PSÍQUICA. Quita un efecto o cambio de atributo de un Maestro Dragón amigo visible (no devuelve heridas). No en control de enemigos; puede repetirse en el mismo punto de inflexión." },
          { "name": "Ira de la tierra", "description": "El arma Ira de la tierra gana Letal 5+ si el objetivo está en cobertura." },
          { "name": "Sembrar las semillas", "description": "Mejora. Una vez por punto de inflexión, antes o después de una acción, elige un objetivo que controle: lo disputa y controla con LPA 1 hasta que caiga, repita la mejora o un enemigo lo controle." }
        ],
        "keywords": [
          "Maestros Dragón Exoditas",
          "Xenos",
          "Vidente y cantor espiritual montado del Espíritu Mundial"
        ]
      },
      {
        "id": "leystalker",
        "name": "Acechador de Líneas Ley",
        "codename": "",
        "role": "Batidor tirador de precisión sobre montura dracónica",
        "apl": 4,
        "mov": 12,
        "save": 3,
        "wounds": 24,
        "baseMm": 75,
        "baseOval": [75, 42],
        "portraitUrl": "/operatives/exodite-dragon-masters/op-03.jpg",
        "weapons": [
          {
            "id": "leystalker-w1",
            "name": "Rifle largo (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 1"
            ]
          },
          {
            "id": "leystalker-w2",
            "name": "Rifle largo (estático)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Apuntado*"
            ]
          },
          {
            "id": "leystalker-w3",
            "name": "Colmillos y garras de corcel dracónico",
            "kind": "melee",
            "atk": 6,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Brutal"
            ]
          },
          {
            "id": "leystalker-w4",
            "name": "Hoja de caza",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Apuntado", "description": "No puede disparar con este perfil si movió más de 3\" en la activación, ni mover más de 3\" en la activación en que lo usó. No afecta a Guardia." },
          { "name": "Escamaoscura implacable", "description": "Ignora el cambio de Impacto por herido en garras y colmillos." },
          { "name": "Fantasma esquivo", "description": "Mejora. Al final de cada fase de tiroteo, si no está en control de enemigos, Sprint o Giro gratis de 3\" o menos; no cambia la VELOCIDAD." },
          { "name": "Disparo predestinado", "description": "Mejora. Una vez por punto de inflexión, con el rifle largo: o el objetivo no puede estar oscurecido, o los amigos en control del enemigo no impiden elegirlo." },
          { "name": "Verdugo nómada", "description": "Mejora. Durante un Sprint puede hacer Disparar en un punto legal; usa la VELOCIDAD que tenía antes del Sprint." },
          { "name": "Centinela del nexo", "description": "Mejora. Una vez por punto de inflexión puede hacer Guardia en cualquier killzone si tiene VELOCIDAD 3-; sus disparos a quemarropa desde Guardia no empeoran el Impacto." },
          { "name": "Manto del ocaso", "description": "Mejora. Si le disparan desde más de 8\": sin salvación por cobertura retiene un dado de defensa como normal; con cobertura, como crítico." }
        ],
        "keywords": [
          "Maestros Dragón Exoditas",
          "Xenos",
          "Batidor tirador de precisión sobre montura dracónica"
        ]
      },
      {
        "id": "drakolithe",
        "name": "Drakolito",
        "codename": "",
        "role": "Bestia dracónica depredadora de manada",
        "apl": 2,
        "mov": 8,
        "save": 5,
        "wounds": 7,
        "baseMm": 32,
        "portraitUrl": "/operatives/exodite-dragon-masters/op-04.jpg",
        "weapons": [
          {
            "id": "drakolithe-w1",
            "name": "Colmillos y garras",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Evasión preternatural", "description": "Tras Carga, Retroceder o Reposicionar: si acaba a más de 2\" de donde estaba, VELOCIDAD 4+; a más de 5\", 7+ (se mide desde la posición previa, no la distancia recorrida). Si termina la activación sin ganar ninguna, VELOCIDAD 3-." },
          { "name": "Bestia", "description": "Solo puede hacer Carga, Correr, Retroceder, Combatir, Guardia, Recoger marcador, Colocar marcador, Reposicionar y acciones de misión; las de marcador y misión requieren un Acechador Ley amigo no incapacitado. Solo usa las armas de su ficha." }
        ],
        "keywords": [
          "Maestros Dragón Exoditas",
          "Xenos",
          "Bestia dracónica depredadora de manada"
        ]
      }
    ]
  },
  "farstalker-kinband": {
    "slug": "farstalker-kinband",
    "teamSize": 12,
    "archetypesEs": "Infiltración / Reconocimiento",
    "factionRules": [
      {
        "name": "Acechante lejano",
        "description": "En el paso de Preparación de cada fase de Estrategia puedes cambiar la orden de hasta tres agentes tuyos fuera de la zona de control enemiga. Cuando te toca contraactuar, puedes en su lugar cambiar la orden de uno fuera de control enemigo: cuenta como tu contraacción, pero no como la de ese agente en este punto de inflexión."
      }
    ],
    "ploys": [
      {
        "id": "farstalker-kinband-strat-1",
        "name": "Degolladores",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Suma 1 ataque a las armas cuerpo a cuerpo de tus agentes (máximo 5)."
      },
      {
        "id": "farstalker-kinband-strat-2",
        "name": "Canallas",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo, ignora Saturación; si puede retener salvaciones de cobertura, retiene una más, o una como crítico (no se suma a la cobertura mejorada por Vantage)."
      },
      {
        "id": "farstalker-kinband-strat-5",
        "name": "Presa",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un agente tuyo dispara sin haber Cargado, Retrocedido ni Reposicionado en la activación (puede hacerlo después), sus armas a distancia tienen Equilibrado y Severo; si ya tenían Equilibrado, Incesante y Severo."
      },
      {
        "id": "farstalker-kinband-strat-6",
        "name": "Saltarines",
        "kind": "strategy",
        "cpCost": 1,
        "description": "En su activación, tus agentes ignoran las primeras 2\" verticales de una trepada."
      },
      {
        "id": "farstalker-kinband-fire-3",
        "name": "Emboscada salvaje",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando Combaten contra un agente tuyo preparado que tiene terreno Ligero o Pesado en su zona de control: resuelve tú el primer dado de ataque."
      },
      {
        "id": "farstalker-kinband-fire-4",
        "name": "Escurrirse",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Durante la activación de un agente tuyo: Retroceder le cuesta 1 PA menos."
      },
      {
        "id": "farstalker-kinband-fire-7",
        "name": "Caza furtiva",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Durante la activación de un agente tuyo: no necesita controlar un marcador para recogerlo o hacer acciones de misión que lo exijan, le basta con disputarlo."
      },
      {
        "id": "farstalker-kinband-fire-8",
        "name": "Venganza de la banda",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un enemigo incapacita a un agente tuyo: hasta el final de la batalla, las armas de tus otros agentes contra ese enemigo tienen Implacable. No puedes repetirlo hasta que caiga."
      }
    ],
    "operatives": [
      {
        "id": "kill-broker",
        "name": "Corredor de Bajas",
        "codename": "",
        "role": "Líder mercenario y estratega de la estirpe kroot",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/farstalker-kinband/op-01.jpg",
        "weapons": [
          {
            "id": "kill-broker-w1",
            "name": "Rifle kroot",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "kill-broker-w2",
            "name": "Arma de pulso",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "kill-broker-w3",
            "name": "Hoja ritual",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Señalar la presa", "description": "Gambito estratégico, si está en la zona de combate: elige un enemigo como marca. Las armas de los Farstalker amigos ganan Equilibrado contra ella; si cae, puedes elegir otra en ese punto de inflexión." },
          { "name": "Chillido de victoria", "description": "Cuando la marca cae, elige un amigo a 6\" o menos: sus armas ganan Equilibrado hasta el final de la batalla. Cada agente, una sola vez." }
        ],
        "keywords": [
          "Banda Kin Acechante",
          "Xenos",
          "Líder mercenario y estratega de la estirpe kroot"
        ]
      },
      {
        "id": "bow-hunter",
        "name": "Cazador con Arco",
        "codename": "",
        "role": "Arquero especialista en munición energética y perforante",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/farstalker-kinband/op-02.jpg",
        "weapons": [
          {
            "id": "bow-hunter-w1",
            "name": "Arco acelerador (flecha con espoleta)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "bow-hunter-w2",
            "name": "Arco acelerador (flecha planeadora)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Silenciosa"
            ]
          },
          {
            "id": "bow-hunter-w3",
            "name": "Arco acelerador (flecha voltaica)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Área 1\""
            ]
          },
          {
            "id": "bow-hunter-w4",
            "name": "Hoja",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Energizar", "description": "Hasta el final del punto de inflexión o hasta que dispare con el arco acelerador, sus perfiles tienen Letal 5+. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Banda Kin Acechante",
          "Xenos",
          "Arquero especialista en munición energética y perforante"
        ]
      },
      {
        "id": "cut-skin",
        "name": "Desollador",
        "codename": "",
        "role": "Asaltante salvaje especialista en combate cuerpo a cuerpo",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/farstalker-kinband/op-03.jpg",
        "weapons": [
          {
            "id": "cut-skin-w1",
            "name": "Cuchillas de desollador",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Incesante",
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Duelista cruel", "description": "Al combatir o contraatacar, por cada dado de ataque que el oponente descarte por fallo, inflige 1 de daño al enemigo." },
          { "name": "Asalto salvaje", "description": "La primera vez que Combate en cada activación, si ninguno de los dos cae, puede Combatir gratis otra vez, solo contra el mismo enemigo." }
        ],
        "keywords": [
          "Banda Kin Acechante",
          "Xenos",
          "Asaltante salvaje especialista en combate cuerpo a cuerpo"
        ]
      },
      {
        "id": "hound",
        "name": "Sabueso Kroot",
        "codename": "",
        "role": "Bestia de presa rápida para flanqueo y acoso",
        "apl": 2,
        "mov": 8,
        "save": 5,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/farstalker-kinband/op-04.jpg",
        "weapons": [
          {
            "id": "hound-w1",
            "name": "Fauces voraces",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Bestia", "description": "Solo puede hacer Cargar, Correr, Retroceder, Combatir, Recolectar, Guardia, Reposicionar, Recoger marcador y Colocar marcador. Solo usa las armas de su ficha." },
          { "name": "Mal genio", "description": "Si es un blanco válido para combatir, puede obligar al enemigo que Combate a elegirlo. Cuando un enemigo termine de Cargar en el alcance de control de un amigo a 3\" o menos, puede Cargar gratis hasta el alcance de control de ese enemigo (cambiando a En guardia), si no está ya en alcance de control enemigo." },
          { "name": "Recolectar", "description": "Correr o Reposicionar gratis; durante ese movimiento puede Recoger o Colocar un marcador gratis y luego seguir con la distancia que le quede." }
        ],
        "keywords": [
          "Banda Kin Acechante",
          "Xenos",
          "Bestia de presa rápida para flanqueo y acoso"
        ]
      },
      {
        "id": "long-sight",
        "name": "Vista Larga",
        "codename": "",
        "role": "Francotirador de largo alcance y explorador",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/farstalker-kinband/op-05.jpg",
        "weapons": [
          {
            "id": "long-sight-w1",
            "name": "Rifle de caza kroot (oculto)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Pesada",
              "Devastadora 3",
              "Silenciosa",
              "Posición oculta*"
            ]
          },
          {
            "id": "long-sight-w2",
            "name": "Rifle de caza kroot (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "long-sight-w3",
            "name": "Rifle de caza kroot (estático)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Pesada",
              "Devastadora 3"
            ]
          },
          {
            "id": "long-sight-w4",
            "name": "Hoja",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Posición oculta", "description": "Solo puede usar el perfil oculto la primera vez que dispara en la batalla." },
          { "name": "Vista larga", "description": "Hasta su próxima activación, los perfiles oculto y estático de su rifle de caza Kroot tienen Letal 5+ y, al disparar con él, los enemigos no pueden estar oscurecidos. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Banda Kin Acechante",
          "Xenos",
          "Francotirador de largo alcance y explorador"
        ]
      },
      {
        "id": "pistolier",
        "name": "Pistolero",
        "codename": "",
        "role": "Duelista de corto alcance con armas dobles",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/farstalker-kinband/op-06.jpg",
        "weapons": [
          {
            "id": "pistolier-w1",
            "name": "Pistolas kroot gemelas (concentrado)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Incesante",
              "Letal 5+"
            ]
          },
          {
            "id": "pistolier-w2",
            "name": "Pistolas kroot gemelas (salva)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Salva*"
            ]
          },
          {
            "id": "pistolier-w3",
            "name": "Hoja",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Desenfunde rápido", "description": "Una vez por punto de inflexión, si está listo y un enemigo que Dispara lo elige como blanco (o secundario por Área), interrumpe y Dispara gratis contra él con las pistolas Kroot (concentrado), si es blanco válido; puede cambiar a En guardia." }
        ],
        "keywords": [
          "Banda Kin Acechante",
          "Xenos",
          "Duelista de corto alcance con armas dobles"
        ]
      },
      {
        "id": "heavy-gunner",
        "name": "Artillero Pesado",
        "codename": "",
        "role": "Especialista en armamento exótico de apoyo pesado",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/farstalker-kinband/op-07.jpg",
        "weapons": [
          {
            "id": "heavy-gunner-w1",
            "name": "Desollador dvorgita",
            "kind": "ranged",
            "atk": 5,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Pesada (solo Reposición)",
              "Penetración 2",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "heavy-gunner-w2",
            "name": "Tribalesta londaxi",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Reposición)",
              "Penetración 1",
              "Desgarradora"
            ]
          },
          {
            "id": "heavy-gunner-w3",
            "name": "Hoja",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Banda Kin Acechante",
          "Xenos",
          "Especialista en armamento exótico de apoyo pesado"
        ]
      },
      {
        "id": "warrior",
        "name": "Guerrero Kroot",
        "codename": "",
        "role": "Infantería versátil de la partida de caza",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/farstalker-kinband/op-08.jpg",
        "weapons": [
          {
            "id": "warrior-w1",
            "name": "Rifle kroot",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "warrior-w2",
            "name": "Trabuco kroot",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "warrior-w3",
            "name": "Hoja",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Listo para todo", "description": "Una vez por punto de inflexión, en la activación de un Guerrero puede usar para él la regla Carne, Disparo perforante o Disparo tóxico del equipo de facción, sin contar para su límite." }
        ],
        "keywords": [
          "Banda Kin Acechante",
          "Xenos",
          "Infantería versátil de la partida de caza"
        ]
      },
      {
        "id": "cold-blood",
        "name": "Sangrefría kroot",
        "codename": "",
        "role": "Veterano implacable",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/farstalker-kinband/op-15.jpg",
        "weapons": [
          {
            "id": "cold-blood-w1",
            "name": "Rifle kroot",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "cold-blood-w2",
            "name": "Hoja",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Resistente",
            "description": "Cuando un dado de ataque fuera a infligirle daño Crítico, puedes hacer que inflija daño Normal."
          },
          {
            "name": "Sangre fría",
            "description": "Contra un enemigo herido (con heridas perdidas), sus armas tienen Letal 5+; si además está malherido, también Desgarradora."
          }
        ],
        "keywords": [
          "Banda Kin Acechante",
          "Xenos",
          "Veterano implacable"
        ]
      },
      {
        "id": "stalker",
        "name": "Acechador kroot",
        "codename": "",
        "role": "Emboscador",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/farstalker-kinband/op-16.jpg",
        "weapons": [
          {
            "id": "stalker-w1",
            "name": "Trabuco kroot",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "stalker-w2",
            "name": "Hoja de acechador",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Equilibrado",
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          {
            "name": "Acechador",
            "description": "Puede Cargar con orden Oculto."
          },
          {
            "name": "Ataque furtivo",
            "description": "2 PA: Carga gratis sin sumar 2\" y después Combate gratis; tras el primer golpe puedes resolver de inmediato otro éxito como golpe. No con orden En guardia, en zona de control enemiga, ni a más de 1\" de terreno ligero o pesado."
          }
        ],
        "keywords": [
          "Banda Kin Acechante",
          "Xenos",
          "Emboscador"
        ]
      },
      {
        "id": "tracker",
        "name": "Rastreador kroot",
        "codename": "",
        "role": "Batidor con pech'ra",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/farstalker-kinband/op-17.jpg",
        "weapons": [
          {
            "id": "tracker-w1",
            "name": "Rifle kroot",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "tracker-w2",
            "name": "Hoja",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Marcado para la caza",
            "description": "1 PA: retira tu marcador de pech'ra y colócalo visible para este agente (o sobre terreno elevado de algo visible). Las armas a distancia de tus agentes contra un enemigo con el marcador en su zona de control tienen Buscar (Ligero). El marcador se retira en su próxima activación. No en zona de control enemiga."
          },
          {
            "name": "Desde el ojo en lo alto",
            "description": "1 PA, Apoyo: otro agente tuyo visible a 6\" o menos suma 1 a su LPA hasta el final de su próxima activación. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Banda Kin Acechante",
          "Xenos",
          "Batidor con pech'ra"
        ]
      }
    ]
  },
  "fellgor-ravagers": {
    "slug": "fellgor-ravagers",
    "teamSize": 10,
    "archetypesEs": "Reconocimiento / Buscar y Destruir",
    "factionRules": [
      {
        "name": "Frenesí",
        "description": "La primera vez que un agente sin ficha de Frenesí fuera a quedar incapacitado, no lo queda y gana una: se descartan los dados de ataque restantes y, si está Oculto, pasa a En guardia. Con la ficha: no puede estar Oculto, cuenta como herido, no puede Recoger marcador ni hacer acciones únicas (salvo Barrido) ni de misión (salvo Brecha y Manejar escotilla) y para controlar marcadores y zonas su LPA es 1 (por encima de cualquier cambio). Queda incapacitado cuando: acaba su activación o contraactuación; en combate le impactan con un crítico o por segunda vez con un normal (aunque sean dos acciones); al dispararle le hacen daño Crítico o daño Normal con dos o más dados; o acaba la batalla. Para puntuar y para reglas rivales cuenta como incapacitado al ganar la ficha."
      }
    ],
    "ploys": [
      {
        "id": "fellgor-ravagers-strat-1",
        "name": "Temperamento violento",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un Fellgor tuyo combate o contraataca, tras tirar los dados de ataque puedes repetirlos todos (no solo algunos)."
      },
      {
        "id": "fellgor-ravagers-strat-2",
        "name": "Emboscada",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Si al activar un Fellgor tuyo su orden cambia de Oculto a En guardia, está emboscando esa activación: al combatir puedes retener un éxito normal como crítico. Con ficha de Frenesí no puede emboscar."
      },
      {
        "id": "fellgor-ravagers-strat-5",
        "name": "Fuego a mansalva",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Al disparar a un enemigo al que otro Fellgor tuyo ya disparó este punto de inflexión, las armas a distancia tienen Incesante; si le disparó más de uno, tienen Implacable."
      },
      {
        "id": "fellgor-ravagers-strat-6",
        "name": "Determinación temeraria",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan a un Fellgor tuyo agotado, si no puedes retener salvaciones de cobertura, puedes retener un dado de defensa como éxito normal sin tirarlo."
      },
      {
        "id": "fellgor-ravagers-fire-3",
        "name": "Estampida despiadada",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Úsalo tras un Combatir de un Fellgor tuyo si ya no está en control enemigo: puede hacer una Carga gratis (aunque ya haya cargado) de 3\" como máximo."
      },
      {
        "id": "fellgor-ravagers-fire-4",
        "name": "Rabia salvaje",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Úsalo al activar un Fellgor tuyo: suma 1\" a su Movimiento hasta el final de la activación."
      },
      {
        "id": "fellgor-ravagers-fire-7",
        "name": "Furia animal",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Úsalo cuando un Fellgor tuyo que combate o contraataca impacta con un crítico: ese golpe inflige 1 de daño adicional."
      },
      {
        "id": "fellgor-ravagers-fire-8",
        "name": "Olfato de sangre",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Úsalo en la activación de un Fellgor tuyo cuando incapacita a un enemigo en su zona de control: elige otro Fellgor tuyo preparado, visible y a 3\" o menos del incapacitado; cuando el primero se agote puedes activar a ese otro antes de que active el rival."
      }
    ],
    "operatives": [
      {
        "id": "ironhorn",
        "name": "Cuernohierro",
        "codename": "",
        "role": "Alfa bestial y líder de la manada saqueadora",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 11,
        "baseMm": 32,
        "portraitUrl": "/operatives/fellgor-ravagers/op-01.jpg",
        "weapons": [
          {
            "id": "ironhorn-w1",
            "name": "Pistola corrupta",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "ironhorn-w2",
            "name": "Pistola de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "ironhorn-w3",
            "name": "Pistola de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "ironhorn-w4",
            "name": "Garrote",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Brutal"
            ]
          },
          {
            "id": "ironhorn-w5",
            "name": "Espada sierra corrupta",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Convocar al ataque", "description": "Gambito estratégico, si no tiene ficha de Frenesí: elige un Fellgor visible a 6\" o menos; él y los Fellgor visibles a 2\" o menos de él pueden Correr gratis." }
        ],
        "keywords": [
          "Devastadores Fellgor",
          "Caos",
          "Alfa bestial y líder de la manada saqueadora"
        ]
      },
      {
        "id": "deathknell",
        "name": "Tañido Mortal",
        "codename": "",
        "role": "Portador del gong de guerra y protector de la manada",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/fellgor-ravagers/op-02.jpg",
        "weapons": [
          {
            "id": "deathknell-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "deathknell-w2",
            "name": "Garrote",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Brutal"
            ]
          }
        ],
        "rules": [
          { "name": "Portaicono", "description": "No le afecta el punto de control de marcadores de Frenesí, y su LPA cuenta como 1 más al determinar el control." },
          { "name": "Gong de guerra", "description": "Cuando un dado fuera a infligir daño crítico a un Fellgor a 3\" o menos, y este agente no tenga ficha de Frenesí, puede infligir daño normal." },
          { "name": "Tañido del gong", "description": "Hasta su próxima activación o hasta que caiga, al dispararle su Salvación mejora en 1." }
        ],
        "keywords": [
          "Devastadores Fellgor",
          "Caos",
          "Portador del gong de guerra y protector de la manada"
        ]
      },
      {
        "id": "fluxbray",
        "name": "Bramido Múltiple",
        "codename": "",
        "role": "Mutante de múltiples brazos especialista en asalto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/fellgor-ravagers/op-03.jpg",
        "weapons": [
          {
            "id": "fluxbray-w1",
            "name": "Hendedoras triples",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Incesante"
            ]
          }
        ],
        "rules": [
          { "name": "Torbellino de hojas", "description": "Si no tiene ficha de Frenesí: al combatir o contraatacar puede resolver uno de sus éxitos antes del orden normal; ese éxito debe usarse para bloquear." },
          { "name": "Ráfaga de cuchillas", "description": "2 PA. Reposiciona gratis con 2\" extra, pudiendo entrar en alcance de control enemigo sin empezar ni terminar allí; cada enemigo en cuyo alcance entre sufre 1D3+1. No con orden Oculto." }
        ],
        "keywords": [
          "Devastadores Fellgor",
          "Caos",
          "Mutante de múltiples brazos especialista en asalto"
        ]
      },
      {
        "id": "gnarlscar",
        "name": "Cicatriznudosa",
        "codename": "",
        "role": "Luchador brutal equipado con puño biónico de choque",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/fellgor-ravagers/op-04.jpg",
        "weapons": [
          {
            "id": "gnarlscar-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "gnarlscar-w2",
            "name": "Puño biónico",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Brutal"
            ]
          }
        ],
        "rules": [
          { "name": "Sagaz", "description": "Al final de su activación puede cambiar su orden." },
          { "name": "Ataque implacable", "description": "Combate gratis y Dispara gratis, en cualquier orden, solo con la pistola automática. Puede disparar en alcance de control enemigo, pero entonces el blanco debe estar en su alcance de control." }
        ],
        "keywords": [
          "Devastadores Fellgor",
          "Caos",
          "Luchador brutal equipado con puño biónico de choque"
        ]
      },
      {
        "id": "gorehorn",
        "name": "Cuernasangre",
        "codename": "",
        "role": "Ejecutor campeón con gran hacha hendecraneos",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/fellgor-ravagers/op-05.jpg",
        "weapons": [
          {
            "id": "gorehorn-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "gorehorn-w2",
            "name": "Hiendecráneos",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Letal 5+",
              "Cazacabezas*"
            ]
          }
        ],
        "rules": [
          { "name": "Campeón", "description": "Puede Combatir dos veces en su activación." },
          { "name": "Cazacabezas", "description": "Al incapacitar a un agente con el Hiendecráneos, tira 1D3: recupera esas heridas (si no tiene ficha de Frenesí) y suma el resultado al daño crítico del arma hasta el final de la batalla (máximo 8)." }
        ],
        "keywords": [
          "Devastadores Fellgor",
          "Caos",
          "Ejecutor campeón con gran hacha hendecraneos"
        ]
      },
      {
        "id": "shaman",
        "name": "Chamán",
        "codename": "",
        "role": "Hechicero tribal del Caos y guía espiritual",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/fellgor-ravagers/op-06.jpg",
        "weapons": [
          {
            "id": "shaman-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "shaman-w2",
            "name": "Maldición tecnológica",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 1,
            "dmgCrit": 3,
            "rules": [
              "Psíquica",
              "Desgarradora",
              "Saturación",
              "Buscar ligera"
            ]
          },
          {
            "id": "shaman-w3",
            "name": "Báculo bramido",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Rejuvenecimiento apoplético", "description": "Un Fellgor sin ficha de Frenesí visible a 6\" o menos recupera hasta 2D3 heridas, o hasta 6 si ha incapacitado a un enemigo combatiendo o contraatacando en la batalla. No en alcance de control enemigo." },
          { "name": "Manto de oscuridad", "description": "Psíquica. Hasta su próxima activación o hasta que caiga, los Fellgor visibles a 3\" o menos, con orden Oculto y en cobertura, no pueden ser blanco válido (salvo a 2\" o menos). No en alcance de control enemigo." }
        ],
        "keywords": [
          "Devastadores Fellgor",
          "Caos",
          "Hechicero tribal del Caos y guía espiritual"
        ]
      },
      {
        "id": "toxhorn",
        "name": "Cuerno Tóxico",
        "codename": "",
        "role": "Especialista en armas químicas y bombas pestilentes",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/fellgor-ravagers/op-07.jpg",
        "weapons": [
          {
            "id": "toxhorn-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "toxhorn-w2",
            "name": "Hendedora",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Bendiciones tóxicas", "description": "Puede ignorar los cambios a su LPA y no le afecta Choque. Cuando un dado le inflija 3 o más de daño normal, tira 1D6: con 5+ sufre 1 menos." },
          { "name": "Bomba de peste", "description": "Puede usar granadas aturdidoras sin gastar usos del equipo. Cuando un enemigo haga la prueba por ellas, con 3+ además sufre la mitad del dado (redondeando arriba) de daño." }
        ],
        "keywords": [
          "Devastadores Fellgor",
          "Caos",
          "Especialista en armas químicas y bombas pestilentes"
        ]
      },
      {
        "id": "vandal",
        "name": "Vándalo",
        "codename": "",
        "role": "Aplastador de choque armado con maza pesada a dos manos",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/fellgor-ravagers/op-08.jpg",
        "weapons": [
          {
            "id": "vandal-w1",
            "name": "Aplastahombres",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 5,
            "rules": [
              "Brutal",
              "Golpes feroces*"
            ]
          }
        ],
        "rules": [
          { "name": "Golpes feroces", "description": "Al combatir, su arma tiene Incesante." },
          { "name": "Golpe barrido", "description": "Inflige 1D3+1 a cada otro agente visible a 2\" o menos (tirada por separado). No con orden Oculto." }
        ],
        "keywords": [
          "Devastadores Fellgor",
          "Caos",
          "Aplastador de choque armado con maza pesada a dos manos"
        ]
      },
      {
        "id": "herd-goad",
        "name": "Arreador",
        "codename": "",
        "role": "Azuzador de la manada",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/fellgor-ravagers/op-12.jpg",
        "weapons": [
          {
            "id": "herd-goad-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "herd-goad-w2",
            "name": "Látigo de espino (distancia)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 3\"",
              "Letal 4+",
              "Aturdidor"
            ]
          },
          {
            "id": "herd-goad-w3",
            "name": "Látigo de espino (cuerpo a cuerpo)",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Letal 4+",
              "Choque"
            ]
          }
        ],
        "rules": [
          {
            "name": "Control del látigo",
            "description": "Un enemigo visible a 3\" o menos, si este agente no está en zona de control de otros enemigos, resta 1 al Atq de sus armas cuerpo a cuerpo (mínimo 1) y paga 1 PA más por Retirarse."
          },
          {
            "name": "Azuzar la furia",
            "description": "1 PA: otro Fellgor (no Chamán ni Cuernohierro) visible a 3\" o menos suma 1 a su LPA hasta el final de su próxima activación. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Devastadores Fellgor",
          "Caos",
          "Azuzador de la manada"
        ]
      },
      {
        "id": "mangler",
        "name": "Destrozador",
        "codename": "",
        "role": "Bersérker de garras",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/fellgor-ravagers/op-13.jpg",
        "weapons": [
          {
            "id": "mangler-w1",
            "name": "Garras crueles",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Incesante",
              "Cazador táctil*"
            ]
          }
        ],
        "rules": [
          {
            "name": "Cazador táctil",
            "description": "Al combatir con las garras contra un agente agotado, tras tu primer golpe crítico de la secuencia puedes resolver de inmediato otro éxito como golpe."
          },
          {
            "name": "Bersérker",
            "description": "No puede Disparar (salvo En guardia, sin disparo gratis en la interrupción). Recoger marcador y las acciones de misión le cuestan 1 PA más (salvo Brecha y Accionar escotilla)."
          },
          {
            "name": "Salvaje",
            "description": "La primera vez que Combate en cada activación, si no queda incapacitado, puede Combatir gratis a continuación. No puede usar Desenfreno despiadado entre ambos combates."
          }
        ],
        "keywords": [
          "Devastadores Fellgor",
          "Caos",
          "Bersérker de garras"
        ]
      },
      {
        "id": "warrior",
        "name": "Guerrero",
        "codename": "",
        "role": "Guerrero de la manada",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/fellgor-ravagers/op-14.jpg",
        "weapons": [
          {
            "id": "warrior-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "warrior-w2",
            "name": "Garrote",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Brutal"
            ]
          },
          {
            "id": "warrior-w3",
            "name": "Hendedora",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Frenesí del guerrero",
            "description": "Con ficha de Frenesí no puede contar como herido."
          }
        ],
        "keywords": [
          "Devastadores Fellgor",
          "Caos",
          "Guerrero de la manada"
        ]
      }
    ]
  },
  "gellerpox-infected": {
    "slug": "gellerpox-infected",
    "teamSize": 11,
    "archetypesEs": "Seguridad / Buscar y destruir",
    "factionRules": [
      {
        "name": "Tecnomaldición",
        "description": "Al terminar de elegir agentes, eliges una Tecnomaldición para la batalla; afecta a todo enemigo dentro de su alcance de infección. Deformacañones: a 2\" o menos de un agente tuyo (salvo Alimañas mutoides), o a 3\" de un Glitchling; las armas a distancia del enemigo pierden 1 Ataque. Púas chirriantes: en la zona de control de un agente tuyo (salvo Alimañas mutoides); cuando el enemigo combate o replica contra un agente tuyo y descarta algún dado de ataque como fallo, sufre 1 de daño. Estática vox viral: a 3\" o menos de un agente tuyo (salvo Alimañas mutoides), o a 4\" de un Glitchling; no se puede sumar LPA al enemigo (pierde sus modificadores positivos)."
      },
      {
        "name": "Alimañas mutoides",
        "description": "Solo pueden Cargar, Correr, Retroceder, Combatir, Reposicionar y Disparar, con las armas de su ficha; Retroceder les cuesta 1 PA menos. No disputan marcadores ni zonas y se ignoran para la operación de eliminación rival y para las condiciones de victoria y puntos que exijan escapar, sobrevivir o ser incapacitado. Se puede mover a través de ellas y entrar en su zona de control; si un enemigo solo tiene alimañas en su zona de control, puede Cargar, Correr y Reposicionar, y puede salir de la suya al Cargar."
      },
      {
        "name": "Moles de pesadilla",
        "description": "Al elegir blancos, los Hulks Pesadilla no pueden usar terreno Ligero para estar a cubierto (conservan la salvación de cobertura si la tienen). No pueden hacer acciones únicas y gastan 1 PA más para recoger marcadores y hacer acciones de misión, salvo Brecha y Manipular escotilla (Vulgrar no paga ese extra)."
      },
      {
        "name": "Resistencia repugnante",
        "description": "Cuando un dado de ataque inflige 3 o más de daño a un Hulk Pesadilla o a un Mutante tuyo, tira 1D6: con 4+, resta 1 a ese daño."
      }
    ],
    "ploys": [
      {
        "id": "gellerpox-infected-strat-1",
        "name": "Determinación plagosa",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo con orden En guardia (salvo Alimañas mutoides), puedes repetir un dado de defensa."
      },
      {
        "id": "gellerpox-infected-strat-2",
        "name": "Bendiciones de la infección",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un agente tuyo combate o replica puedes hacer una de estas: si sacas tres o más fallos, descartar uno para retener otro como éxito normal; si sacas tres o más éxitos, descartar un fallo para retener un éxito normal como crítico."
      },
      {
        "id": "gellerpox-infected-strat-5",
        "name": "Atraídos por el zumbido",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Elige un marcador de objetivo. Cuando un agente tuyo hace Reposicionar o Cargar en su activación, puedes sumar 1\" a su Movimiento hasta que termine, pero debe acabar ese movimiento a 2\" o menos del objetivo."
      },
      {
        "id": "gellerpox-infected-strat-6",
        "name": "Emanaciones de óxido",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un agente tuyo (salvo Alimañas mutoides) combate o contraataca, el rival no puede retener resultados de 3 como éxitos."
      },
      {
        "id": "gellerpox-infected-fire-3",
        "name": "Tecnología repugnante",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un enemigo dispara a un agente tuyo: sus armas a distancia tienen Sobrecalentamiento hasta el final de la secuencia; si ya lo tenían, puedes sumar o restar 1 a su D6 de Sobrecalentamiento (puedes ver el resultado antes de decidir)."
      },
      {
        "id": "gellerpox-infected-fire-4",
        "name": "Embestida",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Durante la activación o contraacción de un Hulk Pesadilla: puede moverse a través de enemigos y por su zona de control, y puede Cargar y Reposicionar estando en la zona de control de un enemigo y salir de ella para hacerlo (con los requisitos normales del movimiento)."
      },
      {
        "id": "gellerpox-infected-fire-7",
        "name": "Muerte putrescente",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un agente tuyo (salvo Alimañas mutoides) queda incapacitado, antes de retirarlo: inflige 1 de daño (D3 si es un Hulk Pesadilla) a cada enemigo visible a 2\" o menos."
      },
      {
        "id": "gellerpox-infected-fire-8",
        "name": "Acometida aterradora",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Después de que un Hulk Pesadilla tuyo Combata, si no está incapacitado, puede Combatir otra vez gratis (contra cualquier enemigo), por encima de las restricciones de acciones."
      }
    ],
    "operatives": [
      {
        "id": "gellerpox-vulgrar",
        "name": "Vulgrar Tres Maldiciones",
        "codename": "",
        "role": "Líder mutante de la plaga",
        "apl": 2,
        "mov": 5,
        "save": 5,
        "wounds": 21,
        "baseMm": 40,
        "portraitUrl": "/operatives/gellerpox-infected/op-01.jpg",
        "weapons": [
          {
            "id": "gellerpox-vulgrar-w1",
            "name": "Vientre ígneo (normal)",
            "kind": "ranged",
            "atk": 5,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Saturación",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "gellerpox-vulgrar-w2",
            "name": "Vientre ígneo (diluvio)",
            "kind": "ranged",
            "atk": 5,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 4\"",
              "Saturación",
              "Buscar ligera"
            ]
          },
          {
            "id": "gellerpox-vulgrar-w3",
            "name": "Armas fundidas en carne",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Modificada*"
            ]
          }
        ],
        "rules": [
          { "name": "Propagar los gloriosos dones", "description": "Una vez por batalla, gambito estratégico: en un objetivo que controle, fuera de alcance de control enemigo, gana una ficha de Tecnomaldición. Un enemigo que lo tenga en su alcance de control sufre la maldición elegida: Barrelwarp (sin extra), Púas oxidadas chirriantes (2 de daño en vez de 1) o Estática vírica (resta 1 LPA al activarse). No si Vulgrar está en alcance de control enemigo." },
          { "name": "Modificada", "description": "Si se despliega, al seleccionar el comando elige para sus armas fundidas en carne hasta dos: +1 daño normal, +1 daño crítico, Equilibrado, Brutal, Letal 5+ o Desgarradora." }
        ],
        "keywords": [
          "Infectados Gellerpox",
          "Caos",
          "Líder mutante de la plaga"
        ]
      },
      {
        "id": "gellerpox-bloatspawn",
        "name": "Engendro Hincha-Bilis",
        "codename": "",
        "role": "Mole de agarre y asalto",
        "apl": 2,
        "mov": 5,
        "save": 5,
        "wounds": 20,
        "baseMm": 40,
        "portraitUrl": "/operatives/gellerpox-infected/op-02.jpg",
        "weapons": [
          {
            "id": "gellerpox-bloatspawn-w1",
            "name": "Tentáculos mutantes",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 3\"",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "gellerpox-bloatspawn-w2",
            "name": "Garra y tentáculos mutantes (tajo)",
            "kind": "melee",
            "atk": 6,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "gellerpox-bloatspawn-w3",
            "name": "Garra y tentáculos mutantes (zarpazo)",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Zarpazo*"
            ]
          }
        ],
        "rules": [
          { "name": "Zarpazo", "description": "Si Combate con ese perfil y no cae, puede Combatir gratis otra vez con él hasta haber atacado una vez a cada enemigo en su alcance de control (por activación o contraacción)." },
          { "name": "Agarre tentacular", "description": "Cuando un enemigo en su alcance de control quiera Retroceder, puedes tirar 1D6 (+1 si tiene 8 Heridas o menos): con 4+ no puede hacerlo en esa activación o contraacción y no recupera el PA gastado." }
        ],
        "keywords": [
          "Infectados Gellerpox",
          "Caos",
          "Mole de agarre y asalto"
        ]
      },
      {
        "id": "gellerpox-fleshscreamer",
        "name": "Gritacarne",
        "codename": "",
        "role": "Carnicero de choque pesado",
        "apl": 2,
        "mov": 5,
        "save": 5,
        "wounds": 20,
        "baseMm": 40,
        "portraitUrl": "/operatives/gellerpox-infected/op-03.jpg",
        "weapons": [
          {
            "id": "gellerpox-fleshscreamer-w1",
            "name": "Puño y cuchilla mutante (golpe cercenador)",
            "kind": "melee",
            "atk": 1,
            "hit": 3,
            "dmgNormal": 8,
            "dmgCrit": 9,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "gellerpox-fleshscreamer-w2",
            "name": "Puño y cuchilla mutante (tajo)",
            "kind": "melee",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Chillido horripilante", "description": "Los enemigos a 3\" o menos gastan 1 PA más para Recoger marcador y hacer acciones de misión. Al determinar el control de un marcador, si algún enemigo que lo disputa está a 3\" o menos, su LPA total cuenta como 1 menos (se acumula)." }
        ],
        "keywords": [
          "Infectados Gellerpox",
          "Caos",
          "Carnicero de choque pesado"
        ]
      },
      {
        "id": "gellerpox-lumberghast",
        "name": "Mole Pesada",
        "codename": "",
        "role": "Coloso blindado del Gellerpox",
        "apl": 2,
        "mov": 5,
        "save": 5,
        "wounds": 20,
        "baseMm": 40,
        "portraitUrl": "/operatives/gellerpox-infected/op-04.jpg",
        "weapons": [
          {
            "id": "gellerpox-lumberghast-w1",
            "name": "Garra mutante",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 6,
            "dmgCrit": 7,
            "rules": [
              "Brutal"
            ]
          }
        ],
        "rules": [
          { "name": "Embestida con púas", "description": "Al terminar de moverse en una Carga, inflige 1D3 de daño a cada enemigo en su alcance de control (tirada por separado)." }
        ],
        "keywords": [
          "Infectados Gellerpox",
          "Caos",
          "Coloso blindado del Gellerpox"
        ]
      },
      {
        "id": "gellerpox-mutant",
        "name": "Mutante",
        "codename": "",
        "role": "Infantería infectada versátil",
        "apl": 2,
        "mov": 5,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/gellerpox-infected/op-05.jpg",
        "weapons": [
          {
            "id": "gellerpox-mutant-w1",
            "name": "Granada de fragmentación",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\"",
              "Área 2\"",
              "Limitada 1",
              "Saturación"
            ]
          },
          {
            "id": "gellerpox-mutant-w2",
            "name": "Hacha pesada",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Brutal"
            ]
          },
          {
            "id": "gellerpox-mutant-w3",
            "name": "Arma improvisada",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante"
            ]
          }
        ],
        "rules": [
          { "name": "Activación en Grupo", "description": "Al terminar su activación, activa otro Mutante amigo listo antes que el oponente. No más de dos seguidos." },
          { "name": "Máscaras Gellercaust", "description": "Cuando un dado de ataque fuera a infligirle daño crítico, puedes hacer que inflija daño normal." }
        ],
        "keywords": [
          "Infectados Gellerpox",
          "Caos",
          "Infantería infectada versátil"
        ]
      },
      {
        "id": "gellerpox-glitchling",
        "name": "Glitchling",
        "codename": "",
        "role": "Saboteador demoníaco menor",
        "apl": 2,
        "mov": 6,
        "save": 6,
        "wounds": 3,
        "baseMm": 25,
        "portraitUrl": "/operatives/gellerpox-infected/op-06.jpg",
        "weapons": [
          {
            "id": "gellerpox-glitchling-w1",
            "name": "Efluvio enfermizo",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "gellerpox-glitchling-w2",
            "name": "Pinzas enfermizas",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Demoníaco", "description": "Al dispararle se ignora Penetración." },
          { "name": "Pequeño", "description": "No usa armas ajenas a su ficha ni acciones únicas. Con orden Oculto y en cobertura no puede ser blanco válido (salvo a 2\" o menos), por encima de Buscar o del terreno elevado." },
          { "name": "Activación en Grupo", "description": "Al terminar su activación, activa otro Glitchling amigo listo antes que el oponente. No más de dos seguidos." }
        ],
        "keywords": [
          "Infectados Gellerpox",
          "Caos",
          "Saboteador demoníaco menor"
        ]
      },
      {
        "id": "gellerpox-cursemite",
        "name": "Ácaro Maldito",
        "codename": "",
        "role": "Alimaña mutoide veloz",
        "apl": 2,
        "mov": 6,
        "save": 6,
        "wounds": 2,
        "baseMm": 25,
        "portraitUrl": "/operatives/gellerpox-infected/op-07.jpg",
        "weapons": [
          {
            "id": "gellerpox-cursemite-w1",
            "name": "Probóscide chupasangre",
            "kind": "melee",
            "atk": 2,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Desgarradora",
              "Festín*"
            ]
          }
        ],
        "rules": [
          { "name": "Festín", "description": "Contra un agente herido, su probóscide suma 1 a Ataques y gana Letal 5+." },
          { "name": "Activación en Grupo", "description": "Al terminar su activación, activa otro Alimaña mutoide amigo listo antes que el oponente. No más de dos seguidos." }
        ],
        "keywords": [
          "Infectados Gellerpox",
          "Caos",
          "Alimaña mutoide veloz"
        ]
      },
      {
        "id": "gellerpox-sludge-grub",
        "name": "Gusano de Lodo",
        "codename": "",
        "role": "Alimaña ácida de hostigamiento",
        "apl": 2,
        "mov": 4,
        "save": 6,
        "wounds": 2,
        "baseMm": 25,
        "portraitUrl": "/operatives/gellerpox-infected/op-08.jpg",
        "weapons": [
          {
            "id": "gellerpox-sludge-grub-w1",
            "name": "Escupitajo ácido",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": [
              "Alcance 6\"",
              "1\" Devastadora 1",
              "Penetración 1"
            ]
          },
          {
            "id": "gellerpox-sludge-grub-w2",
            "name": "Fauces con colmillos",
            "kind": "melee",
            "atk": 2,
            "hit": 4,
            "dmgNormal": 1,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Activación en Grupo", "description": "Al terminar su activación, activa otro Alimaña mutoide amigo listo antes que el oponente. No más de dos seguidos." },
          { "name": "Muerte cáustica", "description": "Al caer, antes de retirarlo, tira 1D6 por cada enemigo visible a 2\" o menos: con 4+ sufre 1 de daño." }
        ],
        "keywords": [
          "Infectados Gellerpox",
          "Caos",
          "Alimaña ácida de hostigamiento"
        ]
      },
      {
        "id": "gellerpox-eyestinger-swarm",
        "name": "Enjambre aguijonojos",
        "codename": "",
        "role": "Alimaña voladora de hostigamiento",
        "apl": 2,
        "mov": 6,
        "save": 6,
        "wounds": 2,
        "baseMm": 25,
        "portraitUrl": "/operatives/gellerpox-infected/op-21.jpg",
        "weapons": [
          {
            "id": "gellerpox-eyestinger-swarm-w1",
            "name": "Enjambre",
            "kind": "ranged",
            "atk": 5,
            "hit": 6,
            "dmgNormal": 0,
            "dmgCrit": 0,
            "rules": [
              "Alcance 6\"",
              "Aturdidor"
            ]
          },
          {
            "id": "gellerpox-eyestinger-swarm-w2",
            "name": "Aguijón",
            "kind": "melee",
            "atk": 5,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": [
              "Choque"
            ]
          }
        ],
        "rules": [
          {
            "name": "Activación grupal",
            "description": "Al agotarse, debes activar a otra alimaña mutoide tuya lista, si la hay, antes de que active el rival. No más de dos seguidas."
          }
        ],
        "keywords": [
          "Infectados Gellerpox",
          "Caos",
          "Alimaña voladora de hostigamiento"
        ]
      }
    ]
  },
  "goremongers": {
    "slug": "goremongers",
    "teamSize": 8,
    "archetypesEs": "Reconocimiento / Buscar y destruir",
    "factionRules": [
      { "name": "Tanques de Sangre", "description": "Cada operativo tiene un tanque con 3 niveles (vacío, medio, lleno) y empieza a medio. Sube un nivel cuando el operativo incapacita a otro dentro de su alcance de control o visible a 2\"; baja un nivel cada vez que usa una regla Sanguavitae." },
      { "name": "Runas de Khorne", "description": "Un operativo propio no puede perder más de 8 heridas por cada acción de Disparar enemiga." },
      { "name": "Sanguavitae", "description": "Opciones que cuestan bajar el tanque un nivel. Cada una máx. 1 vez por activación/contraataque y máx. 2 distintas por activación; Manía y Furia no juntas. Manía: +1 LPA hasta su próxima activación. Furia: dos acciones de Combatir, la segunda gratis. Rejuvenecer: recupera 1D3+1 heridas. Rabia: +1 Atq cuerpo a cuerpo durante un Combatir. Desgarro: tras mover en una Carga en su activación, 1D3 de daño a un enemigo en alcance de control. Oleada: +1\" de Movimiento en Carga o Reposición." }
    ],
    "ploys": [
      { "id": "goremongers-strat-1", "name": "Tenacidad Sangrienta", "kind": "strategy", "cpCost": 1, "description": "Al combatir o responder, el primer golpe que recibe un operativo propio inflige la mitad del daño (redondeo arriba, mínimo 2)." },
      { "id": "goremongers-strat-2", "name": "Caza de Sangre", "kind": "strategy", "cpCost": 1, "description": "Cambia a En guardia la orden de un operativo propio con orden Oculto; puede hacer una Carga gratis de hasta 3\"." },
      { "id": "goremongers-strat-3", "name": "Violencia Potenciada", "kind": "strategy", "cpCost": 1, "description": "Armas cuerpo a cuerpo ganan Equilibrado si el tanque está a medio y Implacable si está lleno (se mira tras gastar Sanguavitae)." },
      { "id": "goremongers-strat-4", "name": "Resistencia Aumentada", "kind": "strategy", "cpCost": 1, "description": "Al recibir disparos: con tanque a medio repite un dado de defensa; lleno, repite los que quieras." },
      { "id": "goremongers-fire-5", "name": "Final Destructivo", "kind": "firefight", "cpCost": 1, "description": "Cuando cae un operativo propio, antes de retirarlo inflige 1D3 (vacío), 1D3+1 (medio) o 1D3+2 (lleno) a un enemigo en su alcance de control." },
      { "id": "goremongers-fire-6", "name": "Lacerar la Carne", "kind": "firefight", "cpCost": 1, "description": "Al activar o contraatacar con un operativo de tanque vacío, súbelo; al final bájalo (no cuenta como Sanguavitae) y si no puede, sufre 1D3." },
      { "id": "goremongers-fire-7", "name": "Agresión Desatada", "kind": "firefight", "cpCost": 1, "description": "Si combate en una activación en la que cargó, sus armas cuerpo a cuerpo ganan Severo esa secuencia." },
      { "id": "goremongers-fire-8", "name": "Sed de Sangre", "kind": "firefight", "cpCost": 1, "description": "Puedes contraatacar con un operativo con orden Oculto: pasa a En guardia y solo puede Cargar, Disparar o Combatir." }
    ],
    "operatives": [
      {
        "id": "goremonger-blood-herald",
        "name": "Heraldo de Sangre",
        "codename": "",
        "role": "Líder fanático de Khorne",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 11,
        "baseMm": 32,
        "portraitUrl": "/operatives/goremongers/op-01.jpg",
        "weapons": [
          {
            "id": "goremonger-blood-herald-w1",
            "name": "Icono de Khorne",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Saturación"
            ]
          },
          {
            "id": "goremonger-blood-herald-w2",
            "name": "Hoja sierra",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Favor de Khorne", "description": "Una vez por activación, antes o después de una acción, si su tanque está vacío, súbelo." },
          { "name": "Apoteosis Inminente", "description": "Una vez por batalla, ignora el daño normal de un dado de ataque." }
        ],
        "keywords": [
          "Traficantes de Sangre",
          "Caos",
          "Líder fanático de Khorne"
        ]
      },
      {
        "id": "goremonger-bloodtaker",
        "name": "Extractor de Sangre",
        "codename": "",
        "role": "Recolector ritual cuerpo a cuerpo",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/goremongers/op-02.jpg",
        "weapons": [
          {
            "id": "goremonger-bloodtaker-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "goremonger-bloodtaker-w2",
            "name": "Hoja ritual",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Ritual*"
            ]
          }
        ],
        "rules": [
          { "name": "Ritual", "description": "Regla de arma: la primera vez que inflige daño en la secuencia a un operativo en su alcance de control, puede subir su tanque (se suma a la subida normal)." },
          { "name": "Ritual de Transfusión", "description": "Baja su tanque para subir el de otro operativo propio a 8\" (no cuenta como Sanguavitae). No en alcance de control enemigo ni con tanque vacío." }
        ],
        "keywords": [
          "Traficantes de Sangre",
          "Caos",
          "Recolector ritual cuerpo a cuerpo"
        ]
      },
      {
        "id": "goremonger-impaler",
        "name": "Empalador",
        "codename": "",
        "role": "Cazador con arpón de carne",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/goremongers/op-03.jpg",
        "weapons": [
          {
            "id": "goremonger-impaler-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "goremonger-impaler-w2",
            "name": "Ensartacarne (a distancia)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Críticos de penetración 1",
              "Aturdidor",
              "Arrastrar*"
            ]
          },
          {
            "id": "goremonger-impaler-w3",
            "name": "Ensartacarne (estocada)",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Arrastre", "description": "Regla de arma: antes de resolver daño, mueve al objetivo hacia el Empalador hasta 2\" por cada éxito sin bloquear; después puedes descartar éxitos para no infligir su daño." },
          { "name": "Combustible de Sangre", "description": "Baja su tanque; hasta que use un perfil de ensartacarne, todos sus perfiles ganan Severo. No en alcance de control enemigo ni con tanque vacío." }
        ],
        "keywords": [
          "Traficantes de Sangre",
          "Caos",
          "Cazador con arpón de carne"
        ]
      },
      {
        "id": "goremonger-inciter",
        "name": "Incitador",
        "codename": "",
        "role": "Hostigador de pistolas dobles",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/goremongers/op-04.jpg",
        "weapons": [
          {
            "id": "goremonger-inciter-w1",
            "name": "Pistolas automáticas gemelas (concentrado)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": [
              "Alcance 8\"",
              "Incesante",
              "Devastadora 1",
              "Desgarradora"
            ]
          },
          {
            "id": "goremonger-inciter-w2",
            "name": "Pistolas automáticas gemelas (a bocajarro)",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Incitar la Caza", "description": "Si incapacita a un enemigo a más de 2\", sube el tanque de un propio a 8\" de él. Si daña sin incapacitar con sus pistolas, el enemigo recibe una ficha de Sangrado; un propio a 8\" de él puede retirarlo para subir su tanque." },
          { "name": "Correr y Rociar", "description": "Hace un Correr y un Disparo gratis en cualquier orden (solo perfil concentrado). No con orden Oculto ni en alcance de control enemigo." }
        ],
        "keywords": [
          "Traficantes de Sangre",
          "Caos",
          "Hostigador de pistolas dobles"
        ]
      },
      {
        "id": "goremonger-skullclaimer",
        "name": "Reclamador de Cráneos",
        "codename": "",
        "role": "Verdugo pesado con gran hacha",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/goremongers/op-05.jpg",
        "weapons": [
          {
            "id": "goremonger-skullclaimer-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "goremonger-skullclaimer-w2",
            "name": "Gran hacha sierra",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Brutal"
            ]
          }
        ],
        "rules": [
          { "name": "Bruto", "description": "Cuando un dado le inflige daño crítico, puede recibir el normal en su lugar." },
          { "name": "Reclamar Cráneo", "description": "Una vez por punto de inflexión, si incapacita a un enemigo con la gran hacha sierra, ganas 1 PM." }
        ],
        "keywords": [
          "Traficantes de Sangre",
          "Caos",
          "Verdugo pesado con gran hacha"
        ]
      },
      {
        "id": "goremonger-stalker",
        "name": "Acechador",
        "codename": "",
        "role": "Asesino acrobático de flanco",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/goremongers/op-06.jpg",
        "weapons": [
          {
            "id": "goremonger-stalker-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "goremonger-stalker-w2",
            "name": "Picos desgarradores",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Picos de Escalada", "description": "Al trepar, la distancia vertical puede contarse como 2\"." },
          { "name": "Acechador de Azoteas", "description": "Si en esta activación saltó desde terreno elevado a 2\" o más del suelo, o combate contra un enemigo en ese terreno, sus armas cuerpo a cuerpo ganan Implacable." }
        ],
        "keywords": [
          "Traficantes de Sangre",
          "Caos",
          "Asesino acrobático de flanco"
        ]
      },
      {
        "id": "goremonger-aspirant",
        "name": "Aspirante",
        "codename": "",
        "role": "Combatiente de vanguardia con guja",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/goremongers/op-07.jpg",
        "weapons": [
          {
            "id": "goremonger-aspirant-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "goremonger-aspirant-w2",
            "name": "Guja sierra",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Sed de Sangre Obsesiva", "description": "Una vez por punto de inflexión, al acabar un Combatir sin enemigos en su alcance de control, hace una Carga gratis de hasta 2\" aunque ya haya cargado." }
        ],
        "keywords": [
          "Traficantes de Sangre",
          "Caos",
          "Combatiente de vanguardia con guja"
        ]
      }
    ]
  },
  "hand-of-the-archon": {
    "slug": "hand-of-the-archon",
    "teamSize": 9,
    "archetypesEs": "Reconocimiento / Buscar y destruir",
    "factionRules": [
      {
        "name": "Poder del dolor",
        "description": "Tras una acción, un agente tuyo gana una ficha de Dolor si hirió a un enemigo sin incapacitarlo o lo incapacitó (dos fichas si el incapacitado tenía 12 heridas o más). Cada ficha paga una vigorización; máximo una por activación o contraactuación, salvo Sentidos estimulados, que puede usarse además de otra. Ánimo oscuro (antes o después de una acción): +1 LPA hasta su siguiente activación. Rejuvenecimiento acelerado (antes o después de una acción): recupera hasta 1D3+1 heridas. Oleada vital (al incapacitar y retirar un enemigo): Correr gratis aunque haya hecho algo que lo impida. Sentidos estimulados (tras tirar ataque o defensa): repite todos los dados de un mismo resultado."
      },
      {
        "name": "Rifles",
        "description": "Un agente que dispara un rifle cristalino en una activación sin Cargar, Retroceder ni Reposicionar tiene Preciso 1 con él (después de disparar sí puede hacer esas acciones)."
      }
    ],
    "ploys": [
      {
        "id": "hand-of-the-archon-strat-1",
        "name": "Artistas de la hoja",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Las armas cuerpo a cuerpo de tus agentes tienen Desgarradora."
      },
      {
        "id": "hand-of-the-archon-strat-2",
        "name": "Sádicos despiadados",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Contra un enemigo que estaba herido al empezar la acción, las armas de tus agentes (disparo y combate) tienen Equilibrado."
      },
      {
        "id": "hand-of-the-archon-strat-5",
        "name": "De la oscuridad, muerte",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Al activar un agente tuyo, antes de fijar su orden, elige un enemigo para el que no sea blanco válido: la primera vez en esa activación que le dispare o combata, puede retener un éxito normal como crítico."
      },
      {
        "id": "hand-of-the-archon-strat-6",
        "name": "Moradores de la noche",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo que está a más de 2\" de enemigos, si hay terreno pesado o ligero de por medio o parte de su peana está bajo terreno elevado, puedes repetir un dado de defensa."
      },
      {
        "id": "hand-of-the-archon-fire-3",
        "name": "Engaño cruel",
        "kind": "firefight",
        "cpCost": 1,
        "description": "En la activación de un agente tuyo, antes o después de una acción: en esa activación Retroceder le cuesta 1 PA menos."
      },
      {
        "id": "hand-of-the-archon-fire-4",
        "name": "Plan retorcido",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Úsalo después de que el rival use un ardid de combate (no de 0 PM): la próxima vez que quiera usar ese ardid gasta 1 PM más, y ahí termina el efecto. No puedes usar este ardid de nuevo mientras siga activo."
      },
      {
        "id": "hand-of-the-archon-fire-7",
        "name": "Arrogancia atroz",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Úsalo cuando te toca activar un agente: puedes saltarte esa activación."
      },
      {
        "id": "hand-of-the-archon-fire-8",
        "name": "Cebarse en el herido",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Tras tirar los dados de ataque de un agente tuyo contra un enemigo que estaba herido al empezar la acción: puedes repetir cualesquiera de ellos."
      }
    ],
    "operatives": [
      {
        "id": "hota-archsybarite",
        "name": "Archisybarita",
        "codename": "",
        "role": "Líder de la Mano del Arconte",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 9,
        "baseMm": 25,
        "portraitUrl": "/operatives/hand-of-the-archon/op-01.jpg",
        "weapons": [
          {
            "id": "hota-archsybarite-w1",
            "name": "Pistola bláster",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Penetración 2"
            ]
          },
          {
            "id": "hota-archsybarite-w2",
            "name": "Pistola cristalina",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Letal 5+"
            ]
          },
          {
            "id": "hota-archsybarite-w3",
            "name": "Rifle cristalino",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "hota-archsybarite-w4",
            "name": "Agonizador",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Brutal",
              "Letal 5+",
              "Choque"
            ]
          },
          {
            "id": "hota-archsybarite-w5",
            "name": "Juego de cuchillas",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "hota-archsybarite-w6",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "hota-archsybarite-w7",
            "name": "Hoja ponzoñosa",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Letal 4+"
            ]
          }
        ],
        "rules": [
          { "name": "Astucia", "description": "En el paso de gambito de cada fase de Estrategia, si está en la zona de combate y pasas en la primera oportunidad, ganas 1 PM (sin contar los gambitos del paquete de misión)." },
          { "name": "Visión torturadora", "description": "Una vez en cada activación suya, si no tiene ninguna de tus fichas de Dolor al Disparar o Combatir, puede ganar una al elegir un blanco válido o un enemigo con el que combatir." }
        ],
        "keywords": [
          "Mano del Arconte",
          "Xenos",
          "Líder de la Mano del Arconte"
        ]
      },
      {
        "id": "hota-agent",
        "name": "Agente",
        "codename": "",
        "role": "Kabalita de línea y reconocimiento",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/hand-of-the-archon/op-02.jpg",
        "weapons": [
          {
            "id": "hota-agent-w1",
            "name": "Rifle cristalino",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "hota-agent-w2",
            "name": "Juego de cuchillas",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Competencia sádica", "description": "Una vez por punto de inflexión, cuando un amigo gana una ficha de Dolor, un Agente sin ficha de Dolor también puede ganar una." }
        ],
        "keywords": [
          "Mano del Arconte",
          "Xenos",
          "Kabalita de línea y reconocimiento"
        ]
      },
      {
        "id": "hota-gunner",
        "name": "Artillero Kabalita",
        "codename": "",
        "role": "Especialista en armas especiales",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/hand-of-the-archon/op-03.jpg",
        "weapons": [
          {
            "id": "hota-gunner-w1",
            "name": "Bláster",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 2"
            ]
          },
          {
            "id": "hota-gunner-w2",
            "name": "Despedazador",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "hota-gunner-w3",
            "name": "Juego de cuchillas",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Mano del Arconte",
          "Xenos",
          "Especialista en armas especiales"
        ]
      },
      {
        "id": "hota-elixicant",
        "name": "Elixicante",
        "codename": "",
        "role": "Químico de combate y soporte",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/hand-of-the-archon/op-04.jpg",
        "weapons": [
          {
            "id": "hota-elixicant-w1",
            "name": "Rifle cristalino",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "hota-elixicant-w2",
            "name": "Inyector de estimulante",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 0,
            "dmgCrit": 0,
            "rules": [
              "Alcance 3\"",
              "Letal 3+",
              "Aturdidor"
            ]
          },
          {
            "id": "hota-elixicant-w3",
            "name": "Juego de cuchillas",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Drogas de combate", "description": "Si se despliega, al seleccionar el comando elige una para tus agentes: Portador del dolor (cuando un dado le inflija 3 o más de daño, con 6 en 1D6 sufre 1 menos), Adrenaluz (en el paso Preparar de cada fase de Estrategia, un agente con ella gana una ficha de Dolor) o Hypex (ignora los cambios de Movimiento por estar herido)." },
          { "name": "Administrar droga", "description": "Un amigo visible a 3\" o menos recupera hasta 2D3 heridas o cambia su droga de combate por otra. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Mano del Arconte",
          "Xenos",
          "Químico de combate y soporte"
        ]
      },
      {
        "id": "hota-crimson-duellist",
        "name": "Duelista Carmesí",
        "codename": "",
        "role": "Especialista en duelo cuerpo a cuerpo",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/hand-of-the-archon/op-05.jpg",
        "weapons": [
          {
            "id": "hota-crimson-duellist-w1",
            "name": "Pistola cristalina",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Letal 5+"
            ]
          },
          {
            "id": "hota-crimson-duellist-w2",
            "name": "Látigo afilado",
            "kind": "melee",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Brutal",
              "Enredar*"
            ]
          }
        ],
        "rules": [
          { "name": "Exhibición brutal", "description": "Una vez por punto de inflexión, al incapacitar a un enemigo en su alcance de control, elige otro visible a 6\" o menos de él o del caído: hasta el siguiente punto de inflexión no controla marcadores ni puede Recoger marcador o hacer acciones de misión." },
          { "name": "Duelista carmesí", "description": "Puede Combatir dos veces en su activación." }
        ],
        "keywords": [
          "Mano del Arconte",
          "Xenos",
          "Especialista en duelo cuerpo a cuerpo"
        ]
      },
      {
        "id": "hota-heavy-gunner",
        "name": "Artillero Pesado",
        "codename": "",
        "role": "Apoyo pesado de largo alcance",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/hand-of-the-archon/op-06.jpg",
        "weapons": [
          {
            "id": "hota-heavy-gunner-w1",
            "name": "Lanza oscura",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 6,
            "dmgCrit": 7,
            "rules": [
              "Pesada (solo Carrera)",
              "Penetración 2"
            ]
          },
          {
            "id": "hota-heavy-gunner-w2",
            "name": "Cañón cristalino (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Letal 5+"
            ]
          },
          {
            "id": "hota-heavy-gunner-w3",
            "name": "Cañón cristalino (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Letal 5+",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "hota-heavy-gunner-w4",
            "name": "Juego de cuchillas",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Mano del Arconte",
          "Xenos",
          "Apoyo pesado de largo alcance"
        ]
      },
      {
        "id": "hota-disciple-of-yaelindra",
        "name": "Discípula de Yaelindra",
        "codename": "",
        "role": "Envenenadora letal de precisión",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/hand-of-the-archon/op-07.jpg",
        "weapons": [
          {
            "id": "hota-disciple-of-yaelindra-w1",
            "name": "Pistola aguijón",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Letal 5+",
              "Aguijón*"
            ]
          },
          {
            "id": "hota-disciple-of-yaelindra-w2",
            "name": "Juego de cuchillas",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Granada de tormento", "description": "Elige un enemigo visible a 6\" o menos: él y los agentes a 1\" o menos hacen prueba de veneno (1D6, +1 con Salvación 4+ o peor; con 3+ sufren 1D3 y ganan una ficha de Veneno, que les inflige 1D3 cada vez que se activan). No en alcance de control enemigo." }
        ],
        "keywords": [
          "Mano del Arconte",
          "Xenos",
          "Envenenadora letal de precisión"
        ]
      },
      {
        "id": "hota-skysplinter-assassin",
        "name": "Asesino Cortacielos",
        "codename": "",
        "role": "Cazador con halcón alafilo",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/hand-of-the-archon/op-08.jpg",
        "weapons": [
          {
            "id": "hota-skysplinter-assassin-w1",
            "name": "Alanavaja",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": [
              "Saturación",
              "Buscar",
              "Silenciosa"
            ]
          },
          {
            "id": "hota-skysplinter-assassin-w2",
            "name": "Carabina fragmentadora",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": [
              "Devastadora 2",
              "Letal 5+"
            ]
          },
          {
            "id": "hota-skysplinter-assassin-w3",
            "name": "Juego de cuchillas",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Cazador despiadado", "description": "Si no usa Marcar en la activación, puede Disparar dos veces, una de ellas (solo una) con la Alanavaja." },
          { "name": "Presagio", "description": "Al seleccionar el equipo, elige un enemigo u otro amigo. Si es enemigo, el oponente debe repetir sus 6 en los dados de ataque o defensa tirados por él; si es amigo, puedes repetir tus 1." },
          { "name": "Marcar", "description": "Elige un enemigo visible: hasta el final del punto de inflexión, al dispararle, sus armas a distancia tienen Buscar ligera y él no puede estar oscurecido. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Mano del Arconte",
          "Xenos",
          "Cazador con halcón alafilo"
        ]
      },
      {
        "id": "hota-flayer",
        "name": "Desollador kabalita",
        "codename": "",
        "role": "Torturador en combate",
        "apl": 2,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/hand-of-the-archon/op-15.jpg",
        "weapons": [
          {
            "id": "hota-flayer-w1",
            "name": "Esculpidores de dolor",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Incesante",
              "Desollar*"
            ]
          }
        ],
        "rules": [
          {
            "name": "Insensible al dolor",
            "description": "El daño Normal y Crítico de 3 o más le inflige 1 menos."
          },
          {
            "name": "Desollar",
            "description": "Al usar esculpidores de dolor, la primera vez que golpea con un crítico en la secuencia, un agente tuyo a 6\" o menos de él gana una ficha de Dolor."
          }
        ],
        "keywords": [
          "Mano del Arconte",
          "Xenos",
          "Torturador en combate"
        ]
      }
    ]
  },
  "hearthkyn-salvagers": {
    "slug": "hearthkyn-salvagers",
    "teamSize": 10,
    "archetypesEs": "Reconocimiento / Seguridad",
    "factionRules": [
      {
        "name": "Rencor",
        "description": "El enemigo que incapacita a un agente tuyo gana una ficha de Rencor para toda la batalla. Al disparar, combatir o contraatacar contra él, por cada ficha puedes retener un éxito normal como crítico (incluidos los que da Preciso). Las fichas no se gastan."
      }
    ],
    "ploys": [
      {
        "id": "hearthkyn-salvagers-strat-1",
        "name": "La necesidad guarda",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Elige un marcador de objetivo o de tu misión. Si al menos un agente tuyo lo disputa, el LPA total de los tuyos en él cuenta como 1 más (acumulable). Un agente tuyo a 3\" o menos de ese marcador tiene +1 Ataque cuerpo a cuerpo (máximo 4); si el arma ya tiene 4, tiene Equilibrado."
      },
      {
        "id": "hearthkyn-salvagers-strat-2",
        "name": "El esfuerzo gana",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Elige un marcador de objetivo o de tu misión: un enemigo a 3\" o menos de él cuenta como si tuviera una ficha de Rencor más."
      },
      {
        "id": "hearthkyn-salvagers-strat-5",
        "name": "Defensa forjada",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo, si sacaste un éxito o ninguno (incluidas repeticiones), puedes retener un fallo como éxito normal."
      },
      {
        "id": "hearthkyn-salvagers-strat-6",
        "name": "Potencia de fuego cercana",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Al disparar a un enemigo a 6\" o menos, mejora en 1 el Impacto de las armas a distancia (máximo 3+); puede aplicarse o quitarse durante la acción."
      },
      {
        "id": "hearthkyn-salvagers-fire-3",
        "name": "Los Ancestros observan",
        "kind": "firefight",
        "cpCost": 1,
        "description": "En la activación de un agente tuyo: hasta el final puede hacer un Disparar o un Combatir gratis y puedes ignorar los cambios de sus armas por estar herido."
      },
      {
        "id": "hearthkyn-salvagers-fire-4",
        "name": "Vale la pena",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Úsalo cuando un agente tuyo queda incapacitado: puede hacer una acción de misión gratis antes de ser retirado."
      },
      {
        "id": "hearthkyn-salvagers-fire-7",
        "name": "Recio",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al recoger los dados de defensa de un agente tuyo al que disparan: los críticos retenidos del atacante pasan a normales (las reglas de arma ya resueltas no cambian, por ejemplo Críticos de penetración)."
      },
      {
        "id": "hearthkyn-salvagers-fire-8",
        "name": "Combatir para adquirir",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Tras tirar los dados de ataque de un agente tuyo contra un enemigo que controla un marcador de objetivo o de tu misión: puedes repetir cualesquiera de ellos."
      }
    ],
    "operatives": [
      {
        "id": "hearthkyn-theyn",
        "name": "Theyn",
        "codename": "",
        "role": "Líder veterano de los Kin",
        "apl": 2,
        "mov": 5,
        "save": 3,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/hearthkyn-salvagers/op-01.jpg",
        "weapons": [
          {
            "id": "hearthkyn-theyn-w1",
            "name": "Pistola bólter patrón Autoch",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Preciso 1"
            ]
          },
          {
            "id": "hearthkyn-theyn-w2",
            "name": "Bólter patrón Autoch",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Preciso 1"
            ]
          },
          {
            "id": "hearthkyn-theyn-w3",
            "name": "Revólver bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "hearthkyn-theyn-w4",
            "name": "Pistola de plasma EtaCarn",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "hearthkyn-theyn-w5",
            "name": "Bláster de iones",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "hearthkyn-theyn-w6",
            "name": "Pistola de iones",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "hearthkyn-theyn-w7",
            "name": "Guantelete de conmoción",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 7,
            "rules": [
              "Brutal",
              "Choque"
            ]
          },
          {
            "id": "hearthkyn-theyn-w8",
            "name": "Arma de plasma",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Ojo de los Ancestros", "description": "Gambito estratégico, si está en la zona de combate: elige un enemigo, o hasta dos si hay tres o más Salvagers incapacitados; cada uno gana una ficha de Rencor." },
          { "name": "Cresta de campo tejido", "description": "Una vez por batalla puede ignorar el daño normal de un dado de ataque." }
        ],
        "keywords": [
          "Recuperadores Hearthkyn",
          "Xenos",
          "Líder veterano de los Kin"
        ]
      },
      {
        "id": "hearthkyn-dozr",
        "name": "Dôzr",
        "codename": "",
        "role": "Rompedor blindado de asalto",
        "apl": 2,
        "mov": 5,
        "save": 3,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hearthkyn-salvagers/op-02.jpg",
        "weapons": [
          {
            "id": "hearthkyn-dozr-w1",
            "name": "Pistola bólter patrón Autoch",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Preciso 1"
            ]
          },
          {
            "id": "hearthkyn-dozr-w2",
            "name": "Nudillos de conmoción",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Letal 5+",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Pendenciero", "description": "Al combatir o contraatacar, los enemigos no pueden apoyar; si cae, puede golpear con uno de sus éxitos sin resolver antes de retirarlo; y el daño normal de 4 o más le inflige 1 menos." },
          { "name": "Golpe de nudillos", "description": "Elige un enemigo en su alcance de control: puedes moverlo hasta 3\" y sufre 1D3+1 (con un 3 en el D3 además resta 1 a su LPA hasta el final de su próxima activación). Después puede Cargar gratis hasta 3\"." }
        ],
        "keywords": [
          "Recuperadores Hearthkyn",
          "Xenos",
          "Rompedor blindado de asalto"
        ]
      },
      {
        "id": "hearthkyn-field-medic",
        "name": "Médico de campo",
        "codename": "",
        "role": "Sanitario blindado de rescate",
        "apl": 2,
        "mov": 5,
        "save": 3,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hearthkyn-salvagers/op-03.jpg",
        "weapons": [
          {
            "id": "hearthkyn-field-medic-w1",
            "name": "Revólver bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "hearthkyn-field-medic-w2",
            "name": "Cuchillo de plasma",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "¡Médico!", "description": "La primera vez en cada punto de inflexión que otro Salvager visible a 3\" o menos fuera a caer, queda con 1 herida y no puede caer en el resto de la acción; después puede Correr gratis terminando en el alcance de control del Médico. Ambos restan 1 LPA hasta el final de su próxima activación y, si fue en la activación del herido, esta termina. No si alguno está en alcance de control enemigo, si el Médico cae o si también es blanco de ese disparo." },
          { "name": "Botiquín", "description": "Un Salvager en su alcance de control que no recibió ¡Médico! en este punto de inflexión recupera hasta 2D3 heridas. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Recuperadores Hearthkyn",
          "Xenos",
          "Sanitario blindado de rescate"
        ]
      },
      {
        "id": "hearthkyn-grenadier",
        "name": "Granadero",
        "codename": "",
        "role": "Especialista en demolición Kin",
        "apl": 2,
        "mov": 5,
        "save": 3,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hearthkyn-salvagers/op-04.jpg",
        "weapons": [
          {
            "id": "hearthkyn-grenadier-w1",
            "name": "Pistola bólter patrón Autoch",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Preciso 1"
            ]
          },
          {
            "id": "hearthkyn-grenadier-w2",
            "name": "Carga C8 HX",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Alcance 4\"",
              "Área 1\"",
              "Pesada (solo Reposición)",
              "Limitada 1",
              "Penetración 1",
              "Saturación"
            ]
          },
          {
            "id": "hearthkyn-grenadier-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Granadero", "description": "Usa granadas de fragmentación, perforantes, de humo y aturdidoras sin gastar usos del equipo; las de fragmentación y perforantes mejoran en 1 su Impacto." },
          { "name": "Granada utilitaria Vâyr-3", "description": "Coloca un marcador a 6\" o menos, visible o en terreno elevado visible: los agentes a 3\" o menos gastan 1 PA más para Recoger marcador y hacer acciones de misión. En el paso Preparar siguiente tira 1D3: se retira tras ese número de activaciones o al final del punto de inflexión. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Recuperadores Hearthkyn",
          "Xenos",
          "Especialista en demolición Kin"
        ]
      },
      {
        "id": "hearthkyn-jump-pack-warrior",
        "name": "Guerrero con propulsor de salto",
        "codename": "",
        "role": "Incursor aéreo de flanqueo",
        "apl": 2,
        "mov": 8,
        "save": 3,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hearthkyn-salvagers/op-05.jpg",
        "weapons": [
          {
            "id": "hearthkyn-jump-pack-warrior-w1",
            "name": "Pistola bólter patrón Autoch",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Preciso 1"
            ]
          },
          {
            "id": "hearthkyn-jump-pack-warrior-w2",
            "name": "Arma de plasma",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+",
              "Impacto de fuerza*"
            ]
          }
        ],
        "rules": [
          { "name": "Propulsor de salto", "description": "Al moverse puede VOLAR: se retira y se coloca a una distancia horizontal igual a su Movimiento (3\" si es Correr), sin distancia extra al Cargar y, salvo al Cargar, fuera del alcance de control enemigo." },
          { "name": "Impacto de fuerza", "description": "Al combatir con el arma de plasma, si ha Cargado en la activación tiene Brutal." }
        ],
        "keywords": [
          "Recuperadores Hearthkyn",
          "Xenos",
          "Incursor aéreo de flanqueo"
        ]
      },
      {
        "id": "hearthkyn-kinlynk",
        "name": "Kinlynk",
        "codename": "",
        "role": "Especialista en comunicaciones",
        "apl": 2,
        "mov": 5,
        "save": 3,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hearthkyn-salvagers/op-06.jpg",
        "weapons": [
          {
            "id": "hearthkyn-kinlynk-w1",
            "name": "Bólter patrón Autoch",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Preciso 1"
            ]
          },
          {
            "id": "hearthkyn-kinlynk-w2",
            "name": "Bláster de iones",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "hearthkyn-kinlynk-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Señal", "description": "Apoyo. Otro Salvager en la zona de combate suma 1 a su LPA hasta el final de su próxima activación. No en alcance de control enemigo." },
          { "name": "Interferencia de sistemas", "description": "Elige un enemigo que sea blanco válido y no tenga ficha: gana una y no puede activarse hasta que todos los enemigos sin ficha hayan terminado; se retira al activarse. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Recuperadores Hearthkyn",
          "Xenos",
          "Especialista en comunicaciones"
        ]
      },
      {
        "id": "hearthkyn-lokatr",
        "name": "Lokâtr",
        "codename": "",
        "role": "Explorador pan-espectral",
        "apl": 2,
        "mov": 5,
        "save": 3,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hearthkyn-salvagers/op-07.jpg",
        "weapons": [
          {
            "id": "hearthkyn-lokatr-w1",
            "name": "Bólter patrón Autoch",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Preciso 1"
            ]
          },
          {
            "id": "hearthkyn-lokatr-w2",
            "name": "Bláster de iones",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "hearthkyn-lokatr-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Avistar", "description": "Apoyo. Elige un enemigo visible: hasta el final del punto de inflexión, los Salvagers a 3\" o menos de este agente ganan Buscar ligera al dispararle y él no puede estar oscurecido. No en alcance de control enemigo." },
          { "name": "Escaneo panespectral", "description": "Coloca tu marcador en la zona de combate: al disparar a un enemigo a 3\" o menos de él, tus Salvagers ganan Preciso 1 y Saturación. Se retira cuando el Lokâtr se active, caiga o repita la acción. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Recuperadores Hearthkyn",
          "Xenos",
          "Explorador pan-espectral"
        ]
      },
      {
        "id": "hearthkyn-gunner",
        "name": "Artillero Hearthkyn",
        "codename": "",
        "role": "Apoyo pesado multipropósito",
        "apl": 2,
        "mov": 5,
        "save": 3,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hearthkyn-salvagers/op-08.jpg",
        "weapons": [
          {
            "id": "hearthkyn-gunner-w1",
            "name": "Proyector de plasma EtaCarn",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Penetración 1",
              "Haz*"
            ]
          },
          {
            "id": "hearthkyn-gunner-w2",
            "name": "Rifle automático HYLas",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Incesante",
              "Desgarradora"
            ]
          },
          {
            "id": "hearthkyn-gunner-w3",
            "name": "Cañón rotatorio HYLas (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Incesante",
              "Pesada (solo Reposición)",
              "Saturación"
            ]
          },
          {
            "id": "hearthkyn-gunner-w4",
            "name": "Cañón rotatorio HYLas (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Incesante",
              "Pesada (solo Reposición)",
              "Saturación",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "hearthkyn-gunner-w5",
            "name": "Lanzamisiles L7 (explosión)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Área 2\""
            ]
          },
          {
            "id": "hearthkyn-gunner-w6",
            "name": "Lanzamisiles L7 (concentrado)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "hearthkyn-gunner-w7",
            "name": "Rifle de riel Magna",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 2,
            "rules": [
              "Devastadora 3",
              "Pesada (solo Carrera)",
              "Penetración 2"
            ]
          },
          {
            "id": "hearthkyn-gunner-w8",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Haz", "description": "Al disparar el rayo de plasma, cada éxito crítico retenido inflige 1D3 a cada otro agente a lo largo de una línea de haz que cruce la peana del blanco sin cruzar terreno pesado; el blanco no sufre ese daño." }
        ],
        "keywords": [
          "Recuperadores Hearthkyn",
          "Xenos",
          "Apoyo pesado multipropósito"
        ]
      },
      {
        "id": "hearthkyn-kognitaar",
        "name": "Kognitâar",
        "codename": "",
        "role": "Estratega",
        "apl": 2,
        "mov": 5,
        "save": 3,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hearthkyn-salvagers/op-13.jpg",
        "weapons": [
          {
            "id": "hearthkyn-kognitaar-w1",
            "name": "Bólter patrón Autoch",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Preciso 1"
            ]
          },
          {
            "id": "hearthkyn-kognitaar-w2",
            "name": "Bláster de iones",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "hearthkyn-kognitaar-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Táctico",
            "description": "Gambito estratégico: coloca tu marcador de Ataque o de Defensa. Con Ataque, tus armas tienen Equilibrado contra enemigos a 3\" o menos de él. Con Defensa, los tuyos a 3\" o menos de él repiten un dado de defensa. Se retira en la siguiente fase de estrategia."
          },
          {
            "name": "Evaluación acelerada",
            "description": "1 PA: retira el marcador de Ataque o Defensa que haya y coloca uno de los dos. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Recuperadores Hearthkyn",
          "Xenos",
          "Estratega"
        ]
      },
      {
        "id": "hearthkyn-lugger",
        "name": "Porteador",
        "codename": "",
        "role": "Intendente",
        "apl": 2,
        "mov": 5,
        "save": 3,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hearthkyn-salvagers/op-14.jpg",
        "weapons": [
          {
            "id": "hearthkyn-lugger-w1",
            "name": "Bólter patrón Autoch",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Preciso 1"
            ]
          },
          {
            "id": "hearthkyn-lugger-w2",
            "name": "Bláster de iones",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "hearthkyn-lugger-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Bien abastecido",
            "description": "Puedes elegir una pieza de equipo adicional y en la primera fase de estrategia ganas 1 PM extra."
          },
          {
            "name": "Lo tengo",
            "description": "Una vez por activación puede hacer una acción de misión por 1 PA menos."
          }
        ],
        "keywords": [
          "Recuperadores Hearthkyn",
          "Xenos",
          "Intendente"
        ]
      },
      {
        "id": "hearthkyn-warrior",
        "name": "Guerrero",
        "codename": "",
        "role": "Guerrero Kin",
        "apl": 2,
        "mov": 5,
        "save": 3,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hearthkyn-salvagers/op-15.jpg",
        "weapons": [
          {
            "id": "hearthkyn-warrior-w1",
            "name": "Bólter patrón Autoch",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Preciso 1"
            ]
          },
          {
            "id": "hearthkyn-warrior-w2",
            "name": "Bláster de iones",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "hearthkyn-warrior-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Botín asegurado",
            "description": "Si disputa un marcador de objetivo o de misión, cuando le disparan o combaten puedes restar 1 al daño de un éxito."
          }
        ],
        "keywords": [
          "Recuperadores Hearthkyn",
          "Xenos",
          "Guerrero Kin"
        ]
      }
    ]
  },
  "hernkyn-yaegirs": {
    "slug": "hernkyn-yaegirs",
    "teamSize": 10,
    "archetypesEs": "Infiltración / Buscar y destruir",
    "factionRules": [
      { "name": "Ingeniosos", "description": "En el paso de preparación de cada fase de estrategia a partir de la segunda, ganas puntos de Ingenio según cuántos Yaegirs no estén en alcance de control enemigo: 5 o más, 2 puntos; de 1 a 4, 1 punto. Se pierden al final del punto de inflexión. En cada activación de un Yaegir puedes gastar 1 (si no está en alcance de control enemigo): +1 LPA hasta el final de la activación, o al activarse recupera hasta D3+1 heridas." },
      { "name": "Exploradores Intrépidos", "description": "En el punto de inflexión 1, los Yaegirs totalmente en tu zona de despliegue pueden hacer un Reposicionar gratis terminando totalmente a 4\" o menos de ella." }
    ],
    "ploys": [
      { "id": "hernkyn-yaegirs-strat-1", "name": "Enfrentamiento Oculto", "kind": "strategy", "cpCost": 1, "description": "Si dispara estando a cubierto desde la perspectiva del objetivo, sus armas ganan Incesante. Si el arma ya tenía Incesante (Bombast, Artillero) gana además Equilibrado." },
      { "id": "hernkyn-yaegirs-strat-2", "name": "Maestría con la Hoja", "kind": "strategy", "cpCost": 1, "description": "Al combatir, o al replicar con orden Oculto, las armas cuerpo a cuerpo ganan +1 Atq (máx. 4) y Equilibrado; si ya tenían Equilibrado, ganan Incesante." },
      { "id": "hernkyn-yaegirs-strat-3", "name": "Supervivientes Duros", "kind": "strategy", "cpCost": 1, "description": "La primera vez por punto de inflexión que un dado de ataque daña a cada Yaegir, ese daño se reduce a la mitad (redondeando arriba, mínimo 2)." },
      { "id": "hernkyn-yaegirs-strat-4", "name": "En Posición", "kind": "strategy", "cpCost": 1, "description": "Un Yaegir con orden Oculto en cobertura no puede ser objetivo válido salvo desde 2\" o menos." },
      { "id": "hernkyn-yaegirs-fire-5", "name": "Robusto", "kind": "firefight", "cpCost": 1, "description": "Cuando disparan a un Yaegir, los críticos conservados por el atacante pasan a ser éxitos normales." },
      { "id": "hernkyn-yaegirs-fire-6", "name": "Lazos que Unen", "kind": "firefight", "cpCost": 1, "description": "Al activarse un Yaegir, otro Yaegir preparado, visible y a 3\" o menos, puede activarse justo después, antes que el rival. Ninguno puede ser el Bombástico si usó Negociación Wroughtlock en este punto de inflexión." },
      { "id": "hernkyn-yaegirs-fire-7", "name": "Ningún Kin Atrás", "kind": "firefight", "cpCost": 1, "description": "Al caer un Yaegir, coloca (quitando antes el anterior) el marcador de Kin Caído en su alcance de control; los Yaegirs a 3\" o menos del marcador convierten un fallo en éxito normal o un éxito normal en crítico al disparar, combatir o replicar." },
      { "id": "hernkyn-yaegirs-fire-8", "name": "Defensa Firme", "kind": "firefight", "cpCost": 1, "description": "Si un enemigo termina una Carga en alcance de control de un Yaegir, otro Yaegir visible y a 6\" o menos de este y fuera de alcance de control enemigo hace un Disparar gratis solo contra ese enemigo (sin granadas, Área ni Devastadora con distancia). No en una activación en la que hayas interrumpido con Guardia (ni al revés)." }
    ],
    "operatives": [
      {
        "id": "yaegir-theyn",
        "name": "Theyn",
        "codename": "",
        "role": "Líder pionero Hernkyn",
        "apl": 2,
        "mov": 5,
        "save": 4,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/hernkyn-yaegirs/op-01.jpg",
        "weapons": [
          {
            "id": "yaegir-theyn-w1",
            "name": "Revólver bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "yaegir-theyn-w2",
            "name": "Escopeta bólter (corto alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "yaegir-theyn-w3",
            "name": "Escopeta bólter (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "yaegir-theyn-w4",
            "name": "Cuchillo de plasma",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Aventurero Veterano", "description": "Desde la segunda fase de Estrategia ganas 1 punto de Ingenio extra si está en la zona de combate y fuera de alcance de control enemigo." },
          { "name": "Convicción Absoluta", "description": "La primera vez que iba a quedar incapacitado, se queda con 1 herida y no puede caer durante el resto de la acción; se descartan los dados de ataque restantes." }
        ],
        "keywords": [
          "Yaegirs Hernkyn",
          "Xenos",
          "Líder pionero Hernkyn"
        ]
      },
      {
        "id": "yaegir-bladekyn",
        "name": "Filokyn",
        "codename": "",
        "role": "Asesino de cuchillos dobles",
        "apl": 2,
        "mov": 5,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hernkyn-yaegirs/op-02.jpg",
        "weapons": [
          {
            "id": "yaegir-bladekyn-w1",
            "name": "Cuchillo de plasma arrojadizo",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 6\"",
              "Letal 5+",
              "Limitada 1",
              "Silenciosa"
            ]
          },
          {
            "id": "yaegir-bladekyn-w2",
            "name": "Cuchillos de plasma dobles",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Incesante",
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Acechador", "description": "Puede Cargar con orden Oculto." },
          { "name": "Dureza Irreprimible", "description": "Si cae durante un Combatir, antes de retirarse golpea una vez con un éxito sin resolver." }
        ],
        "keywords": [
          "Yaegirs Hernkyn",
          "Xenos",
          "Asesino de cuchillos dobles"
        ]
      },
      {
        "id": "yaegir-bombast",
        "name": "Bombast",
        "codename": "",
        "role": "Pistolero pesado de corta distancia",
        "apl": 2,
        "mov": 5,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hernkyn-yaegirs/op-03.jpg",
        "weapons": [
          {
            "id": "yaegir-bombast-w1",
            "name": "Revólveres de llave forjada",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 9\"",
              "Incesante",
              "Letal 5+"
            ]
          },
          {
            "id": "yaegir-bombast-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Negociación a Revólver", "description": "Gambito estratégico: hace un Disparar gratis (puede pasar a orden En guardia)." },
          { "name": "Asesino Descarado", "description": "Tras incapacitar a un enemigo con los revólveres, tira 1D6 por cada otro enemigo visible y a 2\" o menos del incapacitado; si supera su LPA, ese enemigo tiene -1 LPA hasta el final de su próxima activación." }
        ],
        "keywords": [
          "Yaegirs Hernkyn",
          "Xenos",
          "Pistolero pesado de corta distancia"
        ]
      },
      {
        "id": "yaegir-ironbraek",
        "name": "Rompehierros",
        "codename": "",
        "role": "Zapador y colocador de minas",
        "apl": 2,
        "mov": 5,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hernkyn-yaegirs/op-04.jpg",
        "weapons": [
          {
            "id": "yaegir-ironbraek-w1",
            "name": "Revólver bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "yaegir-ironbraek-w2",
            "name": "Pala atrincheradora",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Campo de Minas", "description": "Tienes 5 marcadores boca abajo (3 minas HY-Pex y 2 señuelos) con límites de colocación. Al prepararse, si no está en alcance de control enemigo, puede volver a poner boca abajo un marcador girado en su alcance de control." },
          { "name": "Minas HY-Pex", "description": "Si un enemigo entra en el alcance de control de un marcador (sin Yaegirs en él), se gira. Si es mina: 3 de daño y luego 1D6; si sale por debajo de su Salv, suma ese resultado como daño extra. Si sobrevive, su acción termina." }
        ],
        "keywords": [
          "Yaegirs Hernkyn",
          "Xenos",
          "Zapador y colocador de minas"
        ]
      },
      {
        "id": "yaegir-gunner",
        "name": "Artillero Yaegir",
        "codename": "",
        "role": "Especialista en lanzador pesado",
        "apl": 2,
        "mov": 5,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hernkyn-yaegirs/op-05.jpg",
        "weapons": [
          {
            "id": "yaegir-gunner-w1",
            "name": "Lanzador APM (perforablindaje)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Reposición)",
              "Penetración 1",
              "Bípode*"
            ]
          },
          {
            "id": "yaegir-gunner-w2",
            "name": "Lanzador APM (irrupción)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Área 2\"",
              "Pesada (solo Reposición)",
              "Bípode*"
            ]
          },
          {
            "id": "yaegir-gunner-w3",
            "name": "Lanzador APM (alto explosivo)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Área 3\"",
              "Pesada (solo Reposición)",
              "Bípode*"
            ]
          },
          {
            "id": "yaegir-gunner-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Bípode", "description": "Regla de arma: gana Incesante si el operativo no se ha movido en esta activación o si es una contraacción." }
        ],
        "keywords": [
          "Yaegirs Hernkyn",
          "Xenos",
          "Especialista en lanzador pesado"
        ]
      },
      {
        "id": "yaegir-riflekyn",
        "name": "Riflekyn",
        "codename": "",
        "role": "Tirador de largo alcance Kin",
        "apl": 2,
        "mov": 5,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hernkyn-yaegirs/op-06.jpg",
        "weapons": [
          {
            "id": "yaegir-riflekyn-w1",
            "name": "Rifle de bobina magna (oculto)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada",
              "Penetración 1",
              "Silenciosa",
              "Posición oculta*"
            ]
          },
          {
            "id": "yaegir-riflekyn-w2",
            "name": "Rifle de bobina magna (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Pesada (solo Reposición)",
              "Penetración 1"
            ]
          },
          {
            "id": "yaegir-riflekyn-w3",
            "name": "Rifle de bobina magna (estático)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada",
              "Penetración 1"
            ]
          },
          {
            "id": "yaegir-riflekyn-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Posición Oculta", "description": "El perfil oculto solo en su primer Disparar de la batalla." },
          { "name": "Capa Weavewërke", "description": "Ignora Saturación; conserva una salvación por cobertura adicional o una como crítico." }
        ],
        "keywords": [
          "Yaegirs Hernkyn",
          "Xenos",
          "Tirador de largo alcance Kin"
        ]
      },
      {
        "id": "yaegir-tracker",
        "name": "Rastreador",
        "codename": "",
        "role": "Batidor con ballesta silenciosa",
        "apl": 2,
        "mov": 5,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hernkyn-yaegirs/op-07.jpg",
        "weapons": [
          {
            "id": "yaegir-tracker-w1",
            "name": "Ballesta de mano SiNR",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Silenciosa"
            ]
          },
          {
            "id": "yaegir-tracker-w2",
            "name": "Hacha arrojadiza",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 6\"",
              "Limitada 1",
              "Desgarradora",
              "Silenciosa"
            ]
          },
          {
            "id": "yaegir-tracker-w3",
            "name": "Hacha de mano",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Visor Panespectral", "description": "Al disparar a un operativo a 6\" o menos, sus armas ganan Buscar ligera y el objetivo no puede estar oscurecido." },
          { "name": "Rastreador", "description": "Al disparar o combatir contra un enemigo ya activado a 6\" o menos, sus armas ganan Castigador." }
        ],
        "keywords": [
          "Yaegirs Hernkyn",
          "Xenos",
          "Batidor con ballesta silenciosa"
        ]
      },
      {
        "id": "yaegir-warrior",
        "name": "Guerrero",
        "codename": "",
        "role": "Explorador versátil Hernkyn",
        "apl": 2,
        "mov": 5,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/hernkyn-yaegirs/op-08.jpg",
        "weapons": [
          {
            "id": "yaegir-warrior-w1",
            "name": "Revólver bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "yaegir-warrior-w2",
            "name": "Escopeta bólter (corto alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "yaegir-warrior-w3",
            "name": "Escopeta bólter (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "yaegir-warrior-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "yaegir-warrior-w5",
            "name": "Cuchillo de plasma",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Intrépido", "description": "Si gastas un punto de Ingenio en él, el +1 LPA dura hasta el inicio de su siguiente activación y la recuperación pasa a 4 heridas." }
        ],
        "keywords": [
          "Yaegirs Hernkyn",
          "Xenos",
          "Explorador versátil Hernkyn"
        ]
      }
    ]
  },
  "hierotek-circle": {
    "slug": "hierotek-circle",
    "teamSize": 8,
    "archetypesEs": "Reconocimiento / Seguridad",
    "factionRules": [
      {
        "name": "Protocolos de reanimación",
        "description": "La primera vez que cada agente tuyo queda incapacitado, coloca un marcador de Reanimación en su zona de control y retíralo (pierde fichas y efectos). En Preparación de cada fase de Estrategia elige un marcador y tira 1D6: con 1-2 se queda y pruebas con otro; con 3+ el agente se reanima (un solo éxito por punto de inflexión y un intento por marcador). Se coloca a 3\" o menos del marcador y fuera del control enemigo (si no se puede, cuenta como 1-2), con 1 herida, la orden que elijas y preparado. Para la operación de eliminación el rival pierde ese avance; lo demás ya puntuado no cambia."
      },
      {
        "name": "Magnificar",
        "description": "Algunas armas de Aprendetek y Criptek tienen Magnificar: al disparar, si ves al blanco y ves a otro Aprendetek o Criptek tuyo En guardia y fuera del control enemigo, puedes tratar a ese como agente activo para blanco válido, cobertura y oscurecido; el arma tiene Incesante en esa acción."
      },
      {
        "name": "Metal viviente",
        "description": "En Preparación de cada fase de Estrategia, antes de las demás reglas de facción, cada agente tuyo recupera hasta 1D3+1 heridas (tirando por separado)."
      }
    ],
    "ploys": [
      {
        "id": "hierotek-circle-strat-1",
        "name": "Acometida implacable",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Al disparar a un agente a 8\" o menos, las armas a distancia tienen Equilibrado. Con Magnificar, la distancia se mide desde quien dispara."
      },
      {
        "id": "hierotek-circle-strat-2",
        "name": "Androides imperecederos",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo, si no puedes retener salvaciones de cobertura, puedes retener un dado de defensa como éxito normal sin tirarlo."
      },
      {
        "id": "hierotek-circle-strat-5",
        "name": "Eliminación metódica",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Las armas cuerpo a cuerpo de tus agentes tienen Preciso 1; al combatir sin haberse movido más que su Movimiento en la activación, o al contraatacar, tienen Preciso 2."
      },
      {
        "id": "hierotek-circle-strat-6",
        "name": "Mando de subalternos",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Elige una: apoyo del Criptek (cada otro agente tuyo visible y a 6\" o menos de un Criptek hace un Correr gratis, con la orden que elijas) o del Aprendetek (igual, visible y a 3\" o menos, excepto Cripteks)."
      },
      {
        "id": "hierotek-circle-fire-3",
        "name": "Control cortical",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un Aprendetek o Criptek tuyo hace una acción única de APOYO, ignora la distancia para elegir al otro agente (basta con verlo)."
      },
      {
        "id": "hierotek-circle-fire-4",
        "name": "Función reanimada",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al determinar el control de un marcador, elige un marcador de Reanimación: hasta el siguiente punto de inflexión cuenta como un agente tuyo de LPA 1 (sin efecto en la operación táctica Mártires)."
      },
      {
        "id": "hierotek-circle-fire-7",
        "name": "Relámpago viviente",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un Inmortal tuyo dispara la carabina tesla: en esa acción el arma pierde el 2\" de Devastadora y tiene Área 2\"."
      },
      {
        "id": "hierotek-circle-fire-8",
        "name": "Emboscada dimensional",
        "kind": "firefight",
        "cpCost": 1,
        "description": "En la activación de un Matademonios tuyo Oculto: puede hacer Guardia en cualquier zona y estando Oculto, pero al hacer el Disparar o Combatir gratis de la interrupción debe pasar a En guardia."
      }
    ],
    "operatives": [
      {
        "id": "hierotek-chronomancer",
        "name": "Cronomante",
        "codename": "",
        "role": "Líder Criptek",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 40,
        "portraitUrl": "/operatives/hierotek-circle/op-01.jpg",
        "weapons": [
          {
            "id": "hierotek-chronomancer-w1",
            "name": "Báculo eón (a distancia)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Área 2\"",
              "Letal 5+",
              "Aturdidor",
              "Magnificar*"
            ]
          },
          {
            "id": "hierotek-chronomancer-w2",
            "name": "Lanza entrópica (a distancia)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Penetración 1",
              "Magnificar*"
            ]
          },
          {
            "id": "hierotek-chronomancer-w3",
            "name": "Báculo eón (cuerpo a cuerpo)",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+",
              "Choque"
            ]
          },
          {
            "id": "hierotek-chronomancer-w4",
            "name": "Lanza entrópica (cuerpo a cuerpo)",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 6,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Mando intersticial", "description": "Apoyo. Un Hierotek (no Apprentek ni Cryptek) visible a 6\" o menos, o visible a 6\" o menos de un Despotek amigo que este agente vea, hace gratis de inmediato una acción de 1 PA: no puede moverse más de 2\", ni repetir una acción de este punto de inflexión, ni volver a hacer esa en él. No en alcance de control enemigo ni al contraactuar." },
          { "name": "Astilla temporal", "description": "Elige otro Hierotek amigo ya activado visible a 5\" o menos: se retira y se coloca visible a 5\" o menos en horizontal. No en alcance de control enemigo, en el primer punto de inflexión ni si un amigo ya la usó en este." },
          { "name": "Nanomina contratemporal", "description": "Coloca tu marcador visible a 8\" o menos, o en terreno elevado visible: los enemigos a 4\" o menos restan 2\" a su Movimiento. Se retira cuando este agente se active, caiga o un amigo repita la acción. No en alcance de control enemigo." },
          { "name": "Cronómetron", "description": "Apoyo. Elige un amigo visible a 6\" o menos: hasta tu próxima activación con este agente, al dispararle las armas restan 1 a Ataques. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Círculo Hierotek",
          "Xenos",
          "Líder Criptek"
        ]
      },
      {
        "id": "hierotek-psychomancer",
        "name": "Psicomante",
        "codename": "",
        "role": "Líder Criptek",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 40,
        "portraitUrl": "/operatives/hierotek-circle/op-02.jpg",
        "weapons": [
          {
            "id": "hierotek-psychomancer-w1",
            "name": "Lanza abisal (a distancia)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": [
              "Área 2\"",
              "2\" Devastadora 1",
              "Penetración 2",
              "Magnificar*"
            ]
          },
          {
            "id": "hierotek-psychomancer-w2",
            "name": "Lanza abisal (cuerpo a cuerpo)",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Devastadora 1"
            ]
          }
        ],
        "rules": [
          { "name": "Mando intersticial", "description": "Apoyo. Un Hierotek (no Apprentek ni Cryptek) visible a 6\" o menos, o visible a 6\" o menos de un Despotek amigo que este agente vea, hace gratis de inmediato una acción de 1 PA: no puede moverse más de 2\", ni repetir una acción de este punto de inflexión, ni volver a hacer esa en él. No en alcance de control enemigo ni al contraactuar." },
          { "name": "Heraldo de la desesperación", "description": "Coloca tu marcador visible o en terreno elevado visible: los enemigos a 2\" o menos gastan 1 PA más para Recoger marcador y misiones y, al determinar el control, su LPA total cuenta como 1 menos. Se retira cuando este agente se active, caiga o un amigo repita la acción. No en alcance de control enemigo." },
          { "name": "Velo de pesadilla", "description": "Hasta su próxima activación, los enemigos a 4\" o menos no pueden repetir sus dados de ataque ni retener como crítico resultados menores de 6 al disparar, combatir o contraatacar. No en alcance de control enemigo." },
          { "name": "Visión de la locura", "description": "Elige un enemigo visible: gana una ficha de Locura. Cuando el oponente vaya a activarlo, puedes tirar 1D6: si es igual o mayor que su LPA, no puede activarlo en esa activación. Si se activa, o no hay otro enemigo elegible, se retira la ficha. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Círculo Hierotek",
          "Xenos",
          "Líder Criptek"
        ]
      },
      {
        "id": "hierotek-technomancer",
        "name": "Tecnomante",
        "codename": "",
        "role": "Líder Criptek",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 50,
        "portraitUrl": "/operatives/hierotek-circle/op-03.jpg",
        "weapons": [
          {
            "id": "hierotek-technomancer-w1",
            "name": "Báculo de luz (a distancia)",
            "kind": "ranged",
            "atk": 6,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora",
              "Magnificar*"
            ]
          },
          {
            "id": "hierotek-technomancer-w2",
            "name": "Báculo de luz (cuerpo a cuerpo)",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Mando intersticial", "description": "Apoyo. Un Hierotek (no Apprentek ni Cryptek) visible a 6\" o menos, o visible a 6\" o menos de un Despotek amigo que este agente vea, hace gratis de inmediato una acción de 1 PA: no puede moverse más de 2\", ni repetir una acción de este punto de inflexión, ni volver a hacer esa en él. No en alcance de control enemigo ni al contraactuar." },
          { "name": "Reparación canóptica", "description": "Apoyo. Un amigo visible a 6\" o menos recupera hasta 1D3+3 heridas. Una vez por punto de inflexión entre tus agentes. No en alcance de control enemigo." },
          { "name": "Aumentar arma", "description": "Apoyo. Un amigo visible a 6\" o menos: elige dos de Letal 5+, Desgarradora, Saturación y Severo para un arma de su ficha (en báculo de luz o conducto arcano, solo el perfil a distancia o el de combate). No en alcance de control enemigo." },
          { "name": "Reforzar metal", "description": "Apoyo. Un amigo visible a 6\" o menos: cuando un dado le inflija 3 o más de daño, sufre 1 menos. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Círculo Hierotek",
          "Xenos",
          "Líder Criptek"
        ]
      },
      {
        "id": "hierotek-immortal-despotek",
        "name": "Inmortal Despotek",
        "codename": "",
        "role": "Suboficial Inmortal",
        "apl": 2,
        "mov": 5,
        "save": 3,
        "wounds": 11,
        "baseMm": 32,
        "portraitUrl": "/operatives/hierotek-circle/op-04.jpg",
        "weapons": [
          {
            "id": "hierotek-immortal-despotek-w1",
            "name": "Desintegrador gauss",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "hierotek-immortal-despotek-w2",
            "name": "Carabina tesla",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "2\" Devastadora 1"
            ]
          },
          {
            "id": "hierotek-immortal-despotek-w3",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Firmeza", "description": "Al determinar el control de un marcador puedes tratar su LPA como 3, ignorando cualquier cambio a su LPA." },
          { "name": "Mando intersticial", "description": "Apoyo. Un Hierotek (no Apprentek ni Cryptek) visible a 6\" o menos hace gratis de inmediato una acción de 1 PA (salvo Acelerar): no puede moverse más de 2\", ni repetir una acción de este punto de inflexión, ni volver a hacer esa en él. No en alcance de control enemigo ni al contraactuar." }
        ],
        "keywords": [
          "Círculo Hierotek",
          "Xenos",
          "Suboficial Inmortal"
        ]
      },
      {
        "id": "hierotek-immortal-guardian",
        "name": "Inmortal Guardián",
        "codename": "",
        "role": "Tropa de Línea",
        "apl": 2,
        "mov": 5,
        "save": 3,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/hierotek-circle/op-05.jpg",
        "weapons": [
          {
            "id": "hierotek-immortal-guardian-w1",
            "name": "Desintegrador gauss",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "hierotek-immortal-guardian-w2",
            "name": "Carabina tesla",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "2\" Devastadora 1"
            ]
          },
          {
            "id": "hierotek-immortal-guardian-w3",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Firmeza", "description": "Al determinar el control de un marcador puedes tratar su LPA como 3, ignorando cualquier cambio a su LPA." }
        ],
        "keywords": [
          "Círculo Hierotek",
          "Xenos",
          "Tropa de Línea"
        ]
      },
      {
        "id": "hierotek-plasmacyte-accelerator",
        "name": "Plasmacito acelerador",
        "codename": "",
        "role": "Constructo acelerador",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 5,
        "baseMm": 25,
        "portraitUrl": "/operatives/hierotek-circle/op-08.jpg",
        "weapons": [
          {
            "id": "hierotek-plasmacyte-accelerator-w1",
            "name": "Chispa",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 4\"",
              "Penetración 1"
            ]
          },
          {
            "id": "hierotek-plasmacyte-accelerator-w2",
            "name": "Garras",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Escurridizo",
            "description": "Oculto y en cobertura no puede ser elegido como blanco salvo a 2\" o menos, por encima de cualquier otra regla. Retirarse le cuesta 1 PA menos. No usa armas ajenas a su ficha ni acciones únicas salvo Acelerar."
          },
          {
            "name": "Acelerar",
            "description": "1 PA: un Marcamuerte o Inmortal tuyo visible a 6\" o menos suma 1 a su LPA hasta el final de su próxima activación. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Círculo Hierotek",
          "Xenos",
          "Constructo acelerador"
        ]
      },
      {
        "id": "hierotek-plasmacyte-reanimator",
        "name": "Plasmacito reanimador",
        "codename": "",
        "role": "Constructo médico",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 5,
        "baseMm": 25,
        "portraitUrl": "/operatives/hierotek-circle/op-09.jpg",
        "weapons": [
          {
            "id": "hierotek-plasmacyte-reanimator-w1",
            "name": "Haz atomizador",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\"",
              "Letal 5+"
            ]
          },
          {
            "id": "hierotek-plasmacyte-reanimator-w2",
            "name": "Garras",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Escurridizo",
            "description": "Oculto y en cobertura no puede ser elegido como blanco salvo a 2\" o menos, por encima de cualquier otra regla. Retirarse le cuesta 1 PA menos. No usa armas ajenas a su ficha ni acciones únicas salvo Reanimar."
          },
          {
            "name": "Reanimar",
            "description": "1 o 2 PA: elige uno de tus marcadores de Reanimación visible a 6\" o menos; con 1D6 de 3+ ese agente se reanima, y con 1 PA extra se reanima sin tirar. Queda agotado si ya lo estaba en este punto de inflexión. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Círculo Hierotek",
          "Xenos",
          "Constructo médico"
        ]
      },
      {
        "id": "hierotek-apprentek",
        "name": "Aprendiz tecnomántico (Apprentek)",
        "codename": "",
        "role": "Aprendiz de Criptek",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 11,
        "baseMm": 32,
        "portraitUrl": "/operatives/hierotek-circle/op-10.jpg",
        "weapons": [
          {
            "id": "hierotek-apprentek-w1",
            "name": "Conducto arcano (a distancia)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1",
              "Magnificar*"
            ]
          },
          {
            "id": "hierotek-apprentek-w2",
            "name": "Conducto arcano (cuerpo a cuerpo)",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Asistencia del aprendiz",
            "description": "Tiene las mismas acciones únicas que el Criptek elegido para la batalla, pero solo puede hacer una acción única de Criptek por punto de inflexión."
          }
        ],
        "keywords": [
          "Círculo Hierotek",
          "Xenos",
          "Aprendiz de Criptek"
        ]
      },
      {
        "id": "hierotek-deathmark",
        "name": "Marcamuerte",
        "codename": "",
        "role": "Francotirador dimensional",
        "apl": 2,
        "mov": 5,
        "save": 3,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/hierotek-circle/op-11.jpg",
        "weapons": [
          {
            "id": "hierotek-deathmark-w1",
            "name": "Desintegrador sináptico",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 2",
              "Pesada (solo Carrera)",
              "Penetración 1",
              "Severo"
            ]
          },
          {
            "id": "hierotek-deathmark-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Marcado para morir",
            "description": "Al terminar de Disparar, el blanco principal gana una ficha tuya si no tenía y no quedó incapacitado. Cuando un Marcamuerte tuyo dispara a un enemigo con la ficha, sus armas a distancia tienen Buscar."
          },
          {
            "name": "Visión multidimensional",
            "description": "1 PA: hasta su próxima activación, cuando dispara, los enemigos no pueden quedar oscurecidos. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Círculo Hierotek",
          "Xenos",
          "Francotirador dimensional"
        ]
      }
    ]
  },
  "hunter-clade": {
    "slug": "hunter-clade",
    "teamSize": 10,
    "archetypesEs": "Reconocimiento / Buscar y Destruir",
    "factionRules": [
      {
        "name": "Imperativos doctrinales",
        "description": "Al terminar de elegir agentes eliges un Imperativo como Modo primario para la batalla (no lo activa). Gambito de estrategia: elige un Imperativo hasta el paso de Preparación de la siguiente fase de Estrategia; aplican a la vez su optimización y su penalización. Una vez por batalla, al elegir tu Modo primario, puedes ignorar su penalización. Protector: tus armas a distancia tienen Incesante; las cuerpo a cuerpo empeoran 1 su Impacto (no se suma a estar herido). Conquistador: tus armas cuerpo a cuerpo tienen Incesante; las de distancia empeoran 1 su Impacto (no se suma a estar herido). Baluarte: el daño Normal de 3 o más contra tus agentes es 1 menor; restan 1\" a su Movimiento. Agresor: suman 1\" a su Movimiento; empeoran 1 su Salvación. Neutral: sin efectos."
      }
    ],
    "ploys": [
      {
        "id": "hunter-clade-strat-1",
        "name": "Irradiación debilitante",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un enemigo afectado por Saturación de radiación (regla de tus Vanguard) dispara, combate o replica contra un agente Vanguard tuyo, resta 1 al daño Normal de sus armas (mínimo 3)."
      },
      {
        "id": "hunter-clade-strat-2",
        "name": "Interferencia neurostática",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un enemigo a 6\" o menos de un Infiltrador tuyo dispara, combate o replica, el rival no puede repetir sus dados de ataque."
      },
      {
        "id": "hunter-clade-strat-5",
        "name": "Protocolo de exploración",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cada agente Ranger tuyo con orden Oculto y a más de 6\" de los enemigos puede Correr gratis, en el orden que quieras. No se puede en el primer punto de inflexión."
      },
      {
        "id": "hunter-clade-strat-6",
        "name": "Agentes aceleradores",
        "kind": "strategy",
        "cpCost": 1,
        "description": "En su activación, cada Ruststalker tuyo puede hacer dos Combatir, uno de ellos gratis."
      },
      {
        "id": "hunter-clade-fire-3",
        "name": "Edicto de control",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando te toca activar: elige un Líder tuyo y otro agente tuyo preparado, visible y a 3\" o menos; activa uno y, cuando termine, puedes activar al otro antes de que active el rival. Como mucho un Sicarian."
      },
      {
        "id": "hunter-clade-fire-4",
        "name": "Sobrecarga de código basura",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al activar un Infiltrador tuyo, o cuando él o un enemigo a 3\" o menos fuese a recoger un marcador o hacer una acción de misión (salvo Brecha y Manipular escotilla). Hasta su próxima activación, al determinar el control de marcadores el LPA total enemigo cuenta 1 menos si al menos uno de esos enemigos está a 3\" o menos de él (no es un cambio de LPA, se acumula, y puede cambiar el control antes de la acción)."
      },
      {
        "id": "hunter-clade-fire-7",
        "name": "Anulación de mando",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al activar un agente tuyo, elige un Imperativo para él en lugar del actual, hasta el paso de Preparación de la siguiente fase de Estrategia."
      },
      {
        "id": "hunter-clade-fire-8",
        "name": "Imperativo del Omnissiah",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Durante la activación de un agente tuyo, o cuando le disparan (al final de tirar los dados de ataque; puede ser antes o después de retener o repetir). Hasta el paso de Preparación de la siguiente fase de Estrategia gana según su Imperativo. Protector: armas a distancia Severo. Conquistador: al combatir, tras resolver tu primer dado puedes resolver otro antes que el rival. Baluarte: mejora 1 su Salvación (de inmediato, también durante un disparo) y cuando le disparan puedes tirar un dado de defensa más. Agresor: ignora las primeras 2\" verticales de una trepada. Neutral: nada."
      }
    ],
    "operatives": [
      {
        "id": "hunter-ruststalker-princeps",
        "name": "Princeps Acechante",
        "codename": "",
        "role": "Líder Sicarian",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 11,
        "baseMm": 40,
        "portraitUrl": "/operatives/hunter-clade/op-01.jpg",
        "weapons": [
          {
            "id": "hunter-ruststalker-princeps-w1",
            "name": "Garra acorde y hojas transónicas",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Equilibrado",
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Cántico de destrucción", "description": "Cuando un Ruststalker amigo a 3\" o menos combate, su primer golpe crítico de esa secuencia inflige 1 de daño extra." },
          { "name": "Acechador del yermo", "description": "Al dispararle, si puedes retener salvaciones de cobertura, retienes una más o una como éxito crítico. No se acumula con la cobertura mejorada por terreno elevado." },
          { "name": "Protocolo de control", "description": "Puedes usar el ardid Anulación de mando (Command Override) por 0 PM si el Clado Cazador indicado le es visible." }
        ],
        "keywords": [
          "Clado Cazador",
          "Imperium",
          "Líder Sicarian"
        ]
      },
      {
        "id": "hunter-infiltrator-princeps",
        "name": "Princeps Infiltrador",
        "codename": "",
        "role": "Líder Infiltrador",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 11,
        "baseMm": 40,
        "portraitUrl": "/operatives/hunter-clade/op-02.jpg",
        "weapons": [
          {
            "id": "hunter-infiltrator-princeps-w1",
            "name": "Bláster de dardos",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": [
              "Alcance 8\"",
              "Saturación",
              "Silenciosa"
            ]
          },
          {
            "id": "hunter-infiltrator-princeps-w2",
            "name": "Carabina tronadora",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante"
            ]
          },
          {
            "id": "hunter-infiltrator-princeps-w3",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "hunter-infiltrator-princeps-w4",
            "name": "Aguijón táser",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Cántico del salmo velado", "description": "Un Infiltrador amigo a 3\" o menos, con orden Oculto y en cobertura, no puede ser blanco válido (salvo a 2\" o menos), por encima de Buscar o del terreno elevado." },
          { "name": "Protocolo de control", "description": "Puedes usar el ardid Anulación de mando (Command Override) por 0 PM si el Clado Cazador indicado le es visible." }
        ],
        "keywords": [
          "Clado Cazador",
          "Imperium",
          "Líder Infiltrador"
        ]
      },
      {
        "id": "hunter-ranger-alpha",
        "name": "Alfa Explorador",
        "codename": "",
        "role": "Líder Skitarii",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/hunter-clade/op-03.jpg",
        "weapons": [
          {
            "id": "hunter-ranger-alpha-w1",
            "name": "Pistola de arco",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1",
              "Aturdidor"
            ]
          },
          {
            "id": "hunter-ranger-alpha-w2",
            "name": "Rifle galvánico",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Pesada (solo Reposición)",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "hunter-ranger-alpha-w3",
            "name": "Pistola de radio artesanal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Equilibrado",
              "Desgarradora"
            ]
          },
          {
            "id": "hunter-ranger-alpha-w4",
            "name": "Pistola explosiva de fósforo",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Área 1\"",
              "Severo"
            ]
          },
          {
            "id": "hunter-ranger-alpha-w5",
            "name": "Maza de arco",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Choque"
            ]
          },
          {
            "id": "hunter-ranger-alpha-w6",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "hunter-ranger-alpha-w7",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "hunter-ranger-alpha-w8",
            "name": "Aguijón táser",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Cántico de eliminación", "description": "Las armas a distancia de un Ranger amigo a 3\" o menos ganan Castigador." },
          { "name": "Protocolo de puntería", "description": "Si no se ha movido en la activación, o es una contraacción, las armas a distancia de su ficha tienen Letal 5+. Puede moverse después de disparar." },
          { "name": "Protocolo de control", "description": "Puedes usar el ardid Anulación de mando (Command Override) por 0 PM si el Clado Cazador indicado le es visible." }
        ],
        "keywords": [
          "Clado Cazador",
          "Imperium",
          "Líder Skitarii"
        ]
      },
      {
        "id": "hunter-infiltrator-warrior",
        "name": "Guerrero Infiltrador",
        "codename": "",
        "role": "Asesino Cibernético",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 10,
        "baseMm": 40,
        "portraitUrl": "/operatives/hunter-clade/op-04.jpg",
        "weapons": [
          {
            "id": "hunter-infiltrator-warrior-w1",
            "name": "Bláster de dardos",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": [
              "Alcance 8\"",
              "Saturación",
              "Silenciosa"
            ]
          },
          {
            "id": "hunter-infiltrator-warrior-w2",
            "name": "Carabina tronadora",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante"
            ]
          },
          {
            "id": "hunter-infiltrator-warrior-w3",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "hunter-infiltrator-warrior-w4",
            "name": "Aguijón táser",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+",
              "Choque"
            ]
          }
        ],
        "rules": [],
        "keywords": [
          "Clado Cazador",
          "Imperium",
          "Asesino Cibernético"
        ]
      },
      {
        "id": "hunter-ruststalker-warrior",
        "name": "Guerrero Acechante",
        "codename": "",
        "role": "Cazador Cuerpo a Cuerpo",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 10,
        "baseMm": 40,
        "portraitUrl": "/operatives/hunter-clade/op-05.jpg",
        "weapons": [
          {
            "id": "hunter-ruststalker-warrior-w1",
            "name": "Garra acorde y navaja transónica",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Equilibrado"
            ]
          },
          {
            "id": "hunter-ruststalker-warrior-w2",
            "name": "Hojas transónicas",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Acechador del yermo", "description": "Al dispararle, si puedes retener salvaciones de cobertura, retienes una más o una como éxito crítico. No se acumula con la cobertura mejorada por terreno elevado." }
        ],
        "keywords": [
          "Clado Cazador",
          "Imperium",
          "Cazador Cuerpo a Cuerpo"
        ]
      },
      {
        "id": "hunter-ranger-diktat",
        "name": "Explorador Diktat",
        "codename": "",
        "role": "Especialista en Comunicaciones",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/hunter-clade/op-06.jpg",
        "weapons": [
          {
            "id": "hunter-ranger-diktat-w1",
            "name": "Rifle galvánico",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Pesada (solo Reposición)",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "hunter-ranger-diktat-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Protocolo de puntería", "description": "Si no se ha movido en la activación, o es una contraacción, las armas a distancia de su ficha tienen Letal 5+. Puede moverse después de disparar." },
          { "name": "Señal", "description": "Apoyo. Otro Clado Cazador visible a 6\" o menos suma 1 a su LPA hasta el final de su próxima activación. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Clado Cazador",
          "Imperium",
          "Especialista en Comunicaciones"
        ]
      },
      {
        "id": "hunter-ranger-gunner",
        "name": "Artillero Explorador",
        "codename": "",
        "role": "Artillero Pesado",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 25,
        "baseNote": "60 × 35 mm, ovalada, con arcabuz transuránico",
        "baseByWeapon": { "weapons": [4, 5], "baseOval": [60, 35] },
        "portraitUrl": "/operatives/hunter-clade/op-07.jpg",
        "weapons": [
          {
            "id": "hunter-ranger-gunner-w1",
            "name": "Rifle de arco",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1",
              "Aturdidor"
            ]
          },
          {
            "id": "hunter-ranger-gunner-w2",
            "name": "Caliver de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "hunter-ranger-gunner-w3",
            "name": "Caliver de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "hunter-ranger-gunner-w4",
            "name": "Arcabuz transuránico (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 2",
              "Pesada (solo Carrera)",
              "Penetración 1"
            ]
          },
          {
            "id": "hunter-ranger-gunner-w5",
            "name": "Arcabuz transuránico (estático)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada",
              "Penetración 1",
              "Severo"
            ]
          },
          {
            "id": "hunter-ranger-gunner-w6",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Protocolo de puntería", "description": "Si no se ha movido en la activación, o es una contraacción, las armas a distancia de su ficha tienen Letal 5+. Puede moverse después de disparar." }
        ],
        "keywords": [
          "Clado Cazador",
          "Imperium",
          "Artillero Pesado"
        ]
      },
      {
        "id": "hunter-vanguard-surveyor",
        "name": "Topógrafo Vanguardia",
        "codename": "",
        "role": "Explorador de Campo",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/hunter-clade/op-08.jpg",
        "weapons": [
          {
            "id": "hunter-vanguard-surveyor-w1",
            "name": "Carabina de radio",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora"
            ]
          },
          {
            "id": "hunter-vanguard-surveyor-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Saturación radiactiva", "description": "Los enemigos a 2\" o menos de tus Vanguard empeoran en 1 el Impacto de sus armas. No se acumula con estar herido." },
          { "name": "Marcar", "description": "Apoyo. Elige un enemigo visible: hasta el final del punto de inflexión, los Clado Cazador a 3\" o menos de este agente ganan Buscar ligera al dispararle y él no puede estar oscurecido. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Clado Cazador",
          "Imperium",
          "Explorador de Campo"
        ]
      },
      {
        "id": "hunter-vanguard-alpha",
        "name": "Alfa Vanguardia",
        "codename": "",
        "role": "Líder Skitarii",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/hunter-clade/op-15.jpg",
        "weapons": [
          {
            "id": "hunter-vanguard-alpha-w1",
            "name": "Pistola de arco",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1",
              "Aturdidor"
            ]
          },
          {
            "id": "hunter-vanguard-alpha-w2",
            "name": "Pistola de radio artesanal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Equilibrado",
              "Desgarradora"
            ]
          },
          {
            "id": "hunter-vanguard-alpha-w3",
            "name": "Pistola explosiva de fósforo",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Área 1\"",
              "Severo"
            ]
          },
          {
            "id": "hunter-vanguard-alpha-w4",
            "name": "Carabina de radio",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora"
            ]
          },
          {
            "id": "hunter-vanguard-alpha-w5",
            "name": "Maza de arco",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Choque"
            ]
          },
          {
            "id": "hunter-vanguard-alpha-w6",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "hunter-vanguard-alpha-w7",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "hunter-vanguard-alpha-w8",
            "name": "Aguijón táser",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+",
              "Choque"
            ]
          }
        ],
        "rules": [
          {
            "name": "Cántico del fulgor",
            "description": "Un enemigo a 3\" o menos afectado por Saturación radiactiva resta además 1 al Atq de sus armas."
          },
          {
            "name": "Saturación radiactiva",
            "description": "Los enemigos a 2\" o menos de tus Vanguard empeoran en 1 el Impacto de sus armas. No se acumula con estar herido."
          },
          {
            "name": "Protocolo de control",
            "description": "Puedes usar Anulación de mando por 0 PM si el agente elegido es visible para este agente."
          }
        ],
        "keywords": [
          "Clado Cazador",
          "Imperium",
          "Líder Skitarii"
        ]
      },
      {
        "id": "hunter-ranger-surveyor",
        "name": "Topógrafo Explorador",
        "codename": "",
        "role": "Explorador de Campo",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/hunter-clade/op-16.jpg",
        "weapons": [
          {
            "id": "hunter-ranger-surveyor-w1",
            "name": "Rifle galvánico",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Pesada (solo Reposición)",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "hunter-ranger-surveyor-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Protocolo de puntería",
            "description": "Si no se ha movido en la activación, o es una contraacción, las armas a distancia de su ficha tienen Letal 5+. Puede moverse después de disparar."
          },
          {
            "name": "Marcar",
            "description": "Apoyo. Elige un enemigo visible: hasta el final del punto de inflexión, los Clado Cazador a 3\" o menos de este agente ganan Buscar ligera al dispararle y él no puede estar oscurecido. No en alcance de control enemigo."
          }
        ],
        "keywords": [
          "Clado Cazador",
          "Imperium",
          "Explorador de Campo"
        ]
      },
      {
        "id": "hunter-ranger-warrior",
        "name": "Guerrero Explorador",
        "codename": "",
        "role": "Infantería Skitarii",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/hunter-clade/op-17.jpg",
        "weapons": [
          {
            "id": "hunter-ranger-warrior-w1",
            "name": "Rifle galvánico",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Pesada (solo Reposición)",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "hunter-ranger-warrior-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Protocolo de puntería",
            "description": "Si no se ha movido en la activación, o es una contraacción, las armas a distancia de su ficha tienen Letal 5+. Puede moverse después de disparar."
          }
        ],
        "keywords": [
          "Clado Cazador",
          "Imperium",
          "Infantería Skitarii"
        ]
      },
      {
        "id": "hunter-vanguard-diktat",
        "name": "Diktat Vanguardia",
        "codename": "",
        "role": "Especialista en Comunicaciones",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/hunter-clade/op-18.jpg",
        "weapons": [
          {
            "id": "hunter-vanguard-diktat-w1",
            "name": "Carabina de radio",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora"
            ]
          },
          {
            "id": "hunter-vanguard-diktat-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Saturación radiactiva",
            "description": "Los enemigos a 2\" o menos de tus Vanguard empeoran en 1 el Impacto de sus armas. No se acumula con estar herido."
          },
          {
            "name": "Señal",
            "description": "1 PA, Apoyo: otro agente Clado Cazador visible a 6\" o menos suma 1 a su LPA hasta el final de su próxima activación. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Clado Cazador",
          "Imperium",
          "Especialista en Comunicaciones"
        ]
      },
      {
        "id": "hunter-vanguard-gunner",
        "name": "Artillero Vanguardia",
        "codename": "",
        "role": "Artillero Pesado",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 25,
        "baseNote": "60 × 35 mm, ovalada, con arcabuz transuránico",
        "baseByWeapon": { "weapons": [4, 5], "baseOval": [60, 35] },
        "portraitUrl": "/operatives/hunter-clade/op-19.jpg",
        "weapons": [
          {
            "id": "hunter-vanguard-gunner-w1",
            "name": "Rifle de arco",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1",
              "Aturdidor"
            ]
          },
          {
            "id": "hunter-vanguard-gunner-w2",
            "name": "Caliver de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "hunter-vanguard-gunner-w3",
            "name": "Caliver de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "hunter-vanguard-gunner-w4",
            "name": "Arcabuz transuránico (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 2",
              "Pesada (solo Carrera)",
              "Penetración 1"
            ]
          },
          {
            "id": "hunter-vanguard-gunner-w5",
            "name": "Arcabuz transuránico (estático)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada",
              "Penetración 1",
              "Severo"
            ]
          },
          {
            "id": "hunter-vanguard-gunner-w6",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Saturación radiactiva",
            "description": "Los enemigos a 2\" o menos de tus Vanguard empeoran en 1 el Impacto de sus armas. No se acumula con estar herido."
          }
        ],
        "keywords": [
          "Clado Cazador",
          "Imperium",
          "Artillero Pesado"
        ]
      },
      {
        "id": "hunter-vanguard-warrior",
        "name": "Guerrero Vanguardia",
        "codename": "",
        "role": "Infantería Skitarii",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/hunter-clade/op-20.jpg",
        "weapons": [
          {
            "id": "hunter-vanguard-warrior-w1",
            "name": "Carabina de radio",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora"
            ]
          },
          {
            "id": "hunter-vanguard-warrior-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Saturación radiactiva",
            "description": "Los enemigos a 2\" o menos de tus Vanguard empeoran en 1 el Impacto de sus armas. No se acumula con estar herido."
          }
        ],
        "keywords": [
          "Clado Cazador",
          "Imperium",
          "Infantería Skitarii"
        ]
      }
    ]
  },
  "imperial-navy-breachers": {
    "slug": "imperial-navy-breachers",
    "teamSize": 11,
    "archetypesEs": "Seguridad / Buscar y Destruir",
    "factionRules": [
      {
        "name": "Armadura de vacío",
        "description": "Cuando disparan a un agente tuyo con un arma de Área o Torrente (no perfiles de barrido), puedes repetir un dado de defensa (hasta dos si es Granadero). Tus agentes no sufren Devastadora con distancia salvo que sean el blanco."
      },
      {
        "name": "Abrir brecha y despejar",
        "description": "Una vez por punto de inflexión, al activar un agente tuyo preparado, elige otro preparado visible y a 3\" o menos: cuando el primero se agote puedes activar al otro antes de que active el rival."
      }
    ],
    "ploys": [
      {
        "id": "imperial-navy-breachers-strat-1",
        "name": "Orden de ataque",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Coloca tu marcador de Orden de ataque: un agente tuyo a 3\" o menos tiene Incesante al disparar, combatir o contraatacar. Se retira en Preparación de la siguiente fase de Estrategia. No se puede usar junto con Orden de defensa."
      },
      {
        "id": "imperial-navy-breachers-strat-2",
        "name": "Orden de defensa",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Coloca tu marcador de Orden de defensa: cuando disparan a un agente tuyo a 3\" o menos, puedes repetir los dados de defensa de un mismo resultado. Se retira en Preparación de la siguiente fase de Estrategia. No se puede usar junto con Orden de ataque."
      },
      {
        "id": "imperial-navy-breachers-strat-5",
        "name": "Asalto cercano",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Al combatir o disparar a un agente a 3\" o menos: +1 a ambos daños de las escopetas Navis (normales y pesadas) y, con dos o más fallos, puedes descartar uno para retener otro como éxito normal."
      },
      {
        "id": "imperial-navy-breachers-strat-6",
        "name": "Listos para el contraataque",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Contra un agente tuyo en tu territorio, o que no haya cargado, retrocedido ni reposicionado este punto de inflexión, el daño de 3 o más inflige 1 menos (disparo y combate)."
      },
      {
        "id": "imperial-navy-breachers-fire-3",
        "name": "Abrumar al blanco",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al activar a cualquiera de los dos agentes de Abrir brecha y despejar: +1 LPA hasta el final de su activación."
      },
      {
        "id": "imperial-navy-breachers-fire-4",
        "name": "Ataque relámpago",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al Disparar o Combatir contra un enemigo a 6\" o menos: si es tu primer agente en hacer una de esas acciones en el punto de inflexión, tiene Preciso 1 en ella; si es tu primer agente activado, además Severo."
      },
      {
        "id": "imperial-navy-breachers-fire-7",
        "name": "Asegurar la posición",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al activar un agente tuyo, elige un marcador de objetivo: hasta el final de la batalla, o hasta que vuelvas a usar el ardid, su LPA cuenta como 1 más para controlarlo (acumulable)."
      },
      {
        "id": "imperial-navy-breachers-fire-8",
        "name": "Marinero de cubierta",
        "kind": "firefight",
        "cpCost": 1,
        "description": "En la activación de un agente tuyo, antes o después de una acción: puede pasar por un terreno Accesible sin la pulgada extra y/o Manejar una escotilla gratis, incluso al Cargar o Retroceder. No sirve en accesos soldados salvo para el Cortaesclusas."
      }
    ],
    "operatives": [
      {
        "id": "breachers-sergeant-at-arms",
        "name": "Sargento de Armas",
        "codename": "",
        "role": "Líder de Abordaje",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 9,
        "baseMm": 25,
        "portraitUrl": "/operatives/imperial-navy-breachers/op-01.jpg",
        "weapons": [
          {
            "id": "breachers-sergeant-at-arms-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "breachers-sergeant-at-arms-w2",
            "name": "Pistola automática reliquia",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Letal 5+"
            ]
          },
          {
            "id": "breachers-sergeant-at-arms-w3",
            "name": "Escopeta Navis (a quemarropa)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "breachers-sergeant-at-arms-w4",
            "name": "Escopeta Navis (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": []
          },
          {
            "id": "breachers-sergeant-at-arms-w5",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "breachers-sergeant-at-arms-w6",
            "name": "Hacha Navis",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "breachers-sergeant-at-arms-w7",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Mando de brecha", "description": "Si está en la zona de combate, los ardides Orden de ataque y Orden de defensa te cuestan 0 PM. Una vez por activación, antes o después de una acción, si tu marcador de Orden está en la zona, puedes recolocarlo o cambiar un ardid por el otro (sin gastar PM), no ambas." }
        ],
        "keywords": [
          "Abordadores de la Armada Imperial",
          "Imperium",
          "Líder de Abordaje"
        ]
      },
      {
        "id": "breachers-armsman",
        "name": "Armero",
        "codename": "",
        "role": "Soldado de Abordaje",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/imperial-navy-breachers/op-02.jpg",
        "weapons": [
          {
            "id": "breachers-armsman-w1",
            "name": "Escopeta Navis (a quemarropa)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "breachers-armsman-w2",
            "name": "Escopeta Navis (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": []
          },
          {
            "id": "breachers-armsman-w3",
            "name": "Hacha Navis",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Activación en Grupo", "description": "Al terminar su activación, activa otro Armero amigo listo antes que el oponente. No más de dos seguidos. No se aplica al usar la regla de facción Abrir y despejar." }
        ],
        "keywords": [
          "Abordadores de la Armada Imperial",
          "Imperium",
          "Soldado de Abordaje"
        ]
      },
      {
        "id": "breachers-axejack",
        "name": "Hachero",
        "codename": "",
        "role": "Especialista de Asalto",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/imperial-navy-breachers/op-03.jpg",
        "weapons": [
          {
            "id": "breachers-axejack-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "breachers-axejack-w2",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Envalentonado", "description": "En un punto de inflexión en que haya Cargado, cuando un dado le inflija 3 o más de daño, tira 1D6: con 5+ sufre 1 menos." }
        ],
        "keywords": [
          "Abordadores de la Armada Imperial",
          "Imperium",
          "Especialista de Asalto"
        ]
      },
      {
        "id": "breachers-endurant",
        "name": "Resistente",
        "codename": "",
        "role": "Escudero Blindado",
        "apl": 2,
        "mov": 4,
        "save": 2,
        "wounds": 11,
        "baseMm": 28,
        "portraitUrl": "/operatives/imperial-navy-breachers/op-04.jpg",
        "weapons": [
          {
            "id": "breachers-endurant-w1",
            "name": "Escopeta pesada Navis (a quemarropa)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Implacable"
            ]
          },
          {
            "id": "breachers-endurant-w2",
            "name": "Escopeta pesada Navis (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": [
              "Implacable"
            ]
          },
          {
            "id": "breachers-endurant-w3",
            "name": "Golpe de escudo",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": [
              "Brutal",
              "Escudo*"
            ]
          }
        ],
        "rules": [
          { "name": "Muro de brecha", "description": "Con orden En guardia, si se interpone, el oponente no puede elegir como blanco a otro Breacher cuya peana toque la suya. Sin efecto si la toca más de un amigo." },
          { "name": "Escudo", "description": "Al combatir o contraatacar con el escudo, cada bloqueo anula dos éxitos sin resolver." },
          { "name": "Destrabarse", "description": "Puede Retroceder por 1 PA menos." }
        ],
        "keywords": [
          "Abordadores de la Armada Imperial",
          "Imperium",
          "Escudero Blindado"
        ]
      },
      {
        "id": "breachers-grenadier",
        "name": "Granadero",
        "codename": "",
        "role": "Especialista en Explosivos",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/imperial-navy-breachers/op-05.jpg",
        "weapons": [
          {
            "id": "breachers-grenadier-w1",
            "name": "Carga de demolición",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Alcance 3\"",
              "Área 2\"",
              "Pesada (solo Reposición)",
              "Limitada 1",
              "Penetración 1",
              "Saturación"
            ]
          },
          {
            "id": "breachers-grenadier-w2",
            "name": "Escopeta Navis (a quemarropa)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "breachers-grenadier-w3",
            "name": "Escopeta Navis (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": []
          },
          {
            "id": "breachers-grenadier-w4",
            "name": "Hacha Navis",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Granadero", "description": "Usa granadas de fragmentación, perforantes y aturdidoras sin gastar usos del equipo; las de fragmentación y perforantes mejoran en 1 su Impacto." }
        ],
        "keywords": [
          "Abordadores de la Armada Imperial",
          "Imperium",
          "Especialista en Explosivos"
        ]
      },
      {
        "id": "breachers-gunner",
        "name": "Artillero Naval",
        "codename": "",
        "role": "Fuego de Apoyo",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/imperial-navy-breachers/op-06.jpg",
        "weapons": [
          {
            "id": "breachers-gunner-w1",
            "name": "Rifle de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "breachers-gunner-w2",
            "name": "Rifle láser de descarga Navis (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Desgarradora"
            ]
          },
          {
            "id": "breachers-gunner-w3",
            "name": "Rifle láser de descarga Navis (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Desgarradora",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "breachers-gunner-w4",
            "name": "Rifle de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "breachers-gunner-w5",
            "name": "Rifle de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "breachers-gunner-w6",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Abordadores de la Armada Imperial",
          "Imperium",
          "Fuego de Apoyo"
        ]
      },
      {
        "id": "breachers-hatchcutter",
        "name": "Cortaesclusas",
        "codename": "",
        "role": "Zapador de Casco",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/imperial-navy-breachers/op-07.jpg",
        "weapons": [
          {
            "id": "breachers-hatchcutter-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "breachers-hatchcutter-w2",
            "name": "Puño sierra",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Brutal",
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Soldar", "description": "Elige una escotilla cerrada en su alcance de control (a 1\" o menos): los demás agentes gastan 1 PA más para abrirla con Accionar escotilla. No en alcance de control enemigo." },
          { "name": "Punto de abordaje", "description": "Coloca un marcador de Brecha en su alcance de control, junto a terreno: a 1\" o menos de él, las partes de hasta 1\" de grosor son Accesibles. No en alcance de control enemigo ni sin terreno en su alcance de control." }
        ],
        "keywords": [
          "Abordadores de la Armada Imperial",
          "Imperium",
          "Zapador de Casco"
        ]
      },
      {
        "id": "breachers-void-jammer",
        "name": "Perturbador de Vacío",
        "codename": "",
        "role": "Guerra Electrónica",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/imperial-navy-breachers/op-08.jpg",
        "weapons": [
          {
            "id": "breachers-void-jammer-w1",
            "name": "Detonador de cráneo espectral",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Área 1\"",
              "Letal 4+",
              "Limitada 1",
              "Silenciosa",
              "Aturdidor",
              "Detonar*"
            ]
          },
          {
            "id": "breachers-void-jammer-w2",
            "name": "Escopeta Navis (a quemarropa)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "breachers-void-jammer-w3",
            "name": "Escopeta Navis (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": []
          },
          {
            "id": "breachers-void-jammer-w4",
            "name": "Hacha Navis",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Detonar", "description": "No se elige blanco: el blanco principal es tu Gheistskull, sin cobertura ni oscurecido. No se puede usar si no está en la zona de combate." },
          { "name": "Pulso de interferencia", "description": "Elige un enemigo visible a 8\" o menos de tu Gheistskull y tira 1D6 (+1 si es blanco válido para él): con 3+ resta 1 a su LPA hasta el final de su próxima activación. No en alcance de control enemigo ni sin Gheistskull en la zona." }
        ],
        "keywords": [
          "Abordadores de la Armada Imperial",
          "Imperium",
          "Guerra Electrónica"
        ]
      },
      {
        "id": "breachers-surveyor",
        "name": "Explorador Navis",
        "codename": "",
        "role": "Operador del C.A.T.",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/imperial-navy-breachers/op-17.jpg",
        "weapons": [
          {
            "id": "breachers-surveyor-w1",
            "name": "Escopeta Navis (a quemarropa)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "breachers-surveyor-w2",
            "name": "Escopeta Navis (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": []
          },
          {
            "id": "breachers-surveyor-w3",
            "name": "Hacha Navis",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Guiar",
            "description": "1 PA, Apoyo: otro agente tuyo (no C.A.T. ni Cráneo espectral) visible a 6\" o menos, o visible y a 6\" o menos de tu C.A.T., suma 1 a su LPA hasta el final de su próxima activación. No en zona de control enemiga."
          },
          {
            "name": "Control remoto",
            "description": "1 PA: tu C.A.T. hace una acción gratis, sin moverse más de 3\". No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Abordadores de la Armada Imperial",
          "Imperium",
          "Operador del C.A.T."
        ]
      },
      {
        "id": "breachers-cat-unit",
        "name": "Unidad C.A.T. Navis",
        "codename": "",
        "role": "Dron de reconocimiento",
        "apl": 2,
        "mov": 8,
        "save": 5,
        "wounds": 5,
        "baseMm": 25,
        "portraitUrl": "/operatives/imperial-navy-breachers/op-18.jpg",
        "weapons": [],
        "rules": [
          {
            "name": "Máquina",
            "description": "No actúa si está en zona de control enemiga o si el Explorador quedó incapacitado. Solo puede hacer Carga, Correr, Retirarse, Reposición y Señalar; no contraataca, asiste, trepa ni salta. Para controlar marcadores su LPA cuenta 1 menos. Oculto y en cobertura no puede ser elegido como blanco salvo a 2\" o menos."
          },
          {
            "name": "Prescindible",
            "description": "No cuenta para la operación de matar del rival ni para sus condiciones de victoria."
          },
          {
            "name": "Señalar",
            "description": "1 PA: elige un enemigo visible. Hasta el final del punto de inflexión, mientras lo vea, las armas a distancia de tus agentes contra él tienen Buscar (Ligero) y no queda oscurecido. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Abordadores de la Armada Imperial",
          "Imperium",
          "Dron de reconocimiento"
        ]
      },
      {
        "id": "breachers-gheistskull",
        "name": "Cráneo espectral Navis",
        "codename": "",
        "role": "Cráneo detonador",
        "apl": 2,
        "mov": 8,
        "save": 5,
        "wounds": 5,
        "baseMm": 25,
        "portraitUrl": "/operatives/imperial-navy-breachers/op-19.jpg",
        "weapons": [],
        "rules": [
          {
            "name": "Máquina",
            "description": "Solo puede hacer Impulso, Carga, Correr, Retirarse y Reposición; no contraataca ni asiste. Para controlar marcadores su LPA cuenta 1 menos. Oculto y en cobertura no puede ser elegido como blanco salvo a 2\" o menos."
          },
          {
            "name": "Prescindible",
            "description": "No cuenta para la operación de matar del rival ni para sus condiciones de victoria."
          },
          {
            "name": "Impulso",
            "description": "1 PA: la siguiente Carga de esta activación suma 4\" en lugar de 2\". Una vez por batalla y no en el primer punto de inflexión."
          }
        ],
        "keywords": [
          "Abordadores de la Armada Imperial",
          "Imperium",
          "Cráneo detonador"
        ]
      }
    ]
  },
  "inquisitorial-agents": {
    "slug": "inquisitorial-agents",
    "teamSize": 12,
    "archetypesEs": "Cualquier arquetipo",
    "factionRules": [
      { "name": "Requisa Inquisitorial", "description": "Los requisados cambian su palabra clave de facción por AGENTE INQUISITORIAL, no usan ardides ni equipo de su facción original y solo conservan las reglas de facción que indique su ficha de requisa." },
      { "name": "Tomos Inquisitoriales", "description": "Gambito estratégico del Interrogador: él recibe una regla de tomo y el Cráneo-Tomo la otra. Denuncia: amigos a 2\" ganan +1 Atq al atacar o replicar contra enemigos dentro de 2\" del portador. Santificación: enemigos que atacan a amigos dentro de 2\" del portador tienen -1 Atq, sin bajar de 2." }
    ],
    "ploys": [
      { "id": "inquisitorial-agents-strat-1", "name": "Denunciar", "kind": "strategy", "cpCost": 1, "description": "Elige un enemigo y tira 1D3: no puede activarse hasta ser el último enemigo o hasta que el rival active tantos enemigos como el resultado. Cuesta 1 PM más por cada uso anterior." },
      { "id": "inquisitorial-agents-strat-2", "name": "Escrutinio Intenso", "kind": "strategy", "cpCost": 1, "description": "Los enemigos a 4\" o menos de un agente amigo no pueden estar a cubierto al elegirlos como objetivo (conservan la salvación por cobertura salvo que el agente esté a 2\" o menos)." },
      { "id": "inquisitorial-agents-strat-3", "name": "Presa", "kind": "strategy", "cpCost": 1, "description": "Elige un enemigo como presa del punto de inflexión: los agentes ganan Incesante al disparar, combatir o replicar contra él; si cae, elige otra." },
      { "id": "inquisitorial-agents-strat-4", "name": "Jurisdicción Irrefutable", "kind": "strategy", "cpCost": 1, "description": "Cuando disparan a un agente a 3\" o menos de un objetivo, repite un dado de defensa; si disputa el marcador, repite todos los que muestren un resultado elegido." },
      { "id": "inquisitorial-agents-fire-5", "name": "Autoridad Absoluta", "kind": "firefight", "cpCost": 1, "description": "Cancela un ardid del rival (no Repetición de mando ni ardides de 0 PM); recupera sus PM y no puede repetirlo ese punto de inflexión; cada ardid solo una vez por batalla. Cuesta 2 PM si cancelas un ardid de estrategia." },
      { "id": "inquisitorial-agents-fire-6", "name": "Persecución Implacable", "kind": "firefight", "cpCost": 1, "description": "Si un enemigo a 2\" o menos de un agente preparado se mueve, el agente hace un Reposicionar gratis (terminando a 2\" o menos de él) o una Carga gratis; si no puede, se devuelve el ardid." },
      { "id": "inquisitorial-agents-fire-7", "name": "La Voluntad del Emperador", "kind": "firefight", "cpCost": 1, "description": "Al activarse un agente, ignora los cambios a sus atributos (incluidas armas) durante esa activación." },
      { "id": "inquisitorial-agents-fire-8", "name": "Presencia Intimidante", "kind": "firefight", "cpCost": 1, "description": "Un enemigo visible y a 3\" o menos de un agente (6\" de un Místico) paga 1 PA más por Recoger marcador o acciones de misión (salvo Brecha y Accionar escotilla)." }
    ],
    "operatives": [
      {
        "id": "inquisitorial-interrogator",
        "name": "Interrogador",
        "codename": "",
        "role": "Líder Inquisitorial",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/inquisitorial-agents/op-01.jpg",
        "weapons": [
          {
            "id": "inquisitorial-interrogator-w1",
            "name": "Pistola automática reliquia con culata",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Alcance 12\"",
              "Letal 5+"
            ]
          },
          {
            "id": "inquisitorial-interrogator-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Tomos Inquisitoriales", "description": "Gambito estratégico (si está en la zona de combate): reparte Denuncia y Santificación entre él y el Cráneo-Tomo (ver reglas de facción)." }
        ],
        "keywords": [
          "Agentes Inquisitoriales",
          "Imperium",
          "Líder Inquisitorial"
        ]
      },
      {
        "id": "inquisitorial-tome-skull",
        "name": "Cráneo-Tomo",
        "codename": "",
        "role": "Reliquia Archivo",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 5,
        "baseMm": 25,
        "portraitUrl": "/operatives/inquisitorial-agents/op-02.jpg",
        "weapons": [],
        "rules": [
          { "name": "Tomo Consagrado", "description": "Puede llevar una regla de tomo y la conserva aunque el Interrogador caiga." },
          { "name": "Máquina", "description": "Solo hace Carga, Correr, Retroceder y Reposicionar; no replica ni apoya; su LPA cuenta 1 menos para controlar marcadores; con orden Oculto en cobertura no es objetivo salvo desde 2\"." },
          { "name": "Prescindible", "description": "No cuenta para operaciones de eliminación rivales, recuento de operativos iniciales ni puntuaciones de escapar, sobrevivir o incapacitar." },
          { "name": "Activación en Grupo", "description": "Se activa encadenado con el Interrogador (uno justo después del otro, si se puede)." }
        ],
        "keywords": [
          "Agentes Inquisitoriales",
          "Imperium",
          "Reliquia Archivo"
        ]
      },
      {
        "id": "inquisitorial-questkeeper",
        "name": "Buscador de Verdad",
        "codename": "",
        "role": "Fanático de Asalto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/inquisitorial-agents/op-03.jpg",
        "weapons": [
          {
            "id": "inquisitorial-questkeeper-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "inquisitorial-questkeeper-w2",
            "name": "Eviscerador",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Brutal"
            ]
          }
        ],
        "rules": [
          { "name": "Propósito Irreprimible", "description": "Si cae durante un Combatir, golpea una vez con un éxito sin resolver antes de retirarse." },
          { "name": "Fanático", "description": "Cuando un dado de ataque le inflige 3 o más de daño, tira 1D6: con 5+ reduce ese daño en 1." }
        ],
        "keywords": [
          "Agentes Inquisitoriales",
          "Imperium",
          "Fanático de Asalto"
        ]
      },
      {
        "id": "inquisitorial-death-world-veteran",
        "name": "Veterano de Mundo Letal",
        "codename": "",
        "role": "Combatiente Experto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/inquisitorial-agents/op-04.jpg",
        "weapons": [
          {
            "id": "inquisitorial-death-world-veteran-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "inquisitorial-death-world-veteran-w2",
            "name": "Cuchillo",
            "kind": "melee",
            "atk": 1,
            "hit": 2,
            "dmgNormal": 5,
            "dmgCrit": 7,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "inquisitorial-death-world-veteran-w3",
            "name": "Arma de asta",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Cazador", "description": "Puede Cargar con orden Oculto." },
          { "name": "Curtido", "description": "Una vez por punto de inflexión, al combatir o replicar, ignora el daño de un éxito normal enemigo." }
        ],
        "keywords": [
          "Agentes Inquisitoriales",
          "Imperium",
          "Combatiente Experto"
        ]
      },
      {
        "id": "inquisitorial-hexorcist",
        "name": "Hexorcista",
        "codename": "",
        "role": "Cazador de Brujas",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/inquisitorial-agents/op-05.jpg",
        "weapons": [
          {
            "id": "inquisitorial-hexorcist-w1",
            "name": "Escopeta",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "inquisitorial-hexorcist-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Hexorcizar", "description": "Mientras un enemigo esté visible y a 6\" o menos, el rival no puede repetir dados de ataque ni de defensa para él." },
          { "name": "Castigar", "description": "Un enemigo objetivo válido a 6\" o menos pierde una regla o acción única de su ficha (no reglas de arma ni las que se ignoran para la operación de eliminación) hasta el final de su próxima activación. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Agentes Inquisitoriales",
          "Imperium",
          "Cazador de Brujas"
        ]
      },
      {
        "id": "inquisitorial-penal-legionnaire",
        "name": "Legionario Penal",
        "codename": "",
        "role": "Tropa de Choque",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/inquisitorial-agents/op-06.jpg",
        "weapons": [
          {
            "id": "inquisitorial-penal-legionnaire-w1",
            "name": "Lanzallamas de mano",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Saturación",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "inquisitorial-penal-legionnaire-w2",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Máscara Química", "description": "Ignora cambios de LPA y penalizaciones por herida; no le afectan Choque ni Aturdidor." },
          { "name": "Cruel", "description": "Contra enemigos que han perdido heridas, sus armas ganan Implacable." }
        ],
        "keywords": [
          "Agentes Inquisitoriales",
          "Imperium",
          "Tropa de Choque"
        ]
      },
      {
        "id": "inquisitorial-pistolier",
        "name": "Pistolero",
        "codename": "",
        "role": "Duelista Táctico",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/inquisitorial-agents/op-07.jpg",
        "weapons": [
          {
            "id": "inquisitorial-pistolier-w1",
            "name": "Pistola de plasma con mira (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 12\"",
              "Penetración 1"
            ]
          },
          {
            "id": "inquisitorial-pistolier-w2",
            "name": "Pistola de plasma con mira (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 12\"",
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "inquisitorial-pistolier-w3",
            "name": "Pistola automática silenciada",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\"",
              "Silenciosa"
            ]
          },
          {
            "id": "inquisitorial-pistolier-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Pistolero", "description": "Ignora cambios al Imp de sus armas a distancia." },
          { "name": "Andanada de Pistolas", "description": "Hace dos Disparar gratis, uno con la pistola de plasma y otro con la autopistola, en cualquier orden. No con orden Oculto ni en una activación en que ya disparó (ni dispara después)." }
        ],
        "keywords": [
          "Agentes Inquisitoriales",
          "Imperium",
          "Duelista Táctico"
        ]
      },
      {
        "id": "inquisitorial-gun-servitor",
        "name": "Servidor Artillero",
        "codename": "",
        "role": "Plataforma Pesada",
        "apl": 1,
        "mov": 5,
        "save": 4,
        "wounds": 11,
        "baseMm": 32,
        "portraitUrl": "/operatives/inquisitorial-agents/op-08.jpg",
        "weapons": [
          {
            "id": "inquisitorial-gun-servitor-w1",
            "name": "Bólter pesado (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "inquisitorial-gun-servitor-w2",
            "name": "Bólter pesado (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Críticos de penetración 1",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "inquisitorial-gun-servitor-w3",
            "name": "Multifusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 4",
              "Pesada (solo Carrera)",
              "Penetración 2"
            ]
          },
          {
            "id": "inquisitorial-gun-servitor-w4",
            "name": "Cañón de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Área 2\"",
              "Pesada (solo Carrera)",
              "Penetración 1"
            ]
          },
          {
            "id": "inquisitorial-gun-servitor-w5",
            "name": "Cañón de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Área 2\"",
              "Pesada (solo Carrera)",
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "inquisitorial-gun-servitor-w6",
            "name": "Servogarra",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Lobotomizado", "description": "Al activarse, si está visible y a 3\" o menos de otro agente amigo (no Servidor Artillero), gana +1 LPA durante esa activación." }
        ],
        "keywords": [
          "Agentes Inquisitoriales",
          "Imperium",
          "Plataforma Pesada"
        ]
      },
      {
        "id": "inquisitorial-agents-autosavant",
        "name": "Autosavant",
        "codename": "",
        "role": "Escriba del Ordo",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/inquisitorial-agents/op-of-01.jpg",
        "weapons": [
          { "id": "inquisitorial-agents-autosavant-w1", "name": "Apéndices mecánicos", "kind": "melee", "atk": 3, "hit": 5, "dmgNormal": 1, "dmgCrit": 2, "rules": [] }
        ],
        "rules": [
          { "name": "Escribano", "description": "Cada vez que el rival vuelve a usar un ardid que ya usó en la batalla (salvo Repetición de mando), ganas 1 PM si está en la zona de combate; máx. 2 PM por punto de inflexión." },
          { "name": "Informe Irrefutable", "description": "Si disputa un objetivo o tu marcador de misión, siempre lo controla." },
          { "name": "Armado a la Ligera", "description": "Solo usa armas de su ficha y no hace acciones únicas." }
        ],
        "keywords": ["Agentes Inquisitoriales", "Imperium", "Escriba del Ordo"]
      },
      {
        "id": "inquisitorial-agents-enlightener",
        "name": "Iluminador",
        "codename": "",
        "role": "Extractor de confesiones",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/inquisitorial-agents/op-of-02.jpg",
        "weapons": [
          { "id": "inquisitorial-agents-enlightener-w1", "name": "Pistola automática", "kind": "ranged", "atk": 4, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": ["Alcance 8\""] },
          { "id": "inquisitorial-agents-enlightener-w2", "name": "Hojas gemelas", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 5, "rules": ["Equilibrado", "Desgarradora"] }
        ],
        "rules": [
          { "name": "Sin Escapatoria", "description": "Si un enemigo en su alcance de control intenta Retroceder, tira 1D6 (-1 si el enemigo tiene más Heridas, +1 si ha perdido heridas): con 4+ no puede hacerlo y pierde los PA." },
          { "name": "Extraer Información", "description": "Ganas 1 PM cuando un enemigo cae dentro de su alcance de control." }
        ],
        "keywords": ["Agentes Inquisitoriales", "Imperium", "Extractor de confesiones"]
      },
      {
        "id": "inquisitorial-agents-mystic",
        "name": "Místico",
        "codename": "",
        "role": "Vidente psíquico",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/inquisitorial-agents/op-of-03.jpg",
        "weapons": [
          { "id": "inquisitorial-agents-mystic-w1", "name": "Pistola automática", "kind": "ranged", "atk": 4, "hit": 2, "dmgNormal": 2, "dmgCrit": 3, "rules": ["Alcance 8\"", "Buscar"] },
          { "id": "inquisitorial-agents-mystic-w2", "name": "Puños", "kind": "melee", "atk": 3, "hit": 5, "dmgNormal": 2, "dmgCrit": 3, "rules": [] }
        ],
        "rules": [
          { "name": "Portaestandarte", "description": "Su LPA cuenta 1 más para controlar marcadores (acumulable)." },
          { "name": "Armado a la Ligera", "description": "Solo usa armas de su ficha." },
          { "name": "Escrutar", "description": "Psíquica: un agente amigo a 6\" o menos gana Guía (al atacar convierte un fallo en normal o un normal en crítico) o Protección (lo mismo en defensa contra disparos) hasta la siguiente activación del Místico, su caída o repetir la acción. No en alcance de control enemigo.", "apCost": 1 }
        ],
        "keywords": ["Agentes Inquisitoriales", "Imperium", "Vidente psíquico", "Psíquico"]
      },
      {
        "id": "inquisitorial-agents-prosecutor",
        "name": "Hermana del Silencio Perseguidora",
        "codename": "",
        "role": "Hermana del Silencio",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 8,
        "baseMm": 32,
        "portraitUrl": "/operatives/inquisitorial-agents/op-13.jpg",
        "weapons": [
          {
            "id": "inquisitorial-agents-prosecutor-w1",
            "name": "Bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "inquisitorial-agents-prosecutor-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Nulo psíquico",
            "description": "Las armas a distancia Psíquicas no le hacen daño y las acciones Psíquicas no pueden elegirlo. A 6\" o menos de él nadie puede hacer acciones ni usar armas a distancia Psíquicas, y las armas cuerpo a cuerpo Psíquicas pierden sus reglas y no pasan de 3/4 de daño."
          }
        ],
        "keywords": [
          "Agentes Inquisitoriales",
          "Imperium",
          "Hermana del Silencio"
        ]
      },
      {
        "id": "inquisitorial-agents-witchseeker",
        "name": "Hermana del Silencio Cazabrujas",
        "codename": "",
        "role": "Hermana del Silencio",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 8,
        "baseMm": 32,
        "portraitUrl": "/operatives/inquisitorial-agents/op-14.jpg",
        "weapons": [
          {
            "id": "inquisitorial-agents-witchseeker-w1",
            "name": "Lanzallamas",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\"",
              "Saturación",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "inquisitorial-agents-witchseeker-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Nulo psíquico",
            "description": "Las armas a distancia Psíquicas no le hacen daño y las acciones Psíquicas no pueden elegirlo. A 6\" o menos de él nadie puede hacer acciones ni usar armas a distancia Psíquicas, y las armas cuerpo a cuerpo Psíquicas pierden sus reglas y no pasan de 3/4 de daño."
          }
        ],
        "keywords": [
          "Agentes Inquisitoriales",
          "Imperium",
          "Hermana del Silencio"
        ]
      },
      {
        "id": "inquisitorial-agents-vigilator",
        "name": "Hermana del Silencio Vigiladora",
        "codename": "",
        "role": "Hermana del Silencio",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 8,
        "baseMm": 32,
        "portraitUrl": "/operatives/inquisitorial-agents/op-15.jpg",
        "weapons": [
          {
            "id": "inquisitorial-agents-vigilator-w1",
            "name": "Gran hoja de verdugo",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          {
            "name": "Nulo psíquico",
            "description": "Las armas a distancia Psíquicas no le hacen daño y las acciones Psíquicas no pueden elegirlo. A 6\" o menos de él nadie puede hacer acciones ni usar armas a distancia Psíquicas, y las armas cuerpo a cuerpo Psíquicas pierden sus reglas y no pasan de 3/4 de daño."
          }
        ],
        "keywords": [
          "Agentes Inquisitoriales",
          "Imperium",
          "Hermana del Silencio"
        ]
      },
      {
        "id": "inquisitorial-agents-scion-medic",
        "name": "Vástago Tempestus Médico",
        "codename": "",
        "role": "Médico",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/inquisitorial-agents/op-16.jpg",
        "weapons": [
          {
            "id": "inquisitorial-agents-scion-medic-w1",
            "name": "Rifle láser sobrecargado",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "inquisitorial-agents-scion-medic-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "¡Médico!",
            "description": "Una vez por punto de inflexión, si otro agente tuyo visible a 3\" o menos fuera a quedar incapacitado y ninguno está en zona de control enemiga, queda con 1 herida, no puede ser incapacitado en esa acción y puede Correr gratis hasta la zona de control de este agente. Ambos restan 1 a su LPA hasta el final de su próxima activación. No vale si es blanco del mismo disparo."
          },
          {
            "name": "Botiquín",
            "description": "1 PA: un agente tuyo en su zona de control recupera hasta 2D3 heridas; no el salvado por ¡Médico! en este punto de inflexión. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Agentes Inquisitoriales",
          "Imperium",
          "Médico"
        ]
      },
      {
        "id": "inquisitorial-agents-scion-trooper",
        "name": "Vástago Tempestus Soldado",
        "codename": "",
        "role": "Soldado",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/inquisitorial-agents/op-17.jpg",
        "weapons": [
          {
            "id": "inquisitorial-agents-scion-trooper-w1",
            "name": "Rifle láser sobrecargado",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "inquisitorial-agents-scion-trooper-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Equipo adaptable",
            "description": "Una vez por punto de inflexión cada una, un Vástago Soldado lanza Granada de humo y otro Granada aturdidora sin gastar usos del equipo."
          }
        ],
        "keywords": [
          "Agentes Inquisitoriales",
          "Imperium",
          "Soldado"
        ]
      },
      {
        "id": "inquisitorial-agents-scion-gunner",
        "name": "Vástago Tempestus Artillero",
        "codename": "",
        "role": "Artillero",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/inquisitorial-agents/op-18.jpg",
        "weapons": [
          {
            "id": "inquisitorial-agents-scion-gunner-w1",
            "name": "Lanzallamas",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\"",
              "Saturación",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "inquisitorial-agents-scion-gunner-w2",
            "name": "Lanzagranadas (fragmentación)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Área 2\""
            ]
          },
          {
            "id": "inquisitorial-agents-scion-gunner-w3",
            "name": "Lanzagranadas (perforante)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "inquisitorial-agents-scion-gunner-w4",
            "name": "Cañón láser sobrecargado (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "inquisitorial-agents-scion-gunner-w5",
            "name": "Cañón láser sobrecargado (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Críticos de penetración 1",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "inquisitorial-agents-scion-gunner-w6",
            "name": "Rifle de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "inquisitorial-agents-scion-gunner-w7",
            "name": "Rifle de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "inquisitorial-agents-scion-gunner-w8",
            "name": "Rifle de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "inquisitorial-agents-scion-gunner-w9",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Agentes Inquisitoriales",
          "Imperium",
          "Artillero"
        ]
      },
      {
        "id": "inquisitorial-agents-scion-vox",
        "name": "Vástago Tempestus Operador de Vox",
        "codename": "",
        "role": "Operador de vox",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/inquisitorial-agents/op-19.jpg",
        "weapons": [
          {
            "id": "inquisitorial-agents-scion-vox-w1",
            "name": "Rifle láser sobrecargado",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "inquisitorial-agents-scion-vox-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Señal",
            "description": "1 PA, Apoyo: otro agente tuyo en la zona suma 1 a su LPA hasta el final de su próxima activación. Puede hacerlo dos veces por activación. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Agentes Inquisitoriales",
          "Imperium",
          "Operador de vox"
        ]
      }
    ]
  },
  "kommandos": {
    "slug": "kommandos",
    "teamSize": 10,
    "archetypesEs": "Infiltración / Buscar y Destruir",
    "factionRules": [
      {
        "name": "Degolladores",
        "description": "Tus Kommandos (salvo el Bomb Squig) pueden Cargar con orden Oculto."
      }
    ],
    "ploys": [
      {
        "id": "kommandos-strat-1",
        "name": "¡Dakka, dakka, dakka!",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Las armas a distancia de tus agentes tienen Castigador."
      },
      {
        "id": "kommandos-strat-2",
        "name": "¡Waaagh!",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Las armas cuerpo a cuerpo de tus agentes tienen Equilibrado."
      },
      {
        "id": "kommandos-strat-5",
        "name": "Escabullirse",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un enemigo dispara a un agente tuyo con orden Oculto, puedes retener un dado de defensa como éxito normal sin tirarlo (además de la salvación de cobertura)."
      },
      {
        "id": "kommandos-strat-6",
        "name": "¡Shhhh!",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cada agente tuyo que no sea blanco válido para los enemigos, o tenga orden Oculto y esté a más de 6\" de ellos, puede Correr gratis. No se puede en el primer punto de inflexión."
      },
      {
        "id": "kommandos-fire-3",
        "name": "Solo un rasguño",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un dado de ataque inflige daño Normal a un agente tuyo (salvo Bomb Squig y Grot): ignora ese daño."
      },
      {
        "id": "kommandos-fire-4",
        "name": "¡A por ellos!",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al final de la fase de Tiroteo, un agente tuyo puede Combatir gratis."
      },
      {
        "id": "kommandos-fire-7",
        "name": "Astutos pero brutales",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un agente tuyo con orden Oculto combate en una activación en la que Cargó y vas a golpear con un éxito normal en tu primer dado: trátalo como crítico."
      },
      {
        "id": "kommandos-fire-8",
        "name": "Sacudírselo",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al activar un agente tuyo, o cuando cambia su LPA: hasta el inicio del siguiente punto de inflexión puedes ignorar los cambios a su LPA."
      }
    ],
    "operatives": [
      {
        "id": "kommandos-boss-nob",
        "name": "Gran Noble",
        "codename": "",
        "role": "Líder Komando",
        "apl": 3,
        "mov": 6,
        "save": 5,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/kommandos/op-01.jpg",
        "weapons": [
          {
            "id": "kommandos-boss-nob-w1",
            "name": "Piztola",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "kommandos-boss-nob-w2",
            "name": "Gran rebanadora",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": []
          },
          {
            "id": "kommandos-boss-nob-w3",
            "name": "Garra de kombate",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 7,
            "rules": [
              "Brutal",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Hora de zurrar", "description": "Puede Combatir dos veces en su activación." },
          { "name": "¡Akabadlo!", "description": "Apoyo. Otro Komando (no el Garrapato Bomba) visible a 6\" o menos suma 1 a su LPA hasta el final de su próxima activación. No en alcance de control enemigo ni al contraactuar." }
        ],
        "keywords": [
          "Kommandos",
          "Xenos",
          "Líder Komando"
        ]
      },
      {
        "id": "kommandos-breacha-boy",
        "name": "Chiko Ariete",
        "codename": "",
        "role": "Zapador de Asalto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/kommandos/op-02.jpg",
        "weapons": [
          {
            "id": "kommandos-breacha-boy-w1",
            "name": "Piztola",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "kommandos-breacha-boy-w2",
            "name": "Ariete hidráuliko",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 5,
            "rules": [
              "Brutal",
              "Severo",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Brecha", "description": "Coloca un marcador de Brecha en su alcance de control, junto a un elemento de terreno: a 1\" o menos de él, las partes de ese terreno de hasta 1\" de grosor son Accesibles. Puede hacerla durante Cargar o Reposicionar por 1 PA menos y seguir moviéndose. No en alcance de control enemigo ni sin terreno en su alcance de control." }
        ],
        "keywords": [
          "Kommandos",
          "Xenos",
          "Zapador de Asalto"
        ]
      },
      {
        "id": "kommandos-burna-boy",
        "name": "Chiko Kemador",
        "codename": "",
        "role": "Especialista Incendiario",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/kommandos/op-03.jpg",
        "weapons": [
          {
            "id": "kommandos-burna-boy-w1",
            "name": "Kemador (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\"",
              "Saturación",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "kommandos-burna-boy-w2",
            "name": "Kemador (diluvio)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 4\"",
              "Saturación",
              "Buscar",
              "Ráfaga 0\""
            ]
          },
          {
            "id": "kommandos-burna-boy-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Torrente 0\"", "description": "El perfil diluvio no tiene objetivos secundarios, pero sigue contando como Ráfaga para otras reglas." }
        ],
        "keywords": [
          "Kommandos",
          "Xenos",
          "Especialista Incendiario"
        ]
      },
      {
        "id": "kommandos-comms-boy",
        "name": "Chiko de Komunikazionez",
        "codename": "",
        "role": "Especialista en Señales",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/kommandos/op-04.jpg",
        "weapons": [
          {
            "id": "kommandos-comms-boy-w1",
            "name": "Pistola shokka",
            "kind": "ranged",
            "atk": 6,
            "hit": 4,
            "dmgNormal": 1,
            "dmgCrit": 0,
            "rules": [
              "Alcance 8\"",
              "Devastadora 2",
              "Severo",
              "Aturdidor"
            ]
          },
          {
            "id": "kommandos-comms-boy-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Tengo un plan, chikoz", "description": "Una vez por activación puede Recoger o Colocar un marcador, o hacer una acción de misión, por 1 PA menos." },
          { "name": "Eskuchad", "description": "Apoyo. Otro Komando (no el Garrapato Bomba) visible a 6\" o menos suma 1 a su LPA hasta el final de su próxima activación. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Kommandos",
          "Xenos",
          "Especialista en Señales"
        ]
      },
      {
        "id": "kommandos-dakka-boy",
        "name": "Chiko Dakka",
        "codename": "",
        "role": "Fuego de Supresión",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/kommandos/op-05.jpg",
        "weapons": [
          {
            "id": "kommandos-dakka-boy-w1",
            "name": "Akribillador dakka (corto alcance)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 9\"",
              "Incesante"
            ]
          },
          {
            "id": "kommandos-dakka-boy-w2",
            "name": "Akribillador dakka (largo alcance)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "kommandos-dakka-boy-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Carrera dakka", "description": "Correr y Disparar gratis, en cualquier orden; solo con el akribillador dakka. No con orden Oculto ni en alcance de control enemigo." }
        ],
        "keywords": [
          "Kommandos",
          "Xenos",
          "Fuego de Supresión"
        ]
      },
      {
        "id": "kommandos-grot",
        "name": "Grot Komando",
        "codename": "",
        "role": "Explorador Sigiloso",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 5,
        "baseMm": 25,
        "portraitUrl": "/operatives/kommandos/op-06.jpg",
        "weapons": [
          {
            "id": "kommandos-grot-w1",
            "name": "Rebanadora de grot",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Sabandija sigilosa", "description": "No puede tener orden En guardia. En cobertura no puede ser blanco válido (salvo a 2\" o menos), por encima de Buscar o del terreno elevado." },
          { "name": "Gancho de escalada", "description": "Elige un punto visible de un elemento de terreno: se retira y se vuelve a colocar a 1\" o menos en horizontal, fuera del alcance de control enemigo y viendo el punto. Cuenta como Reposicionar y no permite accionar escotillas. No en alcance de control enemigo ni en la misma activación que Cargar o Retroceder." }
        ],
        "keywords": [
          "Kommandos",
          "Xenos",
          "Explorador Sigiloso"
        ]
      },
      {
        "id": "kommandos-rokkit-boy",
        "name": "Chiko Lanzakohotez",
        "codename": "",
        "role": "Antitanque Pesado",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/kommandos/op-07.jpg",
        "weapons": [
          {
            "id": "kommandos-rokkit-boy-w1",
            "name": "Lanzakohetez (apuntado)",
            "kind": "ranged",
            "atk": 6,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Área 1\"",
              "Incesante",
              "Pesada (solo Carrera)"
            ]
          },
          {
            "id": "kommandos-rokkit-boy-w2",
            "name": "Lanzakohetez (en movimiento)",
            "kind": "ranged",
            "atk": 6,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Área 1\""
            ]
          },
          {
            "id": "kommandos-rokkit-boy-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Kommandos",
          "Xenos",
          "Antitanque Pesado"
        ]
      },
      {
        "id": "kommandos-bomb-squig",
        "name": "Garrapato Bomba",
        "codename": "",
        "role": "Bomba viviente",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 5,
        "baseMm": 25,
        "portraitUrl": "/operatives/kommandos/op-08.jpg",
        "weapons": [
          {
            "id": "kommandos-bomb-squig-w1",
            "name": "Explosivos",
            "kind": "ranged",
            "atk": 6,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Área 1\"",
              "Limitada 1",
              "Explosivo*"
            ]
          },
          {
            "id": "kommandos-bomb-squig-w2",
            "name": "Mordisco",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Explosivo",
            "description": "Regla de arma: puede disparar en alcance de control enemigo sin elegir objetivo; él mismo es el objetivo principal y no puede tener cobertura ni oscurecimiento."
          },
          {
            "name": "Tonto",
            "description": "No puede tener orden Oculto; solo Carga, Correr, Combatir, Reposición y Disparar, con armas de su ficha."
          },
          {
            "name": "¡Bum!",
            "description": "Si queda incapacitado sin haber usado sus explosivos, tira dados: con algún 4+ dispara gratis los explosivos antes de retirarse."
          },
          {
            "name": "Prescindible",
            "description": "No cuenta para ciertas condiciones de victoria y PV de matar, escapar o sobrevivir del rival."
          }
        ],
        "keywords": [
          "Kommandos",
          "Xenos",
          "Bomba viviente"
        ]
      },
      {
        "id": "kommandos-boy",
        "name": "Chiko Komando",
        "codename": "",
        "role": "Tropa de Asalto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/kommandos/op-09.jpg",
        "weapons": [
          {
            "id": "kommandos-boy-w1",
            "name": "Piztola",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "kommandos-boy-w2",
            "name": "Rebanadora",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Trukoz táktikoz",
            "description": "Una vez por punto de inflexión cada una, un Chiko Komando lanza Granada de humo y otro Granada aturdidora sin gastar usos del equipo."
          }
        ],
        "keywords": [
          "Kommandos",
          "Xenos",
          "Tropa de Asalto"
        ]
      },
      {
        "id": "kommandos-slasha-boy",
        "name": "Chiko Rajador",
        "codename": "",
        "role": "Duelista",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/kommandos/op-10.jpg",
        "weapons": [
          {
            "id": "kommandos-slasha-boy-w1",
            "name": "Cuchillos arrojadizos",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 5,
            "rules": [
              "Alcance 6\"",
              "Silenciosa"
            ]
          },
          {
            "id": "kommandos-slasha-boy-w2",
            "name": "Rebanadoras gemelas",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Incesante",
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          {
            "name": "¿Eso es to'?",
            "description": "Tras Combatir o contraatacar, si no queda incapacitado, puede infligir 1D3 de daño al enemigo de esa secuencia."
          }
        ],
        "keywords": [
          "Kommandos",
          "Xenos",
          "Duelista"
        ]
      },
      {
        "id": "kommandos-snipa-boy",
        "name": "Chiko Franko",
        "codename": "",
        "role": "Francotirador",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/kommandos/op-11.jpg",
        "weapons": [
          {
            "id": "kommandos-snipa-boy-w1",
            "name": "Gran akribillador con mira (oculto)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 2",
              "Pesada",
              "Silenciosa",
              "Posición oculta*"
            ]
          },
          {
            "id": "kommandos-snipa-boy-w2",
            "name": "Gran akribillador con mira (inmóvil)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 2",
              "Pesada"
            ]
          },
          {
            "id": "kommandos-snipa-boy-w3",
            "name": "Gran akribillador con mira (barrido)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Pesada (solo Carrera)",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "kommandos-snipa-boy-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Posición oculta",
            "description": "Solo puede usar el perfil oculto la primera vez que dispara en la batalla."
          }
        ],
        "keywords": [
          "Kommandos",
          "Xenos",
          "Francotirador"
        ]
      }
    ]
  },
  "legion-of-the-damned": {
    "slug": "legion-of-the-damned",
    "teamSize": 8,
    "archetypesEs": "Seguridad, Buscar y Destruir",
    "factionRules": [
      { "name": "Llegar en la hora de necesidad", "description": "Solo el Sargento y otro operativo se despliegan; el resto empieza en reserva. Gambito estratégico en los puntos de inflexión 1 a 3: coloca dos marcadores de Manifestación totalmente dentro de tu alcance de manifestación (2\" por número de punto de inflexión desde tu zona de despliegue). Los de reserva se activan cuando no quedan otros operativos elegibles y se materializan totalmente dentro de ese alcance disputando un marcador, o totalmente en tu zona de despliegue; fuera de la zona o en alcance de control enemigo toman orden En guardia. Cuenta como Reposicionar. Después se retira un marcador (el de su alcance de control, salvo que aparezca totalmente en tu zona). Como máximo dos por punto de inflexión; al colocar el segundo quedan agotados los demás que sigan en reserva." },
      { "name": "Que arda vuestro odio (Pyromortis)", "description": "El nivel de Pyromortis de cada operativo es igual al número de punto de inflexión (máximo 4) y solo puede subir 1 por encima de ese número. Efectos acumulativos: nivel 2, LPA 3 y contraataque con cualquier orden; nivel 3, dos Disparar (al menos uno con pistola bólter o bólter) o dos Combatir por activación; nivel 4, +1 a ambos daños de sus armas y, al final de cada activación o contraataque en que incapacitó enemigos, tira 1D3 por cada uno: con algún 1 inflige 1D3 de daño psíquico a cada enemigo visible y a 2\" o menos (tirada por separado) y queda incapacitado." }
    ],
    "ploys": [
      { "id": "legion-of-the-damned-strat-1", "name": "Bólteres de la condenación", "kind": "strategy", "cpCost": 1, "description": "Al disparar con pistola bólter o bólter, esas armas ganan Letal 5+ si el Pyromortis del operativo es igual o mayor que el LPA del objetivo." },
      { "id": "legion-of-the-damned-strat-2", "name": "Malicia ardiente", "kind": "strategy", "cpCost": 1, "description": "Ganas puntos de Malicia iguales al punto de inflexión (máximo 4). Al disparar o combatir, tras tirar y antes de repetir, si tus éxitos son menos que el Pyromortis del operativo puedes gastar uno para repetir un dado. Se pierden al final del punto de inflexión." },
      { "id": "legion-of-the-damned-strat-3", "name": "Aparecidos inmortales", "kind": "strategy", "cpCost": 1, "description": "Un operativo recupera tantas heridas como su nivel de Pyromortis." },
      { "id": "legion-of-the-damned-strat-4", "name": "Fuerza sobrenatural", "kind": "strategy", "cpCost": 1, "description": "Las armas CaC ganan +1 Atq al combatir (máximo 5)." },
      { "id": "legion-of-the-damned-fire-5", "name": "Infundir terror", "kind": "firefight", "cpCost": 1, "description": "Tras incapacitar a un enemigo, otro enemigo visible y a 3\" o menos de él resta 1 a su LPA hasta el final de su siguiente activación." },
      { "id": "legion-of-the-damned-fire-6", "name": "Mártires eternos", "kind": "firefight", "cpCost": 1, "description": "Al final de una activación con orden En guardia y sin haber fallado la prueba de desmaterialización: inflige 1D3 de daño psíquico al operativo y a cada enemigo visible y a 2\" o menos (tirada por separado)." },
      { "id": "legion-of-the-damned-fire-7", "name": "Formas espectrales", "kind": "firefight", "cpCost": 1, "description": "Al moverse resta 2\" a su Mov pero ignora el terreno, terminando en una posición válida." },
      { "id": "legion-of-the-damned-fire-8", "name": "La ira del Emperador", "kind": "firefight", "cpCost": 1, "description": "Tras tirar ataques al disparar, combatir o replicar contra un enemigo en tu territorio, sus armas ganan Incesante (Implacable en su lugar si se materializó en esta activación)." }
    ],
    "operatives": [
      {
        "id": "legion-of-the-damned-sergeant",
        "name": "Sargento Legionario",
        "codename": "",
        "role": "Líder espectral",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 13,
        "baseMm": 32,
        "portraitUrl": "/operatives/legion-of-the-damned/op-of-01.jpg",
        "weapons": [
          { "id": "legion-of-the-damned-sergeant-w1", "name": "Pistola bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\""] },
          { "id": "legion-of-the-damned-sergeant-w2", "name": "Pistola de plasma (normal)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 5, "rules": ["Alcance 8\"", "Penetración 1"] },
          { "id": "legion-of-the-damned-sergeant-w3", "name": "Pistola de plasma (sobrecarga)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Alcance 8\"", "Sobrecalentamiento", "Letal 5+", "Penetración 1"] },
          { "id": "legion-of-the-damned-sergeant-w4", "name": "Hoja llameante", "kind": "melee", "atk": 5, "hit": 3, "dmgNormal": 4, "dmgCrit": 6, "rules": ["Letal 5+"] },
          { "id": "legion-of-the-damned-sergeant-w5", "name": "Espada sierra", "kind": "melee", "atk": 5, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": [] }
        ],
        "rules": [
          { "name": "Asidero en la realidad", "description": "Su Pyromortis sube 1. Al contraactuar puede cambiar de orden antes de actuar." },
          { "name": "Halo de hierro", "description": "Una vez por batalla ignora un daño normal." }
        ],
        "keywords": ["Legión de los Condenados", "Imperium", "Líder espectral"]
      },
      {
        "id": "legion-of-the-damned-gunner",
        "name": "Artillero Legionario",
        "codename": "",
        "role": "Especialista en armas",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/legion-of-the-damned/op-of-02.jpg",
        "weapons": [
          { "id": "legion-of-the-damned-gunner-w1", "name": "Pistola bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\""] },
          { "id": "legion-of-the-damned-gunner-w2", "name": "Rifle de fusión", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 6, "dmgCrit": 3, "rules": ["Alcance 6\"", "Devastadora 4", "Penetración 2"] },
          { "id": "legion-of-the-damned-gunner-w3", "name": "Rifle de plasma (normal)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 6, "rules": ["Penetración 1"] },
          { "id": "legion-of-the-damned-gunner-w4", "name": "Rifle de plasma (sobrecarga)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 5, "dmgCrit": 6, "rules": ["Sobrecalentamiento", "Letal 5+", "Penetración 1"] },
          { "id": "legion-of-the-damned-gunner-w5", "name": "Armas espectrales", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Brutal"] }
        ],
        "rules": [],
        "keywords": ["Legión de los Condenados", "Imperium", "Especialista en armas"]
      },
      {
        "id": "legion-of-the-damned-ancient",
        "name": "Ancestral Legionario",
        "codename": "",
        "role": "Portaestandarte espectral",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/legion-of-the-damned/op-of-03.jpg",
        "weapons": [
          { "id": "legion-of-the-damned-ancient-w1", "name": "Bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": [] },
          { "id": "legion-of-the-damned-ancient-w2", "name": "Armas espectrales", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Brutal"] }
        ],
        "rules": [
          { "name": "Vexilla Mortis", "description": "Una vez por punto de inflexión, cuando un Legionario amigo visible y a 6\" o menos se activa o se materializa, puedes subir 1 su Pyromortis hasta el final del punto de inflexión." },
          { "name": "Portaicono", "description": "Para el control de marcadores su LPA cuenta como 1 más (no cambia su atributo)." }
        ],
        "keywords": ["Legión de los Condenados", "Imperium", "Portaestandarte espectral"]
      },
      {
        "id": "legion-of-the-damned-incinerator",
        "name": "Incinerador Legionario",
        "codename": "",
        "role": "Portador de llamas",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/legion-of-the-damned/op-of-04.jpg",
        "weapons": [
          { "id": "legion-of-the-damned-incinerator-w1", "name": "Pistola bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\""] },
          { "id": "legion-of-the-damned-incinerator-w2", "name": "Lanzallamas pesado (normal)", "kind": "ranged", "atk": 5, "hit": 2, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Alcance 8\"", "Pesada (solo Reposición)", "Saturación", "Ráfaga 2\""] },
          { "id": "legion-of-the-damned-incinerator-w3", "name": "Lanzallamas pesado (diluvio)", "kind": "ranged", "atk": 4, "hit": 2, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Alcance 4\"", "Pesada (solo Reposición)", "Saturación", "Buscar ligera", "Ráfaga 0\""] },
          { "id": "legion-of-the-damned-incinerator-w4", "name": "Armas espectrales", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Brutal"] }
        ],
        "rules": [
          { "name": "Vanguardia ardiente", "description": "Al materializarse ignora Pesada en sus armas durante esa activación." },
          { "name": "Torrente 0\"", "description": "Nota de arma: no permite objetivos secundarios, pero cuenta como Ráfaga para otras reglas." }
        ],
        "keywords": ["Legión de los Condenados", "Imperium", "Portador de llamas"]
      },
      {
        "id": "legion-of-the-damned-spectral-legionnaire",
        "name": "Legionario Espectral",
        "codename": "",
        "role": "Tropa espectral",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/legion-of-the-damned/op-of-05.jpg",
        "weapons": [
          { "id": "legion-of-the-damned-spectral-legionnaire-w1", "name": "Bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": [] },
          { "id": "legion-of-the-damned-spectral-legionnaire-w2", "name": "Armas espectrales", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Brutal"] }
        ],
        "rules": [
          { "name": "Venganza llameante", "description": "Al materializarse puedes elegir una: hacer un Correr en vez de Reposicionar, o subir 1 su Pyromortis hasta el final de la activación." }
        ],
        "keywords": ["Legión de los Condenados", "Imperium", "Tropa espectral"]
      }
    ]
  },
  "legionaries": {
    "slug": "legionaries",
    "teamSize": 6,
    "archetypesEs": "Seguridad / Buscar y destruir",
    "factionRules": [
      {
        "name": "Marcas del Caos",
        "description": "Al elegir cada agente le das para la batalla una palabra clave: Khorne, Nurgle, Slaanesh, Tzeentch o Indiviso (el Acólito de Balefire no puede ser Khorne). Khorne: sus armas cuerpo a cuerpo tienen Severo. Nurgle: cuando sufre daño Normal de 3 o más, tira 1D6: con 5+, resta 1. Slaanesh: suma 1\" a su Movimiento. Tzeentch: sus armas a distancia tienen Severo. Indiviso: al disparar, combatir o replicar contra un enemigo a 6\" o menos, sus armas tienen Incesante."
      },
      {
        "name": "Astartes",
        "description": "En su activación cada agente puede hacer dos Disparar o dos Combatir; si dispara dos veces, al menos una con pistola bólter, bólter o pistola bólter mancillada. Puede contraactuar con cualquier orden."
      }
    ],
    "ploys": [
      {
        "id": "legionaries-strat-1",
        "name": "Sangre para el Dios de la Sangre",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un agente tuyo (salvo Khorne) combate, tu primer golpe de la secuencia inflige 1 de daño más (máximo 7). Los de Khorne suman 1 a ambos daños de sus armas cuerpo a cuerpo (máximo 7)."
      },
      {
        "id": "legionaries-strat-2",
        "name": "Implacables",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo, las armas con Penetración 1 tienen Críticos de penetración 1. Los de Nurgle pueden ignorar los cambios de sus características por estar heridos (también las de sus armas)."
      },
      {
        "id": "legionaries-strat-5",
        "name": "Velocidad de mercurio",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Al combatir un agente tuyo que se movió en este punto de inflexión, las armas cuerpo a cuerpo del enemigo empeoran 1 su Impacto. Cuando disparan desde más de 6\" a un Slaanesh tuyo que se movió, las armas del enemigo empeoran 1 su Impacto. No se suma a estar herido."
      },
      {
        "id": "legionaries-strat-6",
        "name": "Hados volubles",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un agente tuyo dispara a un enemigo preparado, sus armas a distancia tienen Equilibrado. Cuando disparan a un Tzeentch tuyo preparado y retienes algún crítico en defensa, puedes retener un fallo como éxito normal."
      },
      {
        "id": "legionaries-fire-3",
        "name": "Carnicería sin fin",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un Khorne tuyo queda incapacitado al combatir o replicar, puede golpear con uno de sus éxitos sin resolver antes de ser retirado."
      },
      {
        "id": "legionaries-fire-4",
        "name": "Mutabilidad y cambio",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al activar un Tzeentch tuyo: suma 1 a su LPA hasta el final de la activación, pero no puede repetir la misma acción. Si es un Guerrero, su marca no se puede cambiar en este punto de inflexión."
      },
      {
        "id": "legionaries-fire-7",
        "name": "Aura maligna",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un Nurgle tuyo Dispara y elige blanco: hasta el final de la acción, sus armas a distancia tienen Penetración 1 contra enemigos a 3\" o menos de él (incluidos blancos secundarios)."
      },
      {
        "id": "legionaries-fire-8",
        "name": "Cautivación nauseabunda",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Durante la activación de un Slaanesh tuyo, antes o después de una acción: un enemigo visible a 4\" o menos resta 1 a su LPA hasta el final de su próxima activación."
      }
    ],
    "operatives": [
      {
        "id": "legionaries-aspiring-champion",
        "name": "Campeón Aspirante",
        "codename": "",
        "role": "Líder de escuadra del Caos",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 15,
        "baseMm": 32,
        "portraitUrl": "/operatives/legionaries/op-01.jpg",
        "weapons": [
          {
            "id": "legionaries-aspiring-champion-w1",
            "name": "Pistola de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "legionaries-aspiring-champion-w2",
            "name": "Pistola de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "legionaries-aspiring-champion-w3",
            "name": "Pistola bólter corrompida",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "legionaries-aspiring-champion-w4",
            "name": "Puño de energía",
            "kind": "melee",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 7,
            "rules": [
              "Brutal"
            ]
          },
          {
            "id": "legionaries-aspiring-champion-w5",
            "name": "Maza de energía",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Choque"
            ]
          },
          {
            "id": "legionaries-aspiring-champion-w6",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "legionaries-aspiring-champion-w7",
            "name": "Espada sierra corrompida",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "En los ojos de los dioses", "description": "Una vez por activación, si incapacita a un enemigo, suma 1 a su LPA hasta el final de esa activación." }
        ],
        "keywords": [
          "Legionarios",
          "Caos",
          "Líder de escuadra del Caos"
        ]
      },
      {
        "id": "legionaries-chosen",
        "name": "Elegido",
        "codename": "",
        "role": "Campeón duelista marcado por el Caos",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 15,
        "baseMm": 32,
        "portraitUrl": "/operatives/legionaries/op-02.jpg",
        "weapons": [
          {
            "id": "legionaries-chosen-w1",
            "name": "Pistola de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "legionaries-chosen-w2",
            "name": "Pistola de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "legionaries-chosen-w3",
            "name": "Pistola bólter corrompida",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "legionaries-chosen-w4",
            "name": "Hoja demoniaca",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 7,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Aura demoníaca", "description": "Cuando un enemigo en su alcance de control quiera Retroceder, puedes tirar 1D6: con 3+ no puede hacerlo en esa activación o contraacción (recupera el PA)." },
          { "name": "Devorar almas", "description": "Tras combatir o contraatacar, si sigue en pie e incapacitó a un enemigo en esa secuencia, recupera hasta 1D3+1 heridas." }
        ],
        "keywords": [
          "Legionarios",
          "Caos",
          "Campeón duelista marcado por el Caos"
        ]
      },
      {
        "id": "legionaries-balefire-acolyte",
        "name": "Acolito del Fuego Funesto",
        "codename": "",
        "role": "Hechicero piromante de batalla",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/legionaries/op-03.jpg",
        "weapons": [
          {
            "id": "legionaries-balefire-acolyte-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "legionaries-balefire-acolyte-w2",
            "name": "Estallido ígneo",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Psíquica",
              "Área 2\"",
              "1\" Devastadora 1",
              "Saturación"
            ]
          },
          {
            "id": "legionaries-balefire-acolyte-w3",
            "name": "Sifón de vida",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Psíquica",
              "Saturación",
              "Drenar vida*"
            ]
          },
          {
            "id": "legionaries-balefire-acolyte-w4",
            "name": "Daga cruel",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Psíquica",
              "Desgarradora",
              "Drenar vida*"
            ]
          }
        ],
        "rules": [
          { "name": "Sifón de vida", "description": "Al elegir un arma con esta regla, una vez por punto de inflexión, elige un Legionario amigo visible a 6\" o menos: por cada dado que inflija daño recupera 1 herida, o 1D3 si es un éxito crítico." }
        ],
        "keywords": [
          "Legionarios",
          "Caos",
          "Hechicero piromante de batalla"
        ]
      },
      {
        "id": "legionaries-anointed",
        "name": "Ungido",
        "codename": "",
        "role": "Asaltante poseído por demonio",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/legionaries/op-04.jpg",
        "weapons": [
          {
            "id": "legionaries-anointed-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "legionaries-anointed-w2",
            "name": "Garra demoniaca",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Desatar al demonio", "description": "Una vez por batalla, al activarse. Hasta el final de la batalla: no puede Recoger marcadores ni hacer acciones de misión, salvo Brecha y accionar escotillas (si lleva uno, lo coloca por 0 PA); el daño normal o crítico de 4 o más le inflige 1 menos, sin acumularse con la Marca de Nurgle; y su garra demoníaca gana Incesante y Letal 5+." }
        ],
        "keywords": [
          "Legionarios",
          "Caos",
          "Asaltante poseído por demonio"
        ]
      },
      {
        "id": "legionaries-shrivetalon",
        "name": "Desollador",
        "codename": "",
        "role": "Acechante y terrorista de combate cercano",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/legionaries/op-05.jpg",
        "weapons": [
          {
            "id": "legionaries-shrivetalon-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "legionaries-shrivetalon-w2",
            "name": "Hojas desolladoras",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Reflejos crueles", "description": "Al contraatacar, resuelve su dado primero." },
          { "name": "Desmembramiento horripilante", "description": "Al incapacitar a un enemigo combatiendo o contraatacando, elige otro enemigo visible a 3\" o menos de él o del caído: resta 1 a su LPA hasta el final de su próxima activación." },
          { "name": "Marca macabra", "description": "2 PA, una vez por batalla: coloca tu marcador en su alcance de control. Los enemigos a 3\" o menos de él gastan 1 PA más para Recoger marcador y hacer acciones de misión y, al determinar el control, su LPA total cuenta como 1 menos. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Legionarios",
          "Caos",
          "Acechante y terrorista de combate cercano"
        ]
      },
      {
        "id": "legionaries-butcher",
        "name": "Carnicero",
        "codename": "",
        "role": "Especialista en asalto brutal",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/legionaries/op-06.jpg",
        "weapons": [
          {
            "id": "legionaries-butcher-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "legionaries-butcher-w2",
            "name": "Hacha sierra a dos manos",
            "kind": "melee",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 7,
            "rules": [
              "Brutal"
            ]
          }
        ],
        "rules": [
          { "name": "Embestida devastadora", "description": "Al combatir o contraatacar, los enemigos no pueden apoyar. Al final de cada activación o contraacción enemiga, puede Cargar gratis hasta 2\" (cambiando a En guardia si hace falta) para terminar en el alcance de control de un enemigo que esté a 2\" o menos." }
        ],
        "keywords": [
          "Legionarios",
          "Caos",
          "Especialista en asalto brutal"
        ]
      },
      {
        "id": "legionaries-gunner",
        "name": "Legionario Artillero",
        "codename": "",
        "role": "Especialista en armas especiales",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/legionaries/op-07.jpg",
        "weapons": [
          {
            "id": "legionaries-gunner-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "legionaries-gunner-w2",
            "name": "Lanzallamas",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\"",
              "Saturación",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "legionaries-gunner-w3",
            "name": "Rifle de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "legionaries-gunner-w4",
            "name": "Rifle de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "legionaries-gunner-w5",
            "name": "Rifle de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "legionaries-gunner-w6",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Legionarios",
          "Caos",
          "Especialista en armas especiales"
        ]
      },
      {
        "id": "legionaries-warrior",
        "name": "Guerrero Legionario",
        "codename": "",
        "role": "Infanteria veterana del Caos",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/legionaries/op-08.jpg",
        "weapons": [
          {
            "id": "legionaries-warrior-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "legionaries-warrior-w2",
            "name": "Bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "legionaries-warrior-w3",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "legionaries-warrior-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Pacto infernal", "description": "Una vez por batalla, al activarse un Guerrero Legionario amigo, puedes cambiar su Marca del Caos." }
        ],
        "keywords": [
          "Legionarios",
          "Caos",
          "Infanteria veterana del Caos"
        ]
      },
      {
        "id": "legionaries-heavy-gunner",
        "name": "Artillero Pesado",
        "codename": "",
        "role": "Especialista en armas pesadas",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/legionaries/op-16.jpg",
        "weapons": [
          {
            "id": "legionaries-heavy-gunner-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "legionaries-heavy-gunner-w2",
            "name": "Bólter pesado (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Reposición)",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "legionaries-heavy-gunner-w3",
            "name": "Bólter pesado (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Reposición)",
              "Críticos de penetración 1",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "legionaries-heavy-gunner-w4",
            "name": "Lanzamisiles (fragmentación)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Área 2\"",
              "Pesada (solo Reposición)"
            ]
          },
          {
            "id": "legionaries-heavy-gunner-w5",
            "name": "Lanzamisiles (perforante)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 7,
            "rules": [
              "Pesada (solo Reposición)",
              "Penetración 1"
            ]
          },
          {
            "id": "legionaries-heavy-gunner-w6",
            "name": "Cañón segador (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Pesada (solo Reposición)",
              "Castigador"
            ]
          },
          {
            "id": "legionaries-heavy-gunner-w7",
            "name": "Cañón segador (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Pesada (solo Reposición)",
              "Castigador",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "legionaries-heavy-gunner-w8",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Legionarios",
          "Caos",
          "Especialista en armas pesadas"
        ]
      },
      {
        "id": "legionaries-icon-bearer",
        "name": "Portaicono",
        "codename": "",
        "role": "Portaestandarte del Caos",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/legionaries/op-17.jpg",
        "weapons": [
          {
            "id": "legionaries-icon-bearer-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "legionaries-icon-bearer-w2",
            "name": "Bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "legionaries-icon-bearer-w3",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "legionaries-icon-bearer-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Portaicono",
            "description": "Al determinar el control de un marcador, su LPA cuenta como 1 más."
          },
          {
            "name": "Favorecido por los Dioses Oscuros",
            "description": "En la preparación de cada fase de estrategia, si controla un objetivo sin profanar, queda profanado para toda la batalla y ganas 1 PM. No si alguien ya profanó un objetivo que sigue profanado por este mismo marcador."
          }
        ],
        "keywords": [
          "Legionarios",
          "Caos",
          "Portaestandarte del Caos"
        ]
      }
    ]
  },
  "mandrakes": {
    "slug": "mandrakes",
    "teamSize": 9,
    "archetypesEs": "Infiltración / Reconocimiento",
    "factionRules": [
      { "name": "En las Sombras", "description": "Un operativo está en sombra si está a 1\" o menos de terreno Pesado que no sea más bajo que él, si su peana está bajo terreno elevado, o si tiene un marcador de Portal de Sombras en su alcance de control." },
      { "name": "Golpe al Alma", "description": "Regla de arma: los dados de defensa se comparan con el LPA del objetivo; resultados iguales o menores son éxitos, mayores fallan, un 1 es siempre crítico y un 6 siempre falla. Prevalece sobre reglas que cambian cómo se retienen resultados; una bajada de LPA por Aturdidor en la misma secuencia no cuenta. Si el objetivo no tiene LPA (p. ej. NEMESIS), cuenta como 4." },
      { "name": "Pasaje de Sombras", "description": "Una vez por punto de inflexión, una Mandrágora en sombra que hace Reposicionar se retira y se vuelve a colocar en otro lugar en sombra. No puede quedar en alcance de control enemigo ni ser objetivo válido de un enemigo, y no puede Disparar ni Combatir hasta el siguiente punto de inflexión." },
      { "name": "Entidades Umbrías", "description": "Quien dispara a una Mandrágora ignora Penetración; una Mandrágora en sombra mejora 1 su Salv." }
    ],
    "ploys": [
      { "id": "mandrakes-strat-1", "name": "Horror Reptante", "kind": "strategy", "cpCost": 1, "description": "Tras una activación enemiga, una Mandrágora con orden Oculto hace un Correr gratis que empieza y termina en sombra. No en el punto de inflexión 1; cada Mandrágora, una vez por punto de inflexión." },
      { "id": "mandrakes-strat-2", "name": "Manto Crepuscular", "kind": "strategy", "cpCost": 1, "description": "Cuando disparan a una Mandrágora en sombra, conserva un dado de defensa como éxito normal." },
      { "id": "mandrakes-strat-3", "name": "Filo en la Oscuridad", "kind": "strategy", "cpCost": 1, "description": "Las Mandrágoras con orden Oculto pueden Cargar si empiezan o terminan en sombra." },
      { "id": "mandrakes-strat-4", "name": "Pesadilla Ineludible", "kind": "strategy", "cpCost": 1, "description": "Una Mandrágora en sombra repite un dado de ataque al disparar, combatir o replicar." },
      { "id": "mandrakes-fire-5", "name": "Escurrirse de la Vista", "kind": "firefight", "cpCost": 1, "description": "Al final de la activación de cualquier operativo, una Mandrágora en sombra con orden En guardia pasa a orden Oculto." },
      { "id": "mandrakes-fire-6", "name": "Festín de Almas", "kind": "firefight", "cpCost": 1, "description": "Tras atacar a un enemigo a 6\" o menos, recupera heridas igual al LPA del enemigo por cada dado de ataque que le hizo daño." },
      { "id": "mandrakes-fire-7", "name": "Ningún Lugar donde Esconderse", "kind": "firefight", "cpCost": 1, "description": "Durante una acción de movimiento puede atravesar terreno (con límites en la Carga)." },
      { "id": "mandrakes-fire-8", "name": "Mordisco de la Sombra", "kind": "firefight", "cpCost": 1, "description": "Cuando un enemigo carga y combate contra una Mandrágora en sombra, la Mandrágora resuelve el primer dado de ataque." }
    ],
    "operatives": [
      {
        "id": "mandrakes-nightfiend",
        "name": "Acechante Nocturno",
        "codename": "",
        "role": "Líder espectral de la oscuridad",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/mandrakes/op-01.jpg",
        "weapons": [
          {
            "id": "mandrakes-nightfiend-w1",
            "name": "Ráfaga funesta",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Golpe al alma*"
            ]
          },
          {
            "id": "mandrakes-nightfiend-w2",
            "name": "Hoja espectral",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Susurros Desgarradores", "description": "Cuando un enemigo a 6\" o menos va a activarse, tira 1D6: si supera su LPA, no puede activarse en esa activación. No sobre un enemigo al que ya interrumpiste con esta regla o con Foco Obsesivo en este punto de inflexión, ni sin otro enemigo elegible." },
          { "name": "Oubliex", "description": "Se activa al prepararse o al incapacitar a un enemigo con la hoja espectral. Activo: ante un dado de ataque que le haría daño, con 5+ en 1D6 ignora ese daño y se desactiva." }
        ],
        "keywords": [
          "Mandrágoras",
          "Xenos",
          "Líder espectral de la oscuridad"
        ]
      },
      {
        "id": "mandrakes-abyssal",
        "name": "Abisal",
        "codename": "",
        "role": "Lanzador de fuego espectral",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/mandrakes/op-02.jpg",
        "weapons": [
          {
            "id": "mandrakes-abyssal-w1",
            "name": "Oleada funesta (explosión)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Área 2\"",
              "Golpe al alma*"
            ]
          },
          {
            "id": "mandrakes-abyssal-w2",
            "name": "Oleada funesta (quemadura)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+",
              "Golpe al alma*"
            ]
          },
          {
            "id": "mandrakes-abyssal-w3",
            "name": "Hoja de acero tenue",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Fuego Funesto", "description": "Las Mandrágoras que disparan a un enemigo con tu ficha de Fuego Funesto ganan +1 a ambos daños y Saturación; quien dispare a una Mandrágora con tu ficha resta 1 a ambos daños (mín. 1)." },
          { "name": "Envolver en Fuego Funesto", "description": "Un operativo visible recibe tu ficha de Fuego Funesto hasta la siguiente activación del Abisal, su caída o repetir la acción. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Mandrágoras",
          "Xenos",
          "Lanzador de fuego espectral"
        ]
      },
      {
        "id": "mandrakes-chooser-of-the-flesh",
        "name": "Selector de la Carne",
        "codename": "",
        "role": "Verdugo cazador de almas",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/mandrakes/op-03.jpg",
        "weapons": [
          {
            "id": "mandrakes-chooser-of-the-flesh-w1",
            "name": "Ráfaga funesta",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Golpe al alma*"
            ]
          },
          {
            "id": "mandrakes-chooser-of-the-flesh-w2",
            "name": "Hoja funesta",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Brutal",
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Cosecha de Almas", "description": "Ganas 1 punto por enemigo que incapacite con Coleccionista de Piezas o la hoja funesta (2 si ese enemigo tenía LPA 3+). Al activarse una Mandrágora gasta 1 para darle +1 LPA el resto de la batalla o recuperar hasta 2D3 heridas." },
          { "name": "Coleccionista de Piezas", "description": "Si un enemigo hace Retroceder desde su alcance de control, antes de que mueva le inflige 2D3 de daño." }
        ],
        "keywords": [
          "Mandrágoras",
          "Xenos",
          "Verdugo cazador de almas"
        ]
      },
      {
        "id": "mandrakes-dirgemaw",
        "name": "Fauces del Lamento",
        "codename": "",
        "role": "Emisario de terror psíquico",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/mandrakes/op-04.jpg",
        "weapons": [
          {
            "id": "mandrakes-dirgemaw-w1",
            "name": "Ráfaga funesta",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Golpe al alma*"
            ]
          },
          {
            "id": "mandrakes-dirgemaw-w2",
            "name": "Grito aterrador",
            "kind": "ranged",
            "atk": 5,
            "hit": 2,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": [
              "Alcance 6\"",
              "Devastadora 2",
              "Buscar ligera",
              "Aturdidor",
              "Golpe al alma*"
            ]
          },
          {
            "id": "mandrakes-dirgemaw-w3",
            "name": "Hoja de acero tenue",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Foco Obsesivo", "description": "Gambito estratégico: marca un enemigo hasta la siguiente fase de Estrategia; cuando el rival vaya a activarlo, este Dirgemaw (si está preparado) se activa antes y debe dispararle o combatirle (si no puede, su activación se cancela). No sobre un enemigo al que intentaste frenar con Susurros Desgarradores en este punto de inflexión." },
          { "name": "Proyección Pareidólica", "description": "Un enemigo objetivo válido o en sombra empeora 1 el Imp de sus armas y tiene -2\" de Mov hasta la siguiente activación del Dirgemaw (no acumulable con estar herido). No en alcance de control enemigo, salvo que el único enemigo sea el elegido." }
        ],
        "keywords": [
          "Mandrágoras",
          "Xenos",
          "Emisario de terror psíquico"
        ]
      },
      {
        "id": "mandrakes-shadeweaver",
        "name": "Tejesombras",
        "codename": "",
        "role": "Tejedor de portales de sombra",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/mandrakes/op-05.jpg",
        "weapons": [
          {
            "id": "mandrakes-shadeweaver-w1",
            "name": "Ráfaga funesta",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Golpe al alma*"
            ]
          },
          {
            "id": "mandrakes-shadeweaver-w2",
            "name": "Hoja de acero tenue",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Portal de Sombras", "description": "Al Reposicionar con Pasaje de Sombras deja marcadores de Portal de Sombras en el origen y el destino; otras Mandrágoras pueden usar Pasaje de Sombras entre ellos." },
          { "name": "Tejer Oscuridad", "description": "Coloca una zona de humo como una granada de humo que no se retira al siguiente punto de inflexión. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Mandrágoras",
          "Xenos",
          "Tejedor de portales de sombra"
        ]
      },
      {
        "id": "mandrakes-warrior",
        "name": "Guerrero Mandrako",
        "codename": "",
        "role": "Acechante dimensional de sombras",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/mandrakes/op-06.jpg",
        "weapons": [
          {
            "id": "mandrakes-warrior-w1",
            "name": "Ráfaga funesta",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Golpe al alma*"
            ]
          },
          {
            "id": "mandrakes-warrior-w2",
            "name": "Hoja de acero tenue",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Guerrero Sombrío", "description": "En sombra, el daño crítico de su hoja de acero tenue sube 1." }
        ],
        "keywords": [
          "Mandrágoras",
          "Xenos",
          "Acechante dimensional de sombras"
        ]
      }
    ]
  },
  "murderwing": {
    "slug": "murderwing",
    "teamSize": 6,
    "archetypesEs": "",
    "factionRules": [
      { "name": "Retrorreactor", "description": "Al hacer Carga, Retroceder o Reposicionar en su activación, al inicio de cualquier tramo recto (sin parte de la peana bajo terreno elevado) puede usar impulso: se retira y se coloca totalmente dentro de una distancia horizontal a tu elección (redondeada a la pulgada superior), que cuenta para el movimiento de la acción; no puede quedar bajo terreno elevado. Salvo en Carga, no puede quedar en alcance de control enemigo. Si usa impulso en una Carga, su movimiento permitido no puede pasar de 7\". En espacios cerrados no atraviesa muros ni escotillas." },
      { "name": "Acciones de BOOST", "description": "Solo una acción de impulso por activación. La zona de impulso es el área horizontal entre su posición y la posición desde la que usó impulso; los enemigos con parte de la peana bajo terreno elevado quedan fuera." },
      { "name": "Astartes", "description": "Cada operativo puede hacer dos Disparar o dos Combatir por activación; si dispara dos veces, al menos una con pistola bólter. Puede contraatacar con cualquier orden." },
    ],
    "ploys": [
      { "id": "murderwing-strat-1", "name": "Sacrificar al débil", "kind": "strategy", "cpCost": 1, "description": "Al disparar o combatir, tus armas ganan Castigador contra objetivos al menos 2\" más abajo, con el LPA reducido o que ya habían perdido heridas al inicio de la activación o contraataque." },
      { "id": "murderwing-strat-2", "name": "Pesadilla en las alturas", "kind": "strategy", "cpCost": 1, "description": "Cuando disparan a uno de tus operativos que está al menos 2\" sobre el suelo o que usó impulso este punto de inflexión, puedes repetir un dado de defensa." },
      { "id": "murderwing-strat-3", "name": "Depredadores desde arriba", "kind": "strategy", "cpCost": 1, "description": "Tus armas ganan Equilibrado mientras el operativo está al menos 2\" sobre el suelo, y durante la activación en que usa impulso." },
      { "id": "murderwing-strat-4", "name": "Infundir miedo", "kind": "strategy", "cpCost": 1, "description": "Cuando uno de tus operativos combate (no al replicar), cada daño normal de 3 o más que recibe se reduce en 1." },
      { "id": "murderwing-fire-5", "name": "Descenso asesino", "kind": "firefight", "cpCost": 1, "description": "Cuando un enemigo termina una Carga, Correr, Retroceder o Reposicionar a 3\" o menos en horizontal y más de 2\" por debajo de uno de tus operativos (en espacios cerrados: a 2\" o menos y en una sala distinta de donde empezó la acción), interrumpe: este hace una Carga gratis que debe acabar en su alcance de control (si no puede, el ardid no se usa)." },
      { "id": "murderwing-fire-6", "name": "Honor olvidado", "kind": "firefight", "cpCost": 1, "description": "Al resolver un crítico al combatir o replicar, en vez de golpear o bloquear puedes terminar la secuencia y hacer un Retroceder gratis de hasta 3\" (si se impide, no recuperas los PM)." },
      { "id": "murderwing-fire-7", "name": "Narcisismo malicioso", "kind": "firefight", "cpCost": 1, "description": "Cuando te toca activar y solo te queda un operativo preparado: hasta el final del punto de inflexión, mientras tengas menos preparados que el rival, puedes saltarte activaciones. No puedes contraatacar hasta que ese operativo quede agotado." },
      { "id": "murderwing-fire-8", "name": "Alas de oscuridad", "kind": "firefight", "cpCost": 1, "description": "Al usar impulso en Retroceder o Reposicionar suma hasta 3\", pero ese operativo no puede disparar, combatir ni usar Tajo hasta el siguiente punto de inflexión. No en el punto de inflexión 1 ni para alargar el movimiento de 4\" del Garra Disforme." }
    ],
    "operatives": [
      {
        "id": "murderwing-chaos-lord",
        "name": "Señor del Caos",
        "codename": "",
        "role": "Líder alado",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 15,
        "baseMm": 40,
        "portraitUrl": "/operatives/murderwing/op-of-01.jpg",
        "weapons": [
          { "id": "murderwing-chaos-lord-w1", "name": "Pistola bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\""] },
          { "id": "murderwing-chaos-lord-w2", "name": "Pistola de plasma (normal)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 5, "rules": ["Alcance 8\"", "Penetración 1"] },
          { "id": "murderwing-chaos-lord-w3", "name": "Pistola de plasma (sobrecarga)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Alcance 8\"", "Sobrecalentamiento", "Letal 5+", "Penetración 1"] },
          { "id": "murderwing-chaos-lord-w4", "name": "Garra relámpago", "kind": "melee", "atk": 5, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Letal 5+", "Desgarradora"] },
          { "id": "murderwing-chaos-lord-w5", "name": "Puño de energía", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 5, "dmgCrit": 7, "rules": ["Brutal", "Choque"] },
          { "id": "murderwing-chaos-lord-w6", "name": "Arma de energía", "kind": "melee", "atk": 5, "hit": 3, "dmgNormal": 4, "dmgCrit": 6, "rules": ["Letal 5+"] },
          { "id": "murderwing-chaos-lord-w7", "name": "Garras relámpago reliquia", "kind": "melee", "atk": 5, "hit": 3, "dmgNormal": 4, "dmgCrit": 6, "rules": ["Incesante", "Letal 5+", "Desgarradora"] }
        ],
        "rules": [
          { "name": "Senda de la condenación", "description": "Empieza con 1 punto de Condenación. Una vez por acción puede intentar una Bendición: tira 1D6 contra sus puntos; si sale más, se resuelve y gana 1 punto; si sale igual, nada; si sale menos, sufre tanto daño como sus puntos. Con 6 puntos se resuelve sin tirar. Bendiciones: ignorar daño igual a sus puntos cuando un dado le haría 3+; o al golpear en CaC sumar daño igual a sus puntos." }
        ],
        "keywords": ["Ala Asesina", "Caos", "Líder alado"]
      },
      {
        "id": "murderwing-chaos-champion",
        "name": "Campeón del Caos",
        "codename": "",
        "role": "Duelista de los Dioses",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/murderwing/op-of-02.jpg",
        "weapons": [
          { "id": "murderwing-chaos-champion-w1", "name": "Pistola bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\""] },
          { "id": "murderwing-chaos-champion-w2", "name": "Pistola de plasma (normal)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 5, "rules": ["Alcance 8\"", "Penetración 1"] },
          { "id": "murderwing-chaos-champion-w3", "name": "Pistola de plasma (sobrecarga)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Alcance 8\"", "Sobrecalentamiento", "Letal 5+", "Penetración 1"] },
          { "id": "murderwing-chaos-champion-w4", "name": "Puño de energía", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 5, "dmgCrit": 7, "rules": ["Brutal", "Choque"] },
          { "id": "murderwing-chaos-champion-w5", "name": "Arma de energía", "kind": "melee", "atk": 5, "hit": 3, "dmgNormal": 4, "dmgCrit": 6, "rules": ["Letal 5+"] }
        ],
        "rules": [
          { "name": "Campeón del Caos", "description": "Gambito estratégico: quita tu ficha de Desafío del enemigo que la tenga y dásela a otro. Al combatir o replicar contra ese enemigo, sus armas CaC ganan a elegir Equilibrado, Brutal, Castigador, Severo o Choque durante la secuencia." },
          { "name": "Senda de la gloria", "description": "Cuando incapacita a un enemigo con tu ficha de Desafío, ganas 1 PM." }
        ],
        "keywords": ["Ala Asesina", "Caos", "Duelista de los Dioses"]
      },
      {
        "id": "murderwing-curseclaw",
        "name": "Garra Maldita",
        "codename": "",
        "role": "Mutante de presa",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/murderwing/op-of-03.jpg",
        "weapons": [
          { "id": "murderwing-curseclaw-w1", "name": "Pistola bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\""] },
          { "id": "murderwing-curseclaw-w2", "name": "Garras mutadas", "kind": "melee", "atk": 5, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Desgarradora"] }
        ],
        "rules": [
          { "name": "Ataque frenético", "description": "Si queda incapacitado durante un Combatir, puede golpear con uno de tus éxitos sin resolver antes de retirarlo." },
          { "name": "Arrebatar", "description": "impulso tras colocarse en Retroceder o Reposicionar: elige un enemigo en su zona de impulso; ambos tiran 1D6 y suman sus Heridas; si ganas, mueves al enemigo a tu zona de impulso o control, no más lejos de lo que estaba.", "apCost": 1 }
        ],
        "keywords": ["Ala Asesina", "Caos", "Mutante de presa"]
      },
      {
        "id": "murderwing-depredator",
        "name": "Depredador",
        "codename": "",
        "role": "Carnicero con hacha sierra",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/murderwing/op-of-04.jpg",
        "weapons": [
          { "id": "murderwing-depredator-w1", "name": "Pistola bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\""] },
          { "id": "murderwing-depredator-w2", "name": "Gran hacha sierra", "kind": "melee", "atk": 5, "hit": 4, "dmgNormal": 5, "dmgCrit": 7, "rules": ["Brutal"] }
        ],
        "rules": [
          { "name": "Desmembramiento horrible", "description": "Al incapacitar a un enemigo combatiendo o replicando, otro enemigo visible y a 3\" de él o del caído resta 1 a su LPA hasta el final de su siguiente activación." },
          { "name": "Tajo", "description": "Inflige 2D3 de daño a cada otro operativo visible a 2\" (tirada por separado). No con orden Oculto ni en la misma activación que Corte desde arriba, Carga con garras o dos Combatir.", "apCost": 1 }
        ],
        "keywords": ["Ala Asesina", "Caos", "Carnicero con hacha sierra"]
      },
      {
        "id": "murderwing-huntmaster",
        "name": "Maestro Cazador",
        "codename": "",
        "role": "Señor de la manada",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/murderwing/op-of-05.jpg",
        "weapons": [
          { "id": "murderwing-huntmaster-w1", "name": "Pistola bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\""] },
          { "id": "murderwing-huntmaster-w2", "name": "Arma de energía", "kind": "melee", "atk": 5, "hit": 3, "dmgNormal": 4, "dmgCrit": 6, "rules": ["Letal 5+"] }
        ],
        "rules": [
          { "name": "Golpe desde arriba", "description": "impulso tras colocarse en Retroceder o Reposicionar: inflige 2D3+1 de daño a un enemigo en su zona de impulso.", "apCost": 1 },
          { "name": "Presa acorralada", "description": "Si un enemigo solo en su control va a hacer Retroceder, tira 2D6 (1D6 si el enemigo tiene más Heridas): con algún 4+ no puede hacerlo (no gasta PA)." }
        ],
        "keywords": ["Ala Asesina", "Caos", "Señor de la manada"]
      },
      {
        "id": "murderwing-raptor",
        "name": "Raptor",
        "codename": "",
        "role": "Asalto aéreo",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/murderwing/op-of-06.jpg",
        "weapons": [
          { "id": "murderwing-raptor-w1", "name": "Pistola bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\""] },
          { "id": "murderwing-raptor-w2", "name": "Pistola de plasma (normal)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 5, "rules": ["Alcance 8\"", "Penetración 1"] },
          { "id": "murderwing-raptor-w3", "name": "Pistola de plasma (sobrecarga)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Alcance 8\"", "Sobrecalentamiento", "Letal 5+", "Penetración 1"] },
          { "id": "murderwing-raptor-w4", "name": "Espada sierra", "kind": "melee", "atk": 5, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": [] }
        ],
        "rules": [
          { "name": "Emoción del vuelo", "description": "Cuando usa impulso en su activación puede quitar los cambios a su LPA e ignorar los cambios por estar herido hasta el final de la activación." }
        ],
        "keywords": ["Ala Asesina", "Caos", "Asalto aéreo"]
      },
      {
        "id": "murderwing-shrieker",
        "name": "Chillón",
        "codename": "",
        "role": "Portador de vocotransmisores",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/murderwing/op-of-07.jpg",
        "weapons": [
          { "id": "murderwing-shrieker-w1", "name": "Pistola bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\""] },
          { "id": "murderwing-shrieker-w2", "name": "Espada sierra", "kind": "melee", "atk": 5, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": [] }
        ],
        "rules": [
          { "name": "Alarido", "description": "Elige un enemigo visible a 6\" (o en su zona de impulso como acción de impulso; si hay enemigos en su control, uno de ellos): le inflige 1D3 de daño y resta 1 a su LPA hasta el final de su siguiente activación. No con orden Oculto.", "apCost": 1 },
          { "name": "Vocotransmisores modificados", "description": "Los enemigos a 3\" pagan 1 PA más por Recoger marcador y acciones de misión; y para el control de marcadores el LPA total enemigo cuenta 1 menos si alguno está a 3\"." }
        ],
        "keywords": ["Ala Asesina", "Caos", "Portador de vocotransmisores"]
      },
      {
        "id": "murderwing-skysear",
        "name": "Abrasacielos",
        "codename": "",
        "role": "Especialista en armas",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/murderwing/op-of-08.jpg",
        "weapons": [
          { "id": "murderwing-skysear-w1", "name": "Pistola bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\""] },
          { "id": "murderwing-skysear-w2", "name": "Lanzallamas", "kind": "ranged", "atk": 4, "hit": 2, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Alcance 8\"", "Saturación", "Ráfaga 2\""] },
          { "id": "murderwing-skysear-w3", "name": "Rifle de fusión", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 6, "dmgCrit": 3, "rules": ["Alcance 6\"", "Devastadora 4", "Penetración 2"] },
          { "id": "murderwing-skysear-w4", "name": "Rifle de plasma (normal)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 6, "rules": ["Penetración 1"] },
          { "id": "murderwing-skysear-w5", "name": "Rifle de plasma (sobrecarga)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 5, "dmgCrit": 6, "rules": ["Sobrecalentamiento", "Letal 5+", "Penetración 1"] },
          { "id": "murderwing-skysear-w6", "name": "Puños", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": [] }
        ],
        "rules": [],
        "keywords": ["Ala Asesina", "Caos", "Especialista en armas"]
      },
      {
        "id": "murderwing-warp-talon",
        "name": "Garra Disforme",
        "codename": "",
        "role": "Cazador de la disformidad",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/murderwing/op-of-09.jpg",
        "weapons": [
          { "id": "murderwing-warp-talon-w1", "name": "Garras relámpago", "kind": "melee", "atk": 5, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Incesante", "Letal 5+", "Desgarradora"] }
        ],
        "rules": [
          { "name": "Rasgar el velo", "description": "Puede empezar en la disformidad. En la primera fase de Tiroteo, al activarlo coloca tu marcador de Warp en tu territorio y queda agotado; en la segunda, aparece en tu zona de despliegue o en tu territorio disputando el marcador, y en esa activación no puede hacer más de dos acciones ni mover más de 4\". Hasta la siguiente fase de Estrategia está oscurecido para operativos a más de 3\"." }
        ],
        "keywords": ["Ala Asesina", "Caos", "Cazador de la disformidad"]
      }
    ]
  },
  "nemesis-claw": {
    "slug": "nemesis-claw",
    "teamSize": 6,
    "archetypesEs": "Infiltración / Buscar y destruir",
    "factionRules": [
      { "name": "Astartes", "description": "En cada activación puede hacer dos Disparar o dos Combatir; si dispara dos veces, al menos una con pistola bólter, bólter o pistola bólter con mira. Pueden contraactuar con cualquier orden." },
      { "name": "Vestidos de Medianoche", "description": "Cuando disparan a un operativo amigo, queda oscurecido si está a más de 8\" de los enemigos que lo ven y está a 1\" o menos de terreno Pesado que no sea más bajo que él, o tiene parte de su peana bajo terreno elevado." }
    ],
    "ploys": [
      { "id": "nemesis-claw-strat-1", "name": "Venimos a por Vosotros", "kind": "strategy", "cpCost": 1, "description": "Si la primera acción de su activación es Carga, al terminar ese movimiento, inflige D3 de daño a un enemigo en su alcance de control." },
      { "id": "nemesis-claw-strat-2", "name": "La Caza Negra", "kind": "strategy", "cpCost": 1, "description": "Repite un dado de ataque al disparar, combatir o replicar contra un enemigo que ya había perdido heridas al empezar la acción." },
      { "id": "nemesis-claw-strat-3", "name": "Vista de Presa", "kind": "strategy", "cpCost": 1, "description": "En un Disparar, las armas a distancia ganan Alcance 6\" y Buscar ligera." },
      { "id": "nemesis-claw-strat-4", "name": "Regreso a la Oscuridad", "kind": "strategy", "cpCost": 1, "description": "Retroceder o Reposicionar gratis (máx. 4\"), terminando junto a terreno Pesado o bajo elevado y no más cerca de enemigos." },
      { "id": "nemesis-claw-fire-5", "name": "Alarido Vox", "kind": "firefight", "cpCost": 1, "description": "Cuando un enemigo visible para un amigo va a activarse, tira 1D6: si supera su LPA no puede activarse en esa activación; si no, falla, recuperas los PM y no se repite ese punto de inflexión. Sin efecto si el rival no tiene otro operativo que pueda activar." },
      { "id": "nemesis-claw-fire-6", "name": "Muerte al Falso Emperador", "kind": "firefight", "cpCost": 1, "description": "Tras tirar ataques contra un operativo IMPERIUM, las armas ganan Incesante (Implacable si es ADEPTUS ASTARTES)." },
      { "id": "nemesis-claw-fire-7", "name": "Propensión al Asesinato", "kind": "firefight", "cpCost": 1, "description": "Tras incapacitar a un enemigo en su alcance de control, hace una Carga gratis (máx. 3\") o un Correr." },
      { "id": "nemesis-claw-fire-8", "name": "Luchador Sucio", "kind": "firefight", "cpCost": 1, "description": "Al replicar, resuelve un éxito antes del orden normal; no se resuelven más éxitos en esa secuencia." }
    ],
    "operatives": [
      {
        "id": "nemesis-claw-visionary",
        "name": "Visionario",
        "codename": "",
        "role": "Líder profético de los Amos de la Noche",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 15,
        "baseMm": 32,
        "portraitUrl": "/operatives/nemesis-claw/op-01.jpg",
        "weapons": [
          {
            "id": "nemesis-claw-visionary-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "nemesis-claw-visionary-w2",
            "name": "Pistola de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "nemesis-claw-visionary-w3",
            "name": "Pistola de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "nemesis-claw-visionary-w4",
            "name": "Hoja sierra de Nostramo",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          },
          {
            "id": "nemesis-claw-visionary-w5",
            "name": "Puño de energía",
            "kind": "melee",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 7,
            "rules": [
              "Brutal"
            ]
          },
          {
            "id": "nemesis-claw-visionary-w6",
            "name": "Maza de energía",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Choque"
            ]
          },
          {
            "id": "nemesis-claw-visionary-w7",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Presciencia", "description": "Gana D3 puntos de Presciencia en cada fase de Estrategia (se pierden al final del punto de inflexión). En Tiroteo, una vez por punto de inflexión cada uno: Foreboding (salta una activación amiga) o Portent (ignora un daño normal). No gana ni gasta si está incapacitado." },
          { "name": "Premonición", "description": "Gasta 1 punto de Presciencia para ganar 1 PM. Una vez por punto de inflexión; no en alcance de control enemigo." }
        ],
        "keywords": [
          "Garra Némesis",
          "Caos",
          "Líder profético de los Amos de la Noche"
        ]
      },
      {
        "id": "nemesis-claw-fearmonger",
        "name": "Sembrador del Miedo",
        "codename": "",
        "role": "Saboteador y alquimista del terror",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/nemesis-claw/op-02.jpg",
        "weapons": [
          {
            "id": "nemesis-claw-fearmonger-w1",
            "name": "Pistola bólter con mira (corto alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Letal 5+"
            ]
          },
          {
            "id": "nemesis-claw-fearmonger-w2",
            "name": "Pistola bólter con mira (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "nemesis-claw-fearmonger-w3",
            "name": "Vial de terrorquímica",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 0,
            "rules": [
              "Alcance 6\"",
              "Área 2\"",
              "Devastadora 3",
              "Limitada 1",
              "Saturación",
              "Terrorquímica*"
            ]
          },
          {
            "id": "nemesis-claw-fearmonger-w4",
            "name": "Hoja corrompida",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Terrorquímica*"
            ]
          }
        ],
        "rules": [
          { "name": "Terroquímica", "description": "Regla de arma: un crítico que causa daño da al objetivo una ficha de Terroquímica; al activarse un operativo con esa ficha sufre D3 de daño." },
          { "name": "Envenenar Objetivo", "description": "Pon tu ficha de Terroquímica en un marcador de objetivo que controle; el primer enemigo sin ficha que lo dispute sufre 2D3 de daño y recibe la ficha. No un marcador en el alcance de control de un enemigo ni uno que ya tenga ficha; no en alcance de control enemigo." }
        ],
        "keywords": [
          "Garra Némesis",
          "Caos",
          "Saboteador y alquimista del terror"
        ]
      },
      {
        "id": "nemesis-claw-ventrilokar",
        "name": "Ventrilokar",
        "codename": "",
        "role": "Portador de icono imitador de voces",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/nemesis-claw/op-03.jpg",
        "weapons": [
          {
            "id": "nemesis-claw-ventrilokar-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "nemesis-claw-ventrilokar-w2",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Portaestandarte", "description": "Su LPA cuenta 1 más para controlar marcadores." },
          { "name": "Mímica Inquietante", "description": "Psíquica: un enemigo a 6\" o menos sufre una opción (cada una una vez por batalla): -1 LPA hasta el final de su próxima activación, cambiar su orden, o un Correr gratis que tú diriges. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Garra Némesis",
          "Caos",
          "Portador de icono imitador de voces"
        ]
      },
      {
        "id": "nemesis-claw-skinthief",
        "name": "Ladrón de Pieles",
        "codename": "",
        "role": "Verdugo especializado en terror cuerpo a cuerpo",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/nemesis-claw/op-04.jpg",
        "weapons": [
          {
            "id": "nemesis-claw-skinthief-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "nemesis-claw-skinthief-w2",
            "name": "Guja sierra de Nostramo",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Desollarlos Vivos", "description": "Una vez por punto de inflexión, tras incapacitar a un enemigo en su alcance de control, elige otro enemigo visible y a 6\" o menos de él o del caído: hasta el siguiente punto de inflexión no controla marcadores ni hace Recoger marcador ni acciones de misión." },
          { "name": "Tirano de los Fosos de Desuello", "description": "Al combatir o replicar, el daño normal y crítico de 3 o más contra él se reduce en 1." }
        ],
        "keywords": [
          "Garra Némesis",
          "Caos",
          "Verdugo especializado en terror cuerpo a cuerpo"
        ]
      },
      {
        "id": "nemesis-claw-gunner",
        "name": "Artillero Garra Némesis",
        "codename": "",
        "role": "Especialista en fuego antiblindaje",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/nemesis-claw/op-05.jpg",
        "weapons": [
          {
            "id": "nemesis-claw-gunner-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "nemesis-claw-gunner-w2",
            "name": "Lanzallamas",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\"",
              "Saturación",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "nemesis-claw-gunner-w3",
            "name": "Rifle de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "nemesis-claw-gunner-w4",
            "name": "Rifle de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "nemesis-claw-gunner-w5",
            "name": "Rifle de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "nemesis-claw-gunner-w6",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Garra Némesis",
          "Caos",
          "Especialista en fuego antiblindaje"
        ]
      },
      {
        "id": "nemesis-claw-heavy-gunner",
        "name": "Artillero Pesado",
        "codename": "",
        "role": "Apoyo pesado de supresión",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/nemesis-claw/op-06.jpg",
        "weapons": [
          {
            "id": "nemesis-claw-heavy-gunner-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "nemesis-claw-heavy-gunner-w2",
            "name": "Bólter pesado (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Reposición)",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "nemesis-claw-heavy-gunner-w3",
            "name": "Bólter pesado (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Reposición)",
              "Críticos de penetración 1",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "nemesis-claw-heavy-gunner-w4",
            "name": "Lanzamisiles (fragmentación)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Área 2\"",
              "Pesada (solo Reposición)"
            ]
          },
          {
            "id": "nemesis-claw-heavy-gunner-w5",
            "name": "Lanzamisiles (perforante)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 7,
            "rules": [
              "Pesada (solo Reposición)",
              "Penetración 1"
            ]
          },
          {
            "id": "nemesis-claw-heavy-gunner-w6",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Garra Némesis",
          "Caos",
          "Apoyo pesado de supresión"
        ]
      },
      {
        "id": "nemesis-claw-screecher",
        "name": "Aullador",
        "codename": "",
        "role": "Cazador veloz con garras relámpago",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/nemesis-claw/op-07.jpg",
        "weapons": [
          {
            "id": "nemesis-claw-screecher-w1",
            "name": "Garras relámpago",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Incesante",
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Chillón", "description": "Los enemigos a 3\" o menos no pueden repetir dados de ataque al disparar, combatir o replicar." },
          { "name": "Apetito de Crueldad", "description": "Al combatir contra un enemigo que ha perdido heridas, sus garras ganan Letal 4+." }
        ],
        "keywords": [
          "Garra Némesis",
          "Caos",
          "Cazador veloz con garras relámpago"
        ]
      },
      {
        "id": "nemesis-claw-warrior",
        "name": "Guerrero Garra Némesis",
        "codename": "",
        "role": "Marine del Caos terrorista de primera linea",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/nemesis-claw/op-08.jpg",
        "weapons": [
          {
            "id": "nemesis-claw-warrior-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "nemesis-claw-warrior-w2",
            "name": "Bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "nemesis-claw-warrior-w3",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "nemesis-claw-warrior-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Atormentador Cruel", "description": "Contra un enemigo herido o con 7 Heridas o menos, sus armas ganan Letal 5+." }
        ],
        "keywords": [
          "Garra Némesis",
          "Caos",
          "Marine del Caos terrorista de primera linea"
        ]
      }
    ]
  },
  "nobz-mob": {
    "slug": "nobz-mob",
    "teamSize": 8,
    "archetypesEs": "Seguridad, Buscar y Destruir",
    "factionRules": [
      { "name": "El más fuerte manda", "description": "Los no-Grot pueden hacer dos Combatir por activación. Cuando un no-Grot recibe daño o se recogen sus dados puede pasar de Oculto a En guardia y ganar una ficha de Cabreo. Con orden En guardia puede gastarla para ignorar 1D6 de daño (no el de Devastadora ni el daño crítico de un dado de ataque) o sumar 1D3 de daño a un golpe al combatir o replicar; no se gana y se gasta en la misma acción." },
      { "name": "Grot de munición", "description": "Un Grot con orden Oculto en cobertura no puede ser objetivo salvo desde 2\" o menos. Un no-Grot a 3\" de un Grot amigo visible puede disparar dos veces por activación si al menos una es con arma akribilladora." }
    ],
    "ploys": [
      { "id": "nobz-mob-strat-1", "name": "¡Dakka! ¡Dakka! ¡Dakka!", "kind": "strategy", "cpCost": 1, "description": "Tus armas a distancia ganan Castigador." },
      { "id": "nobz-mob-strat-2", "name": "¡Waaagh!", "kind": "strategy", "cpCost": 1, "description": "Tus armas CaC ganan Equilibrado." },
      { "id": "nobz-mob-strat-3", "name": "¡A por ellos!", "kind": "strategy", "cpCost": 1, "description": "Un no-Grot con orden En guardia hace de inmediato una acción gratis: Combatir, Tajo (solo el Jefe Hacka) o Porrazo (solo el Jefe Porrazo)." },
      { "id": "nobz-mob-strat-4", "name": "Los orkos nunca pierden", "kind": "strategy", "cpCost": 1, "description": "Cuando disparan a un no-Grot: por cada dado de ataque retenido sin tirar puedes retener sin tirar un dado de defensa como el mismo tipo de éxito (la cobertura cuenta aquí); por cada dado de ataque repetido puedes repetir uno de defensa; y por cada fallo de ataque retenido como éxito puedes retener así un fallo de defensa. No puedes retener más dados de los que recogiste." },
      { "id": "nobz-mob-fire-5", "name": "Con ganas de bronca", "kind": "firefight", "cpCost": 1, "description": "Al final de un Combatir o Disparar enemigo que hirió sin incapacitar a un no-Grot: si ese mismo operativo tiene orden En guardia y es visible y está a 2\" o menos del enemigo, le inflige 1D3+1 de daño." },
      { "id": "nobz-mob-fire-6", "name": "Grot con suerte", "kind": "firefight", "cpCost": 1, "description": "Tras tirar ataque o defensa con un Grot, antes de repetir, cambia un dado al resultado de otro de la secuencia (también del rival) y descarta todos tus fallos." },
      { "id": "nobz-mob-fire-7", "name": "Zurra", "kind": "firefight", "cpCost": 1, "description": "En un combate de un no-Grot, tras tirar ataque, ningún bando puede bloquear." },
      { "id": "nobz-mob-fire-8", "name": "¡Allá vamos!", "kind": "firefight", "cpCost": 1, "description": "Si un no-Grot, tras Cargar, incapacita a un enemigo en el Combatir y sale de alcance de control enemigo, puede hacer otra Carga gratis con el movimiento que le quede (hasta dos Cargas). Solo si no hizo otras acciones antes en esa activación." }
    ],
    "operatives": [
      {
        "id": "nobz-mob-killa-boss",
        "name": "Jefe Matón",
        "codename": "",
        "role": "Líder orko",
        "apl": 3,
        "mov": 6,
        "save": 5,
        "wounds": 16,
        "baseMm": 40,
        "portraitUrl": "/operatives/nobz-mob/op-of-08.jpg",
        "weapons": [
          { "id": "nobz-mob-killa-boss-w1", "name": "Kombi-kohete (kohete)", "kind": "ranged", "atk": 6, "hit": 5, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Alcance 8\"", "Área 1\"", "Limitada 1"] },
          { "id": "nobz-mob-killa-boss-w2", "name": "Kombi-kohete (akribillador)", "kind": "ranged", "atk": 5, "hit": 5, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Equilibrado"] },
          { "id": "nobz-mob-killa-boss-w3", "name": "Gran akribillador kustom (concentrado)", "kind": "ranged", "atk": 5, "hit": 4, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Incesante"] },
          { "id": "nobz-mob-killa-boss-w4", "name": "Gran akribillador kustom (barrido)", "kind": "ranged", "atk": 4, "hit": 4, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Incesante", "Ráfaga 1\""] },
          { "id": "nobz-mob-killa-boss-w5", "name": "Akribillador kustom", "kind": "ranged", "atk": 5, "hit": 5, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Incesante"] },
          { "id": "nobz-mob-killa-boss-w6", "name": "Pinchagitz", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": [] },
          { "id": "nobz-mob-killa-boss-w7", "name": "Rebanadora kustom", "kind": "melee", "atk": 5, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Letal 5+"] },
          { "id": "nobz-mob-killa-boss-w8", "name": "Garra de kombate", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 5, "dmgCrit": 7, "rules": ["Brutal", "Choque"] }
        ],
        "rules": [
          { "name": "¡Dejad de hacer el tonto!", "description": "Gambito estratégico de apoyo (si está en la zona): un no-Grot amigo visible a 6\" gana una ficha de Cabreo si no tenía." },
          { "name": "Amenaza verde", "description": "Una vez por batalla: al combatir, tras resolver tu primer dado resuelve otro de inmediato (sin quitar fichas de Cabreo en ninguno); o al disparar con arma akribilladora, antes de repetir, tira un dado extra por cada éxito retenido de la primera tirada (en esa secuencia no puedes repetir dados ni conservar como éxito uno que no lo sea)." }
        ],
        "keywords": ["Mob de Nobz", "Xenos", "Líder orko"]
      },
      {
        "id": "nobz-mob-boss-nob",
        "name": "Jefe Noble",
        "codename": "",
        "role": "Nob de choque",
        "apl": 3,
        "mov": 6,
        "save": 5,
        "wounds": 15,
        "baseMm": 40,
        "portraitUrl": "/operatives/nobz-mob/op-of-07.jpg",
        "weapons": [
          { "id": "nobz-mob-boss-nob-w1", "name": "Kombi-kohete (kohete)", "kind": "ranged", "atk": 6, "hit": 5, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Alcance 8\"", "Área 1\"", "Limitada 1"] },
          { "id": "nobz-mob-boss-nob-w2", "name": "Kombi-kohete (akribillador)", "kind": "ranged", "atk": 5, "hit": 5, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Equilibrado"] },
          { "id": "nobz-mob-boss-nob-w3", "name": "Akribillador kustom", "kind": "ranged", "atk": 5, "hit": 5, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Incesante"] },
          { "id": "nobz-mob-boss-nob-w4", "name": "Rebanadora kustom", "kind": "melee", "atk": 5, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": [] },
          { "id": "nobz-mob-boss-nob-w5", "name": "Garra de kombate", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 5, "dmgCrit": 7, "rules": ["Brutal", "Choque"] }
        ],
        "rules": [
          { "name": "Kustom", "description": "Al desplegar, eliges para la batalla una regla para las rebanadoras kustom de todos tus Jefe Noble: Brutal, Letal 5+ o Desgarradora." }
        ],
        "keywords": ["Mob de Nobz", "Xenos", "Nob de choque"]
      },
      {
        "id": "nobz-mob-dakka-boss",
        "name": "Jefe Dakka",
        "codename": "",
        "role": "Nob tirador",
        "apl": 3,
        "mov": 6,
        "save": 5,
        "wounds": 15,
        "baseMm": 40,
        "portraitUrl": "/operatives/nobz-mob/op-of-01.jpg",
        "weapons": [
          { "id": "nobz-mob-dakka-boss-w1", "name": "Akribilladores kustom (concentrado)", "kind": "ranged", "atk": 5, "hit": 4, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Implacable"] },
          { "id": "nobz-mob-dakka-boss-w2", "name": "Akribilladores kustom (salva)", "kind": "ranged", "atk": 5, "hit": 4, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Salva*"] },
          { "id": "nobz-mob-dakka-boss-w3", "name": "Akribilladores kustom (rociada)", "kind": "ranged", "atk": 5, "hit": 5, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Pesada (solo Reposición)", "Rociada*"] },
          { "id": "nobz-mob-dakka-boss-w4", "name": "Puños", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": [] }
        ],
        "rules": [
          { "name": "Salva / Rociada", "description": "Reglas de arma: Salva dispara a hasta dos objetivos distintos y Rociada a cualquier número, una secuencia por objetivo y nunca a objetivos en control de amigos." }
        ],
        "keywords": ["Mob de Nobz", "Xenos", "Nob tirador"]
      },
      {
        "id": "nobz-mob-hacka-boss",
        "name": "Jefe Hacka",
        "codename": "",
        "role": "Nob con rebanadora enorme",
        "apl": 3,
        "mov": 6,
        "save": 5,
        "wounds": 15,
        "baseMm": 40,
        "portraitUrl": "/operatives/nobz-mob/op-of-09.jpg",
        "weapons": [
          { "id": "nobz-mob-hacka-boss-w1", "name": "Piztola", "kind": "ranged", "atk": 4, "hit": 5, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\""] },
          { "id": "nobz-mob-hacka-boss-w2", "name": "Rebanadora enorme", "kind": "melee", "atk": 5, "hit": 4, "dmgNormal": 6, "dmgCrit": 7, "rules": [] }
        ],
        "rules": [
          { "name": "Blindado", "description": "Cuando le disparan o al combatir o replicar, el rival no puede conservar como críticos resultados menores de 6." },
          { "name": "Tajo", "description": "Cada otro operativo visible a 2\" recibe 2D3 de daño (por separado). Cuenta como Combatir; no con orden Oculto.", "apCost": 1 }
        ],
        "keywords": ["Mob de Nobz", "Xenos", "Nob con rebanadora enorme"]
      },
      {
        "id": "nobz-mob-klaw-boss",
        "name": "Jefe Garra",
        "codename": "",
        "role": "Nob con dos garras",
        "apl": 3,
        "mov": 6,
        "save": 5,
        "wounds": 15,
        "baseMm": 40,
        "portraitUrl": "/operatives/nobz-mob/op-of-02.jpg",
        "weapons": [
          { "id": "nobz-mob-klaw-boss-w1", "name": "Garras de kombate", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 5, "dmgCrit": 7, "rules": ["Brutal", "Incesante", "Choque", "Estrujar*"] }
        ],
        "rules": [
          { "name": "Estrujar", "description": "Regla de arma: tras resolver los dados, si ninguno quedó incapacitado, tirada enfrentada en la que tiras tantos D6 como críticos y coges el mayor; si ganas, inflige la diferencia. Se repite hasta sumar 6 de daño, empatar o perder, o incapacitar." },
          { "name": "Agarrar", "description": "Si un enemigo en su control va a hacer Retroceder, tira 1D6 (+1 si el enemigo tiene 8 Heridas o menos, +1 si ya lo dañó con las garras): con 4+ no puede." },
          { "name": "Manos de garra", "description": "Solo puede hacer Brecha, Carga, Correr, Retroceder, Combatir, Accionar escotilla y Reposicionar, y solo usar las armas de su ficha." }
        ],
        "keywords": ["Mob de Nobz", "Xenos", "Nob con dos garras"]
      },
      {
        "id": "nobz-mob-klobber-boss",
        "name": "Jefe Porrazo",
        "codename": "",
        "role": "Nob rompedor",
        "apl": 3,
        "mov": 6,
        "save": 5,
        "wounds": 15,
        "baseMm": 40,
        "portraitUrl": "/operatives/nobz-mob/op-of-10.jpg",
        "weapons": [
          { "id": "nobz-mob-klobber-boss-w1", "name": "Kombi-kohete (kohete)", "kind": "ranged", "atk": 6, "hit": 5, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Alcance 8\"", "Área 1\"", "Limitada 1"] },
          { "id": "nobz-mob-klobber-boss-w2", "name": "Kombi-kohete (akribillador)", "kind": "ranged", "atk": 5, "hit": 5, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Equilibrado"] },
          { "id": "nobz-mob-klobber-boss-w3", "name": "Akribillador kustom", "kind": "ranged", "atk": 5, "hit": 5, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Incesante"] },
          { "id": "nobz-mob-klobber-boss-w4", "name": "Partejetas", "kind": "melee", "atk": 5, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Choque"] }
        ],
        "rules": [
          { "name": "Tipo duro", "description": "Al combatir o replicar, cada daño normal o crítico de 3 o más le hace 1 menos." },
          { "name": "Porrazo", "description": "Inflige 1D3 de daño a un enemigo en su control, que resta 1 a su LPA hasta el final de su siguiente activación y queda 'aporreado' (no bloquea movimientos amigos por su control). Cuenta como Combatir; no con Oculto.", "apCost": 1 }
        ],
        "keywords": ["Mob de Nobz", "Xenos", "Nob rompedor"]
      },
      {
        "id": "nobz-mob-skorcha-boss",
        "name": "Jefe Quemador",
        "codename": "",
        "role": "Nob con lanzallamas",
        "apl": 3,
        "mov": 6,
        "save": 5,
        "wounds": 15,
        "baseMm": 40,
        "portraitUrl": "/operatives/nobz-mob/op-of-03.jpg",
        "weapons": [
          { "id": "nobz-mob-skorcha-boss-w1", "name": "Gran kemador (quemar)", "kind": "ranged", "atk": 5, "hit": 3, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Alcance 6\"", "Pesada (solo Carrera)", "Saturación", "Ráfaga 0\"", "Quemar*"] },
          { "id": "nobz-mob-skorcha-boss-w2", "name": "Gran kemador (concentrado)", "kind": "ranged", "atk": 5, "hit": 2, "dmgNormal": 4, "dmgCrit": 4, "rules": ["Alcance 8\"", "Pesada (solo Reposición)", "Saturación", "Ráfaga 0\""] },
          { "id": "nobz-mob-skorcha-boss-w3", "name": "Gran kemador (ráfaga)", "kind": "ranged", "atk": 5, "hit": 2, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Alcance 12\"", "Pesada (solo Reposición)", "Saturación", "Ráfaga 2\""] },
          { "id": "nobz-mob-skorcha-boss-w4", "name": "Depósito de combustible", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Área 2\"", "Saturación", "¡Kabum!*"] },
          { "id": "nobz-mob-skorcha-boss-w5", "name": "Piztola", "kind": "ranged", "atk": 4, "hit": 5, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\""] },
          { "id": "nobz-mob-skorcha-boss-w6", "name": "Pinchagitz", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": [] }
        ],
        "rules": [
          { "name": "Quemar / ¡Kabum!", "description": "Quemar: coloca un marcador a 6\" y dispara a cada operativo visible en su zona (sin cobertura, pero pueden estar oscurecidos). ¡Kabum!: al quedar incapacitado tira 1D6 (o 2D6) y con algún 4+ dispara gratis el Depósito de combustible antes de retirarlo." }
        ],
        "keywords": ["Mob de Nobz", "Xenos", "Nob con lanzallamas"]
      },
      {
        "id": "nobz-mob-bomb-grot",
        "name": "Grot Bomba",
        "codename": "",
        "role": "Grot artificiero",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 5,
        "baseMm": 25,
        "portraitUrl": "/operatives/nobz-mob/op-of-04.jpg",
        "weapons": [
          { "id": "nobz-mob-bomb-grot-w1", "name": "Bolsa de bombas", "kind": "ranged", "atk": 6, "hit": 4, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Alcance 2\"", "Área 2\"", "Limitada 1", "Saturación"] },
          { "id": "nobz-mob-bomb-grot-w2", "name": "Piztola", "kind": "ranged", "atk": 4, "hit": 4, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\""] },
          { "id": "nobz-mob-bomb-grot-w3", "name": "Puños", "kind": "melee", "atk": 3, "hit": 5, "dmgNormal": 1, "dmgCrit": 2, "rules": [] }
        ],
        "rules": [
          { "name": "Palos explosivos", "description": "Usa granadas frag y krak sin gastar usos; pierde esta regla tras disparar la bolsa de bombas." },
          { "name": "¡Bum!", "description": "Si queda incapacitado sin haber usado la bolsa, tira 1D6 (o 2D6) y con algún 4+ la dispara gratis antes de retirarlo." }
        ],
        "keywords": ["Mob de Nobz", "Xenos", "Grot artificiero"]
      },
      {
        "id": "nobz-mob-knife-grot",
        "name": "Grot Cuchillo",
        "codename": "",
        "role": "Grot apuñalador",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 5,
        "baseMm": 25,
        "portraitUrl": "/operatives/nobz-mob/op-of-05.jpg",
        "weapons": [
          { "id": "nobz-mob-knife-grot-w1", "name": "Cuchillo (tajo)", "kind": "melee", "atk": 3, "hit": 5, "dmgNormal": 1, "dmgCrit": 4, "rules": [] },
          { "id": "nobz-mob-knife-grot-w2", "name": "Cuchillo (puñalada)", "kind": "melee", "atk": 1, "hit": 2, "dmgNormal": 2, "dmgCrit": 4, "rules": ["Letal 4+"] }
        ],
        "rules": [
          { "name": "Escurridizo", "description": "Puede moverse a través y dentro del control enemigo y cargar con orden Oculto, saliendo de control para ello." },
          { "name": "Luchador tramposo", "description": "Al combatir o replicar, tras un golpe puede terminar la secuencia y hacer un Correr o Retroceder gratis de hasta 3\"." }
        ],
        "keywords": ["Mob de Nobz", "Xenos", "Grot apuñalador"]
      },
      {
        "id": "nobz-mob-gun-grot",
        "name": "Grot Pistolero",
        "codename": "",
        "role": "Grot tirador",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 5,
        "baseMm": 25,
        "portraitUrl": "/operatives/nobz-mob/op-of-06.jpg",
        "weapons": [
          { "id": "nobz-mob-gun-grot-w1", "name": "Kombi-kohete (kohete)", "kind": "ranged", "atk": 6, "hit": 4, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Alcance 8\"", "Área 1\"", "Limitada 1"] },
          { "id": "nobz-mob-gun-grot-w2", "name": "Kombi-kohete (akribillador)", "kind": "ranged", "atk": 5, "hit": 4, "dmgNormal": 3, "dmgCrit": 4, "rules": [] },
          { "id": "nobz-mob-gun-grot-w3", "name": "Puños", "kind": "melee", "atk": 3, "hit": 5, "dmgNormal": 1, "dmgCrit": 2, "rules": [] }
        ],
        "rules": [
          { "name": "¡Eh, eso es mío!", "description": "Si dispara con un arma de su ficha visible y a 6\" o menos de un no-Grot amigo, después sufre 2D3 de daño." },
          { "name": "¡Déjame probar esa!", "description": "Una vez por punto de inflexión, si un no-Grot amigo visible y a 3\" dispara sin hacer daño, repite la secuencia con el kombi-kohete (akribillador) de un Jefe Noble; no cuenta como otro Disparar." }
        ],
        "keywords": ["Mob de Nobz", "Xenos", "Grot tirador"]
      }
    ]
  },
  "novitiates": {
    "slug": "novitiates",
    "teamSize": 10,
    "archetypesEs": "Reconocimiento / Seguridad",
    "factionRules": [
      {
        "name": "Actos de fe",
        "description": "En el paso de Preparación de cada fase de Estrategia ganas puntos de Fe: la mitad de tus agentes no incapacitados, redondeando arriba. Cuando un agente tuyo dispara, combate, replica o le disparan, al tirar los dados puedes gastar Fe en un Acto de fe (uno por secuencia). Guía (1): repite uno de tus dados. Bendición (2): retén un éxito normal como crítico. Intervención (3): retén un fallo como éxito normal."
      }
    ],
    "ploys": [
      {
        "id": "novitiates-strat-1",
        "name": "Venganza ardiente",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Las armas de tus agentes al disparar, combatir o replicar contra un enemigo ya activado tienen Castigador."
      },
      {
        "id": "novitiates-strat-2",
        "name": "Defensoras de la fe",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan, combaten o replican contra un agente tuyo que disputa un marcador de objetivo, puedes reducir a la mitad (arriba, mínimo 2) el daño de un éxito."
      },
      {
        "id": "novitiates-strat-5",
        "name": "Rejuvenecimiento bendito",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando gastas puntos de Fe, al final de la acción el agente en que los gastaste recupera hasta D3 heridas. No vale si quedó incapacitado o si el Acto de fe no costó puntos."
      },
      {
        "id": "novitiates-strat-6",
        "name": "Avance justiciero",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Hasta un tercio de tus agentes en la zona (abajo, mínimo 1) pueden Correr gratis, acabando cada uno más cerca de su enemigo más cercano, del objetivo más cercano o de la zona de despliegue rival. No se puede en el primer punto de inflexión."
      },
      {
        "id": "novitiates-fire-3",
        "name": "Martirio glorioso",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un agente tuyo queda incapacitado, antes de retirarlo: por cada enemigo visible a 2\" o menos ganas 1 punto de Fe y le infliges 1D3 de daño."
      },
      {
        "id": "novitiates-fire-4",
        "name": "Infierno ardiente",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un agente tuyo dispara un lanzallamas del Ministorum e inflige daño con algún crítico: el blanco gana una ficha de Llama (si no tiene). Al activarse sufre 1D3 de daño y puede restar 1 a su LPA en esa activación, antes de actuar, para quitarse la ficha."
      },
      {
        "id": "novitiates-fire-7",
        "name": "Aura cegadora",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un enemigo Dispara y elige a un agente tuyo como blanco: hasta el final de esa activación o contraacción no puede elegirlo si está a más de 2\" de él. Si no hay otro blanco, la acción termina (cuenta como hecha). No afecta a blancos secundarios."
      },
      {
        "id": "novitiates-fire-8",
        "name": "Guiada por la fe",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al Disparar y elegir arma: hasta el final de la acción, contra un blanco a 6\" o menos esa arma tiene Buscar (cobertura ligera)."
      }
    ],
    "operatives": [
      {
        "id": "novitiates-superior",
        "name": "Novicia Superior",
        "codename": "",
        "role": "Comandante veterana del Adepta Sororitas",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/novitiates/op-01.jpg",
        "weapons": [
          {
            "id": "novitiates-superior-w1",
            "name": "Pistola de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "novitiates-superior-w2",
            "name": "Pistola de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "novitiates-superior-w3",
            "name": "Pistola bólter reliquia",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Letal 5+"
            ]
          },
          {
            "id": "novitiates-superior-w4",
            "name": "Bólter reliquia",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "novitiates-superior-w5",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "novitiates-superior-w6",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Ejemplo inspirador", "description": "Al incapacitar a un enemigo ganas 1 punto de Fe, o 2 si tenía 12 heridas o más. Sin efecto al usar el ardid Martirio glorioso." }
        ],
        "keywords": [
          "Noviciadas",
          "Imperium",
          "Comandante veterana del Adepta Sororitas"
        ]
      },
      {
        "id": "novitiates-militant",
        "name": "Novicia Militante",
        "codename": "",
        "role": "Tropa devota de asalto y cobertura",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/novitiates/op-02.jpg",
        "weapons": [
          {
            "id": "novitiates-militant-w1",
            "name": "Rifle automático",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "novitiates-militant-w2",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "novitiates-militant-w3",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "novitiates-militant-w4",
            "name": "Hoja de novicia",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Fe militante", "description": "Si usas un Acto de Fe al disparar, combatir o contraatacar y un enemigo cae en esa secuencia, recuperas los puntos de Fe gastados (con el Icono de Fe, solo los de uno de los actos)." }
        ],
        "keywords": [
          "Noviciadas",
          "Imperium",
          "Tropa devota de asalto y cobertura"
        ]
      },
      {
        "id": "novitiates-dialogus",
        "name": "Dialoga",
        "codename": "",
        "role": "Oradora litúrgica e inspiradora de fe",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/novitiates/op-03.jpg",
        "weapons": [
          {
            "id": "novitiates-dialogus-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "novitiates-dialogus-w2",
            "name": "Báculo de Dialoga",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Retórica enardecedora", "description": "Apoyo. Otra Novicia visible a 6\" o menos de ella, o a 6\" o menos de tu marcador de Altavoz, suma 1 a su LPA (máximo 3) hasta el final de su próxima activación. No en alcance de control enemigo." },
          { "name": "Altavoz automático", "description": "0 PA. Coloca tu marcador a 8\" o menos en horizontal, o muévelo hasta 8\". Los enemigos a 3\" o menos de él no pueden repetir sus dados de ataque. Se retira si la Dialoga sale de la zona de combate. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Noviciadas",
          "Imperium",
          "Oradora litúrgica e inspiradora de fe"
        ]
      },
      {
        "id": "novitiates-duellist",
        "name": "Duelista",
        "codename": "",
        "role": "Esgrimista ágil de vanguardia",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/novitiates/op-04.jpg",
        "weapons": [
          {
            "id": "novitiates-duellist-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "novitiates-duellist-w2",
            "name": "Hojas de duelo",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Incesante",
              "Contraataque*"
            ]
          }
        ],
        "rules": [
          { "name": "Contraataque", "description": "Al bloquear con un éxito crítico, también puede infligir al enemigo el daño crítico del arma." }
        ],
        "keywords": [
          "Noviciadas",
          "Imperium",
          "Esgrimista ágil de vanguardia"
        ]
      },
      {
        "id": "novitiates-hospitaller",
        "name": "Hospitalaria",
        "codename": "",
        "role": "Médica de campo y sanadora sagrada",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/novitiates/op-05.jpg",
        "weapons": [
          {
            "id": "novitiates-hospitaller-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "novitiates-hospitaller-w2",
            "name": "Sierra quirúrgica",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Letal 5+",
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "¡Médico!", "description": "La primera vez en cada punto de inflexión que otra Novicia visible a 3\" o menos fuera a caer, queda con 1 herida y no puede caer en el resto de la acción; después puede Correr gratis terminando en el alcance de control de la Hospitalaria. Ambas restan 1 LPA hasta el final de su próxima activación y, si fue en la activación de la herida, esta termina. No si alguna está en alcance de control enemigo, si la Hospitalaria cae o si también es blanco de ese disparo." },
          { "name": "Herramientas de cirujano", "description": "Una Novicia en su alcance de control que no recibió ¡Médico! en este punto de inflexión recupera hasta 2D3 heridas. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Noviciadas",
          "Imperium",
          "Médica de campo y sanadora sagrada"
        ]
      },
      {
        "id": "novitiates-penitent",
        "name": "Penitente",
        "codename": "",
        "role": "Fanática de choque con arma pesada",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/novitiates/op-06.jpg",
        "weapons": [
          {
            "id": "novitiates-penitent-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "novitiates-penitent-w2",
            "name": "Eviscerador de Penitente",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Brutal",
              "Furia ferviente*"
            ]
          }
        ],
        "rules": [
          { "name": "Ira fanática", "description": "Al combatir con el eviscerador, este tiene Incesante." },
          { "name": "Absolución mediante la destrucción", "description": "Tras Combatir, si sigue en pie, puede Combatir gratis otra vez (máximo dos seguidos). Con Azotada al frenesí se aplica a cada uno de esos combates." }
        ],
        "keywords": [
          "Noviciadas",
          "Imperium",
          "Fanática de choque con arma pesada"
        ]
      },
      {
        "id": "novitiates-purgatus",
        "name": "Purgatus",
        "codename": "",
        "role": "Especialista purificadora con lanzallamas",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/novitiates/op-07.jpg",
        "weapons": [
          {
            "id": "novitiates-purgatus-w1",
            "name": "Lanzallamas del Ministorum",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Saturación",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "novitiates-purgatus-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Purgar con llamas", "description": "Una vez por punto de inflexión puedes usar el ardid Infierno (Inferno) por 0 PM si la Novicia indicada es ella." }
        ],
        "keywords": [
          "Noviciadas",
          "Imperium",
          "Especialista purificadora con lanzallamas"
        ]
      },
      {
        "id": "novitiates-condemnor",
        "name": "Condenadora",
        "codename": "",
        "role": "Cazadora de psíquicos con ballesta sagrada",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/novitiates/op-08.jpg",
        "weapons": [
          {
            "id": "novitiates-condemnor-w1",
            "name": "Lanzaestacas Condemnor",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 2",
              "Críticos de penetración 1",
              "Silenciosa",
              "Antipsíquico*"
            ]
          },
          {
            "id": "novitiates-condemnor-w2",
            "name": "Vara anuladora",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Choque",
              "Antipsíquico*"
            ]
          }
        ],
        "rules": [
          { "name": "Vara anuladora", "description": "Las armas a distancia psíquicas no le dañan y las acciones psíquicas no pueden elegirla ni alcanzarla. Los agentes a 6\" o menos no usan acciones, reglas ni armas a distancia psíquicas, y sus armas de combate psíquicas pierden sus reglas y no superan 3/4 de daño." }
        ],
        "keywords": [
          "Noviciadas",
          "Imperium",
          "Cazadora de psíquicos con ballesta sagrada"
        ]
      },
      {
        "id": "novitiates-exactor",
        "name": "Novicia Exactora",
        "codename": "",
        "role": "Azuzadora con látigos neurales",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/novitiates/op-13.jpg",
        "weapons": [
          {
            "id": "novitiates-exactor-w1",
            "name": "Látigos neurales (distancia)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 3\"",
              "Letal 5+",
              "Aturdidor"
            ]
          },
          {
            "id": "novitiates-exactor-w2",
            "name": "Látigos neurales (cuerpo a cuerpo)",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Letal 5+",
              "Choque"
            ]
          }
        ],
        "rules": [
          {
            "name": "Azotar hasta el frenesí",
            "description": "1 PA: otra Noviciada (no la Superior) visible a 3\" o menos que no tenga ya este efecto suma 1 a su LPA y 1\" a su Movimiento, y puede Combatir dos veces en su próxima activación, hasta que esta termine. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Noviciadas",
          "Imperium",
          "Azuzadora con látigos neurales"
        ]
      },
      {
        "id": "novitiates-preceptor",
        "name": "Novicia Preceptora",
        "codename": "",
        "role": "Guía de fe",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/novitiates/op-14.jpg",
        "weapons": [
          {
            "id": "novitiates-preceptor-w1",
            "name": "Maza de los justos",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 5,
            "rules": [
              "Brutal",
              "Severo"
            ]
          }
        ],
        "rules": [
          {
            "name": "Ejemplo inquebrantable",
            "description": "Al incapacitar a un enemigo listo en su zona de control, ganas 1 punto de Fe, o 2 si tenía 12 heridas o más."
          },
          {
            "name": "Himno glorioso",
            "description": "Apoyo: las armas de tus Noviciadas a 3\" o menos de este agente tienen Severo."
          }
        ],
        "keywords": [
          "Noviciadas",
          "Imperium",
          "Guía de fe"
        ]
      },
      {
        "id": "novitiates-pronatus",
        "name": "Novicia Pronatus",
        "codename": "",
        "role": "Buscadora de reliquias",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/novitiates/op-15.jpg",
        "weapons": [
          {
            "id": "novitiates-pronatus-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "novitiates-pronatus-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Buscadora de reliquias",
            "description": "Una vez por activación puede Recoger marcador, Colocar marcador o hacer una acción de misión por 1 PA menos."
          },
          {
            "name": "Adquisición divina",
            "description": "Una vez por punto de inflexión, al hacer una acción de misión que exija controlar un objetivo o marcador, ganas tantos puntos de Fe como el número del punto de inflexión."
          }
        ],
        "keywords": [
          "Noviciadas",
          "Imperium",
          "Buscadora de reliquias"
        ]
      },
      {
        "id": "novitiates-reliquarius",
        "name": "Novicia Reliquarius",
        "codename": "",
        "role": "Portaestandarte sagrada",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/novitiates/op-16.jpg",
        "weapons": [
          {
            "id": "novitiates-reliquarius-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "novitiates-reliquarius-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Portaicono",
            "description": "Al determinar el control de un marcador, su LPA cuenta como 1 más."
          },
          {
            "name": "Alzar el icono",
            "description": "1 PA: ganas 1 punto de Fe; si controla un objetivo, además tantos como el número del punto de inflexión. Una vez por punto de inflexión y no en zona de control enemiga."
          }
        ],
        "keywords": [
          "Noviciadas",
          "Imperium",
          "Portaestandarte sagrada"
        ]
      }
    ]
  },
  "pathfinders": {
    "slug": "pathfinders",
    "teamSize": 12,
    "archetypesEs": "Infiltración / Reconocimiento",
    "factionRules": [
      {
        "name": "Marcadores láser",
        "description": "Algunos agentes tienen la acción Marcador láser (1 PA): un enemigo visible gana una ficha tuya (máximo 5). No en zona de control enemiga; si dispara (salvo Guardia) y marca en la misma activación, solo al mismo blanco (salvo el MB3). Cuando el enemigo marcado Corre, Carga, Retrocede o Reposiciona pierde una ficha (una vez por activación). Al disparar con armas de su ficha (salvo la granada de fusión) según las fichas del blanco, acumulando: 1) Saturación y Equilibrado; 2) mejora 1 el Impacto a distancia (máximo 3+); 3) el blanco no puede estar oscurecido; 4) Buscar (cobertura ligera); 5) Buscar si está a 8\" o menos."
      },
      {
        "name": "Armas de pulso",
        "description": "Son armas de pulso: cañón de ráfagas, carabina de pulso, carabina de pulso silenciada y carabina de pulso gemela."
      }
    ],
    "ploys": [
      {
        "id": "pathfinders-strat-1",
        "name": "Barrido de reconocimiento",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Elige un borde de la zona (no el tuyo): cada agente tuyo totalmente a 6\" o menos de él puede Correr gratis, acabando totalmente a 6\" o menos de un borde que no sea el tuyo. No se puede en el primer punto de inflexión."
      },
      {
        "id": "pathfinders-strat-2",
        "name": "Fuego de supresión",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un enemigo Dispara a un blanco (el principal si es Área o Ráfaga) que no es el blanco válido más cercano, no puede repetir sus dados de ataque. No cuentan tus agentes Ocultos u oscurecidos."
      },
      {
        "id": "pathfinders-strat-5",
        "name": "Vinculados",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Un agente tuyo (salvo Drones) que dispara, o replica con arma a distancia, a 3\" o menos de otro agente tuyo (salvo Drones) tiene Preciso 1 en sus armas a distancia."
      },
      {
        "id": "pathfinders-strat-6",
        "name": "¡A cubierto!",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo que puede retener salvaciones de cobertura, mejora 1 su Salvación."
      },
      {
        "id": "pathfinders-fire-3",
        "name": "Una causa digna",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al empezar la fase de Tiroteo, un agente tuyo (salvo Drones) hace una acción de misión gratis."
      },
      {
        "id": "pathfinders-fire-4",
        "name": "Fuego de apoyo",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al Disparar y elegir un blanco a 6\" o menos: tener otros agentes tuyos en la zona de control del enemigo no impide elegirlo."
      },
      {
        "id": "pathfinders-fire-7",
        "name": "Protocolos de salvación",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un agente tuyo (salvo Drones) es elegido como blanco: un Dron tuyo visible y a 3\" o menos pasa a ser el blanco (aunque no fuese válido); solo está a cubierto u oscurecido si el original lo estaba. No vale contra Área ni Ráfaga."
      },
      {
        "id": "pathfinders-fire-8",
        "name": "Descarga a quemarropa",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un agente tuyo (salvo Drones) replica y no estaba en zona de control enemiga al empezar la activación: usa un arma a distancia (no granadas) como cuerpo a cuerpo. No puede bloquear y no aplican Devastadora, Penetración ni Ráfaga. Si está preparado, En guardia y usa un arma de pulso, resuelve el primer dado."
      }
    ],
    "operatives": [
      {
        "id": "pathfinders-shasui",
        "name": "Shas'ui Rastreador",
        "codename": "",
        "role": "Líder táctico de exploración T'au",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/pathfinders/op-01.jpg",
        "weapons": [
          {
            "id": "pathfinders-shasui-w1",
            "name": "Carabina de pulso",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "pathfinders-shasui-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Arte de la guerra", "description": "Gambito estratégico, si está en la zona de combate: hasta el final del punto de inflexión elige Mont'ka (los Pathfinder amigos suman 1\" de Movimiento) o Kauyon (los que tengan orden Oculto pueden usar Marcador láser gratis en su activación). Cada opción, una vez por batalla." },
          { "name": "Marcador láser", "description": "Elige un enemigo visible: gana una de tus fichas de Marcador láser (máximo 5). No en alcance de control enemigo; si en la misma activación dispara, solo puede marcar a ese blanco." }
        ],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Líder táctico de exploración T'au"
        ]
      },
      {
        "id": "pathfinders-comms-specialist",
        "name": "Especialista en Comunicaciones",
        "codename": "",
        "role": "Enlace de transmisiones y apoyo táctico",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/pathfinders/op-02.jpg",
        "weapons": [
          {
            "id": "pathfinders-comms-specialist-w1",
            "name": "Carabina de pulso",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "pathfinders-comms-specialist-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Marcador láser", "description": "Elige un enemigo visible: gana una de tus fichas de Marcador láser (máximo 5). No en alcance de control enemigo; si en la misma activación dispara, solo puede marcar a ese blanco." },
          { "name": "Señal", "description": "Apoyo. Otro Pathfinder visible a 6\" o menos suma 1 a su LPA hasta el final de su próxima activación. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Enlace de transmisiones y apoyo táctico"
        ]
      },
      {
        "id": "pathfinders-drone-controller",
        "name": "Controlador de Drones",
        "codename": "",
        "role": "Operador remoto de red de drones",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/pathfinders/op-03.jpg",
        "weapons": [
          {
            "id": "pathfinders-drone-controller-w1",
            "name": "Carabina de pulso",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "pathfinders-drone-controller-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Controlador de drones", "description": "Mientras está en la zona de combate, los drones Pathfinder amigos suman 2\" de Movimiento y el ardid Protocolos salvadores (Saviour Protocols) te cuesta 0 PM." },
          { "name": "Marcador láser", "description": "Elige un enemigo visible: gana una de tus fichas de Marcador láser (máximo 5). No en alcance de control enemigo; si en la misma activación dispara, solo puede marcar a ese blanco." },
          { "name": "Pilotaje remoto", "description": "Un dron Pathfinder amigo hace de inmediato una acción gratis, moviéndose 2\" como máximo, aunque su regla de Dron la restrinja. Puede repetirse en la misma activación, pero un dron no repite la misma acción gratis. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Operador remoto de red de drones"
        ]
      },
      {
        "id": "pathfinders-marksman",
        "name": "Tirador Selecto",
        "codename": "",
        "role": "Francotirador de largo alcance",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/pathfinders/op-04.jpg",
        "weapons": [
          {
            "id": "pathfinders-marksman-w1",
            "name": "Rifle acelerador de tirador (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Devastadora 2",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "pathfinders-marksman-w2",
            "name": "Rifle acelerador de tirador (proyectil dardo)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Penetración 1",
              "Silenciosa"
            ]
          },
          {
            "id": "pathfinders-marksman-w3",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Amortiguador inercial", "description": "Puedes ignorar cualquier cambio al Impacto de su rifle de riel de precisión." }
        ],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Francotirador de largo alcance"
        ]
      },
      {
        "id": "pathfinders-weapons-expert",
        "name": "Experto en Armas",
        "codename": "",
        "role": "Artillero antiblindaje de precisión",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/pathfinders/op-05.jpg",
        "weapons": [
          {
            "id": "pathfinders-weapons-expert-w1",
            "name": "Rifle de iones (normal)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "pathfinders-weapons-expert-w2",
            "name": "Rifle de iones (sobrecarga)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "pathfinders-weapons-expert-w3",
            "name": "Rifle acelerador",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Devastadora 2",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "pathfinders-weapons-expert-w4",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Artillero antiblindaje de precisión"
        ]
      },
      {
        "id": "pathfinders-shasla",
        "name": "Shas'la Rastreador",
        "codename": "",
        "role": "Explorador de línea",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/pathfinders/op-08.jpg",
        "weapons": [
          {
            "id": "pathfinders-shasla-w1",
            "name": "Carabina de pulso",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "pathfinders-shasla-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Activación grupal",
            "description": "Al agotarse, debes activar a otro Shas'la Rastreador tuyo listo, si lo hay, antes de que active el rival. No más de dos seguidos."
          },
          {
            "name": "Sin miedo en primera línea",
            "description": "Puede usar Marcador láser en zona de control enemiga, y Retirarse le cuesta 1 PA menos."
          }
        ],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Explorador de línea"
        ]
      },
      {
        "id": "pathfinders-blooded",
        "name": "Rastreador Iniciado en Sangre",
        "codename": "",
        "role": "Veterano biónico",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/pathfinders/op-09.jpg",
        "weapons": [
          {
            "id": "pathfinders-blooded-w1",
            "name": "Carabina de pulso silenciada",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Silenciosa"
            ]
          },
          {
            "id": "pathfinders-blooded-w2",
            "name": "Brazo biónico",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Veterano",
            "description": "En un punto de inflexión en que el Shas'ui eligió Mont'ka con Arte de la guerra, este agente puede usar Kauyon en su activación (y al revés)."
          }
        ],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Veterano biónico"
        ]
      },
      {
        "id": "pathfinders-transpectral",
        "name": "Rastreador de Interferencia Transpectral",
        "codename": "",
        "role": "Guerra electrónica",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/pathfinders/op-10.jpg",
        "weapons": [
          {
            "id": "pathfinders-transpectral-w1",
            "name": "Carabina de pulso",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "pathfinders-transpectral-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Visión multidimensional",
            "description": "Cuando dispara, los enemigos no pueden quedar oscurecidos."
          },
          {
            "name": "Interferencia de sistemas",
            "description": "1 PA: un enemigo visible resta 1 a su LPA hasta el final de su próxima activación. No con orden Oculto ni en zona de control enemiga."
          }
        ],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Guerra electrónica"
        ]
      },
      {
        "id": "pathfinders-assault-grenadier",
        "name": "Rastreador Granadero de Asalto",
        "codename": "",
        "role": "Granadero",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/pathfinders/op-11.jpg",
        "weapons": [
          {
            "id": "pathfinders-assault-grenadier-w1",
            "name": "Granada de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 2",
              "Limitada 1",
              "Penetración 2",
              "Saturación"
            ]
          },
          {
            "id": "pathfinders-assault-grenadier-w2",
            "name": "Carabina de pulso",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "pathfinders-assault-grenadier-w3",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Especialista en granadas",
            "description": "Usa granadas frag y krak sin gastar usos del equipo, con el Impacto mejorado en 1."
          }
        ],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Granadero"
        ]
      },
      {
        "id": "pathfinders-medical-technician",
        "name": "Rastreador Técnico Médico",
        "codename": "",
        "role": "Médico de campaña",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/pathfinders/op-12.jpg",
        "weapons": [
          {
            "id": "pathfinders-medical-technician-w1",
            "name": "Carabina de pulso",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "pathfinders-medical-technician-w2",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "¡Médico!",
            "description": "Una vez por punto de inflexión, si otro Pathfinder (no dron) visible a 3\" o menos fuera a quedar incapacitado y ninguno está en zona de control enemiga, queda con 1 herida, no puede ser incapacitado en esa acción y puede Correr gratis hasta la zona de control de este agente. Ambos restan 1 a su LPA hasta el final de su próxima activación. No vale si es blanco del mismo disparo."
          },
          {
            "name": "Botiquín",
            "description": "1 PA: un Pathfinder (no dron) en su zona de control recupera hasta 2D3 heridas; no el salvado por ¡Médico! en este punto de inflexión. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Médico de campaña"
        ]
      },
      {
        "id": "pathfinders-mb3-recon-drone",
        "name": "Dron de Reconocimiento MB3",
        "codename": "",
        "role": "Dron de reconocimiento",
        "apl": 3,
        "mov": 6,
        "save": 4,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/pathfinders/op-13.jpg",
        "weapons": [
          {
            "id": "pathfinders-mb3-recon-drone-w1",
            "name": "Cañón de ráfagas (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Pesada (solo Reposición)",
              "Castigador"
            ]
          },
          {
            "id": "pathfinders-mb3-recon-drone-w2",
            "name": "Cañón de ráfagas (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Pesada (solo Reposición)",
              "Castigador",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "pathfinders-mb3-recon-drone-w3",
            "name": "Embestida",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Analizar",
            "description": "Con Marcador láser, los demás enemigos visibles para este agente y a 3\" o menos del elegido también ganan una ficha."
          },
          {
            "name": "Dron",
            "description": "Solo puede hacer Carga, Correr, Retirarse, Combatir, Marcador láser, Reposición y Disparar; no usa armas ajenas a su ficha. Para controlar marcadores su LPA cuenta 1 menos. Su cabeza es el disco superior."
          }
        ],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Dron de reconocimiento"
        ]
      },
      {
        "id": "pathfinders-mv1-gun-drone",
        "name": "Dron de Armas MV1",
        "codename": "",
        "role": "Dron de armas",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 32,
        "portraitUrl": "/operatives/pathfinders/op-14.jpg",
        "weapons": [
          {
            "id": "pathfinders-mv1-gun-drone-w1",
            "name": "Carabina de pulso gemela",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Incesante"
            ]
          },
          {
            "id": "pathfinders-mv1-gun-drone-w2",
            "name": "Embestida",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Dron",
            "description": "Solo puede hacer Carga, Correr, Retirarse, Combatir, Reposición y Disparar; no usa armas ajenas a su ficha. Para controlar marcadores su LPA cuenta 1 menos. Su cabeza es el disco superior."
          }
        ],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Dron de armas"
        ]
      },
      {
        "id": "pathfinders-mv4-shield-drone",
        "name": "Dron Escudo MV4",
        "codename": "",
        "role": "Dron escudo",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 32,
        "portraitUrl": "/operatives/pathfinders/op-15.jpg",
        "weapons": [
          {
            "id": "pathfinders-mv4-shield-drone-w1",
            "name": "Embestida",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Dron",
            "description": "Solo puede hacer Carga, Correr, Retirarse, Combatir y Reposición; no usa armas ajenas a su ficha. Para controlar marcadores su LPA cuenta 1 menos. Su cabeza es el disco superior."
          },
          {
            "name": "Generador de escudo",
            "description": "Ignora la regla Penetración. Una vez por punto de inflexión puede ignorar el daño de un dado de ataque Normal. Protocolos de salvación le cuesta 0 PM si es el dron elegido."
          }
        ],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Dron escudo"
        ]
      },
      {
        "id": "pathfinders-mv7-marker-drone",
        "name": "Dron Marcador MV7",
        "codename": "",
        "role": "Dron marcador",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 32,
        "portraitUrl": "/operatives/pathfinders/op-16.jpg",
        "weapons": [
          {
            "id": "pathfinders-mv7-marker-drone-w1",
            "name": "Embestida",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Marcador láser de alta intensidad",
            "description": "Con Marcador láser, el enemigo elegido gana dos fichas en lugar de una."
          },
          {
            "name": "Dron",
            "description": "Solo puede hacer Carga, Correr, Retirarse, Combatir, Marcador láser y Reposición; no usa armas ajenas a su ficha. Para controlar marcadores su LPA cuenta 1 menos. Su cabeza es el disco superior."
          }
        ],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Dron marcador"
        ]
      },
      {
        "id": "pathfinders-mv31-pulse-accelerator-drone",
        "name": "Dron Acelerador de Pulsos MV31",
        "codename": "",
        "role": "Dron de apoyo",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 32,
        "portraitUrl": "/operatives/pathfinders/op-17.jpg",
        "weapons": [
          {
            "id": "pathfinders-mv31-pulse-accelerator-drone-w1",
            "name": "Embestida",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Acelerador de pulsos",
            "description": "1 PA: hasta su próxima activación o hasta quedar incapacitado, las armas de pulso de otros Pathfinder a 3\" o menos tienen Letal 5+ y Severo."
          },
          {
            "name": "Dron",
            "description": "Solo puede hacer Carga, Correr, Retirarse, Combatir, Acelerador de pulsos y Reposición; no usa armas ajenas a su ficha. Para controlar marcadores su LPA cuenta 1 menos. Su cabeza es el disco superior."
          }
        ],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Dron de apoyo"
        ]
      },
      {
        "id": "pathfinders-mv33-grav-inhibitor-drone",
        "name": "Dron Inhibidor Gravitatorio MV33",
        "codename": "",
        "role": "Dron inhibidor",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 32,
        "portraitUrl": "/operatives/pathfinders/op-18.jpg",
        "weapons": [
          {
            "id": "pathfinders-mv33-grav-inhibitor-drone-w1",
            "name": "Embestida",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Dron",
            "description": "Solo puede hacer Carga, Correr, Retirarse, Combatir y Reposición; no usa armas ajenas a su ficha. Para controlar marcadores su LPA cuenta 1 menos. Su cabeza es el disco superior."
          },
          {
            "name": "Inhibidor gravitatorio",
            "description": "Un enemigo que se mueva (salvo al Correr) visible y a 6\" o menos cuenta 2\" más de distancia, sin las distancias extra de terreno Obstructivo y Accesible. Al combatir visible a 6\" o menos, empeora 1 el Impacto cuerpo a cuerpo (acumulable con estar herido)."
          }
        ],
        "keywords": [
          "Rastreadores",
          "Xenos",
          "Dron inhibidor"
        ]
      }
    ]
  },
  "phobos-strike-team": {
    "slug": "phobos-strike-team",
    "teamSize": 6,
    "archetypesEs": "Infiltración, Reconocimiento",
    "factionRules": [
      {
        "name": "Inhibidor omnidireccional",
        "description": "Gambito de estrategia si hay un Infiltrador tuyo en la zona: elige un enemigo visible para un Infiltrador o a 6\" o menos de un Voxbreaker. En la fase de Tiroteo de este punto de inflexión no puede activarse ni actuar hasta que el rival haya completado tantas activaciones como Infiltradores tuyos había al usarlo, o sea su último agente por activar."
      },
      {
        "name": "Terror",
        "description": "Un enemigo a 3\" o menos de tus Reivers gasta 1 PA más para recoger marcadores y hacer acciones de misión. Al determinar el control de un marcador, el LPA total enemigo cuenta 1 menos si al menos uno de esos enemigos está a 3\" o menos de tus Reivers (no es un cambio de LPA, se acumula)."
      },
      {
        "name": "Astartes",
        "description": "En su activación cada agente puede hacer dos Disparar o dos Combatir; si dispara dos veces, al menos una con un arma bólter (cualquiera con bólter en el nombre). Puede contraactuar con cualquier orden."
      },
      {
        "name": "Matriz multiespectro",
        "description": "Cuando un Incursor tuyo dispara, los enemigos no pueden estar oscurecidos."
      }
    ],
    "ploys": [
      {
        "id": "phobos-strike-team-strat-6",
        "name": "Guerra de guerrillas",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Tus agentes tienen la acción única Guerra de guerrillas (1 PA): cambia su orden. No en la zona de control enemiga."
      },
      {
        "id": "phobos-strike-team-strat-1",
        "name": "Y no conocerán el miedo",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Puedes ignorar los cambios en las características de tus agentes por estar heridos (también las de sus armas)."
      },
      {
        "id": "phobos-strike-team-strat-2",
        "name": "Disparos mortales",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Las armas a distancia de un agente tuyo tienen Equilibrado si en su activación no ha Cargado, Retrocedido ni Reposicionado (puede hacerlo después), o contra un agente sin cobertura a más de 6\"."
      },
      {
        "id": "phobos-strike-team-strat-5",
        "name": "Asaltos letales",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Las armas cuerpo a cuerpo de tus agentes tienen Equilibrado al combatir; si Cargaron en esa activación, además Letal 5+."
      },
      {
        "id": "phobos-strike-team-fire-8",
        "name": "Emboscada paciente",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando te toca activar, puedes saltarte esa activación."
      },
      {
        "id": "phobos-strike-team-fire-3",
        "name": "Disparo crítico",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al resolver un éxito crítico de un agente tuyo que dispara con un arma bólter: inflige 1D3 de daño adicional."
      },
      {
        "id": "phobos-strike-team-fire-4",
        "name": "Fisiología transhumana",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo, al tirar la defensa: retén un éxito normal como crítico."
      },
      {
        "id": "phobos-strike-team-fire-7",
        "name": "Asalto sigiloso",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Un agente tuyo con orden Oculto que se activa, recibe En guardia, Carga y Combate sin otras acciones: tras resolver su primer dado de ataque, resuelve otro antes que el rival."
      }
    ],
    "operatives": [
      {
        "id": "infiltrator-sergeant",
        "name": "Sargento Infiltrador",
        "codename": "",
        "role": "Líder Táctico",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 13,
        "baseMm": 32,
        "portraitUrl": "/operatives/phobos-strike-team/op-01.jpg",
        "weapons": [
          {
            "id": "infiltrator-sergeant-w1",
            "name": "Carabina bólter de tirador",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "infiltrator-sergeant-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Ventaja táctica", "description": "Una vez por batalla cada cosa: tras tirar por la iniciativa, si está en la zona de combate, puedes repetir tus dados; y puedes usar por 0 PM un ardid de tiroteo si él es el Phobos indicado (incluida Repetición de mando si el dado se tiró por él), o Emboscada paciente (Patient Ambush) si está listo y fuera de alcance de control enemigo." }
        ],
        "keywords": [
          "Equipo de Asalto Phobos",
          "Imperium",
          "Líder Táctico"
        ]
      },
      {
        "id": "incursor-sergeant",
        "name": "Sargento Incursor",
        "codename": "",
        "role": "Líder de Asalto",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 13,
        "baseMm": 32,
        "portraitUrl": "/operatives/phobos-strike-team/op-02.jpg",
        "weapons": [
          {
            "id": "incursor-sergeant-w1",
            "name": "Carabina bólter Occulus",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Saturación"
            ]
          },
          {
            "id": "incursor-sergeant-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Ventaja táctica", "description": "Una vez por batalla cada cosa: tras tirar por la iniciativa, si está en la zona de combate, puedes repetir tus dados; y puedes usar por 0 PM un ardid de tiroteo si él es el Phobos indicado (incluida Repetición de mando si el dado se tiró por él), o Emboscada paciente (Patient Ambush) si está listo y fuera de alcance de control enemigo." }
        ],
        "keywords": [
          "Equipo de Asalto Phobos",
          "Imperium",
          "Líder de Asalto"
        ]
      },
      {
        "id": "reiver-sergeant",
        "name": "Sargento Reiver",
        "codename": "",
        "role": "Líder de Choque",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 13,
        "baseMm": 32,
        "portraitUrl": "/operatives/phobos-strike-team/op-03.jpg",
        "weapons": [
          {
            "id": "reiver-sergeant-w1",
            "name": "Carabina bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Preciso 1"
            ]
          },
          {
            "id": "reiver-sergeant-w2",
            "name": "Pistola bólter de edición especial",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "reiver-sergeant-w3",
            "name": "Cuchillo de combate",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "reiver-sergeant-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Paracaídas gravítico y lanzagarfios", "description": "Al trepar, la distancia vertical cuenta como 2\". Al dejarse caer, se ignora la distancia vertical." },
          { "name": "Ventaja táctica", "description": "Una vez por batalla cada cosa: tras tirar por la iniciativa, si está en la zona de combate, puedes repetir tus dados; y puedes usar por 0 PM un ardid de tiroteo si él es el Phobos indicado (incluida Repetición de mando si el dado se tiró por él), o Emboscada paciente (Patient Ambush) si está listo y fuera de alcance de control enemigo." }
        ],
        "keywords": [
          "Equipo de Asalto Phobos",
          "Imperium",
          "Líder de Choque"
        ]
      },
      {
        "id": "infiltrator-helix-adept",
        "name": "Adepto Helix Infiltrador",
        "codename": "",
        "role": "Médico de Campo",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/phobos-strike-team/op-04.jpg",
        "weapons": [
          {
            "id": "infiltrator-helix-adept-w1",
            "name": "Carabina bólter de tirador",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "infiltrator-helix-adept-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "¡Médico!", "description": "La primera vez en cada punto de inflexión que otro Phobos visible a 3\" o menos fuera a caer, queda con 1D3 heridas y no puede caer en el resto de la acción; después puede Correr gratis terminando en el alcance de control del Adepto. Ambos restan 1 LPA hasta el final de su próxima activación y, si fue en la activación del herido, esta termina. No si alguno está en alcance de control enemigo, si el Adepto cae o si también es blanco de ese disparo." },
          { "name": "Guantelete Helix", "description": "Un Phobos en su alcance de control que no recibió ¡Médico! en este punto de inflexión recupera hasta 1D3+3 heridas. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Equipo de Asalto Phobos",
          "Imperium",
          "Médico de Campo"
        ]
      },
      {
        "id": "infiltrator-saboteur",
        "name": "Saboteador Infiltrador",
        "codename": "",
        "role": "Especialista en Explosivos",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/phobos-strike-team/op-05.jpg",
        "weapons": [
          {
            "id": "infiltrator-saboteur-w1",
            "name": "Carabina bólter de tirador",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "infiltrator-saboteur-w2",
            "name": "Detonador remoto",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Pesada (solo Carrera)",
              "Limitada 1",
              "Penetración 1",
              "Silenciosa",
              "Detonar*"
            ]
          },
          {
            "id": "infiltrator-saboteur-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Plantar explosivos", "description": "Lleva tu marcador de Explosivos. Puede Recogerlo y, al colocarlo, puede Correr gratis de inmediato." },
          { "name": "Detonador remoto", "description": "No se elige blanco: dispara contra cada agente a 2\" o menos de tus Explosivos (salvo que haya terreno pesado entero en medio), sin cobertura ni oscurecido. No se puede elegir sin el marcador en la zona de combate; al terminar la acción se retira. Gana Letal 5+ con las reglas de combate cercano (p. ej. Tomb World)." }
        ],
        "keywords": [
          "Equipo de Asalto Phobos",
          "Imperium",
          "Especialista en Explosivos"
        ]
      },
      {
        "id": "infiltrator-veteran",
        "name": "Veterano Infiltrador",
        "codename": "",
        "role": "Veterano de Vanguardia",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/phobos-strike-team/op-06.jpg",
        "weapons": [
          {
            "id": "infiltrator-veteran-w1",
            "name": "Carabina bólter personalizada",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Personalizada*"
            ]
          },
          {
            "id": "infiltrator-veteran-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Personalizada", "description": "Si se despliega, al seleccionar el comando elige para esa arma hasta dos: Equilibrado, Letal 5+, Penetración críticos 1, Desgarradora o Saturación." }
        ],
        "keywords": [
          "Equipo de Asalto Phobos",
          "Imperium",
          "Veterano de Vanguardia"
        ]
      },
      {
        "id": "incursor-marksman",
        "name": "Tirador Incursor",
        "codename": "",
        "role": "Tirador de Precisión",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/phobos-strike-team/op-07.jpg",
        "weapons": [
          {
            "id": "incursor-marksman-w1",
            "name": "Carabina bólter de tirador Stalker",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "incursor-marksman-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Rastrear objetivo", "description": "Puede usar Guardia en su activación en cualquier zona de combate, incluso con orden Oculto; al hacer el Disparo o Combate gratis de la interrupción debe cambiar a En guardia." }
        ],
        "keywords": [
          "Equipo de Asalto Phobos",
          "Imperium",
          "Tirador de Precisión"
        ]
      },
      {
        "id": "incursor-minelayer",
        "name": "Minador Incursor",
        "codename": "",
        "role": "Control de Zona",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/phobos-strike-team/op-08.jpg",
        "weapons": [
          {
            "id": "incursor-minelayer-w1",
            "name": "Carabina bólter Occulus",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Saturación"
            ]
          },
          {
            "id": "incursor-minelayer-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Mina Haywire", "description": "Lleva tu marcador de Mina Haywire. Puede Recogerlo, pero no colocarlo en alcance de control enemigo." },
          { "name": "Mina de proximidad", "description": "La primera vez que la mina quede en alcance de control de otro agente: se retira, resta 1 a su LPA hasta el final de su próxima activación y le inflige 2D3+3; si no cae, su acción termina. El Minador no la activa." }
        ],
        "keywords": [
          "Equipo de Asalto Phobos",
          "Imperium",
          "Control de Zona"
        ]
      },
      {
        "id": "infiltrator-commsman",
        "name": "Infiltrador Operador de Comunicaciones",
        "codename": "",
        "role": "Comunicaciones",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/phobos-strike-team/op-16.jpg",
        "weapons": [
          {
            "id": "infiltrator-commsman-w1",
            "name": "Carabina bólter de tirador",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "infiltrator-commsman-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Supervisión estratégica",
            "description": "En la preparación de cada fase de estrategia, si está en la zona y fuera de zona de control enemiga, tira 1D6: con 4+ ganas 1 PM extra."
          },
          {
            "name": "Antena de comunicaciones",
            "description": "Una vez por punto de inflexión, durante la activación o contraactuación de un agente tuyo, puedes cambiar un ardid de estrategia ya usado en este punto de inflexión sin coste."
          }
        ],
        "keywords": [
          "Equipo de Asalto Phobos",
          "Imperium",
          "Comunicaciones"
        ]
      },
      {
        "id": "infiltrator-voxbreaker",
        "name": "Infiltrador Rompevox",
        "codename": "",
        "role": "Guerra electrónica",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/phobos-strike-team/op-17.jpg",
        "weapons": [
          {
            "id": "infiltrator-voxbreaker-w1",
            "name": "Carabina bólter de tirador",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "infiltrator-voxbreaker-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Romper vox",
            "description": "Contra un enemigo a 6\" o menos de este agente, el rival no puede repetir sus dados de ataque ni de defensa."
          },
          {
            "name": "Escaneo de auspex",
            "description": "1 PA: hasta su próxima activación, cuando un agente tuyo dispara a un enemigo a 8\" o menos de este agente, el enemigo no queda oscurecido; los Incursor además tienen Buscar (Ligero). No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Equipo de Asalto Phobos",
          "Imperium",
          "Guerra electrónica"
        ]
      },
      {
        "id": "infiltrator-warrior",
        "name": "Infiltrador Guerrero",
        "codename": "",
        "role": "Guerrero Infiltrador",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/phobos-strike-team/op-18.jpg",
        "weapons": [
          {
            "id": "infiltrator-warrior-w1",
            "name": "Carabina bólter de tirador",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Letal 5+"
            ]
          },
          {
            "id": "infiltrator-warrior-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Vanguardia",
            "description": "Una vez por punto de inflexión, un agente tuyo con esta regla puede Recoger marcador o hacer una acción de misión por 1 PA menos."
          }
        ],
        "keywords": [
          "Equipo de Asalto Phobos",
          "Imperium",
          "Guerrero Infiltrador"
        ]
      },
      {
        "id": "incursor-warrior",
        "name": "Incursor Guerrero",
        "codename": "",
        "role": "Guerrero Incursor",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/phobos-strike-team/op-19.jpg",
        "weapons": [
          {
            "id": "incursor-warrior-w1",
            "name": "Carabina bólter Occulus",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Saturación"
            ]
          },
          {
            "id": "incursor-warrior-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Vanguardia",
            "description": "Una vez por punto de inflexión, un agente tuyo con esta regla puede Recoger marcador o hacer una acción de misión por 1 PA menos."
          }
        ],
        "keywords": [
          "Equipo de Asalto Phobos",
          "Imperium",
          "Guerrero Incursor"
        ]
      },
      {
        "id": "reiver-warrior",
        "name": "Reiver Guerrero",
        "codename": "",
        "role": "Guerrero Reiver",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/phobos-strike-team/op-20.jpg",
        "weapons": [
          {
            "id": "reiver-warrior-w1",
            "name": "Carabina bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Preciso 1"
            ]
          },
          {
            "id": "reiver-warrior-w2",
            "name": "Pistola bólter de edición especial",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "reiver-warrior-w3",
            "name": "Cuchillo de combate",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "reiver-warrior-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Paracaídas gravítico y lanzagarfios",
            "description": "Al trepar, la distancia vertical cuenta como 2\"; al dejarse caer, ignora la distancia vertical."
          },
          {
            "name": "Vanguardia",
            "description": "Una vez por punto de inflexión, un agente tuyo con esta regla puede Recoger marcador o hacer una acción de misión por 1 PA menos."
          }
        ],
        "keywords": [
          "Equipo de Asalto Phobos",
          "Imperium",
          "Guerrero Reiver"
        ]
      }
    ]
  },
  "plague-marines": {
    "slug": "plague-marines",
    "teamSize": 6,
    "archetypesEs": "Seguridad, Buscar y Destruir",
    "factionRules": [
      {
        "name": "Astartes",
        "description": "En cada activación puede hacer dos acciones de Disparar o dos de Combatir; si dispara dos veces, al menos una debe ser con pistola bólter, bólter o arma psíquica, y no puede repetir la misma arma psíquica a distancia. Puede contraactuar con cualquier orden."
      },
      {
        "name": "Veneno",
        "description": "Si un arma con Veneno* inflige daño, el objetivo (salvo Marines de Plaga aliados) gana una de tus fichas de Veneno si no tenía una. Al activarse un agente con tu ficha de Veneno, sufre 1 de daño. Tóxica*: contra un enemigo que ya tenía tu ficha al empezar la acción, suma 1 a ambos daños del arma."
      },
      {
        "name": "Asquerosamente Resistente",
        "description": "Por cada dado de ataque que le inflija 3 o más de daño, tira 1D6: con 4+ resta 1 a ese daño."
      }
    ],
    "ploys": [
      { "id": "plague-marines-strat-1", "name": "Contagio", "kind": "strategy", "cpCost": 1, "description": "Un enemigo con tu ficha de Veneno visible a 3″ o menos de tus Marines de Plaga, o visible a 3″ o menos del Portador del Icono, resta 2″ a su Movimiento y empeora 1 el Impacto de sus armas (no se suma a estar Herido)." },
      { "id": "plague-marines-strat-2", "name": "Muerte pesada", "kind": "strategy", "cpCost": 1, "description": "Al disparar o combatir en una activación en la que no se movió más de 3″, o al replicar, sus armas ganan Incesante." },
      { "id": "plague-marines-strat-3", "name": "Nube de moscas", "kind": "strategy", "cpCost": 1, "description": "Coloca tu marcador de Nube de Moscas: un Marine de Plaga totalmente a 1″ o menos de él queda oscurecido para quien le dispare desde más de 3″. Retira el marcador al inicio de la siguiente fase de Estrategia." },
      { "id": "plague-marines-strat-4", "name": "Nurglings", "kind": "strategy", "cpCost": 1, "description": "Elige un enemigo a 3″ o menos de un Marine de Plaga, o con tu ficha de Veneno a 7″ o menos de uno: resta 1 a su LPA hasta el final de su siguiente activación." },
      { "id": "plague-marines-fire-5", "name": "Veneno virulento", "kind": "firefight", "cpCost": 1, "description": "En la activación o contraacción de un Marine de Plaga, antes o después de una acción: un enemigo a 3″ o menos, o visible y a 7″ o menos, gana tu ficha de Veneno si no la tenía." },
      { "id": "plague-marines-fire-6", "name": "Muerte venenosa", "kind": "firefight", "cpCost": 1, "description": "Al quedar incapacitado un Marine de Plaga, antes de retirarlo: cada enemigo visible a 3″ o menos gana tu ficha de Veneno; a los que ya la tenían (o la ganan así) les inflige 1 de daño en su lugar." },
      { "id": "plague-marines-fire-7", "name": "Resiliencia enfermiza", "kind": "firefight", "cpCost": 1, "description": "Cuando un dado inflija daño a un Marine de Plaga: hasta el final de la activación o contraacción, Asquerosamente Resistente resta 1 sin tirar (mínimo 2 de daño)." },
      { "id": "plague-marines-fire-8", "name": "Maldición de putrefacción", "kind": "firefight", "cpCost": 1, "description": "Al disparar o combatir contra un enemigo a 3″ o menos (7″ si tiene tu ficha de Veneno), tras sus tiradas: por cada 3 que saque sufre 1 de daño, ese dado no es éxito y no puede repetirse." }
    ],
    "operatives": [
      {
        "id": "champion",
        "name": "Campeón Marine de Plaga",
        "codename": "",
        "role": "Líder Pútrido",
        "apl": 3,
        "mov": 5,
        "save": 3,
        "wounds": 15,
        "baseMm": 32,
        "portraitUrl": "/operatives/plague-marines/op-01.jpg",
        "weapons": [
          {
            "id": "champion-w1",
            "name": "Pistola de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "champion-w2",
            "name": "Pistola de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "champion-w3",
            "name": "Espada de plaga",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Severo",
              "Veneno*",
              "Tóxica*"
            ]
          }
        ],
        "rules": [
          {
            "name": "Bendición del Abuelo",
            "description": "Si un enemigo con tu ficha de Veneno pierde heridas a 7″ o menos de él, recupera hasta esa cantidad (máx. 3 por punto de inflexión; no si está incapacitado)."
          }
        ],
        "keywords": [
          "Marines de Plaga",
          "Caos",
          "Líder Pútrido"
        ]
      },
      {
        "id": "bombardier",
        "name": "Granadero Marine de Plaga",
        "codename": "",
        "role": "Granadero",
        "apl": 3,
        "mov": 5,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/plague-marines/op-of-01.jpg",
        "weapons": [
          { "id": "bombardier-w1", "name": "Bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": [] },
          { "id": "bombardier-w2", "name": "Puños", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": [] }
        ],
        "rules": [
          { "name": "Granadero", "description": "Puede usar granadas de plaga y krak sin gastar los usos limitados del equipo; mejora en 1 su Impacto con ellas (ya aplicado: 3+) y sus granadas de plaga ganan Tóxica*." }
        ],
        "keywords": ["Marines de Plaga", "Caos", "Granadero"]
      },
      {
        "id": "warrior",
        "name": "Guerrero Marine de Plaga",
        "codename": "",
        "role": "Guerrero",
        "apl": 3,
        "mov": 5,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/plague-marines/op-of-02.jpg",
        "weapons": [
          { "id": "warrior-w1", "name": "Bólter", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Tóxica*"] },
          { "id": "warrior-w2", "name": "Cuchillo de plaga", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Severo", "Veneno*"] }
        ],
        "rules": [
          { "name": "Fortaleza repulsiva", "description": "Al dispararle, sus resultados de dados de defensa de 5+ son éxitos críticos." }
        ],
        "keywords": ["Marines de Plaga", "Caos", "Guerrero"]
      },
      {
        "id": "fighter",
        "name": "Luchador de Plaga",
        "codename": "",
        "role": "Especialista Cuerpo a Cuerpo",
        "apl": 3,
        "mov": 5,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/plague-marines/op-03.jpg",
        "weapons": [
          {
            "id": "fighter-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "fighter-w2",
            "name": "Mayal de la Corrupción",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Brutal",
              "Severo",
              "Choque",
              "Veneno*"
            ]
          }
        ],
        "rules": [
          {
            "name": "Mayal",
            "description": "1 PA, cuenta como Combatir y no puede hacerla con orden Oculto. Inflige 1D3+2 de daño a cada otro agente visible a 2″ o menos, tirando por separado; si el 1D3 contra un enemigo es 3, gana tu ficha de Veneno si no la tenía."
          }
        ],
        "keywords": [
          "Marines de Plaga",
          "Caos",
          "Especialista Cuerpo a Cuerpo"
        ]
      },
      {
        "id": "heavy-gunner",
        "name": "Artillero Pesado",
        "codename": "",
        "role": "Apoyo Quimico",
        "apl": 3,
        "mov": 5,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/plague-marines/op-04.jpg",
        "weapons": [
          {
            "id": "heavy-gunner-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "heavy-gunner-w2",
            "name": "Escupidor de plaga",
            "kind": "ranged",
            "atk": 5,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 7\"",
              "Saturación",
              "Severo",
              "Ráfaga 2\"",
              "Veneno*"
            ]
          },
          {
            "id": "heavy-gunner-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Marines de Plaga",
          "Caos",
          "Apoyo Quimico"
        ]
      },
      {
        "id": "malignant-plaguecaster",
        "name": "Lanzaplagas Maligno",
        "codename": "",
        "role": "Psíquico de Nurgle",
        "apl": 3,
        "mov": 5,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/plague-marines/op-05.jpg",
        "weapons": [
          {
            "id": "malignant-plaguecaster-w1",
            "name": "Entropía",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 7,
            "rules": [
              "Psíquica",
              "Alcance 7\"",
              "Saturación",
              "Severo",
              "Veneno*"
            ]
          },
          {
            "id": "malignant-plaguecaster-w2",
            "name": "Viento de plaga",
            "kind": "ranged",
            "atk": 6,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Psíquica",
              "Saturación",
              "Severo",
              "Ráfaga 1\"",
              "Veneno*"
            ]
          },
          {
            "id": "malignant-plaguecaster-w3",
            "name": "Báculo corrupto",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Psíquica",
              "Severo",
              "Choque",
              "Aturdidor",
              "Veneno*"
            ]
          }
        ],
        "rules": [
          {
            "name": "Miasma venenoso",
            "description": "1 PA, psíquica. Un enemigo visible a 7″ o menos, o que sea objetivo válido, gana tu ficha de Veneno; si ya la tenía, sufre 3 de daño. No puede hacerla en alcance de control enemigo."
          },
          {
            "name": "Vitalidad putrescente",
            "description": "1 PA, psíquica, una vez por punto de inflexión. Elige un aliado visible a 3″ o menos y tira 2D6: si suman 7 recupera 7 heridas; si no, tantas como el dado mayor. No puede hacerla en alcance de control enemigo."
          }
        ],
        "keywords": [
          "Marines de Plaga",
          "Caos",
          "Psíquico de Nurgle"
        ]
      },
      {
        "id": "icon-bearer",
        "name": "Portador del Icono",
        "codename": "",
        "role": "Estandarte de Contagio",
        "apl": 3,
        "mov": 5,
        "save": 3,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/plague-marines/op-02.jpg",
        "weapons": [
          {
            "id": "icon-bearer-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "icon-bearer-w2",
            "name": "Cuchillo de plaga",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Severo",
              "Veneno*"
            ]
          }
        ],
        "rules": [
          {
            "name": "Portaicono",
            "description": "Al determinar el control de un marcador, su LPA cuenta como 1 más. No es un cambio a su estadística, así que se suma a los demás."
          },
          {
            "name": "Icono del Contagio",
            "description": "Mientras esté en territorio enemigo, el ardid Contagio te cuesta 0 PM."
          }
        ],
        "keywords": [
          "Marines de Plaga",
          "Caos",
          "Estandarte de Contagio"
        ]
      }
    ]
  },
  "ratlings": {
    "slug": "ratlings",
    "teamSize": 11,
    "archetypesEs": "Seguridad, Infiltración",
    "factionRules": [
      { "name": "Escabullirse", "description": "Tras cada activación enemiga, un Ratling propio (no Bullgryn, Ogryn ni Sneak) puede hacer un Correr gratis; no puede acabar a 3\" de un enemigo salvo que no sea visible para ninguno. Una vez por operativo y punto de inflexión, y no tras la última activación." },
      { "name": "Brecha (Tomb World)", "description": "En Killzone: Tomb World, sus reglas que restringen acciones permiten Brecha además de Accionar escotilla." }
    ],
    "ploys": [
      { "id": "ratlings-strat-1", "name": "Escurridizo", "kind": "strategy", "cpCost": 1, "description": "Un Ratling (no Ogryn/Bullgryn) con orden Oculto y en cobertura no puede ser elegido como objetivo salvo por enemigos a 2\"." },
      { "id": "ratlings-strat-2", "name": "Asalto de Primera Línea", "kind": "strategy", "cpCost": 1, "description": "Bullgryn y Ogryn ganan Equilibrado al disparar, combatir o responder si están en territorio rival o a 3\" de un objetivo." },
      { "id": "ratlings-strat-3", "name": "Posiciones de Tirador", "kind": "strategy", "cpCost": 1, "description": "Un Ratling a más de 6\" de enemigos y a 1\" de terreno Pesado gana Silenciosa en el perfil estático de su rifle." },
      { "id": "ratlings-strat-4", "name": "Tiradores de Élite", "kind": "strategy", "cpCost": 1, "description": "Los rifles ganan Equilibrado contra objetivos a más de 6\" si el operativo no ha cargado, retrocedido ni se ha recolocado en la activación, o si es una contraacción." },
      { "id": "ratlings-fire-5", "name": "Ladronzuelo", "kind": "firefight", "cpCost": 1, "description": "En la activación de un Ratling (no Ogryn/Bullgryn), le basta disputar un marcador para recogerlo o hacer acciones de misión, aunque haya enemigos en su alcance de control." },
      { "id": "ratlings-fire-6", "name": "Disparar y Esconderse", "kind": "firefight", "cpCost": 1, "description": "Tras disparar con un rifle con orden En guardia, si está a más de 3\" de enemigos o no es visible para ningún enemigo, pasa a orden Oculto. Uso alternativo: al disparar desde terreno elevado, ignora para la visibilidad los parapetos de menos de 2\" dentro de su alcance de control." },
      { "id": "ratlings-fire-7", "name": "Instinto de Supervivencia", "kind": "firefight", "cpCost": 1, "description": "Cuando disparan o combaten contra un Ratling (no Ogryn/Bullgryn), al asignar un bloqueo: un éxito normal puede bloquear un crítico, y un crítico puede bloquear dos éxitos (normales o críticos)." },
      { "id": "ratlings-fire-8", "name": "Tiro Preciso", "kind": "firefight", "cpCost": 1, "description": "Al disparar con rifle, los Ratlings propios en alcance de control del objetivo no impiden elegirlo." }
    ],
    "operatives": [
      {
        "id": "fixer",
        "name": "Reparador",
        "codename": "",
        "role": "Líder Contrabandista",
        "apl": 2,
        "mov": 5,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/ratlings/op-01.jpg",
        "weapons": [
          {
            "id": "fixer-w1",
            "name": "Rifle de batalla",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "fixer-w2",
            "name": "Rifle de francotirador (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "fixer-w3",
            "name": "Rifle de francotirador (estático)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada"
            ]
          },
          {
            "id": "fixer-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Contactos del Munitorum", "description": "Puedes elegir una opción de equipo adicional." },
          { "name": "Designar Objetivo", "description": "Gambito estratégico: elige un enemigo; hasta fin del punto de inflexión, los rifles Ratling que le disparen ganan Letal 5+." }
        ],
        "keywords": [
          "Ratlings",
          "Imperium",
          "Líder Contrabandista"
        ]
      },
      {
        "id": "battlemutt",
        "name": "Perro de Combate",
        "codename": "",
        "role": "Bestia Exploradora",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 4,
        "baseMm": 25,
        "portraitUrl": "/operatives/ratlings/op-02.jpg",
        "weapons": [
          {
            "id": "battlemutt-w1",
            "name": "Mordisco",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Alerta Temprana", "description": "Una vez por punto de inflexión, cuando un enemigo se mueve o se despliega, interrumpe: cada Ratling propio (no Ogryn/Bullgryn) a 6\" o menos del perro y a 2\" o menos de ese enemigo puede hacer un Correr o Retroceder gratis de hasta 3\", sin acabar a 2\" de un enemigo salvo que no sea visible para ninguno." },
          { "name": "Bestia", "description": "Solo puede Cargar, Correr, Retroceder, Combatir y Reposicionar, y solo con armas de su ficha." }
        ],
        "keywords": [
          "Ratlings",
          "Imperium",
          "Bestia Exploradora"
        ]
      },
      {
        "id": "bomber",
        "name": "Bombardero",
        "codename": "",
        "role": "Saboteador de Trampas",
        "apl": 2,
        "mov": 5,
        "save": 4,
        "wounds": 6,
        "baseMm": 25,
        "portraitUrl": "/operatives/ratlings/op-03.jpg",
        "weapons": [
          {
            "id": "bomber-w1",
            "name": "Arsenal explosivo",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 3\"",
              "Área 1\"",
              "Pesada (solo Reposición)",
              "Limitada 1",
              "Penetración 1",
              "Saturación"
            ]
          },
          {
            "id": "bomber-w2",
            "name": "Rifle de francotirador (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "bomber-w3",
            "name": "Rifle de francotirador (estático)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada"
            ]
          },
          {
            "id": "bomber-w4",
            "name": "Brazo biónico",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Cable Trampa", "description": "Antes de la batalla coloca hasta 2 marcadores en tu territorio (a más de 2\" de marcadores, accesos y terreno accesible). Cuando un enemigo entra en su alcance de control, se retira, el enemigo pierde 1 LPA hasta el final de su próxima activación y su acción termina." },
          { "name": "Mina", "description": "Las minas del equipo universal hacen 2D3+3 y los Ratlings propios (no Ogryn/Bullgryn) las ignoran." }
        ],
        "keywords": [
          "Ratlings",
          "Imperium",
          "Saboteador de Trampas"
        ]
      },
      {
        "id": "bullgryn",
        "name": "Bullgryn",
        "codename": "",
        "role": "Muro de Escudo",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 16,
        "baseMm": 40,
        "portraitUrl": "/operatives/ratlings/op-04.jpg",
        "weapons": [
          {
            "id": "bullgryn-w1",
            "name": "Guantelete granadero",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Área 2\""
            ]
          },
          {
            "id": "bullgryn-w2",
            "name": "Maza de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Choque"
            ]
          },
          {
            "id": "bullgryn-w3",
            "name": "Escudo bruto",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "bullgryn-w4",
            "name": "Escudo losa",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Escudo", "description": "Con escudo losa su Salv es 3+; con escudo bruto cada bloqueo en combate puede anular dos éxitos." },
          { "name": "Bruto", "description": "Con orden Oculto no puede usar terreno Ligero como cobertura (sí conserva salvaciones por cobertura)." },
          { "name": "Lento de Entendederas", "description": "Recoger marcador y acciones de misión le cuestan 1 PA más (salvo Brecha y Accionar escotilla)." }
        ],
        "keywords": [
          "Ratlings",
          "Imperium",
          "Muro de Escudo"
        ]
      },
      {
        "id": "ogryn",
        "name": "Ogryn",
        "codename": "",
        "role": "Fuerza de Choque",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 16,
        "baseMm": 40,
        "portraitUrl": "/operatives/ratlings/op-05.jpg",
        "weapons": [
          {
            "id": "ogryn-w1",
            "name": "Cañón destripador",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Castigador"
            ]
          },
          {
            "id": "ogryn-w2",
            "name": "Bayoneta",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Carga a la Bayoneta", "description": "Tras mover en una Carga, inflige 1D3+1 a un enemigo en su alcance de control." },
          { "name": "Bruto", "description": "Con orden Oculto no puede usar terreno Ligero como cobertura (sí conserva salvaciones por cobertura)." },
          { "name": "Lento de Entendederas", "description": "Recoger marcador y acciones de misión le cuestan 1 PA más (salvo Brecha y Accionar escotilla)." }
        ],
        "keywords": [
          "Ratlings",
          "Imperium",
          "Fuerza de Choque"
        ]
      },
      {
        "id": "ratlings-big-shot",
        "name": "Pez Gordo",
        "codename": "",
        "role": "Tirador antiblindaje",
        "apl": 2,
        "mov": 5,
        "save": 5,
        "wounds": 6,
        "baseMm": 28,
        "portraitUrl": "/operatives/ratlings/op-of-01.jpg",
        "weapons": [
          { "id": "ratlings-big-shot-w1", "name": "Rifle rompetanques (en movimiento)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 4, "rules": ["Devastadora 1", "Pesada (solo Carrera)", "Penetración 1"] },
          { "id": "ratlings-big-shot-w2", "name": "Rifle rompetanques (estático)", "kind": "ranged", "atk": 4, "hit": 2, "dmgNormal": 4, "dmgCrit": 2, "rules": ["Devastadora 4", "Pesada", "Penetración 1", "Severo"] },
          { "id": "ratlings-big-shot-w3", "name": "Puños", "kind": "melee", "atk": 3, "hit": 5, "dmgNormal": 1, "dmgCrit": 2, "rules": [] }
        ],
        "rules": [],
        "keywords": ["Ratlings", "Imperium", "Tirador antiblindaje"]
      },
      {
        "id": "ratlings-hardbit",
        "name": "Duro de Roer",
        "codename": "",
        "role": "Luchador de emboscada",
        "apl": 2,
        "mov": 5,
        "save": 5,
        "wounds": 6,
        "baseMm": 25,
        "portraitUrl": "/operatives/ratlings/op-of-02.jpg",
        "weapons": [
          { "id": "ratlings-hardbit-w1", "name": "Rifle de batalla", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": [] },
          { "id": "ratlings-hardbit-w2", "name": "Cuchillo de combate", "kind": "melee", "atk": 3, "hit": 3, "dmgNormal": 3, "dmgCrit": 5, "rules": ["Equilibrado"] }
        ],
        "rules": [
          { "name": "Cazador", "description": "Puede Cargar con orden Oculto; si lo hace, su cuchillo gana +1 Atq y Brutal esa activación." },
          { "name": "Al Acecho", "description": "Al responder con terreno Ligero o Pesado en su alcance de control, resuelve primero su primer dado." }
        ],
        "keywords": ["Ratlings", "Imperium", "Luchador de emboscada"]
      },
      {
        "id": "ratlings-raider",
        "name": "Asaltante",
        "codename": "",
        "role": "Escalador con garfio",
        "apl": 2,
        "mov": 5,
        "save": 5,
        "wounds": 6,
        "baseMm": 25,
        "portraitUrl": "/operatives/ratlings/op-of-03.jpg",
        "weapons": [
          { "id": "ratlings-raider-w1", "name": "Rifle de francotirador silenciado (en movimiento)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Silenciosa"] },
          { "id": "ratlings-raider-w2", "name": "Rifle de francotirador silenciado (estático)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Devastadora 2", "Pesada", "Silenciosa"] },
          { "id": "ratlings-raider-w3", "name": "Daga", "kind": "melee", "atk": 3, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": [] }
        ],
        "rules": [
          { "name": "Tirachinas", "description": "Elige un punto de terreno visible a 6\"; se coloca a 6\" en horizontal de ese punto, fuera de alcance de control enemigo y con ese punto visible. Cuenta como Reposición; no en alcance de control enemigo ni si cargó, retrocedió o disparó." },
          { "name": "Garfio", "description": "Al trepar, la distancia vertical cuenta como 2\"." }
        ],
        "keywords": ["Ratlings", "Imperium", "Escalador con garfio"]
      },
      {
        "id": "ratlings-sneak",
        "name": "Sigiloso",
        "codename": "",
        "role": "Infiltrador silencioso",
        "apl": 2,
        "mov": 5,
        "save": 5,
        "wounds": 6,
        "baseMm": 25,
        "portraitUrl": "/operatives/ratlings/op-of-04.jpg",
        "weapons": [
          { "id": "ratlings-sneak-w1", "name": "Rifle de francotirador silenciado (en movimiento)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Silenciosa"] },
          { "id": "ratlings-sneak-w2", "name": "Rifle de francotirador silenciado (estático)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Devastadora 2", "Pesada", "Silenciosa"] },
          { "id": "ratlings-sneak-w3", "name": "Puños", "kind": "melee", "atk": 3, "hit": 5, "dmgNormal": 1, "dmgCrit": 2, "rules": [] }
        ],
        "rules": [
          { "name": "Óptica", "description": "Hasta su próxima activación, los enemigos no pueden estar oscurecidos ante él y su perfil estático gana Letal 5+. No en alcance de control enemigo.", "apCost": 1 },
          { "name": "Evadir", "description": "Una vez por punto de inflexión, tras una acción enemiga, interrumpe para hacer un Correr gratis (sustituye a Escabullirse)." }
        ],
        "keywords": ["Ratlings", "Imperium", "Infiltrador silencioso"]
      },
      {
        "id": "ratlings-sniper",
        "name": "Francotirador",
        "codename": "",
        "role": "Tirador ratling",
        "apl": 2,
        "mov": 5,
        "save": 5,
        "wounds": 6,
        "baseMm": 25,
        "portraitUrl": "/operatives/ratlings/op-of-05.jpg",
        "weapons": [
          { "id": "ratlings-sniper-w1", "name": "Rifle de francotirador (en movimiento)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": [] },
          { "id": "ratlings-sniper-w2", "name": "Rifle de francotirador (estático)", "kind": "ranged", "atk": 4, "hit": 2, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Devastadora 3", "Pesada"] },
          { "id": "ratlings-sniper-w3", "name": "Puños", "kind": "melee", "atk": 3, "hit": 5, "dmgNormal": 1, "dmgCrit": 2, "rules": [] }
        ],
        "rules": [],
        "keywords": ["Ratlings", "Imperium", "Tirador ratling"]
      },
      {
        "id": "ratlings-spotter",
        "name": "Observador",
        "codename": "",
        "role": "Señalador de blancos",
        "apl": 2,
        "mov": 5,
        "save": 5,
        "wounds": 6,
        "baseMm": 25,
        "portraitUrl": "/operatives/ratlings/op-of-06.jpg",
        "weapons": [
          { "id": "ratlings-spotter-w1", "name": "Rifle de francotirador (en movimiento)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": [] },
          { "id": "ratlings-spotter-w2", "name": "Rifle de francotirador (estático)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Devastadora 3", "Pesada"] },
          { "id": "ratlings-spotter-w3", "name": "Puños", "kind": "melee", "atk": 3, "hit": 5, "dmgNormal": 1, "dmgCrit": 2, "rules": [] }
        ],
        "rules": [
          { "name": "Avistar", "description": "APOYO: elige un enemigo visible. Hasta el final del punto de inflexión, cuando un Ratling a 3\" o menos del Observador le dispare, puede ganar Buscar ligera y el enemigo no puede estar oscurecido. No en alcance de control enemigo.", "apCost": 1 }
        ],
        "keywords": ["Ratlings", "Imperium", "Señalador de blancos"]
      },
      {
        "id": "ratlings-stashmaster",
        "name": "Alijero",
        "codename": "",
        "role": "Guardián del botín",
        "apl": 2,
        "mov": 5,
        "save": 5,
        "wounds": 6,
        "baseMm": 25,
        "portraitUrl": "/operatives/ratlings/op-of-07.jpg",
        "weapons": [
          { "id": "ratlings-stashmaster-w1", "name": "Rifle de francotirador (en movimiento)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": [] },
          { "id": "ratlings-stashmaster-w2", "name": "Rifle de francotirador (estático)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Devastadora 3", "Pesada"] },
          { "id": "ratlings-stashmaster-w3", "name": "Puños", "kind": "melee", "atk": 3, "hit": 5, "dmgNormal": 1, "dmgCrit": 2, "rules": [] }
        ],
        "rules": [
          { "name": "Ligero de Manos", "description": "Una vez por activación, un Recoger marcador, Colocar marcador o acción de misión cuesta 1 PA menos." },
          { "name": "Bien Surtido", "description": "Si eliges Ammo Cache, colocas uno adicional." }
        ],
        "keywords": ["Ratlings", "Imperium", "Guardián del botín"]
      },
      {
        "id": "ratlings-vox-thief",
        "name": "Ladrón de Vox",
        "codename": "",
        "role": "Escucha de comunicaciones",
        "apl": 2,
        "mov": 5,
        "save": 5,
        "wounds": 6,
        "baseMm": 25,
        "portraitUrl": "/operatives/ratlings/op-of-08.jpg",
        "weapons": [
          { "id": "ratlings-vox-thief-w1", "name": "Rifle de francotirador (en movimiento)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": [] },
          { "id": "ratlings-vox-thief-w2", "name": "Rifle de francotirador (estático)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Devastadora 3", "Pesada"] },
          { "id": "ratlings-vox-thief-w3", "name": "Puños", "kind": "melee", "atk": 3, "hit": 5, "dmgNormal": 1, "dmgCrit": 2, "rules": [] }
        ],
        "rules": [
          { "name": "Interceptar Comunicaciones", "description": "APOYO: otro Ratling visible a 6\" gana +1 LPA hasta el final de su próxima activación. No en alcance de control enemigo.", "apCost": 1 }
        ],
        "keywords": ["Ratlings", "Imperium", "Escucha de comunicaciones"]
      }
    ]
  },
  "raveners": {
    "slug": "raveners",
    "teamSize": 5,
    "archetypesEs": "Infiltración, Buscar y Destruir",
    "factionRules": [
      { "name": "Túnel", "description": "Al final del despliegue colocas el marcador de túnel 0 totalmente en tu zona de despliegue, tocando tu borde de la killzone; como gambito en los puntos de inflexión 1-4 añades el siguiente (hasta el 4) totalmente a 5\" o menos del anterior. El área entre marcadores consecutivos es tu TÚNEL. En killzones de interiores se mide a través de muros." },
      { "name": "Excavar", "description": "Los dos primeros operativos se despliegan normal; el resto puede empezar bajo tierra. Bajo tierra pueden activarse y contraatacar pero solo hacer la acción Excavar; si siguen bajo tierra al final, quedan incapacitados. Acción Excavar (1 PA): si está bajo tierra, sale en tu TÚNEL (puede quedar en alcance de control enemigo) con -2\" de Mov esa activación; si está en el túnel, se mete bajo tierra. No llevando marcador." },
      { "name": "Instinto Depredador", "description": "Pueden hacer dos Combatir por activación; contraatacan con cualquier orden y pueden cambiar de orden en vez de actuar; si el contraataque no incluye acción de misión, Excavar gratis." },
      { "name": "Dominar (cambio ago-26)", "description": "Para cumplir la operación táctica Dominate, deben salir del túnel." }
    ],
    "ploys": [
      { "id": "raveners-strat-1", "name": "Muerte desde Abajo", "kind": "strategy", "cpCost": 1, "description": "Al combatir, armas cuerpo a cuerpo con Equilibrado si excavó esta activación y con Incesante si está en tu túnel." },
      { "id": "raveners-strat-2", "name": "Acechadores del Túnel", "kind": "strategy", "cpCost": 1, "description": "Los Raveners en tu túnel cuentan con cobertura salvo a 2\" del operativo activo." },
      { "id": "raveners-strat-3", "name": "Emergencia Fulgurante", "kind": "strategy", "cpCost": 1, "description": "Al recibir disparos: si excavó este punto de inflexión, repite un dado de defensa; si está en tu túnel, repite cualquiera de tus dados de defensa de un mismo resultado." },
      { "id": "raveners-strat-4", "name": "Desaparecer Retorciéndose", "kind": "strategy", "cpCost": 1, "description": "Un Ravener en la killzone hace Excavar gratis; si está a 2\" del túnel puede antes hacer Retroceder o Reposicionar gratis." },
      { "id": "raveners-fire-5", "name": "Evasión Reptante", "kind": "firefight", "cpCost": 1, "description": "En su activación o contraataque, Retroceder le cuesta 1 PA menos y puede Cargar estando en alcance de control enemigo." },
      { "id": "raveners-fire-6", "name": "Frenesí de Muerte", "kind": "firefight", "cpCost": 1, "description": "Al caer un Ravener, cada enemigo en su alcance de control sufre 1D3 (2D3 si es un Escupeveneno con Hinchar Saco Dorsal activo)." },
      { "id": "raveners-fire-7", "name": "Horror Subterráneo", "kind": "firefight", "cpCost": 1, "description": "Cuando un enemigo combate contra un Ravener en tu túnel, tú resuelves el primer dado." },
      { "id": "raveners-fire-8", "name": "Golpe Excavador", "kind": "firefight", "cpCost": 1, "description": "Al hacer Excavar, cada enemigo en su alcance de control sufre 1D3+1. No en fase de estrategia ni junto a Embestida Tóxica." }
    ],
    "operatives": [
      {
        "id": "ravener-prime",
        "name": "Ravener Prime",
        "codename": "",
        "role": "Líder Sinaptico",
        "apl": 3,
        "mov": 7,
        "save": 5,
        "wounds": 19,
        "baseMm": 40,
        "portraitUrl": "/operatives/raveners/op-01.jpg",
        "weapons": [
          {
            "id": "ravener-prime-w1",
            "name": "Hoja caudal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 3\"",
              "Desgarradora",
              "Silenciosa"
            ]
          },
          {
            "id": "ravener-prime-w2",
            "name": "Garras segadoras y pinzas aceradas",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Cresta Neurodepredadora", "description": "Para el control de marcadores, el LPA total enemigo cuenta 1 menos si alguno está a 3\". Los enemigos a 3\" pagan 1 PA más por Recoger marcador y acciones de misión, y su jugador no puede repetir sus dados." },
          { "name": "Enlace Sináptico", "description": "Gambito estratégico (si no está incapacitado): tira 1D6 contra el número del punto de inflexión; el doble o más: +1 PM; menos: sufre daño igual al resultado; cualquier otro resultado: nada." }
        ],
        "keywords": [
          "Mantifex",
          "Xenos",
          "Líder Sinaptico"
        ]
      },
      {
        "id": "tremorscythe",
        "name": "Tremorscythe",
        "codename": "",
        "role": "Emboscador Sísmico",
        "apl": 3,
        "mov": 7,
        "save": 5,
        "wounds": 18,
        "baseMm": 40,
        "portraitUrl": "/operatives/raveners/op-02.jpg",
        "weapons": [
          {
            "id": "tremorscythe-w1",
            "name": "Cola tenaza",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 3\"",
              "Silenciosa"
            ]
          },
          {
            "id": "tremorscythe-w2",
            "name": "Garras segadoras y pinzas aceradas",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Emboscada Subterránea", "description": "Una vez por punto de inflexión, cuando un enemigo acaba un movimiento de más de 2\" a 2\" de tu túnel, si está bajo tierra y preparado (o sin haber contraactuado) interrumpe: se activa o contraactúa y debe disparar o combatir primero a ese enemigo." },
          { "name": "Cazador Hipersensorial", "description": "Puede Cargar con orden Oculto si excavó en la misma activación o contraacción." }
        ],
        "keywords": [
          "Mantifex",
          "Xenos",
          "Emboscador Sísmico"
        ]
      },
      {
        "id": "venomspitter",
        "name": "Escupeveneno",
        "codename": "",
        "role": "Artillero Biológico",
        "apl": 3,
        "mov": 7,
        "save": 5,
        "wounds": 18,
        "baseMm": 40,
        "portraitUrl": "/operatives/raveners/op-03.jpg",
        "weapons": [
          {
            "id": "venomspitter-w1",
            "name": "Cola tenaza",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 3\"",
              "Silenciosa"
            ]
          },
          {
            "id": "venomspitter-w2",
            "name": "Descarga venenosa (explosión)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Área 2\"",
              "Veneno*"
            ]
          },
          {
            "id": "venomspitter-w3",
            "name": "Descarga venenosa (concentrado)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1",
              "Veneno*"
            ]
          },
          {
            "id": "venomspitter-w4",
            "name": "Garras segadoras",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Hinchar Saco Dorsal", "description": "Hasta que dispare la descarga venenosa, repita la acción o haga Excavar, sus perfiles de descarga venenosa ganan +1 Atq y Letal 5+ y pierden Alcance 8\"." }
        ],
        "keywords": [
          "Mantifex",
          "Xenos",
          "Artillero Biológico"
        ]
      },
      {
        "id": "wrecker",
        "name": "Demoledor",
        "codename": "",
        "role": "Asaltante Acorazado",
        "apl": 3,
        "mov": 7,
        "save": 4,
        "wounds": 18,
        "baseMm": 40,
        "portraitUrl": "/operatives/raveners/op-04.jpg",
        "weapons": [
          {
            "id": "wrecker-w1",
            "name": "Maza ósea",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 3\"",
              "Penetración 1",
              "Silenciosa"
            ]
          },
          {
            "id": "wrecker-w2",
            "name": "Garras segadoras y pinzas trituradoras",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Machacar*"
            ]
          }
        ],
        "rules": [
          { "name": "Aplastar", "description": "Regla de arma: al golpear, tirada enfrentada (+1 si el objetivo tiene 9 heridas o menos); si ganas, daño extra igual a la diferencia (máx. 3)." },
          { "name": "Caparazón Reforzado", "description": "El daño normal y crítico de 4 o más le inflige 1 menos." }
        ],
        "keywords": [
          "Mantifex",
          "Xenos",
          "Asaltante Acorazado"
        ]
      },
      {
        "id": "ravener-warrior",
        "name": "Guerrero Ravener",
        "codename": "",
        "role": "Cazador Subterráneo",
        "apl": 3,
        "mov": 7,
        "save": 5,
        "wounds": 18,
        "baseMm": 40,
        "portraitUrl": "/operatives/raveners/op-05.jpg",
        "weapons": [
          {
            "id": "ravener-warrior-w1",
            "name": "Cola tenaza",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 3\"",
              "Silenciosa"
            ]
          },
          {
            "id": "ravener-warrior-w2",
            "name": "Garras segadoras",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Conducta Instintiva", "description": "Contra un operativo que ha perdido heridas o que hizo Retroceder este punto de inflexión, sus armas ganan Letal 5+." }
        ],
        "keywords": [
          "Mantifex",
          "Xenos",
          "Cazador Subterráneo"
        ]
      },
      {
        "id": "raveners-felltalon",
        "name": "Garramaldita",
        "codename": "",
        "role": "Depredador venenoso",
        "apl": 3,
        "mov": 7,
        "save": 5,
        "wounds": 18,
        "baseMm": 40,
        "portraitUrl": "/operatives/raveners/op-of-01.jpg",
        "weapons": [
          { "id": "raveners-felltalon-w1", "name": "Cola tenaza", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 3\"", "Silenciosa"] },
          { "id": "raveners-felltalon-w2", "name": "Glándulas tóxicas", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 6\"", "Silenciosa", "Veneno*"] },
          { "id": "raveners-felltalon-w3", "name": "Guadañas tóxicas", "kind": "melee", "atk": 5, "hit": 3, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Letal 5+", "Choque", "Veneno*"] }
        ],
        "rules": [
          { "name": "Veneno", "description": "Regla de arma: si un crítico causa daño, el objetivo recibe una ficha de Veneno (si no tiene); al activarse sufre 1D3." },
          { "name": "Embestida Tóxica", "description": "Elige un enemigo visible a 2\" (con enemigos en su alcance de control, uno de ellos), o en tu túnel si está bajo tierra: sufre 1D3+2 y gana ficha de Veneno. Usable bajo tierra.", "apCost": 1 }
        ],
        "keywords": ["Mantifex", "Xenos", "Depredador venenoso"]
      }
    ]
  },
  "sanctifiers": {
    "slug": "sanctifiers",
    "teamSize": 11,
    "archetypesEs": "Seguridad, Buscar y Destruir",
    "factionRules": [
      { "name": "Llamarada", "description": "Cuando un arma con Llamarada inflige daño con críticos, el objetivo recibe una ficha de Llamarada. Al activarse sufre 1D3 y su controlador elige: tirar 3+ para quitar la ficha o restar 1 LPA esa activación." },
      { "name": "Sermón del Ministorum", "description": "Gambito: un Sanctifier pasa a ser ORADOR (obligatorio el Confesor si vive). Los Sanctifiers a 3\" de un Orador (6\" si es el Confesor) se benefician del Sermón: el daño normal y crítico de 4 o más les inflige 1 menos." }
    ],
    "ploys": [
      { "id": "sanctifiers-strat-1", "name": "El Emperador Protege", "kind": "strategy", "cpCost": 1, "description": "Al disparar a un Sanctifier que se beneficia del Sermón, puede repetir los dados de defensa con un resultado elegido." },
      { "id": "sanctifiers-strat-2", "name": "Reyerta Ferviente", "kind": "strategy", "cpCost": 1, "description": "Los que se benefician del Sermón tienen Incesante cuerpo a cuerpo; si se activan dentro del alcance de un Orador, mantienen el beneficio toda la activación." },
      { "id": "sanctifiers-strat-3", "name": "Persecución Celosa", "kind": "strategy", "cpCost": 1, "description": "Los Sanctifiers que combaten en una activación en la que hicieron Carga ganan Letal 5+ cuerpo a cuerpo." },
      { "id": "sanctifiers-strat-4", "name": "Reunir al Rebaño", "kind": "strategy", "cpCost": 1, "description": "Los que se benefician del Sermón (no Orador) hacen Correr o Retroceder gratis de hasta 3\" acabando más cerca y visibles de un Orador. No en el primer punto de inflexión." },
      { "id": "sanctifiers-fire-5", "name": "Rosarius", "kind": "firefight", "cpCost": 1, "description": "Cuando un ataque inflige daño normal a un Sanctifier, ignora ese daño." },
      { "id": "sanctifiers-fire-6", "name": "Erradicación Ardiente", "kind": "firefight", "cpCost": 1, "description": "Tras tirar ataque contra un enemigo dentro del alcance de un Orador, repite los dados que quieras." },
      { "id": "sanctifiers-fire-7", "name": "Redimido por el Fuego", "kind": "firefight", "cpCost": 1, "description": "Cuando cae un Sanctifier con arma con Llamarada, los enemigos visibles a 2\" o menos reciben ficha de Llamarada." },
      { "id": "sanctifiers-fire-8", "name": "Devoción Inquebrantable", "kind": "firefight", "cpCost": 1, "description": "Cuando atacan a un Orador o Milagrista, otro Sanctifier visible a 3\" o menos (no Confesor, Milagrista ni Orador) pasa a ser el objetivo; solo tiene cobertura/oscurecimiento si el original lo tenía. Sin efecto contra armas a distancia con Área o Ráfaga." }
    ],
    "operatives": [
      {
        "id": "confessor",
        "name": "Confesor",
        "codename": "",
        "role": "Líder Eclesiástico",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/sanctifiers/op-01.jpg",
        "weapons": [
          {
            "id": "confessor-w1",
            "name": "Maza de Censura",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 5,
            "rules": [
              "Brutal",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Declamación Imperiosa", "description": "Cuando un enemigo visible a 6\" o menos va a hacer una acción en su activación o contraacción, puedes tirar 1D6: si supera su LPA, la acción no se hace (no recupera el PA; una contraacción termina) y la regla no se puede volver a usar en la batalla. Si no lo supera, sigue disponible." },
          { "name": "Encabezar la Procesión", "description": "Desde el segundo punto de inflexión, si es Orador y va a Cargar, Retroceder o Reposicionar, anota los otros Sanctifiers con beneficio del Sermón visibles para él (o él para ellos). Tras su acción, cada uno puede hacer gratis Cargar, Retroceder o Reposicionar de hasta 3\", acabando aún con beneficio del Sermón." }
        ],
        "keywords": [
          "Santificadores",
          "Imperium",
          "Líder Eclesiástico"
        ]
      },
      {
        "id": "cherub",
        "name": "Querubín",
        "codename": "",
        "role": "Familiar Volador",
        "apl": 2,
        "mov": 7,
        "save": 5,
        "wounds": 5,
        "baseMm": 25,
        "portraitUrl": "/operatives/sanctifiers/op-02.jpg",
        "weapons": [
          {
            "id": "cherub-w1",
            "name": "Incentivador",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 3,
            "rules": [
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Querubín", "description": "Cuenta 1 LPA menos para controlar marcadores; con orden Oculto y cobertura no puede ser objetivo salvo a 2\"; solo usa armas de su ficha y la acción Incentivar." },
          { "name": "Volar", "description": "Al Cargar, Retroceder o Reposicionar puede retirarse y colocarse dentro de su Mov en horizontal." },
          { "name": "Incentivar", "description": "APOYO: un Sanctifier a 2\" (no Confesor, Asesina del Culto de la Muerte, Milagrista ni Orador) gana +1 LPA hasta el final de su próxima activación. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Santificadores",
          "Imperium",
          "Familiar Volador"
        ]
      },
      {
        "id": "death-cult-assassin",
        "name": "Asesina del Culto de la Muerte",
        "codename": "",
        "role": "Duelista Letal",
        "apl": 3,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/sanctifiers/op-03.jpg",
        "weapons": [
          {
            "id": "death-cult-assassin-w1",
            "name": "Cuchillos arrojadizos",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 5,
            "rules": [
              "Alcance 6\"",
              "Silenciosa"
            ]
          },
          {
            "id": "death-cult-assassin-w2",
            "name": "Hojas rituales",
            "kind": "melee",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Postura de Hojas", "description": "Al combatir o responder, puede resolver antes un éxito, que debe usarse para bloquear." },
          { "name": "Asesina Entrenada", "description": "Cambia su orden. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Santificadores",
          "Imperium",
          "Duelista Letal"
        ]
      },
      {
        "id": "drill-abbot",
        "name": "Abad Instructor",
        "codename": "",
        "role": "Disciplinario de Schola",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/sanctifiers/op-04.jpg",
        "weapons": [
          {
            "id": "drill-abbot-w1",
            "name": "Gran martillo",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Brutal",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Disciplinario de la Schola Progenium", "description": "Los Sanctifiers a 6\" ignoran los cambios de atributos por estar heridos." },
          { "name": "Cráneo Nulo", "description": "Los enemigos a 4\" no pueden tener mejoras de LPA (se les quitan); uno que entre a 4\" con su último PA puede superar su límite." }
        ],
        "keywords": [
          "Santificadores",
          "Imperium",
          "Disciplinario de Schola"
        ]
      },
      {
        "id": "miraculist",
        "name": "Milagrista",
        "codename": "",
        "role": "Canalizadora de Fe",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/sanctifiers/op-05.jpg",
        "weapons": [
          {
            "id": "miraculist-w1",
            "name": "Luz sagrada",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\"",
              "Devastadora 3",
              "Limitada 1",
              "Penetración 1",
              "Saturación",
              "Llamas*"
            ]
          },
          {
            "id": "miraculist-w2",
            "name": "Envolver en llamas",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Área 1\"",
              "Limitada 1",
              "Envuelto en llamas*",
              "Llamas*"
            ]
          },
          {
            "id": "miraculist-w3",
            "name": "Manos ardientes",
            "kind": "melee",
            "atk": 1,
            "hit": 2,
            "dmgNormal": 7,
            "dmgCrit": 8,
            "rules": [
              "Brutal",
              "Limitada 1",
              "Llamas*"
            ]
          },
          {
            "id": "miraculist-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 2,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Envuelta en Llamas", "description": "Regla de arma: puede disparar estando en alcance de control enemigo; ella misma es el objetivo principal (no se ve afectada) y solo se atacan objetivos secundarios." },
          { "name": "Milagro", "description": "La primera vez que va a quedar incapacitada en la batalla, queda con 1 herida y no puede caer en esa acción; se descartan los dados restantes y puede hacer Correr o Retroceder (máx. 3\") gratis." }
        ],
        "keywords": [
          "Santificadores",
          "Imperium",
          "Canalizadora de Fe"
        ]
      },
      {
        "id": "missionary",
        "name": "Misionero",
        "codename": "",
        "role": "Purificador Armado",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/sanctifiers/op-06.jpg",
        "weapons": [
          {
            "id": "missionary-w1",
            "name": "Brasero de fuego sagrado",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 4\"",
              "Saturación",
              "Ráfaga 1\"",
              "Llamas*"
            ]
          },
          {
            "id": "missionary-w2",
            "name": "Rifle de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "missionary-w3",
            "name": "Lanzallamas del Ministorum",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Saturación",
              "Ráfaga 2\"",
              "Llamas*"
            ]
          },
          {
            "id": "missionary-w4",
            "name": "Rifle de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "missionary-w5",
            "name": "Rifle de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "missionary-w6",
            "name": "Brasero de fuego sagrado",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Choque",
              "Llamas*"
            ]
          },
          {
            "id": "missionary-w7",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "missionary-w8",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Reliquia Sagrada", "description": "Si lleva reliquia, siempre se beneficia del Sermón." },
          { "name": "Difundir la Palabra del Dios-Emperador", "description": "Sus armas ganan Severo mientras esté a más de 6\" de otros operativos propios." }
        ],
        "keywords": [
          "Santificadores",
          "Imperium",
          "Purificador Armado"
        ]
      },
      {
        "id": "persecutor",
        "name": "Perseguidor",
        "codename": "",
        "role": "Verdugo Fanático",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/sanctifiers/op-07.jpg",
        "weapons": [
          {
            "id": "persecutor-w1",
            "name": "Lanzallamas de mano",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Saturación",
              "Ráfaga 1\"",
              "Llamas*"
            ]
          },
          {
            "id": "persecutor-w2",
            "name": "Eviscerador",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Brutal"
            ]
          }
        ],
        "rules": [
          { "name": "Castigo Despiadado", "description": "Tras su primer Combatir de la activación, si ninguno cae, hace otro Combatir gratis contra el mismo enemigo." },
          { "name": "Retribución Fanática", "description": "Si cae durante un Combatir, golpea con un éxito sin resolver antes de ser retirado." }
        ],
        "keywords": [
          "Santificadores",
          "Imperium",
          "Verdugo Fanático"
        ]
      },
      {
        "id": "salvationist",
        "name": "Salvacionista",
        "codename": "",
        "role": "Médico Devoto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/sanctifiers/op-08.jpg",
        "weapons": [
          {
            "id": "salvationist-w1",
            "name": "Báculo de almas",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Campo de Conversión", "description": "Si un operativo a más de 6\" dispara a un Sanctifier a 6\" de este, el Sanctifier mejora su Salv en 1." },
          { "name": "Botiquín", "description": "Un Sanctifier en su alcance de control recupera hasta 2D3 heridas. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Santificadores",
          "Imperium",
          "Médico Devoto"
        ]
      },
      {
        "id": "sanctifiers-conflagrator",
        "name": "Conflagrador",
        "codename": "",
        "role": "Portador de llamas gemelas",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/sanctifiers/op-of-01.jpg",
        "weapons": [
          { "id": "sanctifiers-conflagrator-w1", "name": "Lanzallamas de mano gemelos (concentrado)", "kind": "ranged", "atk": 4, "hit": 2, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Alcance 6\"", "Saturación", "Ráfaga 2\"", "Llamas*"] },
          { "id": "sanctifiers-conflagrator-w2", "name": "Lanzallamas de mano gemelos (ráfaga gemela)", "kind": "ranged", "atk": 4, "hit": 2, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Alcance 6\"", "Saturación", "Ráfaga 0\"", "Ráfaga gemela*", "Llamas*"] },
          { "id": "sanctifiers-conflagrator-w3", "name": "Culatas", "kind": "melee", "atk": 4, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": [] }
        ],
        "rules": [
          { "name": "Torrente Gemelo", "description": "Regla de arma: elige hasta dos objetivos válidos distintos fuera del alcance de control de operativos propios y dispara a cada uno por separado." },
          { "name": "Soporte de Santificación", "description": "Puede lanzar orbes de santificación sin gastar el uso por punto de inflexión." }
        ],
        "keywords": ["Santificadores", "Imperium", "Portador de llamas gemelas"]
      },
      {
        "id": "sanctifiers-preacher",
        "name": "Predicador",
        "codename": "",
        "role": "Fiel del Ministorum",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/sanctifiers/op-of-02.jpg",
        "weapons": [
          { "id": "sanctifiers-preacher-w1", "name": "Lanzallamas de mano", "kind": "ranged", "atk": 4, "hit": 2, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Alcance 6\"", "Saturación", "Ráfaga 1\"", "Llamas*"] },
          { "id": "sanctifiers-preacher-w2", "name": "Espada sierra", "kind": "melee", "atk": 4, "hit": 4, "dmgNormal": 4, "dmgCrit": 5, "rules": [] }
        ],
        "rules": [
          { "name": "Defender la Fe", "description": "Mientras controla un objetivo, se beneficia del Sermón." }
        ],
        "keywords": ["Santificadores", "Imperium", "Fiel del Ministorum"]
      },
      {
        "id": "sanctifiers-reliquant",
        "name": "Relicario",
        "codename": "",
        "role": "Portador de reliquias",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/sanctifiers/op-of-03.jpg",
        "weapons": [
          { "id": "sanctifiers-reliquant-w1", "name": "Lanzallamas de mano", "kind": "ranged", "atk": 4, "hit": 2, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Alcance 6\"", "Saturación", "Ráfaga 1\"", "Llamas*"] },
          { "id": "sanctifiers-reliquant-w2", "name": "Culata", "kind": "melee", "atk": 3, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": [] }
        ],
        "rules": [
          { "name": "Icono del Culto", "description": "En marcadores a 4\", el LPA total de los Sanctifiers que lo disputan cuenta +1 si al menos uno lo disputa." },
          { "name": "Devoción al Culto Imperial", "description": "Una vez por punto de inflexión, cuando cae un Sanctifier preparado visible a 6\", puede hacer una acción gratis (no Combatir) antes de retirarse." }
        ],
        "keywords": ["Santificadores", "Imperium", "Portador de reliquias"]
      }
    ]
  },
  "scout-squad": {
    "slug": "scout-squad",
    "teamSize": 9,
    "archetypesEs": "Infiltración / Reconocimiento",
    "factionRules": [
      { "name": "Exploración Avanzada", "description": "Al final de Desplegar Operativos eliges hasta seis opciones (máx. usos entre paréntesis): Redespliegue (1) recoloca un tercio del equipo (redondeando hacia arriba); Reposicionar (2) Reposicionar gratis desde tu zona terminando a 3\" o menos de ella; Alarma de cable (2) marcador a más de 6\" de la zona rival que da Buscar contra enemigos a 2\" en punto de inflexión 1-2; Trampa explosiva (1) marcador (a más de 6\" de la zona rival y a más de 2\" de otros marcadores, puntos de acceso y terreno accesible) que hace 2D3 y termina la acción del primer enemigo que entre en su alcance de control; Maniobra táctica (1) gambito dos veces por batalla, +1 LPA a un amigo; Distracción (1) una vez por batalla, -1 LPA a un enemigo a 6\" de un borde; Trazar plan (1) +1 PM; Designar objetivo (1) ficha de objetivo que permite repetir un dado de ataque; Espiar (1) solo Approved Ops, el rival revela su operación táctica." }
    ],
    "ploys": [
      { "id": "scout-squad-strat-1", "name": "Combate de Guerrilla", "kind": "strategy", "cpCost": 1, "description": "Cuando disparan a un amigo en cobertura que está a más de 6\" de los enemigos para los que es visible, repite un dado de defensa." },
      { "id": "scout-squad-strat-2", "name": "Emboscada", "kind": "strategy", "cpCost": 1, "description": "Si dispara o combate tras pasar de Oculto a En guardia (o no era visible al inicio de su activación), sus armas ganan Equilibrado; Incesante en su lugar si el objetivo ya se activó." },
      { "id": "scout-squad-strat-3", "name": "Entrenamiento Adaptable", "kind": "strategy", "cpCost": 1, "description": "Cambia la orden de hasta D3 amigos a más de 4\" de enemigos." },
      { "id": "scout-squad-strat-4", "name": "Reubicación Sigilosa", "kind": "strategy", "cpCost": 1, "description": "Hasta D3 amigos con orden Oculto a más de 4\" de enemigos hacen un Correr gratis. No en el punto de inflexión 1." },
      { "id": "scout-squad-fire-5", "name": "Entrenamiento Astartes", "kind": "firefight", "cpCost": 1, "description": "En su activación: dos Combatir, o dos Disparar (uno con escopeta Astartes, pistola bólter o bólter), o dos Disparar con bólter pesado, lanzamisiles o rifle de francotirador pagando 1 PA extra el segundo." },
      { "id": "scout-squad-fire-6", "name": "Fisiología en Bruto", "kind": "firefight", "cpCost": 1, "description": "Hasta su siguiente activación, +1\" de Mov e ignora los cambios de atributos por herida." },
      { "id": "scout-squad-fire-7", "name": "Aspirante Envalentonado", "kind": "firefight", "cpCost": 1, "description": "Tras las repeticiones de un Disparar o Combatir, convierte un éxito normal en crítico si es el primer operativo amigo que Dispara o Combate en este punto de inflexión, o si el objetivo tiene más Heridas que él." },
      { "id": "scout-squad-fire-8", "name": "Posición Encubierta", "kind": "firefight", "cpCost": 1, "description": "Hasta su siguiente activación, con orden Oculto y en cobertura no puede ser objetivo salvo desde 2\" o menos." }
    ],
    "operatives": [
      {
        "id": "sergeant",
        "name": "Sargento",
        "codename": "",
        "role": "Líder táctico del Escuadrón Scout",
        "apl": 3,
        "mov": 6,
        "save": 4,
        "wounds": 11,
        "baseMm": 28,
        "portraitUrl": "/operatives/scout-squad/op-01.jpg",
        "weapons": [
          {
            "id": "sergeant-w1",
            "name": "Escopeta Astartes",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "sergeant-w2",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "sergeant-w3",
            "name": "Bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "sergeant-w4",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "sergeant-w5",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Astartes", "description": "Puede hacer dos Disparar (uno con escopeta Astartes, pistola bólter o bólter) o dos Combatir en su activación, y contraactuar con cualquier orden." },
          { "name": "Guía y Experiencia", "description": "Una vez por activación, otro amigo en la zona de combate gana +1 LPA hasta el final de su próxima activación." }
        ],
        "keywords": [
          "Escuadra de Exploradores",
          "Imperium",
          "Líder táctico del Escuadrón Scout"
        ]
      },
      {
        "id": "heavy-gunner",
        "name": "Artillero Pesado",
        "codename": "",
        "role": "Especialista en armamento pesado y fuego de supresión",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 10,
        "baseMm": 28,
        "portraitUrl": "/operatives/scout-squad/op-02.jpg",
        "weapons": [
          {
            "id": "heavy-gunner-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "heavy-gunner-w2",
            "name": "Bólter pesado (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "heavy-gunner-w3",
            "name": "Bólter pesado (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Críticos de penetración 1",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "heavy-gunner-w4",
            "name": "Lanzamisiles (fragmentación)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Área 2\"",
              "Pesada (solo Carrera)"
            ]
          },
          {
            "id": "heavy-gunner-w5",
            "name": "Lanzamisiles (perforante)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 7,
            "rules": [
              "Pesada (solo Carrera)",
              "Penetración 1"
            ]
          },
          {
            "id": "heavy-gunner-w6",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Bípode de arma pesada", "description": "Al disparar con un arma de su ficha, si no se ha movido en la activación o es una contraacción, esa arma gana Incesante; si ya la tenía, gana Implacable. Puede moverse después de disparar." }
        ],
        "keywords": [
          "Escuadra de Exploradores",
          "Imperium",
          "Especialista en armamento pesado y fuego de supresión"
        ]
      },
      {
        "id": "hunter",
        "name": "Cazador",
        "codename": "",
        "role": "Asaltante ágil equipado con lanzagarfios",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 10,
        "baseMm": 28,
        "portraitUrl": "/operatives/scout-squad/op-03.jpg",
        "weapons": [
          {
            "id": "hunter-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "hunter-w2",
            "name": "Hoja de combate",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Lanzagarfios", "description": "Al escalar, la distancia vertical cuenta siempre como 2\"." },
          { "name": "Asalto con Garfio", "description": "En una Carga en la que escala, desciende, salta o pasa bajo terreno elevado, sus armas cuerpo a cuerpo ganan Letal 3+ hasta el final de la activación." }
        ],
        "keywords": [
          "Escuadra de Exploradores",
          "Imperium",
          "Asaltante ágil equipado con lanzagarfios"
        ]
      },
      {
        "id": "sniper",
        "name": "Francotirador",
        "codename": "",
        "role": "Tirador de precisión oculto tras capa de camuflaje",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 10,
        "baseMm": 28,
        "portraitUrl": "/operatives/scout-squad/op-04.jpg",
        "weapons": [
          {
            "id": "sniper-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "sniper-w2",
            "name": "Rifle de francotirador (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "sniper-w3",
            "name": "Rifle de francotirador (estático)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada (solo Carrera)",
              "Silenciosa"
            ]
          },
          {
            "id": "sniper-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Capa de Camuflaje", "description": "Quien le dispara ignora Saturación; conserva una salvación por cobertura adicional o una como crítico." },
          { "name": "Óptica", "description": "Hasta su siguiente activación, los enemigos a los que dispara no pueden estar oscurecidos. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Escuadra de Exploradores",
          "Imperium",
          "Tirador de precisión oculto tras capa de camuflaje"
        ]
      },
      {
        "id": "tracker",
        "name": "Rastreador",
        "codename": "",
        "role": "Observador avanzado equipado con auspex de rastreo",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 10,
        "baseMm": 28,
        "portraitUrl": "/operatives/scout-squad/op-05.jpg",
        "weapons": [
          {
            "id": "tracker-w1",
            "name": "Bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "tracker-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Rastrear Enemigo", "description": "Elige un enemigo a 8\" o menos: hasta el final del punto de inflexión las armas a distancia amigas ganan Buscar ligera contra él. No en alcance de control enemigo." },
          { "name": "Escaneo Auspex", "description": "Hasta su siguiente activación o su caída, los enemigos a 8\" o menos de él no pueden estar oscurecidos ante disparos amigos (el Francotirador con Óptica gana además Buscar ligera). No en alcance de control enemigo." }
        ],
        "keywords": [
          "Escuadra de Exploradores",
          "Imperium",
          "Observador avanzado equipado con auspex de rastreo"
        ]
      },
      {
        "id": "warrior",
        "name": "Guerrero",
        "codename": "",
        "role": "Neófito versátil de vanguardia e infiltración",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 10,
        "baseMm": 28,
        "portraitUrl": "/operatives/scout-squad/op-06.jpg",
        "weapons": [
          {
            "id": "warrior-w1",
            "name": "Escopeta Astartes",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "warrior-w2",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "warrior-w3",
            "name": "Bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "warrior-w4",
            "name": "Hoja de combate",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "warrior-w5",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Equipo Adaptable", "description": "Una vez por punto de inflexión cada una: un Warrior puede hacer la acción de granada de humo y otro la acción de granada aturdidora, sin contar para los límites de granadas." }
        ],
        "keywords": [
          "Escuadra de Exploradores",
          "Imperium",
          "Neófito versátil de vanguardia e infiltración"
        ]
      }
    ]
  },
  "spectre-squad": {
    "slug": "spectre-squad",
    "teamSize": 11,
    "archetypesEs": "Infiltración / Reconocimiento",
    "factionRules": [
      { "name": "Pericia de élite", "description": "En cada paso de preparación ganas 1 punto de pericia (2 si un Operador de vox amigo está en el killzone y fuera de control enemigo); se descartan al final del punto de inflexión. Gasta 1 para interrumpir la acción de un enemigo con orden En guardia: un Espectro preparado hace gratis Disparar (no Guardia), Correr o Reposicionar. Al Disparar puede cambiar de orden y solo puede elegir a ese enemigo (estar en su alcance de control no lo impide: se dispara a quemarropa como en Guardia). Si Reposiciona, no puede volver a hacerlo ese punto de inflexión. Correr o Reposicionar no puede acabar más cerca de ese enemigo ni de la zona de despliegue rival (salvo acabando totalmente en la tuya). Cada activación enemiga solo se interrumpe una vez y cada Espectro solo hace una acción gratis así por punto de inflexión." },
      { "name": "Capas de camuflaje", "description": "Si disparan a un Espectro (salvo la Baliza) que puede retener salvación por cobertura, retiene una salvación de cobertura adicional, o una como crítico. No se acumula con terreno elevado." }
    ],
    "ploys": [
      { "id": "spectre-squad-strat-1", "name": "Desaparecer", "kind": "strategy", "cpCost": 1, "description": "Un Espectro hace Reposicionar gratis sin acabar más cerca de enemigos ni de la zona de despliegue rival (salvo acabando totalmente en la tuya); no puede volver a hacer Reposicionar ese punto de inflexión." },
      { "id": "spectre-squad-strat-2", "name": "Combate oculto", "kind": "strategy", "cpCost": 1, "description": "Un Espectro que dispara estando en cobertura respecto al objetivo gana Equilibrado." },
      { "id": "spectre-squad-strat-3", "name": "Andanada emboscada", "kind": "strategy", "cpCost": 1, "description": "Si se activa a más de 3\" de enemigos y sin ser objetivo válido, sus armas a distancia ganan Devastadora 1 (o +1 a Devastadora) esa activación; no aplica al perfil supresión del tronador automático." },
      { "id": "spectre-squad-strat-4", "name": "Paciencia", "kind": "strategy", "cpCost": 1, "description": "O saltas una de tus activaciones (solo tras la primera del rival), o el último Espectro activado gana Implacable en su Disparar o Combatir de esa acción." },
      { "id": "spectre-squad-fire-5", "name": "Esquivar", "kind": "firefight", "cpCost": 1, "description": "Retroceder cuesta 1 PA menos a ese Espectro durante la activación." },
      { "id": "spectre-squad-fire-6", "name": "Asesinos silenciosos", "kind": "firefight", "cpCost": 1, "description": "Un Espectro con orden Oculto que no es objetivo válido puede hacer Carga con orden Oculto; su primer golpe hace +3 daño, pero no resuelve más éxitos." },
      { "id": "spectre-squad-fire-7", "name": "Reflejos agudos", "kind": "firefight", "cpCost": 1, "description": "Tras actuar un enemigo con orden Oculto a 8\" de un Espectro, puedes interrumpir con Pericia de élite sin importar su orden." },
      { "id": "spectre-squad-fire-8", "name": "Defensa preparada", "kind": "firefight", "cpCost": 1, "description": "Al replicar un Espectro con orden Oculto o preparado, resuelve un éxito antes (debe bloquear) o un bloqueo para dos éxitos. No en una activación en la que interrumpiste con Pericia de élite." }
    ],
    "operatives": [
      {
        "id": "veteran-sergeant",
        "name": "Sargento Veterano",
        "codename": "",
        "role": "Comandante curtido en reconocimiento e infiltración",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/spectre-squad/op-01.jpg",
        "weapons": [
          {
            "id": "veteran-sergeant-w1",
            "name": "Carabina láser con mira",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Letal 5+",
              "Desgarradora"
            ]
          },
          {
            "id": "veteran-sergeant-w2",
            "name": "Brazo biónico",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Asignar misión", "description": "Elige un Espectro visible que ya se haya activado (no la Baliza) y que no haya interrumpido con Pericia de élite en este punto de inflexión: hasta el final del punto de inflexión puede hacerlo aunque ya se haya activado. Si lo hace, no puede contraactuar ni hacer Reposicionar si ya lo hizo. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Escuadra Espectro",
          "Imperium",
          "Comandante curtido en reconocimiento e infiltración"
        ]
      },
      {
        "id": "gunner",
        "name": "Artillero Espectro",
        "codename": "",
        "role": "Especialista en armas especiales de asalto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/spectre-squad/op-02.jpg",
        "weapons": [
          {
            "id": "gunner-w1",
            "name": "Rifle de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "gunner-w2",
            "name": "Rifle de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "gunner-w3",
            "name": "Rifle de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "gunner-w4",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Escuadra Espectro",
          "Imperium",
          "Especialista en armas especiales de asalto"
        ]
      },
      {
        "id": "stub-gunner",
        "name": "Artillero de Tronador",
        "codename": "",
        "role": "Operador de fuego rápido y supresión ligera",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/spectre-squad/op-03.jpg",
        "weapons": [
          {
            "id": "stub-gunner-w1",
            "name": "Tronador automático (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Pesada (solo Carrera)"
            ]
          },
          {
            "id": "stub-gunner-w2",
            "name": "Tronador automático (supresión)",
            "kind": "ranged",
            "atk": 5,
            "hit": 5,
            "dmgNormal": 0,
            "dmgCrit": 0,
            "rules": [
              "Pesada",
              "Letal 5+",
              "Buscar ligera",
              "Aturdidor",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "stub-gunner-w3",
            "name": "Tronador automático (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Pesada (solo Carrera)",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "stub-gunner-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Fuego de supresión", "description": "Un enemigo visible a 3\" o menos tiene -1 Atq (mín. 1) si este tiene orden En guardia y no está en control de otros enemigos; no aplica si cargó este punto de inflexión." }
        ],
        "keywords": [
          "Escuadra Espectro",
          "Imperium",
          "Operador de fuego rápido y supresión ligera"
        ]
      },
      {
        "id": "sharpshooter",
        "name": "Tirador Selecto",
        "codename": "",
        "role": "Francotirador sigiloso de largo alcance",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/spectre-squad/op-04.jpg",
        "weapons": [
          {
            "id": "sharpshooter-w1",
            "name": "Rifle láser largo (oculto)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada",
              "Silenciosa",
              "Posición oculta*"
            ]
          },
          {
            "id": "sharpshooter-w2",
            "name": "Rifle láser largo (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "sharpshooter-w3",
            "name": "Rifle láser largo (estático)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada"
            ]
          },
          {
            "id": "sharpshooter-w4",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Posición oculta", "description": "El perfil oculto solo se usa en la primera acción Disparar del operativo en la batalla." }
        ],
        "keywords": [
          "Escuadra Espectro",
          "Imperium",
          "Francotirador sigiloso de largo alcance"
        ]
      },
      {
        "id": "field-medicae",
        "name": "Médico de Campaña",
        "codename": "",
        "role": "Sanitario táctico de primeros auxilios y reanimación",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/spectre-squad/op-05.jpg",
        "weapons": [
          {
            "id": "field-medicae-w1",
            "name": "Carabina láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Desgarradora"
            ]
          },
          {
            "id": "field-medicae-w2",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Pesada (solo Reposición)",
              "Letal 5+"
            ]
          },
          {
            "id": "field-medicae-w3",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "¡Médico!", "description": "Una vez por punto de inflexión, si otro Espectro visible a 3\" o menos (no Baliza) iba a caer, se queda con 1 herida y no cae el resto de la acción; luego Correr gratis hasta el control del médico y ambos -1 LPA hasta sus siguientes activaciones. No si el médico está incapacitado o es objetivo de ese Disparar." },
          { "name": "Botiquín", "description": "Un Espectro en su alcance de control recupera hasta 2D3 heridas (no uno salvado con ¡Médico! este punto de inflexión)." }
        ],
        "keywords": [
          "Escuadra Espectro",
          "Imperium",
          "Sanitario táctico de primeros auxilios y reanimación"
        ]
      },
      {
        "id": "grenadier",
        "name": "Granadero",
        "codename": "",
        "role": "Especialista en explosivos tácticos y demolición",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/spectre-squad/op-06.jpg",
        "weapons": [
          {
            "id": "grenadier-w1",
            "name": "Carabina láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Desgarradora"
            ]
          },
          {
            "id": "grenadier-w2",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Pesada (solo Reposición)",
              "Letal 5+"
            ]
          },
          {
            "id": "grenadier-w3",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Granadero", "description": "Usa granadas de fragmentación, perforantes y de humo sin gastar usos limitados; frag y krak con +1 al Impacto." },
          { "name": "Mina melta", "description": "Lleva el marcador de mina; puede recogerlo; al colocarlo hace Correr gratis; no se coloca en control de enemigos." },
          { "name": "Mina de proximidad", "description": "Cuando la mina entra en el control de otro operativo se retira e inflige 2D6+3 daños; si sobrevive, termina su acción. El granadero es inmune." }
        ],
        "keywords": [
          "Escuadra Espectro",
          "Imperium",
          "Especialista en explosivos tácticos y demolición"
        ]
      },
      {
        "id": "heavy-gunner",
        "name": "Artillero Pesado",
        "codename": "",
        "role": "Especialista anticarro con lanzamisiles portátil",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/spectre-squad/op-07.jpg",
        "weapons": [
          {
            "id": "heavy-gunner-w1",
            "name": "Pistola láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "heavy-gunner-w2",
            "name": "Lanzamisiles (fragmentación)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Área 2\"",
              "Pesada"
            ]
          },
          {
            "id": "heavy-gunner-w3",
            "name": "Lanzamisiles (perforante)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 7,
            "rules": [
              "Pesada",
              "Penetración 1"
            ]
          },
          {
            "id": "heavy-gunner-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Equipo de arma", "description": "Si un Cargador amigo está en su alcance de control al activarse, el lanzamisiles tiene Pesada (solo Carrera) en vez de Pesada esa activación." }
        ],
        "keywords": [
          "Escuadra Espectro",
          "Imperium",
          "Especialista anticarro con lanzamisiles portátil"
        ]
      },
      {
        "id": "trooper",
        "name": "Soldado",
        "codename": "",
        "role": "Infantería ligera de línea e infiltración",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/spectre-squad/op-08.jpg",
        "weapons": [
          {
            "id": "trooper-w1",
            "name": "Carabina láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Desgarradora"
            ]
          },
          {
            "id": "trooper-w2",
            "name": "Rifle láser",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Pesada (solo Reposición)",
              "Letal 5+"
            ]
          },
          {
            "id": "trooper-w3",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Sangre fría", "description": "Una vez por punto de inflexión puede interrumpir con Pericia de élite por 0 puntos." }
        ],
        "keywords": [
          "Escuadra Espectro",
          "Imperium",
          "Infantería ligera de línea e infiltración"
        ]
      },
      {
        "id": "spectre-squad-vox-relay-beacon",
        "name": "Baliza Repetidora de Vox",
        "codename": "",
        "role": "Equipo de enlace desplegado",
        "apl": 1,
        "mov": 0,
        "save": 5,
        "wounds": 3,
        "baseMm": 25,
        "portraitUrl": "/operatives/spectre-squad/op-of-01.jpg",
        "weapons": [],
        "rules": [
          { "name": "Predespliegue", "description": "Puede desplegarse fuera de tu zona de despliegue, totalmente en tu territorio, a más de 2\" de marcadores y equipo." },
          { "name": "Prescindible", "description": "Solo puede hacer Señal; no contraactiva, replica, ayuda ni disputa. Se ignora para eliminaciones y ciertas condiciones de victoria; se puede atravesar y su alcance de control se ignora." },
          { "name": "Señal", "description": "Otro Espectro a 6\" o menos gana +1 LPA hasta el final de su siguiente activación. No en control de enemigos.", "apCost": 1 }
        ],
        "keywords": ["Escuadra Espectro", "Imperium", "Equipo de enlace desplegado"]
      },
      {
        "id": "spectre-squad-guide",
        "name": "Guía",
        "codename": "",
        "role": "Explorador del terreno",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/spectre-squad/op-of-02.jpg",
        "weapons": [
          { "id": "spectre-squad-guide-w1", "name": "Carabina láser", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 2, "dmgCrit": 3, "rules": ["Desgarradora"] },
          { "id": "spectre-squad-guide-w2", "name": "Rifle láser", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 2, "dmgCrit": 3, "rules": ["Pesada (solo Reposición)", "Letal 5+"] },
          { "id": "spectre-squad-guide-w3", "name": "Culata", "kind": "melee", "atk": 3, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": [] }
        ],
        "rules": [
          { "name": "Killzone preparado", "description": "Una opción de equipo extra, que debe ser un Ammo Cache o un elemento de terreno de equipo." },
          { "name": "Terreno explorado", "description": "El terreno en tu territorio o a 3\" del guía queda explorado; una vez por activación un Espectro ignora los primeros 2\" verticales de una escalada en él, u Accionar escotilla cuesta 1 PA menos si el acceso está explorado (sigue explorado si cae el guía)." }
        ],
        "keywords": ["Escuadra Espectro", "Imperium", "Explorador del terreno"]
      },
      {
        "id": "spectre-squad-loader",
        "name": "Cargador",
        "codename": "",
        "role": "Asistente de armas",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/spectre-squad/op-of-03.jpg",
        "weapons": [
          { "id": "spectre-squad-loader-w1", "name": "Pistola láser", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 2, "dmgCrit": 3, "rules": ["Alcance 8\""] },
          { "id": "spectre-squad-loader-w2", "name": "Puños", "kind": "melee", "atk": 3, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": [] }
        ],
        "rules": [
          { "name": "Asistencia de arma", "description": "Cuando otro Espectro en su zona de control dispara, puedes repetir un dado de ataque." },
          { "name": "Cargar arma", "description": "Un Espectro en su control y a más de 3\" de enemigos hace Disparar gratis (no Guardia) y puede cambiar su orden. No en control de enemigos, al contraactuar, ni en la misma activación que Carga, Correr o Disparar." }
        ],
        "keywords": ["Escuadra Espectro", "Imperium", "Asistente de armas"]
      },
      {
        "id": "spectre-squad-vox-operator",
        "name": "Operador de vox",
        "codename": "",
        "role": "Especialista en comunicaciones",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/spectre-squad/op-of-04.jpg",
        "weapons": [
          { "id": "spectre-squad-vox-operator-w1", "name": "Carabina láser", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 2, "dmgCrit": 3, "rules": ["Desgarradora"] },
          { "id": "spectre-squad-vox-operator-w2", "name": "Rifle láser", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 2, "dmgCrit": 3, "rules": ["Pesada (solo Reposición)", "Letal 5+"] },
          { "id": "spectre-squad-vox-operator-w3", "name": "Culata", "kind": "melee", "atk": 3, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": [] }
        ],
        "rules": [
          { "name": "Señal", "description": "APOYO. Un Espectro visible (no Baliza) gana +1 LPA hasta el final de su siguiente activación. No en control de enemigos.", "apCost": 1 }
        ],
        "keywords": ["Escuadra Espectro", "Imperium", "Especialista en comunicaciones"]
      }
    ]
  },
  "tempestus-aquilons": {
    "slug": "tempestus-aquilons",
    "teamSize": 11,
    "archetypesEs": "Reconocimiento / Buscar y Destruir",
    "factionRules": [
      { "name": "Inserción por Descenso", "description": "Un tercio del equipo se despliega normal; cada tercio restante puede quedar entero arriba, con un marcador de Descenso en tu zona. Gambito en los puntos de inflexión 1 y 2: mueve tus marcadores hasta 4\". En Tiroteo, al activar a uno de arriba lo agotas o aterriza: a 3\" en horizontal de un marcador o totalmente en tu zona, fuera de alcance de control enemigo (salvo el Precursor), sin parte de la peana bajo terreno elevado y con la orden que quieras; cuenta como Reposicionar y queda oscurecido hasta el final de la siguiente activación o del punto de inflexión. Al final del primer punto de inflexión debe quedar arriba menos de la mitad. Al preparar en los puntos 2 y 3 retiras un marcador; los que sigan arriba al final del punto 2 quedan incapacitados." },
      { "name": "Graviparacaídas", "description": "Al saltar hacia abajo, ignoran la distancia vertical." }
    ],
    "ploys": [
      { "id": "tempestus-aquilons-strat-1", "name": "Ofensiva Súbita", "kind": "strategy", "cpCost": 1, "description": "Las armas propias ganan Equilibrado en las primeras activaciones del punto de inflexión, hasta la mitad (redondeo arriba) de los Aquilons en juego." },
      { "id": "tempestus-aquilons-strat-2", "name": "Mantener el Impulso", "kind": "strategy", "cpCost": 1, "description": "Las armas propias ganan Severo al disparar o combatir contra un enemigo preparado." },
      { "id": "tempestus-aquilons-strat-3", "name": "Ojo en lo Alto", "kind": "strategy", "cpCost": 1, "description": "Elige un enemigo: él y los demás enemigos a 3\" de él ganan una ficha Detectado hasta el final del punto de inflexión. Cuando uno de ellos dispara a un Aquilon tuyo, puedes repetir un dado de defensa; cuando combate o replica contra un Aquilon tuyo, uno de tus bloqueos anula dos éxitos." },
      { "id": "tempestus-aquilons-strat-4", "name": "Descender y Asegurar", "kind": "strategy", "cpCost": 1, "description": "Elige un marcador: el LPA total de tus Aquilons que lo disputan cuenta 1 más para controlarlo, y los que estén a 3\" de él ganan +1 Atq cuerpo a cuerpo (máx. 4); dura hasta el paso de Preparación del siguiente punto de inflexión." },
      { "id": "tempestus-aquilons-fire-5", "name": "Descenso en Caliente", "kind": "firefight", "cpCost": 1, "description": "Tras tirar ataque con un Aquilon en territorio rival o que aterrizó/saltó desde elevado de 2\" o más en su activación, repite los dados que quieras si el objetivo está a 6\"." },
      { "id": "tempestus-aquilons-fire-6", "name": "Ajustar Coordenadas", "kind": "firefight", "cpCost": 1, "description": "Al aterrizar, colócalo a 5\" en horizontal de un marcador de Descenso; no puede hacer Correr, Disparar ni Combatir ese punto de inflexión." },
      { "id": "tempestus-aquilons-fire-7", "name": "Ejemplares Tempestus", "kind": "firefight", "cpCost": 1, "description": "En la activación de un Aquilon (no Servo-Sentry ni con LPA mayor que 2), Recoger marcador, Colocar marcador o una acción de misión cuesta 1 PA menos." },
      { "id": "tempestus-aquilons-fire-8", "name": "Progena", "kind": "firefight", "cpCost": 1, "description": "Al activarse un Aquilon (no Servo-Sentry), recupera hasta 2D3 heridas e ignora cambios de LPA esa activación." }
    ],
    "operatives": [
      {
        "id": "tempestor",
        "name": "Tempestor",
        "codename": "",
        "role": "Líder de salto aéreo del comando Aquilon",
        "apl": 3,
        "mov": 6,
        "save": 4,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/tempestus-aquilons/op-01.jpg",
        "weapons": [
          {
            "id": "tempestor-w1",
            "name": "Carabina láser potenciada",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "tempestor-w2",
            "name": "Pistola láser potenciada",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "tempestor-w3",
            "name": "Pistola bólter reliquia",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Letal 5+"
            ]
          },
          {
            "id": "tempestor-w4",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "tempestor-w5",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "tempestor-w6",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Veterano Tempestus", "description": "Una vez por batalla, usa un ardid de tiroteo en este operativo por 0 PM, o la repetición de mando por 0 PM en una tirada suya." },
          { "name": "Mando", "description": "APOYO: otro Aquilon visible a 6\" (no Servo-Sentry) gana +1 LPA hasta el final de su próxima activación. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Tempestus Aquilons",
          "Imperium",
          "Líder de salto aéreo del comando Aquilon"
        ]
      },
      {
        "id": "grenadier",
        "name": "Granadero",
        "codename": "",
        "role": "Zapador de asalto con bomba de fusión",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/tempestus-aquilons/op-02.jpg",
        "weapons": [
          {
            "id": "grenadier-w1",
            "name": "Pistola láser potenciada",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "grenadier-w2",
            "name": "Bomba de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 3,
            "rules": [
              "Alcance 3\"",
              "Devastadora 3",
              "Pesada (solo Reposición)",
              "Limitada 1",
              "Penetración 2"
            ]
          },
          {
            "id": "grenadier-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Granadero", "description": "Usa granadas de fragmentación, perforantes, de humo y aturdidoras sin gastar usos limitados; las de fragmentación y perforantes con +1 a impactar." }
        ],
        "keywords": [
          "Tempestus Aquilons",
          "Imperium",
          "Zapador de asalto con bomba de fusión"
        ]
      },
      {
        "id": "gunner-melta",
        "name": "Artillero con Carabina de Fusión",
        "codename": "",
        "role": "Cazador de blindados tras inserción aérea",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/tempestus-aquilons/op-03.jpg",
        "weapons": [
          {
            "id": "gunner-melta-w1",
            "name": "Carabina de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "gunner-melta-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Tempestus Aquilons",
          "Imperium",
          "Cazador de blindados tras inserción aérea"
        ]
      },
      {
        "id": "gunner-plasma",
        "name": "Artillero con Carabina de Plasma",
        "codename": "",
        "role": "Especialista en fuego de plasma de élite",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/tempestus-aquilons/op-04.jpg",
        "weapons": [
          {
            "id": "gunner-plasma-w1",
            "name": "Carabina de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "gunner-plasma-w2",
            "name": "Carabina de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "gunner-plasma-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Tempestus Aquilons",
          "Imperium",
          "Especialista en fuego de plasma de élite"
        ]
      },
      {
        "id": "precursor",
        "name": "Precursor",
        "codename": "",
        "role": "Asaltante de choque con daga Tempestus",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/tempestus-aquilons/op-05.jpg",
        "weapons": [
          {
            "id": "precursor-w1",
            "name": "Pistola láser potenciada",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "precursor-w2",
            "name": "Daga Tempestus",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Cuchillero Despiadado", "description": "Al combatir, tras resolver su primer dado puede resolver otro antes que el rival." },
          { "name": "Dinámico", "description": "Tras Disparar o Combatir puede hacer un Correr gratis, aunque haya cargado." }
        ],
        "keywords": [
          "Tempestus Aquilons",
          "Imperium",
          "Asaltante de choque con daga Tempestus"
        ]
      },
      {
        "id": "tempestus-aquilons-gunfighter",
        "name": "Pistolero",
        "codename": "",
        "role": "Duelista de dos pistolas",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/tempestus-aquilons/op-of-01.jpg",
        "weapons": [
          { "id": "tempestus-aquilons-gunfighter-w1", "name": "Pistolas láser potenciadas (concentrado)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\"", "Incesante", "Desgarradora"] },
          { "id": "tempestus-aquilons-gunfighter-w2", "name": "Pistolas láser potenciadas (salva)", "kind": "ranged", "atk": 4, "hit": 4, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Alcance 8\"", "Salva*"] },
          { "id": "tempestus-aquilons-gunfighter-w3", "name": "Pistolas láser potenciadas (a bocajarro)", "kind": "melee", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Incesante"] }
        ],
        "rules": [
          { "name": "Salva", "description": "Regla de arma: elige hasta dos objetivos válidos distintos fuera del alcance de control de operativos propios y dispara a cada uno por separado." },
          { "name": "Duelo de Pistolas", "description": "Cuando un enemigo a 8\" le dispara, cuenta los fallos que descarta; tras la acción puede devolver un Disparo gratis (puede pasar a En guardia) solo contra él, con el perfil concentrado y tantos dados como fallos +1 (máx. 4); con 0 fallos tira 1 dado." }
        ],
        "keywords": ["Tempestus Aquilons", "Imperium", "Duelista de dos pistolas"]
      },
      {
        "id": "tempestus-aquilons-marksman",
        "name": "Tirador",
        "codename": "",
        "role": "Tirador aerotransportado",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/tempestus-aquilons/op-of-02.jpg",
        "weapons": [
          { "id": "tempestus-aquilons-marksman-w1", "name": "Rifle láser largo potenciado (oculto)", "kind": "ranged", "atk": 4, "hit": 2, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Devastadora 3", "Pesada", "Silenciosa", "Posición oculta*"] },
          { "id": "tempestus-aquilons-marksman-w2", "name": "Rifle láser largo potenciado (en movimiento)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": [] },
          { "id": "tempestus-aquilons-marksman-w3", "name": "Rifle láser largo potenciado (estático)", "kind": "ranged", "atk": 4, "hit": 2, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Devastadora 3", "Pesada"] },
          { "id": "tempestus-aquilons-marksman-w4", "name": "Puños", "kind": "melee", "atk": 3, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": [] }
        ],
        "rules": [
          { "name": "Posición Oculta", "description": "Regla de arma: el perfil oculto solo se usa en su primer Disparar de la batalla." },
          { "name": "Atalaya del Tirador", "description": "En terreno elevado, al disparar a un enemigo con orden En guardia al menos 2\" más bajo, sus perfiles de rifle láser largo ganan Severo." }
        ],
        "keywords": ["Tempestus Aquilons", "Imperium", "Tirador aerotransportado"]
      },
      {
        "id": "tempestus-aquilons-servo-sentry",
        "name": "Servotorreta",
        "codename": "",
        "role": "Torreta autónoma",
        "apl": 2,
        "mov": 4,
        "save": 3,
        "wounds": 10,
        "baseMm": 40,
        "portraitUrl": "/operatives/tempestus-aquilons/op-of-03.jpg",
        "weapons": [
          { "id": "tempestus-aquilons-servo-sentry-w1", "name": "Lanzallamas", "kind": "ranged", "atk": 4, "hit": 2, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Alcance 8\"", "Saturación", "Ráfaga 2\""] },
          { "id": "tempestus-aquilons-servo-sentry-w2", "name": "Lanzagranadas (fragmentación)", "kind": "ranged", "atk": 4, "hit": 4, "dmgNormal": 2, "dmgCrit": 4, "rules": ["Área 2\""] },
          { "id": "tempestus-aquilons-servo-sentry-w3", "name": "Lanzagranadas (perforante)", "kind": "ranged", "atk": 4, "hit": 4, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Penetración 1"] },
          { "id": "tempestus-aquilons-servo-sentry-w4", "name": "Fusil repetidor potenciado (concentrado)", "kind": "ranged", "atk": 5, "hit": 4, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Críticos de penetración 1"] },
          { "id": "tempestus-aquilons-servo-sentry-w5", "name": "Fusil repetidor potenciado (barrido)", "kind": "ranged", "atk": 4, "hit": 4, "dmgNormal": 3, "dmgCrit": 4, "rules": ["Críticos de penetración 1", "Ráfaga 1\""] }
        ],
        "rules": [
          { "name": "Máquina", "description": "Solo puede Correr, Retroceder, Reposicionar y Disparar; no responde en combate, no ayuda y solo usa armas de su ficha." },
          { "name": "Torreta", "description": "Puede hacer dos acciones de Disparar por activación." }
        ],
        "keywords": ["Tempestus Aquilons", "Imperium", "Torreta autónoma"]
      },
      {
        "id": "tempestus-aquilons-trooper",
        "name": "Soldado",
        "codename": "",
        "role": "Infantería de salto",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 8,
        "baseMm": 28,
        "portraitUrl": "/operatives/tempestus-aquilons/op-of-04.jpg",
        "weapons": [
          { "id": "tempestus-aquilons-trooper-w1", "name": "Carabina láser potenciada", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 3, "dmgCrit": 4, "rules": [] },
          { "id": "tempestus-aquilons-trooper-w2", "name": "Puños", "kind": "melee", "atk": 3, "hit": 4, "dmgNormal": 2, "dmgCrit": 3, "rules": [] }
        ],
        "rules": [
          { "name": "Inserción Rápida", "description": "Gambito del primer punto de inflexión: cada Trooper totalmente en tu zona de despliegue puede hacer un Reposicionar gratis que acabe totalmente a 3\" o menos de ella." },
          { "name": "Aterrizaje Veloz", "description": "Al aterrizar puede colocarse a 4\" en horizontal de un marcador de Descenso." }
        ],
        "keywords": ["Tempestus Aquilons", "Imperium", "Infantería de salto"]
      }
    ]
  },
  "vespid-stingwings": {
    "slug": "vespid-stingwings",
    "teamSize": 11,
    "archetypesEs": "Reconocimiento / Buscar y Destruir",
    "factionRules": [
      { "name": "Carga de Neutrones", "description": "Las armas de neutrones ganan Penetración 1 hasta fin del punto de inflexión cuando el operativo se mueve o usa Volar." },
      { "name": "Comunión", "description": "En el paso de Preparación de cada fase de Estrategia ganas 1D3 (+1 si tu Dron de Supervisión está en la killzone). Se gasta 1 punto para: disparar a un objetivo que no sea el enemigo más cercano a 8\" (sin contar a los que estén en alcance de control de otros Vespid) (para Área/Ráfaga solo el primero); acabar una Carga fuera del alcance de control del enemigo más cercano (no el Dron, errata jun-26); hacer Recoger marcador o acciones de misión (no Accionar escotilla ni Brecha); y repetir un dado de ataque al disparar (solo 1 punto). El Dron no está sujeto a Comunión." },
      { "name": "Volar", "description": "En acciones de movimiento se retira y se coloca dentro de su Mov en horizontal (3\" si es Correr), respetando muros y escotillas en interiores; no puede acabar en alcance de control enemigo salvo al Cargar." }
    ],
    "ploys": [
      { "id": "vespid-stingwings-strat-1", "name": "Exoesqueleto Endurecido", "kind": "strategy", "cpCost": 1, "description": "Al combatir o responder, el daño normal de 4 o más les inflige 1 menos (no al Dron)." },
      { "id": "vespid-stingwings-strat-2", "name": "Agilidad Aérea", "kind": "strategy", "cpCost": 1, "description": "Si un tirador dispara a un propio al contraatacar o interrumpir, o en una activación en la que se movió o fue colocado, tira 1D6 cuando un dado vaya a infligir daño normal: con 5+ ignóralo (máx. un dado por Disparar)." },
      { "id": "vespid-stingwings-strat-3", "name": "Depredadores Aéreos", "kind": "strategy", "cpCost": 1, "description": "Cuando un propio se mueve o usa Volar en su activación, sus armas ganan Equilibrado hasta el final de la activación." },
      { "id": "vespid-stingwings-strat-4", "name": "Aguijón", "kind": "strategy", "cpCost": 1, "description": "Las garras ganan +1 a impactar, Letal 5+ y Choque." },
      { "id": "vespid-stingwings-fire-5", "name": "Ocelos", "kind": "firefight", "cpCost": 1, "description": "Al disparar tras usar Volar, cuenta como en elevado con 3\" más de altura (no cuenta para la distancia de Comunión)." },
      { "id": "vespid-stingwings-fire-6", "name": "Vuelo Raudo", "kind": "firefight", "cpCost": 1, "description": "En una Reposición mueve o colócate 1D3\" extra (Volar); no puede disparar ni combatir el resto del punto de inflexión." },
      { "id": "vespid-stingwings-fire-7", "name": "Sobrecarga de Neutrones", "kind": "firefight", "cpCost": 1, "description": "Con un crítico de arma de neutrones tras moverse o usar Volar, 1D3 de daño extra si el objetivo está a 4\"." },
      { "id": "vespid-stingwings-fire-8", "name": "Veneno Feroz", "kind": "firefight", "cpCost": 1, "description": "Con un crítico al combatir (no el Dron), 1D3 de daño extra." }
    ],
    "operatives": [
      {
        "id": "strain-leader",
        "name": "Líder de Cepa",
        "codename": "",
        "role": "Comandante alado con yelmo de comunión T'au",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 28,
        "portraitUrl": "/operatives/vespid-stingwings/op-01.jpg",
        "weapons": [
          {
            "id": "strain-leader-w1",
            "name": "Bláster de neutrones",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 2"
            ]
          },
          {
            "id": "strain-leader-w2",
            "name": "Garras",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Yelmo de Comunión", "description": "Una vez por activación, elige: gasta 1 punto de Comunión gratis, o gasta 1 punto y otro Vespid amigo a 3\" o menos hace de inmediato una acción de misión de 1 PA gratis (que sigue costando su punto de Comunión, sin poder ignorarlo con el Estimulante de Convergencia)." },
          { "name": "Comulgar", "description": "Al seleccionar el equipo eliges un ardid de estrategia Vespid; cuesta 0 PM mientras este operativo esté en la killzone y fuera de alcance de control enemigo." }
        ],
        "keywords": [
          "Alas Aguijón Véspid",
          "Xenos",
          "Comandante alado con yelmo de comunión T'au"
        ]
      },
      {
        "id": "swarmguard",
        "name": "Guardaenjambre",
        "codename": "",
        "role": "Hostigador aéreo de corto alcance con lanzallamas",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/vespid-stingwings/op-02.jpg",
        "weapons": [
          {
            "id": "swarmguard-w1",
            "name": "Lanzallamas (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\"",
              "Saturación",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "swarmguard-w2",
            "name": "Lanzallamas (antorcha aérea)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Saturación",
              "Ráfaga 0\"",
              "Antorcha aérea*"
            ]
          },
          {
            "id": "swarmguard-w3",
            "name": "Garras",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Antorcha Celeste", "description": "Regla de arma: solo en Asalto de Antorcha Celeste; sin objetivo principal, dispara a cada operativo de la zona de antorcha (salvo los totalmente bajo terreno elevado), sin cobertura ni oscurecimiento, del más lejano al más cercano." },
          { "name": "Asalto de Antorcha Celeste", "description": "Reposición gratis con Volar y +2\", luego Disparo gratis solo con el perfil de antorcha aérea. No con orden Oculto ni en alcance de control enemigo." }
        ],
        "keywords": [
          "Alas Aguijón Véspid",
          "Xenos",
          "Hostigador aéreo de corto alcance con lanzallamas"
        ]
      },
      {
        "id": "shadestrain",
        "name": "Velo Sombrío",
        "codename": "",
        "role": "Infiltrador alado equipado con aguijón y granada de neutrones",
        "apl": 2,
        "mov": 6,
        "save": 3,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/vespid-stingwings/op-03.jpg",
        "weapons": [
          {
            "id": "shadestrain-w1",
            "name": "Aguijón de neutrones",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\"",
              "Devastadora 2"
            ]
          },
          {
            "id": "shadestrain-w2",
            "name": "Granada de neutrones",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Área 2\"",
              "Devastadora 2",
              "Limitada 1",
              "Saturación"
            ]
          },
          {
            "id": "shadestrain-w3",
            "name": "Garras",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Equipo Fantasma", "description": "Con orden Oculto, solo puede ser objetivo de tiradores a 6\" (no aplica como objetivo secundario)." },
          { "name": "Camuflado", "description": "Los enemigos ignoran Penetración al dispararle y sus salvaciones por cobertura cuentan como críticas (no como objetivo secundario)." }
        ],
        "keywords": [
          "Alas Aguijón Véspid",
          "Xenos",
          "Infiltrador alado equipado con aguijón y granada de neutrones"
        ]
      },
      {
        "id": "oversight-drone",
        "name": "Dron de Supervisión",
        "codename": "",
        "role": "Dron de enlace táctico y designación de objetivos T'au",
        "apl": 2,
        "mov": 8,
        "save": 2,
        "wounds": 5,
        "baseMm": 25,
        "portraitUrl": "/operatives/vespid-stingwings/op-04.jpg",
        "weapons": [
          {
            "id": "oversight-drone-w1",
            "name": "Embestida",
            "kind": "melee",
            "atk": 3,
            "hit": 5,
            "dmgNormal": 1,
            "dmgCrit": 2,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Dron Evasivo", "description": "Solo puede hacer Guía Aérea, Cargar, Correr, Retroceder, Combatir y Reposición; cuenta 1 LPA menos para controlar marcadores; con orden Oculto y cobertura no puede ser objetivo salvo a 2\"; los enemigos ignoran Penetración al dispararle." },
          { "name": "Guía Aérea", "description": "APOYO: hasta su próxima activación, los Vespid a 6\" que disparen a un enemigo visible para el Dron ganan Letal 5+ y Saturación. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Alas Aguijón Véspid",
          "Xenos",
          "Dron de enlace táctico y designación de objetivos T'au"
        ]
      },
      {
        "id": "warrior",
        "name": "Guerrero",
        "codename": "",
        "role": "Tropa de asalto alada con bláster de neutrones",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/vespid-stingwings/op-05.jpg",
        "weapons": [
          {
            "id": "warrior-w1",
            "name": "Bláster de neutrones",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 2"
            ]
          },
          {
            "id": "warrior-w2",
            "name": "Garras",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Instinto Guerrero", "description": "Si no gasta puntos de Comunión en la secuencia de disparo, su bláster de neutrones gana Preciso 1." }
        ],
        "keywords": [
          "Alas Aguijón Véspid",
          "Xenos",
          "Tropa de asalto alada con bláster de neutrones"
        ]
      },
      {
        "id": "vespid-stingwings-longsting",
        "name": "Aguijón Largo",
        "codename": "",
        "role": "Tirador de rifle de riel",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/vespid-stingwings/op-of-01.jpg",
        "weapons": [
          { "id": "vespid-stingwings-longsting-w1", "name": "Rifle de riel de neutrones (normal)", "kind": "ranged", "atk": 4, "hit": 4, "dmgNormal": 4, "dmgCrit": 4, "rules": ["Devastadora 2", "Fragmento de neutrones*"] },
          { "id": "vespid-stingwings-longsting-w2", "name": "Rifle de riel de neutrones (apuntado)", "kind": "ranged", "atk": 4, "hit": 3, "dmgNormal": 4, "dmgCrit": 4, "rules": ["Devastadora 2", "Pesada (solo Carrera)", "Letal 5+", "Fragmento de neutrones*"] },
          { "id": "vespid-stingwings-longsting-w3", "name": "Garras", "kind": "melee", "atk": 3, "hit": 4, "dmgNormal": 3, "dmgCrit": 4, "rules": [] }
        ],
        "rules": [
          { "name": "Fragmento de Neutrones", "description": "Regla de arma: si el objetivo sobrevive y resolviste algún dado, gana una ficha; al activarse sufre 1D3 por cada ficha (tiradas separadas)." }
        ],
        "keywords": ["Alas Aguijón Véspid", "Xenos", "Tirador de rifle de riel"]
      },
      {
        "id": "vespid-stingwings-skyblast",
        "name": "Estallido Celeste",
        "codename": "",
        "role": "Bombardero alado",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 9,
        "baseMm": 28,
        "portraitUrl": "/operatives/vespid-stingwings/op-of-02.jpg",
        "weapons": [
          { "id": "vespid-stingwings-skyblast-w1", "name": "Lanzagranadas de neutrones", "kind": "ranged", "atk": 4, "hit": 4, "dmgNormal": 3, "dmgCrit": 3, "rules": ["Área 2\"", "Devastadora 2", "Bombardeo de neutrones*"] },
          { "id": "vespid-stingwings-skyblast-w2", "name": "Garras", "kind": "melee", "atk": 3, "hit": 4, "dmgNormal": 3, "dmgCrit": 4, "rules": [] }
        ],
        "rules": [
          { "name": "Bombardeo de Neutrones", "description": "Regla de arma: coloca un marcador de Lluvia de Neutrones en el alcance de control del objetivo principal; una vez por activación enemiga, quien entre a 2\" de uno sufre 1D3 (no acumulable)." }
        ],
        "keywords": ["Alas Aguijón Véspid", "Xenos", "Bombardero alado"]
      }
    ]
  },
  "void-dancer-troupe": {
    "slug": "void-dancer-troupe",
    "teamSize": 8,
    "archetypesEs": "Infiltración / Reconocimiento",
    "factionRules": [
      {
        "name": "Saedath",
        "description": "Gambito de estrategia del primer punto de inflexión: elige para la batalla una Alegoría y un agente tuyo con el Papel protagonista, que gana su galardón para toda la batalla. En cada punto siguiente, como gambito, otro agente puede ganar el galardón; y una vez por punto, cuando el protagonista completa la representación, también. Épica: la representación es incapacitar a un enemigo combatiendo; galardón, armas cuerpo a cuerpo Equilibradas al combatir. Melodrama: incapacitar a un enemigo disparando; galardón, armas a distancia Equilibradas."
      },
      {
        "name": "Panoplia arlequín",
        "description": "Cuando disparan a un agente tuyo y no se retiene ningún ataque como crítico, la Penetración empeora 1. Al trepar hacia arriba, la distancia vertical cuenta como 2\". Puede moverse por la zona de control enemiga (cumpliendo los requisitos al empezar y terminar el movimiento)."
      }
    ],
    "ploys": [
      {
        "id": "void-dancer-troupe-strat-1",
        "name": "Salva fugaz",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un agente tuyo Reposiciona en su activación, puede Disparar durante esa acción (desde un sitio donde pueda colocarse) y usar después el movimiento que le quede."
      },
      {
        "id": "void-dancer-troupe-strat-2",
        "name": "Crescendo creciente",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Tus agentes pueden Correr en la misma activación en la que Cargaron (no al revés)."
      },
      {
        "id": "void-dancer-troupe-strat-5",
        "name": "Borrón prismático",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo que se movió en este punto de inflexión, puedes repetir un dado de defensa."
      },
      {
        "id": "void-dancer-troupe-strat-6",
        "name": "La broma de Cegorach",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un agente tuyo combate o replica y el rival golpea con un éxito normal, tira 1D6: si es menor que el Impacto de su arma, ese golpe bloquea uno de tus dados (ignora Brutal) y no puedes usar la regla más en la secuencia."
      },
      {
        "id": "void-dancer-troupe-fire-3",
        "name": "Entrada asesina",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un agente tuyo que Cargó combate, después de golpear: resuelve otro éxito normal como golpe antes que el rival (o un crítico si no hay normales)."
      },
      {
        "id": "void-dancer-troupe-fire-4",
        "name": "Cae el telón",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Tras golpear con un crítico al combatir, si el enemigo no cae: termina la secuencia y haz gratis Retroceder hasta 3\" (aunque una acción anterior lo impidiera)."
      },
      {
        "id": "void-dancer-troupe-fire-7",
        "name": "Blanco esquivo",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Durante la activación de un agente tuyo: hasta su próxima activación, mientras esté Oculto y a cubierto no puede ser elegido como blanco, por encima de otras reglas salvo estar a 2\" o menos."
      },
      {
        "id": "void-dancer-troupe-fire-8",
        "name": "Campo dominó",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo, al resolver la defensa: asigna un dado de defensa exitoso para bloquear todos los ataques con ese mismo resultado."
      }
    ],
    "operatives": [
      {
        "id": "lead-player",
        "name": "Intérprete Principal",
        "codename": "",
        "role": "Líder acrobático de la Compañía Arlequín",
        "apl": 3,
        "mov": 7,
        "save": 4,
        "wounds": 9,
        "baseMm": 25,
        "portraitUrl": "/operatives/void-dancer-troupe/op-01.jpg",
        "weapons": [
          {
            "id": "lead-player-w1",
            "name": "Pistola de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 3,
            "rules": [
              "Alcance 3\"",
              "Devastadora 3",
              "Penetración 2"
            ]
          },
          {
            "id": "lead-player-w2",
            "name": "Disruptor neuronal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1",
              "Aturdidor"
            ]
          },
          {
            "id": "lead-player-w3",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "lead-player-w4",
            "name": "Hoja",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": []
          },
          {
            "id": "lead-player-w5",
            "name": "Caricia del arlequín",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          },
          {
            "id": "lead-player-w6",
            "name": "Abrazo del arlequín",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Brutal"
            ]
          },
          {
            "id": "lead-player-w7",
            "name": "Beso del arlequín",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 7,
            "rules": []
          },
          {
            "id": "lead-player-w8",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Dirigir la función", "description": "Una vez por batalla, gambito estratégico: si está en la zona de combate, cambia la Alegoría de tu comando (cambia también la regla de Galardón)." }
        ],
        "keywords": [
          "Compañía Danzarina del Vacío",
          "Xenos",
          "Líder acrobático de la Compañía Arlequín"
        ]
      },
      {
        "id": "death-jester",
        "name": "Bufón de la Muerte",
        "codename": "",
        "role": "Artillero pesado y ejecutor psicológico arlequín",
        "apl": 3,
        "mov": 7,
        "save": 4,
        "wounds": 9,
        "baseMm": 25,
        "portraitUrl": "/operatives/void-dancer-troupe/op-02.jpg",
        "weapons": [
          {
            "id": "death-jester-w1",
            "name": "Cañón aullador (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora",
              "Pesada (solo Reposición)",
              "Crueldad humillante*"
            ]
          },
          {
            "id": "death-jester-w2",
            "name": "Cañón aullador (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora",
              "Pesada (solo Carrera)",
              "Ráfaga 2\"",
              "Crueldad humillante*"
            ]
          },
          {
            "id": "death-jester-w3",
            "name": "Hoja aulladora",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Crueldad humillante", "description": "Si el blanco no cae pero recibe daño, gana tu ficha: resta 2\" a su Movimiento y empeora en 1 el Impacto de sus armas (no se acumula con estar herido). Se retira al final de su próxima activación." }
        ],
        "keywords": [
          "Compañía Danzarina del Vacío",
          "Xenos",
          "Artillero pesado y ejecutor psicológico arlequín"
        ]
      },
      {
        "id": "player-kiss",
        "name": "Intérprete con Beso",
        "codename": "",
        "role": "Duelista arlequín letal en combate cuerpo a cuerpo",
        "apl": 3,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/void-dancer-troupe/op-03.jpg",
        "weapons": [
          {
            "id": "player-kiss-w1",
            "name": "Pistola de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 3,
            "rules": [
              "Alcance 3\"",
              "Devastadora 3",
              "Penetración 2"
            ]
          },
          {
            "id": "player-kiss-w2",
            "name": "Disruptor neuronal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1",
              "Aturdidor"
            ]
          },
          {
            "id": "player-kiss-w3",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "player-kiss-w4",
            "name": "Beso del arlequín",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 7,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Suerte del Dios que Ríe", "description": "Una vez por punto de inflexión puedes usar un ardid de tiroteo por 0 PM si este es el Intérprete indicado (incluida Repetición de mando si el dado se tiró por él). No repitas el mismo ardid con esta regla en la batalla." }
        ],
        "keywords": [
          "Compañía Danzarina del Vacío",
          "Xenos",
          "Duelista arlequín letal en combate cuerpo a cuerpo"
        ]
      },
      {
        "id": "player-caress",
        "name": "Intérprete con Caricia",
        "codename": "",
        "role": "Acróbata de choque especializado en desgarrar blindaje",
        "apl": 3,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/void-dancer-troupe/op-04.jpg",
        "weapons": [
          {
            "id": "player-caress-w1",
            "name": "Pistola de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 3,
            "rules": [
              "Alcance 3\"",
              "Devastadora 3",
              "Penetración 2"
            ]
          },
          {
            "id": "player-caress-w2",
            "name": "Disruptor neuronal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1",
              "Aturdidor"
            ]
          },
          {
            "id": "player-caress-w3",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "player-caress-w4",
            "name": "Caricia del arlequín",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Suerte del Dios que Ríe", "description": "Una vez por punto de inflexión puedes usar un ardid de tiroteo por 0 PM si este es el Intérprete indicado (incluida Repetición de mando si el dado se tiró por él). No repitas el mismo ardid con esta regla en la batalla." }
        ],
        "keywords": [
          "Compañía Danzarina del Vacío",
          "Xenos",
          "Acróbata de choque especializado en desgarrar blindaje"
        ]
      },
      {
        "id": "player-neuro",
        "name": "Intérprete con Hoja o Abrazo",
        "codename": "",
        "role": "Hostigador arlequín con hoja o abrazo",
        "apl": 3,
        "mov": 7,
        "save": 4,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/void-dancer-troupe/op-05.jpg",
        "weapons": [
          {
            "id": "player-neuro-w1",
            "name": "Disruptor neuronal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1",
              "Aturdidor"
            ]
          },
          {
            "id": "player-neuro-w2",
            "name": "Hoja",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": []
          },
          {
            "id": "player-neuro-w3",
            "name": "Abrazo del arlequín",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Brutal"
            ]
          },
          {
            "id": "player-neuro-w4",
            "name": "Pistola de fusión",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 3,
            "rules": [
              "Alcance 3\"",
              "Devastadora 3",
              "Penetración 2"
            ]
          },
          {
            "id": "player-neuro-w5",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Suerte del Dios que Ríe", "description": "Una vez por punto de inflexión puedes usar un ardid de tiroteo por 0 PM si este es el Intérprete indicado (incluida Repetición de mando si el dado se tiró por él). No repitas el mismo ardid con esta regla en la batalla." }
        ],
        "keywords": [
          "Compañía Danzarina del Vacío",
          "Xenos",
          "Hostigador arlequín con hoja o abrazo"
        ]
      },
      {
        "id": "shadowseer",
        "name": "Vidente de Sombras",
        "codename": "",
        "role": "Psíquico ilusionista protector de la compañía",
        "apl": 3,
        "mov": 7,
        "save": 4,
        "wounds": 9,
        "baseMm": 25,
        "portraitUrl": "/operatives/void-dancer-troupe/op-06.jpg",
        "weapons": [
          {
            "id": "shadowseer-w1",
            "name": "Granada alucinógena",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 1,
            "dmgCrit": 1,
            "rules": [
              "Alcance 6\"",
              "Área 2\"",
              "Letal 5+",
              "Buscar ligera",
              "Silenciosa",
              "Aturdidor"
            ]
          },
          {
            "id": "shadowseer-w2",
            "name": "Disruptor neuronal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1",
              "Aturdidor"
            ]
          },
          {
            "id": "shadowseer-w3",
            "name": "Pistola shuriken",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Desgarradora"
            ]
          },
          {
            "id": "shadowseer-w4",
            "name": "Báculo de bruma",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Espejo de mentes", "description": "Psíquica. Elige un enemigo que sea blanco válido a 8\" o menos. Ambos tiran 5D6 y emparejan resultados iguales: inflige 1D3 por cada pareja (máximo 8 de daño). No en alcance de control enemigo." },
          { "name": "Niebla de sueños", "description": "Psíquica. Elige un enemigo listo visible y tira 1D6: hasta el final del punto de inflexión no puede activarse ni actuar hasta que sea el último por activar o el oponente haya completado tantas activaciones como el dado. Una vez por punto de inflexión. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Compañía Danzarina del Vacío",
          "Xenos",
          "Psíquico ilusionista protector de la compañía"
        ]
      }
    ]
  },
  "warpcoven": {
    "slug": "warpcoven",
    "teamSize": 5,
    "archetypesEs": "Reconocimiento / Seguridad",
    "factionRules": [
      {
        "name": "Dones de Tzeentch",
        "description": "Cada Hechicero que elijas tiene un Don de Tzeentch para la batalla y no se puede repetir un Don. Visión incorpórea: Sus armas a distancia tienen Saturación; cuando dispara, los enemigos no pueden estar oscurecidos. Caminar en el tiempo: Suma 1\" a su Movimiento. Ecos de la disformidad: Al contraactuar puede cambiar antes su orden. Oleada disforme: Suma 1 al daño Normal de sus armas cuerpo a cuerpo. Apéndice mutante: Tener enemigos en su zona de control no le impide recoger marcadores ni hacer acciones de misión; una vez por activación hace una de ellas (o colocar marcador) por 1 PA menos. Vuelo inmaterial: Una vez por punto de inflexión, al Cargar o Reposicionar en su activación puede volar: retíralo y colócalo totalmente a su Movimiento en horizontal (sin atravesar muros ni escotillas en zonas de combate cerrado). Sin distancia extra al Cargar y, salvo al Cargar, fuera de la zona de control enemiga. Giro del destino: Sus armas psíquicas a distancia tienen Críticos de penetración 1. Bombardeo astral: Un arma psíquica a distancia tiene Devastadora 1 (el rayo del destino pasa a 2\" Devastadora 2). Con tormenta de fuego o quemamentes, en cada Disparar elige Buscar (cobertura ligera) o Devastadora 1. Maestro del inmaterium: Suma 3\" a las distancias de sus acciones psíquicas (en Flujo temporal, solo al primer efecto)."
      },
      {
        "name": "Astartes",
        "description": "En su activación cada Astartes Hereje puede hacer dos Disparar o dos Combatir; si usa cañón segador o lanzallamas disforme en los dos disparos, el segundo cuesta 1 PA más. No puede elegir la misma arma psíquica a distancia más de una vez por activación. Puede contraactuar con cualquier orden; un Hechicero puede además hacer gratis otra acción de 1 PA al contraactuar, distinta de la primera y sin combinar Combatir y Disparar."
      }
    ],
    "ploys": [
      {
        "id": "warpcoven-strat-1",
        "name": "Protección etérea",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo, las armas con Penetración 1 tienen Críticos de penetración 1."
      },
      {
        "id": "warpcoven-strat-2",
        "name": "El destino es mi arma",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Tira 2D6 y resérvalos. En la fase de Tiroteo, tras tirar los dados de ataque de cualquiera (antes de repetir), puedes sustituir uno por un dado reservado (no se puede repetir ni retener si no es éxito; se descarta al final de la secuencia). Si la suma de los dos era menor que 9, descarta el otro. Uno por secuencia; los sobrantes se pierden al acabar el punto de inflexión."
      },
      {
        "id": "warpcoven-strat-5",
        "name": "Hermandad de hechiceros",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Las armas psíquicas de tus Hechiceros tienen Equilibrado, o Incesante si hay otro Hechicero tuyo a 9\" o menos."
      },
      {
        "id": "warpcoven-strat-6",
        "name": "Manada salvaje",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Las armas cuerpo a cuerpo de tus Tzaangor tienen Preciso 1; con apoyo amigo, o si combaten visibles a 6\" o menos de un Hechicero tuyo, además Severo."
      },
      {
        "id": "warpcoven-fire-3",
        "name": "Todo es polvo",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un dado de ataque inflige daño Normal a un Marine Rúbrica tuyo: inflige solo 1."
      },
      {
        "id": "warpcoven-fire-4",
        "name": "Plan caprichoso",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al final de la activación de un Hechicero tuyo: Corre gratis (aunque una acción anterior lo impidiera) o cambia su orden."
      },
      {
        "id": "warpcoven-fire-7",
        "name": "Cábala psíquica",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al activar un Hechicero tuyo: elige otro visible a 9\" o menos y una de sus acciones psíquicas o armas psíquicas a distancia, que el primero tiene hasta el final de su activación. No un arma ya usada en este punto, y el otro no podrá usarla en él."
      },
      {
        "id": "warpcoven-fire-8",
        "name": "Manada mutante",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al activar un Tzaangor tuyo: otro Tzaangor preparado, visible a 2\" o menos, se activa a la vez, alternando acciones en cualquier orden."
      }
    ],
    "operatives": [
      {
        "id": "warpcoven-hechicero",
        "name": "Hechicero del Destino",
        "codename": "",
        "role": "Líder psíquico",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 15,
        "baseMm": 32,
        "portraitUrl": "/operatives/warpcoven/op-01.jpg",
        "weapons": [
          {
            "id": "warpcoven-hechicero-w1",
            "name": "Rayo funesto",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 2,
            "rules": [
              "Psíquica",
              "Devastadora 2",
              "Letal 5+"
            ]
          },
          {
            "id": "warpcoven-hechicero-w2",
            "name": "Pistola bólter infernal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "warpcoven-hechicero-w3",
            "name": "Pistola de llama disforme",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Penetración 1",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "warpcoven-hechicero-w7",
            "name": "Báculo de fuerza",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Psíquica",
              "Choque"
            ]
          },
          {
            "id": "warpcoven-hechicero-w8",
            "name": "Khopesh prosperino",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          {
            "name": "Destino: Protegido por el hado",
            "description": "Psíquica. Elige un Warpcoven amigo visible: hasta tu próxima activación con este Hechicero, al dispararle puedes repetir tus dados de defensa. No en alcance de control enemigo."
          },
          {
            "name": "Destino: Asolar el destino",
            "description": "Psíquica. Elige un enemigo visible a 9\" o menos: hasta tu próxima activación con este Hechicero, al disparar, combatir o contraatacar el oponente debe repetir sus 6 de ataque, y al determinar el control su LPA cuenta como 1 menos. No en alcance de control enemigo."
          }
        ],
        "keywords": [
          "Aquelarre Disforme",
          "Caos",
          "Líder psíquico"
        ]
      },
      {
        "id": "warpcoven-hechicero-tempyrion",
        "name": "Hechicero Tempyrion",
        "codename": "",
        "role": "Líder psíquico",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 15,
        "baseMm": 32,
        "portraitUrl": "/operatives/warpcoven/op-01.jpg",
        "weapons": [
          {
            "id": "warpcoven-hechicero-w2",
            "name": "Pistola bólter infernal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "warpcoven-hechicero-w3",
            "name": "Pistola de llama disforme",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Penetración 1",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "warpcoven-hechicero-w4",
            "name": "Estallido de flujo",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Psíquica",
              "Área 2\"",
              "Desgarradora"
            ]
          },
          {
            "id": "warpcoven-hechicero-w7",
            "name": "Báculo de fuerza",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Psíquica",
              "Choque"
            ]
          },
          {
            "id": "warpcoven-hechicero-w8",
            "name": "Khopesh prosperino",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          {
            "name": "Tempyrion: Ritual de reconstitución",
            "description": "Psíquica. Un Warpcoven amigo visible a 6\" o menos recupera hasta 2D3 heridas. Tu comando solo puede usarla una vez por punto de inflexión. No en alcance de control enemigo."
          },
          {
            "name": "Tempyrion: Flujo temporal",
            "description": "Psíquica. Coloca tu marcador en el alcance de control de un amigo visible a 6\" o menos. Al final de su próxima activación, si sigue en pie y por completo a 6\" o menos del marcador, se vuelve a colocar junto a él. El marcador se retira. No en alcance de control enemigo ni con el marcador ya en juego."
          }
        ],
        "keywords": [
          "Aquelarre Disforme",
          "Caos",
          "Líder psíquico"
        ]
      },
      {
        "id": "warpcoven-hechicero-fuego",
        "name": "Hechicero del Fuego Disforme",
        "codename": "",
        "role": "Líder psíquico",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 15,
        "baseMm": 32,
        "portraitUrl": "/operatives/warpcoven/op-01.jpg",
        "weapons": [
          {
            "id": "warpcoven-hechicero-w2",
            "name": "Pistola bólter infernal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "warpcoven-hechicero-w3",
            "name": "Pistola de llama disforme",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Penetración 1",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "warpcoven-hechicero-w5",
            "name": "Tormenta de fuego",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Psíquica",
              "Saturación",
              "Buscar ligera",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "warpcoven-hechicero-w6",
            "name": "Quemamentes",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 1,
            "dmgCrit": 1,
            "rules": [
              "Psíquica",
              "Letal 5+",
              "Saturación",
              "Buscar ligera",
              "Quemamentes*"
            ]
          },
          {
            "id": "warpcoven-hechicero-w7",
            "name": "Báculo de fuerza",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Psíquica",
              "Choque"
            ]
          },
          {
            "id": "warpcoven-hechicero-w8",
            "name": "Khopesh prosperino",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          {
            "name": "Fuego Disforme: Inflamar",
            "description": "Psíquica. Elige un enemigo visible: hasta tu próxima activación con este Hechicero, las armas de los Warpcoven amigos ganan Incesante contra él. No en alcance de control enemigo."
          }
        ],
        "keywords": [
          "Aquelarre Disforme",
          "Caos",
          "Líder psíquico"
        ]
      },
      {
        "id": "warpcoven-rubrica-artillero",
        "name": "Marine Rúbrica Artillero",
        "codename": "",
        "role": "Artillero pesado",
        "apl": 3,
        "mov": 5,
        "save": 2,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/warpcoven/op-02.jpg",
        "weapons": [
          {
            "id": "warpcoven-rubrica-artillero-w1",
            "name": "Cañón segador de almas (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "warpcoven-rubrica-artillero-w2",
            "name": "Cañón segador de almas (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "warpcoven-rubrica-artillero-w3",
            "name": "Lanzallamas disforme",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Saturación",
              "Penetración 1",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "warpcoven-rubrica-artillero-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Autómata del Hechicero", "description": "Al activarse resta 1 a su LPA hasta el final de la activación, salvo que tenga un Hechicero amigo a 9\" o menos." }
        ],
        "keywords": [
          "Aquelarre Disforme",
          "Caos",
          "Artillero pesado"
        ]
      },
      {
        "id": "warpcoven-rubrica-portaicono",
        "name": "Marine Rúbrica Portaestandarte",
        "codename": "",
        "role": "Portaestandarte arcano",
        "apl": 3,
        "mov": 5,
        "save": 2,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/warpcoven/op-03.jpg",
        "weapons": [
          {
            "id": "warpcoven-rubrica-portaicono-w1",
            "name": "Bólter infernal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "warpcoven-rubrica-portaicono-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Autómata del Hechicero", "description": "Al activarse resta 1 a su LPA hasta el final de la activación, salvo que tenga un Hechicero amigo a 9\" o menos." },
          { "name": "Portaicono", "description": "Al determinar el control de un marcador, su LPA cuenta como 1 más (se acumula con otros cambios)." }
        ],
        "keywords": [
          "Aquelarre Disforme",
          "Caos",
          "Portaestandarte arcano"
        ]
      },
      {
        "id": "warpcoven-rubrica-guerrero",
        "name": "Marine Rúbrica Guerrero",
        "codename": "",
        "role": "Infantería blindada",
        "apl": 3,
        "mov": 5,
        "save": 2,
        "wounds": 14,
        "baseMm": 32,
        "portraitUrl": "/operatives/warpcoven/op-04.jpg",
        "weapons": [
          {
            "id": "warpcoven-rubrica-guerrero-w1",
            "name": "Bólter infernal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "warpcoven-rubrica-guerrero-w2",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Autómata del Hechicero", "description": "Al activarse resta 1 a su LPA hasta el final de la activación, salvo que tenga un Hechicero amigo a 9\" o menos." },
          { "name": "Lentos pero implacables", "description": "Si no ha Cargado ni Reposicionado en la activación, o es una contraacción, sus armas a distancia tienen Incesante. Puede hacerlo después de disparar." }
        ],
        "keywords": [
          "Aquelarre Disforme",
          "Caos",
          "Infantería blindada"
        ]
      },
      {
        "id": "warpcoven-tzaangor-campeon",
        "name": "Campeón Tzaangor",
        "codename": "",
        "role": "Campeón cuerpo a cuerpo",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 10,
        "baseMm": 32,
        "portraitUrl": "/operatives/warpcoven/op-05.jpg",
        "weapons": [
          {
            "id": "warpcoven-tzaangor-campeon-w1",
            "name": "Gran hacha",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Brutal",
              "Letal 5+"
            ]
          },
          {
            "id": "warpcoven-tzaangor-campeon-w2",
            "name": "Gran hoja",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Letal 5+",
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Brutalidad salvaje", "description": "La primera vez que Combate en cada activación, si sigue en pie, puede Combatir gratis otra vez, contra el mismo enemigo u otro." }
        ],
        "keywords": [
          "Aquelarre Disforme",
          "Caos",
          "Campeón cuerpo a cuerpo"
        ]
      },
      {
        "id": "warpcoven-tzaangor-guerrero",
        "name": "Guerrero Tzaangor",
        "codename": "",
        "role": "Hostigador bestial",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/warpcoven/op-06.jpg",
        "weapons": [
          {
            "id": "warpcoven-tzaangor-guerrero-w1",
            "name": "Pistola automática",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "warpcoven-tzaangor-guerrero-w2",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "warpcoven-tzaangor-guerrero-w3",
            "name": "Hoja Tzaangor y escudo",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Escudo*"
            ]
          },
          {
            "id": "warpcoven-tzaangor-guerrero-w4",
            "name": "Hojas Tzaangor",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Equilibrado"
            ]
          }
        ],
        "rules": [
          { "name": "Cazadores de reliquias", "description": "Una vez por batalla, un Guerrero Tzaangor en territorio del oponente puede Recoger o Colocar un marcador, o hacer una acción de misión, por 1 PA menos." },
          { "name": "Escudo", "description": "Con la hoja y escudo tiene Salvación 4+ y cada bloqueo anula dos éxitos sin resolver." }
        ],
        "keywords": [
          "Aquelarre Disforme",
          "Caos",
          "Hostigador bestial"
        ]
      },
      {
        "id": "warpcoven-tzaangor-portaicono",
        "name": "Portaestandarte Tzaangor",
        "codename": "",
        "role": "Portaicono mutante",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/warpcoven/op-07.jpg",
        "weapons": [
          {
            "id": "warpcoven-tzaangor-portaicono-w1",
            "name": "Daga",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Estandarte de la manada", "description": "Cuando un dado de daño normal 3 o más alcance a un Tzaangor amigo visible a 3\" o menos, resta 1 a ese daño." },
          { "name": "Portaicono", "description": "Al determinar el control de un marcador, su LPA cuenta como 1 más (se acumula con otros cambios)." }
        ],
        "keywords": [
          "Aquelarre Disforme",
          "Caos",
          "Portaicono mutante"
        ]
      },
      {
        "id": "warpcoven-tzaangor-cornista",
        "name": "Tzaangor Portacuerno",
        "codename": "",
        "role": "Cornista de la manada",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/warpcoven/op-08.jpg",
        "weapons": [
          {
            "id": "warpcoven-tzaangor-cornista-w1",
            "name": "Daga",
            "kind": "melee",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Cuerno de guerra",
            "description": "0 PA: hasta la preparación de la siguiente fase de estrategia, tus Tzaangor suman 1\" de Movimiento. No en zona de control enemiga."
          }
        ],
        "keywords": [
          "Aquelarre Disforme",
          "Caos",
          "Cornista de la manada"
        ]
      }
    ]
  },
  "wolf-scouts": {
    "slug": "wolf-scouts",
    "teamSize": 6,
    "archetypesEs": "Reconocimiento / Buscar y Destruir",
    "factionRules": [
      { "name": "Tormenta elemental", "description": "Gambito estratégico: colocas o mueves tu marcador de Tormenta en el killzone. Un operativo totalmente a 6\" en horizontal de él está totalmente dentro de tu TORMENTA (no se mide a través de muros en espacios cerrados). Un Wolf Scout puede Cargar con orden Oculto si termina la acción totalmente dentro de tu TORMENTA." },
      { "name": "Astartes cazadores", "description": "Cada Wolf Scout puede hacer dos Disparar o dos Combatir por activación; si los dos disparos son con armas de plasma, el segundo cuesta 1 PA más, y no puede elegir dos armas a distancia PSÍQUICAS. Puede contraactuar con cualquier orden; totalmente dentro de tu TORMENTA puede cambiar de orden antes, o en lugar de hacer una acción (cuenta como contraactuar)." }
    ],
    "ploys": [
      { "id": "wolf-scouts-strat-1", "name": "Velado por la tormenta", "kind": "strategy", "cpCost": 1, "description": "Si disparan a un Wolf Scout totalmente dentro de tu TORMENTA, repite un dado de defensa." },
      { "id": "wolf-scouts-strat-2", "name": "Mordisco de la tormenta", "kind": "strategy", "cpCost": 1, "description": "Cuando un Wolf Scout combate a un enemigo totalmente en tu TORMENTA, ese enemigo resta 1 a Atq de sus armas cuerpo a cuerpo (mínimo 3)." },
      { "id": "wolf-scouts-strat-3", "name": "Ira tempestuosa", "kind": "strategy", "cpCost": 1, "description": "Sus armas cuerpo a cuerpo ganan Equilibrado al combatir o replicar si está totalmente en tu TORMENTA o lo estaba al empezar la activación." },
      { "id": "wolf-scouts-strat-4", "name": "Luchadores salvajes", "kind": "strategy", "cpCost": 1, "description": "Tras replicar, si sigue en pie y en control de ese enemigo, le inflige D3+1 daños." },
      { "id": "wolf-scouts-fire-5", "name": "Sentidos agudos", "kind": "firefight", "cpCost": 1, "description": "Durante una acción de Disparar, sus armas a distancia ganan Alcance 6\" y Buscar ligera, y los enemigos no pueden estar oscurecidos." },
      { "id": "wolf-scouts-fire-6", "name": "Tocado por Lokyar", "kind": "firefight", "cpCost": 1, "description": "Tras tirar ataques de un Wolf Scout (no el lobo) que combate a más de 5\" de otros amigos, repite cualquier dado." },
      { "id": "wolf-scouts-fire-7", "name": "Contraataque", "kind": "firefight", "cpCost": 1, "description": "Al final de una activación enemiga, o tras un Combatir enemigo, un Wolf Scout hace Combatir gratis contra un objetivo restringido (no puede elegir otro enemigo)." },
      { "id": "wolf-scouts-fire-8", "name": "Fisiología transhumana", "kind": "firefight", "cpCost": 1, "description": "Si disparan a un Wolf Scout (no el lobo), retén un éxito de defensa normal como crítico." }
    ],
    "operatives": [
      {
        "id": "wolf-scouts-lider-manada",
        "name": "Líder de Manada",
        "codename": "",
        "role": "Líder de escuadra",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 13,
        "baseMm": 32,
        "portraitUrl": "/operatives/wolf-scouts/op-01.jpg",
        "weapons": [
          {
            "id": "wolf-scouts-lider-manada-w1",
            "name": "Pistola de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "wolf-scouts-lider-manada-w2",
            "name": "Pistola de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "wolf-scouts-lider-manada-w3",
            "name": "Arma de energía",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Astucia lupina", "description": "Una vez por batalla, tras tirar iniciativa y si está en el killzone, repite tu dado." },
          { "name": "Veterano curtido", "description": "La primera vez que iba a caer, se queda con 1 herida y no cae en el resto de la acción; se descartan los dados de ataque restantes y no se pueden usar Contraataque ni Luchadores salvajes al final de esa acción." }
        ],
        "keywords": [
          "Exploradores Lobo",
          "Imperium",
          "Líder de escuadra"
        ]
      },
      {
        "id": "wolf-scouts-lobo-fenrisiano",
        "name": "Lobo Fenrisiano",
        "codename": "",
        "role": "Bestia de caza",
        "apl": 2,
        "mov": 8,
        "save": 5,
        "wounds": 9,
        "baseMm": 60,
        "baseOval": [60, 35],
        "portraitUrl": "/operatives/wolf-scouts/op-02.jpg",
        "weapons": [
          {
            "id": "wolf-scouts-lobo-fenrisiano-w1",
            "name": "Colmillos",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Depredador instintivo", "description": "Solo puede hacer Carga, Correr, Retroceder, Combatir, Guardia y Reposicionar, con las armas de su ficha; puede cargar con orden Oculto." },
          { "name": "Abalanzarse", "description": "GAMBITO ESTRATÉGICO una vez por batalla: si tiene LPA 2+, hace gratis Carga, Retroceder o Reposicionar; hasta el final de su siguiente activación tiene -1 LPA y no puede hacer esas tres acciones." }
        ],
        "keywords": [
          "Exploradores Lobo",
          "Imperium",
          "Bestia de caza"
        ]
      },
      {
        "id": "wolf-scouts-portacolmillos",
        "name": "Portacolmillos",
        "codename": "",
        "role": "Sanador de campo",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 13,
        "baseMm": 32,
        "portraitUrl": "/operatives/wolf-scouts/op-03.jpg",
        "weapons": [
          {
            "id": "wolf-scouts-portacolmillos-w1",
            "name": "Pistola bólter Absolvor",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Críticos de penetración 1"
            ]
          },
          {
            "id": "wolf-scouts-portacolmillos-w2",
            "name": "Hoja de combate",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Cirugía espiritual", "description": "Los Wolf Scout amigos (no el lobo) ignoran los cambios de atributos por herido, también en armas; se mantiene aunque caiga el Portacolmillos." },
          { "name": "Bálsamos curativos", "description": "Un Wolf Scout amigo en su control recupera hasta D3+3 heridas. No en control de enemigos; una vez por punto de inflexión." }
        ],
        "keywords": [
          "Exploradores Lobo",
          "Imperium",
          "Sanador de campo"
        ]
      },
      {
        "id": "wolf-scouts-ojogelido",
        "name": "Ojo Gélido",
        "codename": "",
        "role": "Tirador de precisión",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 13,
        "baseMm": 32,
        "portraitUrl": "/operatives/wolf-scouts/op-04.jpg",
        "weapons": [
          {
            "id": "wolf-scouts-ojogelido-w1",
            "name": "Carabina bólter Instigator",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Críticos de penetración 1",
              "Silenciosa"
            ]
          },
          {
            "id": "wolf-scouts-ojogelido-w2",
            "name": "Hoja de combate",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Ejecución velada", "description": "Totalmente en tu TORMENTA puede hacer Guardia en cualquier killzone y también con orden Oculto." },
          { "name": "Sentidos de cazador", "description": "Hasta su siguiente activación, su carabina gana Severo, o Saturación y los enemigos no pueden estar oscurecidos para ella. No en control de enemigos." }
        ],
        "keywords": [
          "Exploradores Lobo",
          "Imperium",
          "Tirador de precisión"
        ]
      },
      {
        "id": "wolf-scouts-artillero",
        "name": "Artillero Lobo",
        "codename": "",
        "role": "Artillero de plasma",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 13,
        "baseMm": 32,
        "portraitUrl": "/operatives/wolf-scouts/op-05.jpg",
        "weapons": [
          {
            "id": "wolf-scouts-artillero-w1",
            "name": "Rifle de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "wolf-scouts-artillero-w2",
            "name": "Rifle de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "wolf-scouts-artillero-w3",
            "name": "Hoja de combate",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Furia de la tempestad", "description": "Totalmente en tu TORMENTA, los perfiles del rifle de plasma tienen Castigador y el de sobrecarga pierde Sobrecalentamiento." }
        ],
        "keywords": [
          "Exploradores Lobo",
          "Imperium",
          "Artillero de plasma"
        ]
      },
      {
        "id": "wolf-scouts-maestro-trampas",
        "name": "Maestro de Trampas",
        "codename": "",
        "role": "Zapador táctico",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 13,
        "baseMm": 32,
        "portraitUrl": "/operatives/wolf-scouts/op-06.jpg",
        "weapons": [
          {
            "id": "wolf-scouts-maestro-trampas-w1",
            "name": "Pistola de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "wolf-scouts-maestro-trampas-w2",
            "name": "Pistola de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "wolf-scouts-maestro-trampas-w3",
            "name": "Hoja de combate",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Mina disruptora", "description": "Lleva tu marcador de mina y puede recogerlo; no se coloca en el control de otro operativo; si cae llevándola y no puede colocarse, se retira." },
          { "name": "Mina de proximidad", "description": "La primera vez que la mina queda en el control de otro operativo, se retira: -1 LPA hasta el final de su siguiente activación y 2D3+3 daños (D3+6 si la mina está a 6\" en horizontal de tu marcador de Tormenta). Si sobrevive, termina su acción. El Maestro de Trampas es inmune." }
        ],
        "keywords": [
          "Exploradores Lobo",
          "Imperium",
          "Zapador táctico"
        ]
      },
      {
        "id": "wolf-scouts-sacerdote-runico",
        "name": "Sacerdote Rúnico Skjald",
        "codename": "",
        "role": "Psíquico rúnico",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 13,
        "baseMm": 32,
        "portraitUrl": "/operatives/wolf-scouts/op-07.jpg",
        "weapons": [
          {
            "id": "wolf-scouts-sacerdote-runico-w1",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "wolf-scouts-sacerdote-runico-w2",
            "name": "Fauces del Lobo del Mundo",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Psíquica",
              "Área 2\"",
              "Severo"
            ]
          },
          {
            "id": "wolf-scouts-sacerdote-runico-w3",
            "name": "Trueno",
            "kind": "ranged",
            "atk": 5,
            "hit": 2,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": [
              "Psíquica",
              "Alcance 6\"",
              "Saturación",
              "Buscar ligera",
              "Aturdidor",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "wolf-scouts-sacerdote-runico-w4",
            "name": "Báculo rúnico",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Psíquica",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Echar las runas", "description": "Antes de la batalla tira 3D6: cada 1-4 da una repetición de mando por 0 PM en el punto de inflexión de ese número; si al menos un dado saca 5-6, ganas 1 PM (solo 1)." },
          { "name": "Invocar la tormenta", "description": "PSÍQUICA. O mueves tu marcador de Tormenta, o eliges un Wolf Scout amigo que queda oscurecido mientras esté totalmente en tu TORMENTA y a más de 3\" del operativo activo, hasta la siguiente activación de este. No en control de enemigos." }
        ],
        "keywords": [
          "Exploradores Lobo",
          "Imperium",
          "Psíquico rúnico"
        ]
      },
      {
        "id": "wolf-scouts-cazador",
        "name": "Cazador",
        "codename": "",
        "role": "Explorador de asalto",
        "apl": 3,
        "mov": 7,
        "save": 3,
        "wounds": 13,
        "baseMm": 32,
        "portraitUrl": "/operatives/wolf-scouts/op-08.jpg",
        "weapons": [
          {
            "id": "wolf-scouts-cazador-w1",
            "name": "Pistola de plasma (normal)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Penetración 1"
            ]
          },
          {
            "id": "wolf-scouts-cazador-w2",
            "name": "Pistola de plasma (sobrecarga)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Sobrecalentamiento",
              "Letal 5+",
              "Penetración 1"
            ]
          },
          {
            "id": "wolf-scouts-cazador-w3",
            "name": "Hoja de combate",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Temperamento feroz", "description": "Totalmente en tu TORMENTA, sus armas tienen Severo." }
        ],
        "keywords": [
          "Exploradores Lobo",
          "Imperium",
          "Explorador de asalto"
        ]
      }
    ]
  },
  "wrecka-krew": {
    "slug": "wrecka-krew",
    "teamSize": 8,
    "archetypesEs": "Buscar y Destruir / Seguridad",
    "factionRules": [
      { "name": "Hasta Arriba", "description": "La primera vez en cada activación o contraataque que un operativo propio (no Garrapato Bomba) con orden En guardia hace Cargar, Disparar o Combatir (no Guardia), gana +1 LPA hasta su próxima activación; en Carga se aplica al empezar, antes de mover." },
      { "name": "Arrase Destroza", "description": "Cada 6 retenido en un dado de ataque da 1 punto Wrecka (máx. 6 acumulados). En cada acción puedes gastar hasta 2 para retener fallos como éxitos normales; los Garrapatos Bomba no pueden gastarlos." }
    ],
    "ploys": [
      { "id": "wrecka-krew-strat-1", "name": "Destrucción", "kind": "strategy", "cpCost": 1, "description": "Las armas a distancia propias tienen Saturación." },
      { "id": "wrecka-krew-strat-2", "name": "Pasado de Vueltas", "kind": "strategy", "cpCost": 1, "description": "Cada operativo propio con orden En guardia recupera 1D3+1 heridas." },
      { "id": "wrecka-krew-strat-3", "name": "¡Waaagh!", "kind": "strategy", "cpCost": 1, "description": "Las armas cuerpo a cuerpo propias tienen Equilibrado." },
      { "id": "wrecka-krew-strat-4", "name": "Tipos Duros", "kind": "strategy", "cpCost": 1, "description": "Al disparar a un propio con orden En guardia, puede repetir un dado de defensa." },
      { "id": "wrecka-krew-fire-5", "name": "Pelea de Verdad", "kind": "firefight", "cpCost": 1, "description": "Un Chiko Rompedor o el Nob Jefe puede hacer dos acciones de Combatir en su activación." },
      { "id": "wrecka-krew-fire-6", "name": "¡Kabum!", "kind": "firefight", "cpCost": 1, "description": "Para un Disparo con arma Área: +1\" al Área y Severo contra el objetivo principal. No junto a Drill Rokkits." },
      { "id": "wrecka-krew-fire-7", "name": "Solo un Rasguño", "kind": "firefight", "cpCost": 1, "description": "Cuando un propio (no Garrapato Bomba) recibe daño normal de un dado, ignóralo." },
      { "id": "wrecka-krew-fire-8", "name": "Trabajo de Demolición", "kind": "firefight", "cpCost": 1, "description": "Tras Disparar o Combatir coloca un marcador junto al objetivo; los propios (no Garrapato Bomba) que ataquen a operativos a 3\" de él pueden gastar un punto Wrecka gratis (aunque no tengan ninguno). Se retira en la siguiente Preparación." }
    ],
    "operatives": [
      {
        "id": "wrecka-krew-demolisha",
        "name": "Chiko Demolisha",
        "codename": "",
        "role": "Demolicionista de asalto",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/wrecka-krew/op-01.jpg",
        "weapons": [
          {
            "id": "wrecka-krew-demolisha-w1",
            "name": "Martillo rompetanques (golpe)",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "wrecka-krew-demolisha-w2",
            "name": "Martillo rompetanques (detonar)",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 0,
            "dmgCrit": 0,
            "rules": [
              "Letal 5+",
              "Limitada 1",
              "Detonar*"
            ]
          }
        ],
        "rules": [
          { "name": "Detonar", "description": "Regla de arma: al infligir daño por primera vez, causa 1D6+6 (2D6+6 si es crítico) al objetivo y a cada otro operativo en su alcance de control; no se puede ignorar ni reducir; la acción termina y ganas 1 punto Wrecka, más 1 por cada operativo incapacitado en ella." },
          { "name": "Temperamento Temerario", "description": "El daño normal de 4 o más le inflige 1 menos; con orden En guardia también el crítico de 4 o más." }
        ],
        "keywords": [
          "Krew Destroza",
          "Xenos",
          "Demolicionista de asalto"
        ]
      },
      {
        "id": "wrecka-krew-luchador",
        "name": "Chiko Luchador",
        "codename": "",
        "role": "Guerrero de choque",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/wrecka-krew/op-02.jpg",
        "weapons": [
          {
            "id": "wrecka-krew-luchador-w1",
            "name": "Martillo aplastante",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Brutal"
            ]
          }
        ],
        "rules": [
          { "name": "Romper Cosas", "description": "Elige terreno en su alcance de control: si es equipo lo retira; si no, coloca un marcador de Brecha y las partes de hasta 1\" de grosor a 1\" de él son accesibles." }
        ],
        "keywords": [
          "Krew Destroza",
          "Xenos",
          "Guerrero de choque"
        ]
      },
      {
        "id": "wrecka-krew-nob-jefe",
        "name": "Nob Jefe Destroza",
        "codename": "",
        "role": "Líder del comando",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 14,
        "baseMm": 40,
        "portraitUrl": "/operatives/wrecka-krew/op-03.jpg",
        "weapons": [
          {
            "id": "wrecka-krew-nob-jefe-w1",
            "name": "Pistola kohete",
            "kind": "ranged",
            "atk": 6,
            "hit": 5,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Área 1\""
            ]
          },
          {
            "id": "wrecka-krew-nob-jefe-w2",
            "name": "Dos pistolas kohete (concentrado)",
            "kind": "ranged",
            "atk": 6,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Área 1\"",
              "Incesante"
            ]
          },
          {
            "id": "wrecka-krew-nob-jefe-w3",
            "name": "Dos pistolas kohete (salva)",
            "kind": "ranged",
            "atk": 6,
            "hit": 5,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\"",
              "Área 1\"",
              "Salva*"
            ]
          },
          {
            "id": "wrecka-krew-nob-jefe-w4",
            "name": "Rebanadora",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "wrecka-krew-nob-jefe-w5",
            "name": "Martillo aplastante",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Brutal"
            ]
          }
        ],
        "rules": [
          { "name": "Salva", "description": "Regla de arma: elige hasta dos objetivos válidos distintos fuera del alcance de control de operativos propios y dispara a cada uno por separado." },
          { "name": "Jefe Destroza", "description": "Gana 1 punto Wrecka cuando hace Disparar o Combatir (no Guardia)." }
        ],
        "keywords": [
          "Krew Destroza",
          "Xenos",
          "Líder del comando"
        ]
      },
      {
        "id": "wrecka-krew-krusha",
        "name": "Chiko Krusha",
        "codename": "",
        "role": "Bruto blindado",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/wrecka-krew/op-04.jpg",
        "weapons": [
          {
            "id": "wrecka-krew-krusha-w1",
            "name": "Nudilleras explosivas",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Brutal",
              "Choque",
              "Aplastar*"
            ]
          }
        ],
        "rules": [
          { "name": "Machacar", "description": "Regla de arma: al golpear, puede empujar al enemigo 1\" en línea recta y luego moverse 1\" para seguir en su alcance de control." },
          { "name": "Acorazado", "description": "Al dispararle, combatirle o responderle, el rival no puede retener como críticos resultados menores de 6." }
        ],
        "keywords": [
          "Krew Destroza",
          "Xenos",
          "Bruto blindado"
        ]
      },
      {
        "id": "wrecka-krew-artillero-kazatanques",
        "name": "Artillero Kazatanques",
        "codename": "",
        "role": "Artillero explosivo",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/wrecka-krew/op-05.jpg",
        "weapons": [
          {
            "id": "wrecka-krew-artillero-kazatanques-w1",
            "name": "Lanzakohetez pesado",
            "kind": "ranged",
            "atk": 6,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Área 1\"",
              "Pesada (solo Carrera)"
            ]
          },
          {
            "id": "wrecka-krew-artillero-kazatanques-w2",
            "name": "Lanzakohetez",
            "kind": "ranged",
            "atk": 6,
            "hit": 5,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Área 1\""
            ]
          },
          {
            "id": "wrecka-krew-artillero-kazatanques-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Vena Kompetitiva", "description": "Una vez por Disparo, gana 1 punto Wrecka si dispara a un enemigo al que ya disparó otro propio este punto de inflexión." }
        ],
        "keywords": [
          "Krew Destroza",
          "Xenos",
          "Artillero explosivo"
        ]
      },
      {
        "id": "wrecka-krew-kohetero-kazatanques",
        "name": "Kohetero Kazatanques",
        "codename": "",
        "role": "Especialista en bombardeo",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/wrecka-krew/op-06.jpg",
        "weapons": [
          {
            "id": "wrecka-krew-kohetero-kazatanques-w1",
            "name": "Kohete pulsa",
            "kind": "ranged",
            "atk": 6,
            "hit": 5,
            "dmgNormal": 0,
            "dmgCrit": 0,
            "rules": [
              "Pesada (solo Reposición)",
              "Limitada 1",
              "Pulsa*"
            ]
          },
          {
            "id": "wrecka-krew-kohetero-kazatanques-w2",
            "name": "Lanzakohetez",
            "kind": "ranged",
            "atk": 6,
            "hit": 5,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Área 1\""
            ]
          },
          {
            "id": "wrecka-krew-kohetero-kazatanques-w3",
            "name": "Batería de kohetez",
            "kind": "ranged",
            "atk": 6,
            "hit": 5,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Área 2\"",
              "Pesada (solo Reposición)",
              "Limitada 1",
              "Implacable"
            ]
          },
          {
            "id": "wrecka-krew-kohetero-kazatanques-w4",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Pulsa", "description": "Regla de arma: coloca un marcador Pulsa sin elegir objetivo; la tirada de ataque le da puntos Pulsa y los operativos totalmente dentro de su radio sufren 1D3; la acción termina." },
          { "name": "Onda de Choque", "description": "Los operativos dentro del radio del marcador Pulsa tienen -2\" de Mov y empeoran en 1 el Impacto de sus armas; el marcador pierde 1 punto en cada Preparación." }
        ],
        "keywords": [
          "Krew Destroza",
          "Xenos",
          "Especialista en bombardeo"
        ]
      },
      {
        "id": "wrecka-krew-garrapato-bomba",
        "name": "Garrapato Bomba",
        "codename": "",
        "role": "Bomba viviente",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 5,
        "baseMm": 25,
        "portraitUrl": "/operatives/wrecka-krew/op-07.jpg",
        "weapons": [
          {
            "id": "wrecka-krew-garrapato-bomba-w1",
            "name": "Explosivos",
            "kind": "ranged",
            "atk": 6,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Área 1\"",
              "Limitada 1",
              "Explosivo*"
            ]
          },
          {
            "id": "wrecka-krew-garrapato-bomba-w2",
            "name": "Mordisco",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Explosivo", "description": "Regla de arma: puede disparar en alcance de control enemigo sin elegir objetivo; él mismo es el objetivo principal y no puede tener cobertura ni oscurecimiento." },
          { "name": "Tonto", "description": "No puede tener orden Oculto; solo Carga, Correr, Combatir, Reposición y Disparar, con armas de su ficha." },
          { "name": "¡Bum!", "description": "Si queda incapacitado sin haber usado sus explosivos, tira dados: con algún 4+ dispara gratis los explosivos antes de retirarse." },
          { "name": "Prescindible", "description": "No cuenta para ciertas condiciones de victoria y PV de matar, escapar o sobrevivir del rival." }
        ],
        "keywords": [
          "Krew Destroza",
          "Xenos",
          "Bomba viviente"
        ]
      }
    ]
  },
  "wyrmblade": {
    "slug": "wyrmblade",
    "teamSize": 14,
    "archetypesEs": "Infiltración / Buscar y Destruir",
    "factionRules": [
      {
        "name": "Territorio conocido",
        "description": "Al desplegar, un tercio del comando puede quedar Oculto fuera de la zona (no los Agentes del culto). En la fase de Tiroteo se activan normalmente: o se agotan o emergen, totalmente a 6\" o menos de tu zona de despliegue, a más de 6\" de enemigos y con la orden que quieras. Cuenta como Reposicionar (gasta los PA) y sigue su activación; un Guerrero que emerge ignora la activación en grupo. Los que sigan ocultos al acabar el segundo punto de inflexión quedan incapacitados."
      },
      {
        "name": "Agente del culto",
        "description": "Cuando disparan a un Agente del culto tuyo, ignora Penetración y Saturación; si puede retener salvaciones de cobertura, retiene una más, o una como crítico (no se suma a la cobertura mejorada por Vantage)."
      },
      {
        "name": "Emboscada del culto",
        "description": "Cuando un agente tuyo dispara o combate en su activación, si al empezarla pasó de Oculto a En guardia o no era visible para los enemigos, sus armas tienen Incesante."
      }
    ],
    "ploys": [
      {
        "id": "wyrmblade-strat-1",
        "name": "El día está cerca",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Al activar un agente tuyo que pasa de Oculto a En guardia, hasta el final de la activación sus armas a distancia tienen Desgarradora y sus armas cuerpo a cuerpo suman 1 ataque (máximo 5)."
      },
      {
        "id": "wyrmblade-strat-2",
        "name": "Fuego cruzado",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando un agente tuyo dispara a un agente al que otro tuyo ya disparó en este punto de inflexión, sus armas a distancia tienen Preciso 1."
      },
      {
        "id": "wyrmblade-strat-5",
        "name": "Uno con las sombras",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Cuando disparan a un agente tuyo con orden Oculto, si hay terreno Ligero interpuesto, está oscurecido (salvo que ese terreno esté a 1\" o menos de cualquiera de los dos)."
      },
      {
        "id": "wyrmblade-strat-6",
        "name": "Desviar y desaparecer",
        "kind": "strategy",
        "cpCost": 1,
        "description": "Hasta tres agentes tuyos pueden Correr o Cargar gratis (Cargar, como mucho 3\"). Un Agente del culto cuenta como dos y puede Retroceder gratis (máximo 3\"), restando 1 a su LPA hasta el final de su próxima activación."
      },
      {
        "id": "wyrmblade-fire-3",
        "name": "Un plan de generaciones",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un Neófito tuyo queda incapacitado, hace una acción de misión gratis antes de ser retirado."
      },
      {
        "id": "wyrmblade-fire-4",
        "name": "Deslizarse en la oscuridad",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Al final de la activación de un agente tuyo En guardia, pasa a Oculto. Una vez por batalla por agente."
      },
      {
        "id": "wyrmblade-fire-7",
        "name": "Serpiente enroscada",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Tras tirar los dados de ataque de un agente tuyo que al activarse pasó de Oculto a En guardia, en su primer Disparar o Combatir: retén un éxito normal como crítico. Una vez por activación."
      },
      {
        "id": "wyrmblade-fire-8",
        "name": "Lealtad incuestionable",
        "kind": "firefight",
        "cpCost": 1,
        "description": "Cuando un Agente del culto o Líder tuyo es elegido como blanco de Disparar o para Combatir: un Neófito tuyo (salvo Líder) visible a 3\" o menos pasa a serlo (al Combatir se considera en la zona de control del atacante; al Disparar solo está a cubierto u oscurecido si el original lo estaba). No vale contra Área ni Ráfaga."
      }
    ],
    "operatives": [
      {
        "id": "wyrmblade-kelermorph",
        "name": "Kelermorph",
        "codename": "",
        "role": "Agente pistolero del Culto",
        "apl": 3,
        "mov": 6,
        "save": 4,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/wyrmblade/op-01.jpg",
        "weapons": [
          {
            "id": "wyrmblade-kelermorph-w1",
            "name": "Pistolas automáticas Liberator (hipersentido)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\"",
              "Saturación",
              "Buscar ligera",
              "Hipersentido*"
            ]
          },
          {
            "id": "wyrmblade-kelermorph-w2",
            "name": "Pistolas automáticas Liberator (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Críticos de penetración 1",
              "Desgarradora"
            ]
          },
          {
            "id": "wyrmblade-kelermorph-w3",
            "name": "Pistolas automáticas Liberator (corto alcance)",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Penetración 1",
              "Desgarradora"
            ]
          },
          {
            "id": "wyrmblade-kelermorph-w4",
            "name": "Cuchillo de Kelermorph",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          { "name": "Pistolero experto", "description": "Puede Disparar dos veces en su activación." },
          { "name": "Inspiración heroica", "description": "Si ha incapacitado a un enemigo en este punto de inflexión, las armas de los Neophyte amigos visibles a 3\" o menos ganan Severo al disparar, combatir o contraatacar." }
        ],
        "keywords": [
          "Filo de Sierpe",
          "Xenos",
          "Agente pistolero del Culto"
        ]
      },
      {
        "id": "wyrmblade-locus",
        "name": "Locus",
        "codename": "",
        "role": "Agente espadachín del Culto",
        "apl": 3,
        "mov": 6,
        "save": 4,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/wyrmblade/op-02.jpg",
        "weapons": [
          {
            "id": "wyrmblade-locus-w1",
            "name": "Cola barbada",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 3\"",
              "Silenciosa"
            ]
          },
          {
            "id": "wyrmblade-locus-w2",
            "name": "Hojas de Locus",
            "kind": "melee",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Letal 5+"
            ]
          }
        ],
        "rules": [
          { "name": "Espadachín experto", "description": "Puede Combatir dos veces en su activación. Al terminar de Combatir sin enemigos en su alcance de control, puede Cargar gratis hasta 3\" (aunque ya haya cargado) y después Correr." },
          { "name": "Golpe de azogue", "description": "Una vez por punto de inflexión, tras una acción en la que un enemigo se mueva o se coloque, interrumpe: Carga gratis hasta 3\" (puede cambiar de orden) terminando en su alcance de control." },
          { "name": "Postura de hojas", "description": "Al combatir o contraatacar puede resolver uno de sus éxitos antes del orden normal; ese éxito debe usarse para bloquear." }
        ],
        "keywords": [
          "Filo de Sierpe",
          "Xenos",
          "Agente espadachín del Culto"
        ]
      },
      {
        "id": "wyrmblade-neofito-artillero",
        "name": "Neófito Artillero",
        "codename": "",
        "role": "Artillero especialista",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/wyrmblade/op-03.jpg",
        "weapons": [
          {
            "id": "wyrmblade-neofito-artillero-w1",
            "name": "Lanzallamas",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 8\"",
              "Saturación",
              "Ráfaga 2\""
            ]
          },
          {
            "id": "wyrmblade-neofito-artillero-w2",
            "name": "Lanzagranadas (fragmentación)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Área 2\""
            ]
          },
          {
            "id": "wyrmblade-neofito-artillero-w3",
            "name": "Lanzagranadas (perforante)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Penetración 1"
            ]
          },
          {
            "id": "wyrmblade-neofito-artillero-w4",
            "name": "Lanzatelarañas",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 12\"",
              "Severo",
              "Aturdidor"
            ]
          },
          {
            "id": "wyrmblade-neofito-artillero-w5",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [],
        "keywords": [
          "Filo de Sierpe",
          "Xenos",
          "Artillero especialista"
        ]
      },
      {
        "id": "wyrmblade-neofito-portaicono",
        "name": "Neófito Portaestandarte",
        "codename": "",
        "role": "Portaicono del Culto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/wyrmblade/op-04.jpg",
        "weapons": [
          {
            "id": "wyrmblade-neofito-portaicono-w1",
            "name": "Rifle automático",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "wyrmblade-neofito-portaicono-w2",
            "name": "Escopeta",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "wyrmblade-neofito-portaicono-w3",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Portaicono", "description": "Al determinar el control de un marcador, su LPA cuenta como 1 más (se acumula con otros cambios)." },
          { "name": "Derrocar a los opresores", "description": "Una vez por punto de inflexión, si un Neophyte listo cae visible a 6\" o menos, antes de retirarlo puede Disparar gratis (cambiando de orden) o puedes usar por 0 PM el ardid Un plan de generaciones (A Plan Generations in the Making) si es el Neophyte indicado." }
        ],
        "keywords": [
          "Filo de Sierpe",
          "Xenos",
          "Portaicono del Culto"
        ]
      },
      {
        "id": "wyrmblade-sanctus-francotirador",
        "name": "Sanctus Francotirador",
        "codename": "",
        "role": "Asesino francotirador",
        "apl": 3,
        "mov": 6,
        "save": 4,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/wyrmblade/op-05.jpg",
        "weapons": [
          {
            "id": "wyrmblade-sanctus-francotirador-w1",
            "name": "Rifle de francotirador Sanctus (en movimiento)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          },
          {
            "id": "wyrmblade-sanctus-francotirador-w2",
            "name": "Rifle de francotirador Sanctus (estático)",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Devastadora 3",
              "Pesada (solo Carrera)",
              "Silenciosa"
            ]
          },
          {
            "id": "wyrmblade-sanctus-francotirador-w3",
            "name": "Puños",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Vulnerabilidad del objetivo", "description": "Hasta el final de su activación, el perfil estático de su rifle Sanctus tiene Letal 5+. No en alcance de control enemigo." },
          { "name": "Visión de almas del familiar", "description": "Elige un enemigo visible: gana tu ficha de Visión de almas hasta el final de la batalla o hasta que un amigo repita la acción. Contra él, todos los perfiles de su rifle ganan Saturación y no puede estar oscurecido. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Filo de Sierpe",
          "Xenos",
          "Asesino francotirador"
        ]
      },
      {
        "id": "wyrmblade-sanctus-garra",
        "name": "Garra Sanctus",
        "codename": "",
        "role": "Asesino cuerpo a cuerpo",
        "apl": 3,
        "mov": 6,
        "save": 4,
        "wounds": 9,
        "baseMm": 32,
        "portraitUrl": "/operatives/wyrmblade/op-06.jpg",
        "weapons": [
          {
            "id": "wyrmblade-sanctus-garra-w1",
            "name": "Biodaga Sanctus",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 6,
            "rules": [
              "Letal 4+",
              "Choque"
            ]
          }
        ],
        "rules": [
          { "name": "Sombra reptante", "description": "Puede Cargar con orden Oculto. Tras Combatir puede Correr o Retroceder (3\" como máximo) gratis, aunque haya hecho acciones que lo impidan." },
          { "name": "Asesinar", "description": "2 PA. Elige un enemigo que no le sea visible: Carga gratis, sin superar su Movimiento, hasta su alcance de control y Combate gratis contra él; tras el primer golpe puede resolver otro éxito como golpe antes que el oponente. No con orden En guardia ni en alcance de control enemigo." },
          { "name": "Visión de almas del familiar", "description": "Elige un enemigo visible: gana tu ficha de Visión de almas hasta el final de la batalla o hasta que un amigo repita la acción. Contra él, su biodaga gana Brutal y Equilibrado. No en alcance de control enemigo." }
        ],
        "keywords": [
          "Filo de Sierpe",
          "Xenos",
          "Asesino cuerpo a cuerpo"
        ]
      },
      {
        "id": "wyrmblade-neofito-lider",
        "name": "Líder Neófito",
        "codename": "",
        "role": "Líder del Culto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 8,
        "baseMm": 25,
        "portraitUrl": "/operatives/wyrmblade/op-09.jpg",
        "weapons": [
          {
            "id": "wyrmblade-neofito-lider-w1",
            "name": "Rifle automático",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "wyrmblade-neofito-lider-w2",
            "name": "Pistola bólter",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "wyrmblade-neofito-lider-w3",
            "name": "Pistola automática artesanal",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 4,
            "rules": [
              "Alcance 8\"",
              "Letal 5+"
            ]
          },
          {
            "id": "wyrmblade-neofito-lider-w4",
            "name": "Escopeta",
            "kind": "ranged",
            "atk": 4,
            "hit": 2,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "wyrmblade-neofito-lider-w5",
            "name": "Pistola telaraña",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\"",
              "Severo",
              "Aturdidor"
            ]
          },
          {
            "id": "wyrmblade-neofito-lider-w6",
            "name": "Espada sierra",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": []
          },
          {
            "id": "wyrmblade-neofito-lider-w7",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "wyrmblade-neofito-lider-w8",
            "name": "Maza de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 6,
            "rules": [
              "Choque"
            ]
          },
          {
            "id": "wyrmblade-neofito-lider-w9",
            "name": "Pico de energía",
            "kind": "melee",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Desgarradora"
            ]
          }
        ],
        "rules": [
          {
            "name": "Vector de sombras",
            "description": "Una vez por punto de inflexión puede usar Escabullirse en la oscuridad o Serpiente enroscada por 0 PM si el agente elegido es un Neófito visible para este agente."
          }
        ],
        "keywords": [
          "Filo de Sierpe",
          "Xenos",
          "Líder del Culto"
        ]
      },
      {
        "id": "wyrmblade-neofito-pesado",
        "name": "Neófito Artillero Pesado",
        "codename": "",
        "role": "Artillero de arma pesada",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 32,
        "portraitUrl": "/operatives/wyrmblade/op-10.jpg",
        "weapons": [
          {
            "id": "wyrmblade-neofito-pesado-w1",
            "name": "Ametralladora pesada (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)"
            ]
          },
          {
            "id": "wyrmblade-neofito-pesado-w2",
            "name": "Ametralladora pesada (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Pesada (solo Carrera)",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "wyrmblade-neofito-pesado-w3",
            "name": "Láser de minería",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 5,
            "dmgCrit": 6,
            "rules": [
              "Pesada (solo Carrera)",
              "Penetración 1"
            ]
          },
          {
            "id": "wyrmblade-neofito-pesado-w4",
            "name": "Cañón sísmico (onda larga)",
            "kind": "ranged",
            "atk": 6,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": [
              "Área 1\"",
              "Pesada (solo Carrera)",
              "Aturdidor"
            ]
          },
          {
            "id": "wyrmblade-neofito-pesado-w5",
            "name": "Cañón sísmico (onda corta)",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 4,
            "dmgCrit": 4,
            "rules": [
              "Alcance 6\"",
              "Pesada (solo Carrera)",
              "Críticos de penetración 1",
              "Aturdidor"
            ]
          },
          {
            "id": "wyrmblade-neofito-pesado-w6",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Bípode de arma pesada",
            "description": "Al disparar un arma de su ficha sin haberse movido en la activación (o en una contraacción) tiene Incesante; si ya la tenía, Implacable. Puede moverse después de disparar."
          }
        ],
        "keywords": [
          "Filo de Sierpe",
          "Xenos",
          "Artillero de arma pesada"
        ]
      },
      {
        "id": "wyrmblade-neofito-guerrero",
        "name": "Neófito Guerrero",
        "codename": "",
        "role": "Infantería del Culto",
        "apl": 2,
        "mov": 6,
        "save": 5,
        "wounds": 7,
        "baseMm": 25,
        "portraitUrl": "/operatives/wyrmblade/op-11.jpg",
        "weapons": [
          {
            "id": "wyrmblade-neofito-guerrero-w1",
            "name": "Rifle automático",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          },
          {
            "id": "wyrmblade-neofito-guerrero-w2",
            "name": "Escopeta",
            "kind": "ranged",
            "atk": 4,
            "hit": 3,
            "dmgNormal": 3,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\""
            ]
          },
          {
            "id": "wyrmblade-neofito-guerrero-w3",
            "name": "Culata",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 2,
            "dmgCrit": 3,
            "rules": []
          }
        ],
        "rules": [
          {
            "name": "Activación grupal",
            "description": "Al agotarse, debes activar a otro Guerrero Filo de Sierpe tuyo listo, si lo hay, antes de que active el rival. No más de dos seguidos."
          }
        ],
        "keywords": [
          "Filo de Sierpe",
          "Xenos",
          "Infantería del Culto"
        ]
      }
    ]
  },
  "xv26-stealth-battlesuits": {
    "slug": "xv26-stealth-battlesuits",
    "teamSize": 7,
    "archetypesEs": "Infiltración / Reconocimiento",
    "factionRules": [
      { "name": "Kauyon", "description": "Las armas a distancia de los battlesuits amigos ganan Preciso según dónde esté el enemigo: a 3\" de tu territorio, Preciso 1; dentro de tu territorio, Preciso 2; a 3\" de tu zona de despliegue, Preciso 3." },
      { "name": "Campos de sigilo", "description": "Con orden Oculto, un battlesuit no puede ser visto por enemigos a más de 3\" (prevalece sobre otras reglas) y hace Retroceder por 1 PA menos." }
    ],
    "ploys": [
      { "id": "xv26-stealth-battlesuits-strat-1", "name": "Cazadores pacientes", "kind": "strategy", "cpCost": 1, "description": "Los ataques contra enemigos agotados ganan Equilibrado; los ataques a distancia además Saturación." },
      { "id": "xv26-stealth-battlesuits-strat-2", "name": "Preparar emboscada", "kind": "strategy", "cpCost": 1, "description": "Coloca un marcador de Emboscada totalmente en tu territorio a más de 2\" de enemigos; los ataques a distancia contra enemigos a 2\" de él ganan Buscar. Se retira al final de esa acción o en el siguiente paso de preparación." },
      { "id": "xv26-stealth-battlesuits-strat-3", "name": "Lazos de unidad", "kind": "strategy", "cpCost": 1, "description": "Si un battlesuit no dron se activa visible y a 6\" o menos de otro (no dron), ignora cambios a su LPA y además el penalizador de Mov o el de Impacto por herido esa activación." },
      { "id": "xv26-stealth-battlesuits-strat-4", "name": "Contramedidas holográficas", "kind": "strategy", "cpCost": 1, "description": "Si disparan a un battlesuit desde más de 6\", el atacante descarta un éxito normal (o un crítico si no tiene normales); no se acumula con oscurecido." },
      { "id": "xv26-stealth-battlesuits-fire-5", "name": "Retrorreactores vectoriales", "kind": "firefight", "cpCost": 1, "description": "Cuando un enemigo acaba una Carga en el control de un battlesuit (no dron), interrumpe: Retroceder gratis de hasta 3\" (el rival no puede impedirlo); luego el enemigo hace Reposicionar gratis con el movimiento que le sobre." },
      { "id": "xv26-stealth-battlesuits-fire-6", "name": "Activar retrorreactor", "kind": "firefight", "cpCost": 1, "description": "Al activar o contraactuar un battlesuit (no dron), ignora la distancia vertical de una escalada y un descenso (no evita la pulgada extra del alambre de espino)." },
      { "id": "xv26-stealth-battlesuits-fire-7", "name": "Velo fantasma", "kind": "firefight", "cpCost": 1, "description": "Al final de una activación cambia una orden de En guardia a Oculto; cada operativo una vez por batalla." },
      { "id": "xv26-stealth-battlesuits-fire-8", "name": "Protocolos salvadores", "kind": "firefight", "cpCost": 1, "description": "Si eligen a un battlesuit (no dron) como objetivo de Disparar, pasa a serlo un dron amigo visible a 3\" o menos, que solo tiene cobertura/oscurecimiento si el original lo tenía; no sirve contra Área ni Ráfaga." }
    ],
    "operatives": [
      {
        "id": "xv26-shasvre",
        "name": "Shas'vre",
        "codename": "",
        "role": "Líder de equipo",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 13,
        "baseMm": 32,
        "portraitUrl": "/operatives/xv26-stealth-battlesuits/op-01.jpg",
        "weapons": [
          {
            "id": "xv26-shasvre-w1",
            "name": "Cañón rotativo (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante"
            ]
          },
          {
            "id": "xv26-shasvre-w2",
            "name": "Cañón rotativo (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "xv26-shasvre-w3",
            "name": "Bláster de fusión (corto alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "xv26-shasvre-w4",
            "name": "Bláster de fusión (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 12\"",
              "Penetración 1"
            ]
          },
          {
            "id": "xv26-shasvre-w5",
            "name": "Pistola de pulso (a distancia)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 8\""
            ]
          },
          {
            "id": "xv26-shasvre-w6",
            "name": "Pistola de pulso (a bocajarro)",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Preciso 1"
            ]
          }
        ],
        "rules": [
          { "name": "Controlador de drones", "description": "GAMBITO ESTRATÉGICO si está en el killzone: un dron amigo ignora los dos primeros puntos de su regla Dron hasta el final de su siguiente activación." },
          { "name": "Por el Bien Supremo", "description": "En el killzone, si 2+ battlesuits no dron amigos están incapacitados, suma 1 a la X de Kauyon (máx. Preciso 3; requiere al menos Preciso 1)." }
        ],
        "keywords": [
          "Armaduras de Sigilo XV26",
          "Xenos",
          "Líder de equipo"
        ]
      },
      {
        "id": "xv26-infiltrator",
        "name": "Infiltrador",
        "codename": "",
        "role": "Armadura de sigilo",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/xv26-stealth-battlesuits/op-02.jpg",
        "weapons": [
          {
            "id": "xv26-infiltrator-w1",
            "name": "Cañón rotativo (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante"
            ]
          },
          {
            "id": "xv26-infiltrator-w2",
            "name": "Cañón rotativo (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "xv26-infiltrator-w3",
            "name": "Bláster de fusión (corto alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "xv26-infiltrator-w4",
            "name": "Bláster de fusión (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 12\"",
              "Penetración 1"
            ]
          },
          {
            "id": "xv26-infiltrator-w5",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Protocolos encubiertos", "description": "Puede contraactuar con cualquier orden; si tiene orden Oculto al contraactuar, solo puede hacer Recoger marcador, Colocar marcador o acciones de misión." }
        ],
        "keywords": [
          "Armaduras de Sigilo XV26",
          "Xenos",
          "Armadura de sigilo"
        ]
      },
      {
        "id": "xv26-neutraliser",
        "name": "Neutralizador",
        "codename": "",
        "role": "Saboteador táctico",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/xv26-stealth-battlesuits/op-03.jpg",
        "weapons": [
          {
            "id": "xv26-neutraliser-w1",
            "name": "Cañón rotativo (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante"
            ]
          },
          {
            "id": "xv26-neutraliser-w2",
            "name": "Cañón rotativo (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "xv26-neutraliser-w3",
            "name": "Bláster de fusión (corto alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "xv26-neutraliser-w4",
            "name": "Bláster de fusión (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 12\"",
              "Penetración 1"
            ]
          },
          {
            "id": "xv26-neutraliser-w5",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Sensores multiespectro", "description": "APOYO. Una vez por punto de inflexión, cuando el rival va a activar un enemigo a 8\" o menos, cada battlesuit a 3\" puede hacer Correr gratis (sin acabar a 3\" de enemigos) o cambiar de orden." },
          { "name": "Interferencia de sistemas", "description": "Un enemigo visible pierde 1 LPA hasta el final de su siguiente activación. 1 PA (2 PA con orden Oculto). No en control de enemigos." }
        ],
        "keywords": [
          "Armaduras de Sigilo XV26",
          "Xenos",
          "Saboteador táctico"
        ]
      },
      {
        "id": "xv26-designator",
        "name": "Designador",
        "codename": "",
        "role": "Observador de blancos",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/xv26-stealth-battlesuits/op-04.jpg",
        "weapons": [
          {
            "id": "xv26-designator-w1",
            "name": "Cañón rotativo (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante"
            ]
          },
          {
            "id": "xv26-designator-w2",
            "name": "Cañón rotativo (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "xv26-designator-w3",
            "name": "Bláster de fusión (corto alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "xv26-designator-w4",
            "name": "Bláster de fusión (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 12\"",
              "Penetración 1"
            ]
          },
          {
            "id": "xv26-designator-w5",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Marcador láser", "description": "Los enemigos que son objetivo válido para este operativo, o visibles para él y a 2\" de tu marcador de Emboscada, quedan marcados; los battlesuits amigos que les disparan ganan Severo." },
          { "name": "Marcador concentrado", "description": "Elige un enemigo visible; una vez por punto de inflexión, cuando un battlesuit le dispara, mejora en 1 el Impacto de sus armas a distancia en esa acción. No en control de enemigos." }
        ],
        "keywords": [
          "Armaduras de Sigilo XV26",
          "Xenos",
          "Observador de blancos"
        ]
      },
      {
        "id": "xv26-liberator",
        "name": "Liberador",
        "codename": "",
        "role": "Especialista en explosivos",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/xv26-stealth-battlesuits/op-05.jpg",
        "weapons": [
          {
            "id": "xv26-liberator-w1",
            "name": "Cañón rotativo (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante"
            ]
          },
          {
            "id": "xv26-liberator-w2",
            "name": "Cañón rotativo (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "xv26-liberator-w3",
            "name": "Bomba PEM",
            "kind": "ranged",
            "atk": 5,
            "hit": 3,
            "dmgNormal": 2,
            "dmgCrit": 2,
            "rules": [
              "Alcance 4\"",
              "Área 2\"",
              "Devastadora 1",
              "Pesada (solo Reposición)",
              "Letal 4+",
              "Limitada 1",
              "Saturación"
            ]
          },
          {
            "id": "xv26-liberator-w4",
            "name": "Bláster de fusión (corto alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "xv26-liberator-w5",
            "name": "Bláster de fusión (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 12\"",
              "Penetración 1"
            ]
          },
          {
            "id": "xv26-liberator-w6",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Granadero", "description": "Usa granadas frag, krak, de humo y de aturdimiento sin gastar usos limitados; frag y krak con +1 al Impacto." }
        ],
        "keywords": [
          "Armaduras de Sigilo XV26",
          "Xenos",
          "Especialista en explosivos"
        ]
      },
      {
        "id": "xv26-lodestar",
        "name": "Estrella Guía",
        "codename": "",
        "role": "Baliza de despliegue",
        "apl": 3,
        "mov": 6,
        "save": 3,
        "wounds": 12,
        "baseMm": 32,
        "portraitUrl": "/operatives/xv26-stealth-battlesuits/op-06.jpg",
        "weapons": [
          {
            "id": "xv26-lodestar-w1",
            "name": "Cañón rotativo (concentrado)",
            "kind": "ranged",
            "atk": 5,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante"
            ]
          },
          {
            "id": "xv26-lodestar-w2",
            "name": "Cañón rotativo (barrido)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": [
              "Incesante",
              "Ráfaga 1\""
            ]
          },
          {
            "id": "xv26-lodestar-w3",
            "name": "Bláster de fusión (corto alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 6,
            "dmgCrit": 3,
            "rules": [
              "Alcance 6\"",
              "Devastadora 4",
              "Penetración 2"
            ]
          },
          {
            "id": "xv26-lodestar-w4",
            "name": "Bláster de fusión (largo alcance)",
            "kind": "ranged",
            "atk": 4,
            "hit": 4,
            "dmgNormal": 4,
            "dmgCrit": 5,
            "rules": [
              "Alcance 12\"",
              "Penetración 1"
            ]
          },
          {
            "id": "xv26-lodestar-w5",
            "name": "Puños",
            "kind": "melee",
            "atk": 3,
            "hit": 4,
            "dmgNormal": 3,
            "dmgCrit": 4,
            "rules": []
          }
        ],
        "rules": [
          { "name": "Lanzador de electrochaff", "description": "Una vez por punto de inflexión, si disparan a un battlesuit (no dron) y este no está en control enemigo: hasta el final de la acción, el atacante ignora Penetración contra battlesuits visibles para el Lodestar a 3\" de él y a más de 2\" del tirador, que además cuentan como oscurecidos." },
          { "name": "Baliza de guía", "description": "Lleva tu marcador de baliza; los no drones pueden recogerlo; si lo recoge un enemigo se descarta. En el paso de preparación, si está en el killzone y ganas PM, tira D6 +1 por objetivo a 6\": con 5+ ganas 1 PM." }
        ],
        "keywords": [
          "Armaduras de Sigilo XV26",
          "Xenos",
          "Baliza de despliegue"
        ]
      },
      {
        "id": "xv26-stealth-battlesuits-gun-drone",
        "name": "Dron de Armas MV15",
        "codename": "",
        "role": "Dron de fuego de apoyo",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/xv26-stealth-battlesuits/op-of-01.jpg",
        "weapons": [
          { "id": "xv26-stealth-battlesuits-gun-drone-w1", "name": "Carabina de pulso gemela", "kind": "ranged", "atk": 4, "hit": 4, "dmgNormal": 4, "dmgCrit": 5, "rules": ["Incesante"] },
          { "id": "xv26-stealth-battlesuits-gun-drone-w2", "name": "Embestida", "kind": "melee", "atk": 3, "hit": 5, "dmgNormal": 2, "dmgCrit": 3, "rules": [] }
        ],
        "rules": [
          { "name": "Dron", "description": "Solo puede hacer Carga, Correr, Retroceder, Combatir, Reposicionar y Disparar (el Dron de Armas también Lanzagranadas de fotones), con las armas de su ficha; su cabeza es el disco redondo; su LPA cuenta 1 menos para el control de objetivos; se ignora para las eliminaciones del rival y condiciones de escapar/sobrevivir/incapacitar." },
          { "name": "Lanzagranadas de fotones", "description": "Elige un enemigo visible y tira D6: con 3+, -2\" de Mov hasta el final de su siguiente activación. No en control de enemigos.", "apCost": 1 }
        ],
        "keywords": ["Armaduras de Sigilo XV26", "Xenos", "Dron de fuego de apoyo"]
      },
      {
        "id": "xv26-stealth-battlesuits-marker-drone",
        "name": "Dron Marcador MV75",
        "codename": "",
        "role": "Dron de designación",
        "apl": 2,
        "mov": 6,
        "save": 4,
        "wounds": 7,
        "baseMm": 28,
        "portraitUrl": "/operatives/xv26-stealth-battlesuits/op-of-02.jpg",
        "weapons": [
          { "id": "xv26-stealth-battlesuits-marker-drone-w1", "name": "Embestida", "kind": "melee", "atk": 3, "hit": 5, "dmgNormal": 2, "dmgCrit": 3, "rules": [] }
        ],
        "rules": [
          { "name": "Dron", "description": "Solo puede hacer Carga, Correr, Retroceder, Combatir, Reposicionar y Disparar (el Dron de Armas también Lanzagranadas de fotones), con las armas de su ficha; su cabeza es el disco redondo; su LPA cuenta 1 menos para el control de objetivos; se ignora para las eliminaciones del rival y condiciones de escapar/sobrevivir/incapacitar." },
          { "name": "Marcador láser", "description": "Los enemigos que son objetivo válido para este operativo, o visibles para él y a 2\" de tu marcador de Emboscada, quedan marcados; los battlesuits amigos que les disparan ganan Severo." }
        ],
        "keywords": ["Armaduras de Sigilo XV26", "Xenos", "Dron de designación"]
      }
    ]
  }
};

export const REAL_FACTION_ROSTERS: Record<string, RealFactionRosterBundle> =
  Object.fromEntries(
    Object.entries(RAW_ROSTERS).map(([slug, bundle]) => [
      slug,
      {
        ...bundle,
        operatives: validateManifestPortraits(slug, bundle.operatives),
      },
    ]),
  );
