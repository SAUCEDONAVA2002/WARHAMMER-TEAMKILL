export interface LoadoutOption {
  id: string;
  name: string;
  englishName: string;
  text: string;
}

/** Elección obligatoria antes de la partida, aparte del equipo. Todas las opciones valen; se toma una. */
export interface LoadoutChoice {
  id: string;
  title: string;
  hint: string;
  /** La opción de otra elección marcada igual ya no se puede tomar aquí. */
  noRepeat?: true;
  options: readonly LoadoutOption[];
}

/** Mejoras propias de una ficha: hasta `MAX_UPGRADES` distintas por batalla. */
export interface UpgradeGroup {
  templateId: string;
  title: string;
  /** El `name` de cada una es el de su regla (y de su arma, si da una) en la ficha. */
  options: readonly LoadoutOption[];
}

export interface FactionLoadout {
  choices?: readonly LoadoutChoice[];
  upgrades?: readonly UpgradeGroup[];
  equipment: readonly LoadoutOption[];
}

export const MAX_EQUIPMENT = 4;
export const MAX_UPGRADES = 2;

export const UNIVERSAL_EQUIPMENT: readonly LoadoutOption[] = [
  {
    id: "ue-ammo-cache",
    name: "Depósito de munición",
    englishName: "Ammo Cache",
    text: "Antes de la batalla coloca 1 marcador completamente en tu territorio. Un agente que lo controle, sin enemigos en su zona de control, puede reabastecerse por 0 PA, una vez por punto de inflexión: hasta el siguiente, al disparar con un arma de su ficha puede repetir un dado de ataque.",
  },
  {
    id: "ue-comms-device",
    name: "Dispositivo de comunicaciones",
    englishName: "Comms Device",
    text: 'Antes de la batalla coloca 1 marcador completamente en tu territorio. Mientras un agente tuyo lo controle, sus reglas de APOYO (SUPPORT) sobre agentes amigos suman 3" de distancia.',
  },
  {
    id: "ue-mines",
    name: "Minas",
    englishName: "Mines",
    text: 'Antes de la batalla coloca 1 marcador completamente en tu territorio, a más de 2" de otros marcadores, puntos de acceso y terreno Accesible. El primer agente que lo tenga en su zona de control sufre 1D3+3 de daño y el marcador se retira.',
  },
  {
    id: "ue-razor-wire",
    name: "Alambre de espino",
    englishName: "Razor Wire",
    text: 'Antes de la batalla coloca 1 en el suelo, completamente en tu territorio, a más de 2" de otro terreno de equipo, puntos de acceso y terreno Accesible. Es terreno Expuesto. Cruzarlo a 1" o menos de él cuesta 1" más.',
  },
  {
    id: "ue-light-barricades",
    name: "Barricadas ligeras",
    englishName: "Light Barricades",
    text: 'Antes de la batalla coloca hasta 2 en el suelo, completamente en tu territorio, a más de 2" de otro terreno de equipo, puntos de acceso y terreno Accesible. Son terreno Ligero, salvo los pies.',
  },
  {
    id: "ue-heavy-barricade",
    name: "Barricada pesada",
    englishName: "Heavy Barricade",
    text: 'Antes de la batalla coloca 1 en el suelo, completamente a 4" o menos de tu zona de despliegue y a más de 2" de otro terreno de equipo, puntos de acceso y terreno Accesible. Es terreno Pesado.',
  },
  {
    id: "ue-ladders",
    name: "Escaleras",
    englishName: "Ladders",
    text: 'Antes de la batalla coloca hasta 2 completamente en tu territorio, contra terreno de 2" de alto o más, a más de 2" de otro terreno de equipo y a más de 1" de puertas y puntos de acceso. Una vez por acción, trepar junto a una cuenta como 1" de distancia vertical.',
  },
  {
    id: "ue-portable-barricade",
    name: "Barricada portátil",
    englishName: "Portable Barricade",
    text: 'Antes de la batalla coloca 1 en el suelo, completamente en tu territorio, a más de 2" de otro terreno de equipo, puntos de acceso y terreno Accesible. Es terreno Ligero y solo cubre a quien está dentro si el escudo se interpone: mejora 1 su Salvación (máximo 2+). Quien está dentro puede moverse con ella por 1 PA: es un Reposicionar con 2" menos de Movimiento y sin trepar, caer ni saltar.',
  },
  {
    id: "ue-utility-grenades",
    name: "Granadas de utilidad",
    englishName: "Utility Grenades",
    text: 'Al elegirlas toma dos: 2 de humo, 2 aturdidoras o 1 de cada. Cada una es un uso por batalla para todo el equipo y cuesta 1 PA, sin enemigos en la zona de control. Humo: marcador a 6" o menos que oscurece a quien esté completamente a 1" o menos de él frente a agentes a más de 2", y viceversa. Aturdidora: un enemigo visible a 6" o menos y cada agente a 1" o menos de él tiran 1D6; con 3+ (2+ si es blanco válido) pierden 1 LPA hasta el final de su siguiente activación.',
  },
  {
    id: "ue-explosive-grenades",
    name: "Granadas explosivas",
    englishName: "Explosive Grenades",
    text: 'Al elegirlas toma dos: 2 de fragmentación, 2 perforantes o 1 de cada. Cada una es un uso por batalla para todo el equipo. Fragmentación (frag): 4 ataques, Impacto 4+, daño 2/4, Alcance 6", Área 2", Saturación. Perforante (krak): 4 ataques, Impacto 4+, daño 4/5, Alcance 6", Penetración 1, Saturación.',
  },
  {
    id: "ue-breaching-charge",
    name: "Carga de brecha",
    englishName: "Breaching Charge",
    text: "Una vez por batalla, un agente tuyo puede hacer la acción Abrir brecha (Breach) por 1 PA menos, con un mínimo de 1 PA.",
  },
];

const CHAPTER_TACTICS: readonly LoadoutOption[] = [
  {
    id: "aggressive",
    name: "Agresivos",
    englishName: "Aggressive",
    text: "Sus armas cuerpo a cuerpo tienen Desgarradora.",
  },
  {
    id: "dueller",
    name: "Duelistas",
    englishName: "Dueller",
    text: "Al combatir o replicar, cada éxito normal puede bloquear un crítico sin resolver, salvo que el arma enemiga tenga Brutal.",
  },
  {
    id: "resolute",
    name: "Resueltos",
    englishName: "Resolute",
    text: "Puedes ignorar los cambios a su LPA y no les afecta Choque.",
  },
  {
    id: "stealthy",
    name: "Sigilosos",
    englishName: "Stealthy",
    text: "Al dispararles, si retienen alguna salvación por cobertura, retienen una más o convierten una en crítica. No se suma a la mejora por terreno elevado.",
  },
  {
    id: "mobile",
    name: "Móviles",
    englishName: "Mobile",
    text: "Retirarse cuesta 1 PA menos. Pueden Cargar con un enemigo en su zona de control y salir de ella al hacerlo.",
  },
  {
    id: "hardy",
    name: "Resistentes",
    englishName: "Hardy",
    text: "Al dispararles, sus dados de defensa de 5+ son críticos.",
  },
  {
    id: "sharpshooter",
    name: "Tiradores",
    englishName: "Sharpshooter",
    text: "Si en la activación no cargaron, se retiraron ni se reposicionaron, sus armas bólter tienen Preciso 1 y Severo al disparar.",
  },
  {
    id: "siege-specialist",
    name: "Especialistas en asedio",
    englishName: "Siege Specialist",
    text: "Sus armas a distancia tienen Saturación. Al combatir o replicar, los enemigos no pueden apoyar.",
  },
];

/** Equipo de cada facción. Las que no están aquí solo eligen equipo universal. */
export const FACTION_LOADOUTS: Readonly<Record<string, FactionLoadout>> = {
  "angels-of-death": {
    choices: [
      {
        id: "primary",
        title: "Táctica primaria",
        hint: "Para todos tus Ángeles de la Muerte durante la batalla.",
        options: CHAPTER_TACTICS,
      },
      {
        id: "secondary",
        title: "Táctica secundaria",
        hint: "Se suma a la primaria. Repetir la misma no se acumula.",
        options: CHAPTER_TACTICS,
      },
    ],
    equipment: [
      {
        id: "aod-purity-seals",
        name: "Sellos de pureza",
        englishName: "Purity Seals",
        text: "Una vez por punto de inflexión, cuando un Ángel de la Muerte dispare, combata o replique, si sacas dos o más fallos puedes descartar uno para retener otro como éxito normal.",
      },
      {
        id: "aod-auspex",
        name: "Auspex",
        englishName: "Auspex",
        text: 'Una vez por punto de inflexión, cuando un Ángel de la Muerte dispare, al elegir blanco: hasta el final de la activación o contraacción, los enemigos a 8" o menos de él no pueden estar oscurecidos.',
      },
      {
        id: "aod-chapter-reliquaries",
        name: "Relicarios del Capítulo",
        englishName: "Chapter Reliquaries",
        text: "El ardid Ira de la venganza cuesta 0 PM si el agente que lo usa tiene la orden En guardia.",
      },
      {
        id: "aod-tilting-shields",
        name: "Escudos de justa",
        englishName: "Tilting Shields",
        text: "Una vez por punto de inflexión, cuando un Ángel de la Muerte combata o replique, después de la tirada de ataque del rival y antes de las repeticiones: en esa secuencia el rival no puede retener como críticos los resultados menores de 6.",
      },
    ],
  },
  deathwatch: {
    equipment: [
      {
        id: "dw-bioscryer-cuffs",
        name: "Grilletes biosensores Sanctus-V",
        englishName: "Sanctus-V Bioscryer Cuffs",
        text: "Una vez en la activación de cada Vigía de la Muerte, antes o después de una acción y sin enemigos en su zona de control, elige una: recupera hasta 1D3 heridas, quita los cambios a su LPA, o quítale una ficha de Fragmento de neutrones (Neutron Fragment), Veneno (Poison) o Terrorchem.",
      },
      {
        id: "dw-ammunition-reserve",
        name: "Reserva de munición",
        englishName: "Ammunition Reserve",
        text: "Una vez por batalla puedes usar Munición de edición especial en hasta dos acciones de Disparar del mismo punto de inflexión, con una regla de arma distinta en cada una.",
      },
      {
        id: "dw-digital-weapons",
        name: "Armas digitales",
        englishName: "Digital Weapons",
        text: "Una vez por punto de inflexión, cuando un Vigía de la Muerte haga la acción Combatir, antes de tirar los dados de ataque: inflige 1 de daño al enemigo de esa secuencia.",
      },
      {
        id: "dw-servo-thrall",
        name: "Servoesclavo scrutavore",
        englishName: "Scrutavore Servo-Thrall",
        text: "Una vez por punto de inflexión, en la activación de un Vigía de la Muerte, puede hacer una acción de misión por 1 PA menos, incluso con un enemigo en su zona de control. En ese caso, al terminarla los dos jugadores tiran un dado: si gana el rival, no puedes volver a usar este equipo en la batalla.",
      },
    ],
  },
  "plague-marines": {
    equipment: [
      {
        id: "pm-plague-rounds",
        name: "Proyectiles de plaga",
        englishName: "Plague Rounds",
        text: "Los bólteres y las pistolas bólter de tus Marines de Plaga tienen Veneno* y Severo.",
      },
      {
        id: "pm-poison-vents",
        name: "Respiraderos venenosos",
        englishName: "Poison Vents",
        text: 'Cuando un enemigo se active a 3" o menos de un Marine de Plaga: si no tiene tu ficha de Veneno, tira 1D3 y con un 3 la gana; si ya la tiene, sufre 1D3 de daño en vez de 1.',
      },
      {
        id: "pm-plague-bells",
        name: "Campanas de plaga",
        englishName: "Plague Bells",
        text: "Puedes ignorar los cambios a las estadísticas de tus Marines de Plaga por estar Heridos, incluidas las de sus armas.",
      },
      {
        id: "pm-blight-grenades",
        name: "Granadas de plaga",
        englishName: "Blight Grenades",
        text: 'Tus Marines de Plaga pueden usar granadas de plaga, dos veces por batalla en total: 4 ataques, Impacto 4+, daño 2/4, Alcance 6", Área 2", Saturación, Severo, Veneno*.',
      },
    ],
  },
  battleclade: {
    equipment: [
      {
        id: "bc-electromantic-capacitors",
        name: "Condensadores electromantes",
        englishName: "Electromantic Capacitors",
        text: "Las armas cuerpo a cuerpo de tus agentes de Battleclade tienen Choque. Al replicar, además tienen Severo.",
      },
      {
        id: "bc-concealed-apparatus",
        name: "Aparato oculto",
        englishName: "Concealed Apparatus",
        text: "Una vez por batalla, un Servidor de Combate o un Servidor Artillero puede usar otra opción de arma de su ficha que no elegiste para la batalla.",
      },
      {
        id: "bc-covert-guises",
        name: "Disfraces encubiertos",
        englishName: "Covert Guises",
        text: 'Al revelarlo tira 1D3. Como gambito estratégico en el primer punto de inflexión, hasta ese número de agentes tuyos totalmente en tu zona de despliegue hacen un Reposicionar gratis, acabando totalmente a 3" o menos de ella. El Tecnoarqueólogo no puede hacer más de un Reposicionar en esa fase de Estrategia.',
      },
      {
        id: "bc-neurocyclic-reserve-cells",
        name: "Células de reserva neurocíclicas",
        englishName: "Neurocyclic Reserve Cells",
        text: "Una vez por punto de inflexión, cuando uses Transferir Energía, puedes hacerlo por 0 PA.",
      },
    ],
  },
  "blades-of-khaine": {
    equipment: [
      {
        id: "bok-rune-of-prophecy",
        name: "Runa de profecía",
        englishName: "Rune of Prophecy",
        text: "Una vez por batalla, tras tirar por la iniciativa, puedes sumar o restar 1D3 a tu resultado.",
      },
      {
        id: "bok-wraithbone-talisman",
        name: "Talismán de hueso espectral",
        englishName: "Wraithbone Talisman",
        text: "Una vez por punto de inflexión, cuando un agente tuyo dispare, combata o replique, si sacas dos o más fallos puedes descartar uno para retener otro como éxito normal.",
      },
      {
        id: "bok-rune-of-shielding",
        name: "Runa de escudo",
        englishName: "Rune of Shielding",
        text: "Una vez por batalla, cuando un dado de ataque inflija daño normal a un agente tuyo, puedes ignorar ese daño.",
      },
      {
        id: "bok-rune-of-foresight",
        name: "Runa de presciencia",
        englishName: "Rune of Foresight",
        text: "Al revelarlo tira 1D3. En la fase de Estrategia del punto de inflexión igual al resultado ganas 1 PM adicional.",
      },
    ],
  },
  "brood-brothers": {
    equipment: [
      {
        id: "bb-covert-guises",
        name: "Disfraces encubiertos",
        englishName: "Covert Guises",
        text: 'Al revelarlo tira 1D3. Como gambito estratégico en el primer punto de inflexión, hasta ese número de BROODGUARD tuyos totalmente en tu zona de despliegue hacen un Reposicionar gratis, acabando totalmente a 3" o menos de ella.',
      },
      {
        id: "bb-cult-knives",
        name: "Cuchillos del culto",
        englishName: "Cult Knives",
        text: "Tus BROODGUARD tienen el cuchillo del culto, arma cuerpo a cuerpo: 3 ataques, Impacto 4+, daño 3/4.",
      },
      {
        id: "bb-cult-talisman",
        name: "Talismán del culto",
        englishName: "Cult Talisman",
        text: "Una vez por punto de inflexión, cuando disparen a un agente tuyo (salvo el Patriarca), al tirar los dados de defensa puedes retener uno de tus éxitos normales como crítico.",
      },
      {
        id: "bb-lookout",
        name: "Vigía",
        englishName: "Lookout",
        text: "Gambito estratégico: un enemigo visible para un agente tuyo gana una ficha de Fuego Cruzado.",
      },
    ],
  },
  "canoptek-circle": {
    equipment: [
      {
        id: "cc-nanoscarab-caskets",
        name: "Cofres de nanoescarabajos",
        englishName: "Nanoscarab Caskets",
        text: "Cada vez que un agente tuyo se activa, recupera hasta 1D3 heridas.",
      },
      {
        id: "cc-phase-shifter",
        name: "Desplazador de fase",
        englishName: "Phase Shifter",
        text: "Una vez por punto de inflexión, cuando disparen a tu Geomante, al empezar la tirada de defensa puedes empeorar en 1 la Penetración del arma en esa secuencia (Penetración 1 se ignora).",
      },
      {
        id: "cc-matrix-manipulator",
        name: "Manipulador de matriz",
        englishName: "Matrix Manipulator",
        text: "Una vez por batalla, durante la activación o contraacción de un agente tuyo: hasta que termine, tu Geomante cuenta como cuarto marcador de nodo obelisco.",
      },
      {
        id: "cc-awakened-obelisk-nodes",
        name: "Nodos obelisco despiertos",
        englishName: "Awakened Obelisk Nodes",
        text: "Al revelarlo tira 1D3. Ese número de veces en la batalla puedes usar el ardid Animar nodos obelisco por 0 PM.",
      },
    ],
  },
  "celestian-insidiants": {
    equipment: [
      {
        id: "ci-saintly-relics",
        name: "Reliquias santas",
        englishName: "Saintly Relics",
        text: "Cuando un dado de ataque vaya a infligir daño a un agente tuyo, puedes tirar 1D6 (2D6 si está INSPIRANDO): si sale algún 6, ignora ese daño. No puedes ignorar así más de un dado de ataque por punto de inflexión ni más de dos por batalla.",
      },
      {
        id: "ci-auto-flagellator",
        name: "Autoflagelador",
        englishName: "Auto-Flagellator",
        text: "Cuando un agente tuyo se active, puedes tirar 1D6 e infligirle la mitad del resultado (redondeando arriba); con 4+ además pasa a estar INSPIRANDO. Así no puede pasar a INSPIRANDO más de un agente por punto de inflexión.",
      },
      {
        id: "ci-psyk-out-grenades",
        name: "Granadas psicoanuladoras",
        englishName: "Psyk-Out Grenades",
        text: "Tomas dos granadas de utilidad y las dos deben ser aturdidoras; si además eliges las Granadas de utilidad normales, ahí no puedes tomar aturdidoras. Si una prueba de aturdimiento por la granada de un agente tuyo da 3+, también inflige daño igual a la mitad del dado (redondeando arriba), o el resultado completo contra un PSYKER.",
      },
      {
        id: "ci-vocifera-mortis",
        name: "Vocifera Mortis",
        englishName: "Vocifera Mortis",
        text: 'Una vez por batalla, cuando incapaciten a un agente tuyo INSPIRANDO, el agente que elijas para Martirio puede no ser visible para él ni estar a 6" o menos.',
      },
    ],
  },
  "chaos-cult": {
    equipment: [
      {
        id: "cult-baleful-script",
        name: "Escritura funesta",
        englishName: "Baleful Script",
        text: "Una vez por batalla, gambito estratégico: cambia uno de tus Dones Malditos. Si es un don que un agente tiene por Mutación Aberrante, solo le beneficia a él.",
      },
      {
        id: "cult-covert-guises",
        name: "Disfraces encubiertos",
        englishName: "Covert Guises",
        text: 'Al revelarlo tira 1D3. Como gambito estratégico en el primer punto de inflexión, hasta ese número de Devotos tuyos totalmente en tu zona de despliegue hacen un Reposicionar gratis, acabando totalmente a 3" o menos de ella.',
      },
      {
        id: "cult-unholy-talisman",
        name: "Talismán impío",
        englishName: "Unholy Talisman",
        text: "Una vez por punto de inflexión, cuando disparen a un agente tuyo, al tirar los dados de defensa puedes retener uno de tus éxitos normales como crítico.",
      },
      {
        id: "cult-vile-blessing",
        name: "Bendición vil",
        englishName: "Vile Blessing",
        text: "Una vez por batalla, cuando un dado de ataque inflija daño normal a un agente tuyo (salvo Devotos), puedes ignorar ese daño. En un Mutante o Tormento, ese mismo dado no admite a la vez esto y Regeneración Antinatural.",
      },
    ],
  },
  "exodite-dragon-masters": {
    upgrades: [
      {
        templateId: "clanblade",
        title: "Mejoras: Espada del Clan",
        options: [
          {
            id: "edm-up-moonsong-cull",
            name: "Cosecha del canto lunar",
            englishName: "Moonsong Cull",
            text: "Una vez por activación, tras un Sprint hacia delante e incapacitar en un Combatir, si no quedan enemigos en su zona de control, Sprint gratis hacia delante (sin giro) con la distancia sobrante; suma para la VELOCIDAD.",
          },
          {
            id: "edm-up-spectral-nimbus",
            name: "Nimbo espectral",
            englishName: "Spectral Nimbus",
            text: "Una vez por punto de inflexión, al combatir o replicar, el rival no puede retener como crítico resultados menores de 6.",
          },
          {
            id: "edm-up-focused-reflection",
            name: "Reflejo concentrado",
            englishName: "Focused Reflection",
            text: "Si le disparan a 6\" o menos y bloquea con críticos, tras la acción inflige 1 daño por crítico usado.",
          },
          {
            id: "edm-up-speartip",
            name: "Punta de lanza del clan",
            englishName: "Speartip of the Clan",
            text: "Al combatir: con VELOCIDAD 4+ el primer éxito normal hace +1 daño; con 7+, +1 al daño normal cuerpo a cuerpo.",
          },
          {
            id: "edm-up-bladed-stance",
            name: "Guardia de filo",
            englishName: "Bladed Stance",
            text: "Al combatir o replicar con las hojas lunares, resuelve un éxito antes del orden normal; debe usarse para bloquear.",
          },
        ],
      },
      {
        templateId: "leystalker",
        title: "Mejoras: Acechador de Líneas Ley",
        options: [
          {
            id: "edm-up-nomad-executioner",
            name: "Verdugo nómada",
            englishName: "Nomad Executioner",
            text: "Durante un Sprint puede hacer Disparar en un punto legal; usa la VELOCIDAD que tenía antes del Sprint.",
          },
          {
            id: "edm-up-elusive-phantasm",
            name: "Fantasma esquivo",
            englishName: "Elusive Phantasm",
            text: "Al final de cada fase de tiroteo, si no está en control de enemigos, Sprint o Giro gratis de 3\" o menos; no cambia la VELOCIDAD.",
          },
          {
            id: "edm-up-fated-shot",
            name: "Disparo predestinado",
            englishName: "Fated Shot",
            text: "Una vez por punto de inflexión, con el rifle largo: o el objetivo no puede estar oscurecido, o los amigos en control del enemigo no impiden elegirlo.",
          },
          {
            id: "edm-up-nexus-sentinel",
            name: "Centinela del nexo",
            englishName: "Nexus Sentinel",
            text: "Una vez por punto de inflexión puede hacer Guardia en cualquier killzone si tiene VELOCIDAD 3-; sus disparos a quemarropa desde Guardia no empeoran el Impacto.",
          },
          {
            id: "edm-up-gloaming-mantle",
            name: "Manto del ocaso",
            englishName: "Gloaming Mantle",
            text: "Si le disparan desde más de 8\": sin salvación por cobertura retiene un dado de defensa como normal; con cobertura, como crítico.",
          },
        ],
      },
      {
        templateId: "stonesinger",
        title: "Mejoras: Cantor de Piedras",
        options: [
          {
            id: "edm-up-wails",
            name: "Lamentos del mundo",
            englishName: "Wails of the World",
            text: "PSÍQUICA. Enemigo visible y enemigos a 2\" de él: -2\" de Mov hasta el final de su siguiente activación; luego 2D3 a cada uno, daño igual al resultado menos su nuevo Mov. No afecta a MONTADOS. No en control de enemigos; una vez por punto de inflexión.",
          },
          {
            id: "edm-up-sow-the-seeds",
            name: "Sembrar las semillas",
            englishName: "Sow the Seeds",
            text: "Una vez por punto de inflexión, antes o después de una acción, elige un objetivo que controle: lo disputa y controla con LPA 1 hasta que caiga, repita la mejora o un enemigo lo controle.",
          },
          {
            id: "edm-up-pale-moon",
            name: "Purificación de la luna pálida",
            englishName: "Cleansing of the Pale Moon",
            text: "PSÍQUICA. Quita un efecto o cambio de atributo de un Maestro Dragón amigo visible (no devuelve heridas). No en control de enemigos; puede repetirse en el mismo punto de inflexión.",
          },
          {
            id: "edm-up-winds-grace",
            name: "Gracia del viento",
            englishName: "Wind's Grace",
            text: "PSÍQUICA. Un Maestro Dragón amigo visible sube un nivel de VELOCIDAD hasta la primera activación de este operativo en el siguiente punto de inflexión (o hasta que caiga o se repita la acción). Mismas restricciones.",
          },
          {
            id: "edm-up-earthen-wrath",
            name: "Ira de la tierra",
            englishName: "Earthen Wrath",
            text: "Arma a distancia Ira de la tierra (4 ataques, 3+, daño 4/3, Devastadora 2, Saturación). Gana Letal 5+ si el objetivo está a cubierto.",
          },
        ],
      },
    ],
    equipment: [
      {
        id: "edm-dragonscale-mesh",
        name: "Malla de escamas de dragón",
        englishName: "Dragonscale Mesh",
        text: "Una vez por punto de inflexión, cuando disparen a un agente montado tuyo, al tirar los dados de defensa puedes retener uno de tus éxitos normales como crítico.",
      },
      {
        id: "edm-clan-talismans",
        name: "Talismanes del clan",
        englishName: "Clan Talismans",
        text: "Una vez por punto de inflexión, cuando un agente montado tuyo dispare, combata o replique, si sacas dos o más fallos puedes descartar uno para retener otro como éxito normal.",
      },
      {
        id: "edm-lileathan-crystal-matrices",
        name: "Matrices de cristal de Lileath",
        englishName: "Lileathan Crystal Matrices",
        text: "Una vez por punto de inflexión, cuando un agente tuyo dispare con la carabina solar o un perfil de su rifle largo, el arma gana Penetración 1 hasta el final de la activación.",
      },
      {
        id: "edm-spirit-stones",
        name: "Piedras espirituales",
        englishName: "Spirit Stones",
        text: "Cada vez que incapaciten a un agente montado tuyo, ganas 1 PM.",
      },
    ],
  },
  goremongers: {
    equipment: [
      {
        id: "gm-chaos-sigil",
        name: "Sigilo del Caos",
        englishName: "Chaos Sigil",
        text: "Una vez por punto de inflexión, cuando disparen a un agente tuyo, al empezar la tirada de defensa puedes empeorar en 1 la Penetración del arma en esa secuencia (Penetración 1 se ignora).",
      },
      {
        id: "gm-wrist-chains",
        name: "Cadenas de muñeca",
        englishName: "Wrist Chains",
        text: 'Una vez por punto de inflexión, al elegir arma para Disparar, hasta el final de la acción estas armas cuerpo a cuerpo cuentan como armas a distancia con Alcance 2": Hoja sierra, Guja sierra, Gran hacha sierra (ignorando Brutal) y Picos desgarradores. Conservan Equilibrado o Implacable si los tienen por Violencia Potenciada.',
      },
      {
        id: "gm-gory-totem",
        name: "Tótem sangriento",
        englishName: "Gory Totem",
        text: 'Antes de la batalla puedes colocar 1 marcador totalmente en tu territorio, a más de 2" de otros marcadores (salvo tu Cadáver sangriento). Un enemigo a 3" o menos de él no puede repetir dados de ataque al disparar, combatir o replicar.',
      },
      {
        id: "gm-bloody-cadaver",
        name: "Cadáver sangriento",
        englishName: "Bloody Cadaver",
        text: 'Antes de la batalla puedes colocar 1 marcador totalmente en tu territorio, a más de 2" de otros marcadores (salvo tu Tótem sangriento). Tus agentes pueden hacer Recoger marcador con él. En el paso de Preparación puedes subir el Tanque de Sangre de un agente tuyo que lo controle, si no está en la zona de control de un enemigo.',
      },
    ],
  },
  "hernkyn-yaegirs": {
    equipment: [
      {
        id: "hy-stabilised-bolt-shells",
        name: "Proyectiles bólter estabilizados",
        englishName: "Stabilised Bolt Shells",
        text: "Hasta dos veces por punto de inflexión, al Disparar con la Escopeta bólter (largo alcance): hasta el final de la acción mejora 1 su Impacto, suma 1 a ambos daños y gana Preciso 1.",
      },
      {
        id: "hy-firestorm-bolt-shells",
        name: "Proyectiles de tormenta de fuego",
        englishName: "Firestorm Bolt Shells",
        text: 'Una vez por punto de inflexión, al Disparar con la Escopeta bólter (corto alcance): hasta el final de la acción tiene Área 1".',
      },
      {
        id: "hy-plasma-knives",
        name: "Cuchillos de plasma",
        englishName: "Plasma Knives",
        text: "Tus Yaegirs tienen el cuchillo de plasma, arma cuerpo a cuerpo: 3 ataques, Impacto 4+, daño 3/5, Letal 5+. Quien ya lo tenga con mejores atributos usa el suyo, que gana Equilibrado durante la batalla.",
      },
      {
        id: "hy-kv-ceramide-undersuit",
        name: "Malla de KV-ceramida",
        englishName: "KV-Ceramide Undersuit",
        text: "Cuando disparen a un agente tuyo con un arma de Área o Ráfaga, puedes repetir un dado de defensa. Además, la regla Devastadora con distancia solo les afecta si son el objetivo.",
      },
    ],
  },
  "inquisitorial-agents": {
    equipment: [
      {
        id: "ia-inquisitorial-rosette",
        name: "Roseta inquisitorial",
        englishName: "Inquisitorial Rosette",
        text: "Una vez por batalla, al activar un agente tuyo, si usaste el ardid Presa en este punto de inflexión, puedes elegir un nuevo enemigo como presa hasta que termine.",
      },
      {
        id: "ia-combat-daggers",
        name: "Dagas de combate",
        englishName: "Combat Daggers",
        text: "Tus agentes tienen la daga de combate, arma cuerpo a cuerpo: 3 ataques, Impacto 4+, daño 3/4. Una Hermana del Silencio suma 1 ataque al usarla.",
      },
      {
        id: "ia-armoured-bodysuits",
        name: "Trajes blindados",
        englishName: "Armoured Bodysuits",
        text: "Cuando disparen a un agente tuyo con Salvación 5+ (salvo el Cráneo-Tomo), puedes retener un resultado de 4 en defensa como éxito normal.",
      },
      {
        id: "ia-servo-skull",
        name: "Servocráneo",
        englishName: "Servo-Skull",
        text: "Una vez por batalla, un agente tuyo puede hacer una acción de misión por 1 PA menos.",
      },
    ],
  },
  "legion-of-the-damned": {
    equipment: [
      {
        id: "lod-gheist-shells",
        name: "Proyectiles fantasma",
        englishName: "Gheist Shells",
        text: 'Una vez por punto de inflexión, al Disparar con pistola bólter o bólter: hasta el final de la acción el arma tiene Saturación y 1" Devastadora 1.',
      },
      {
        id: "lod-imperial-tarot-scryer",
        name: "Tarot imperial",
        englishName: "Imperial Tarot Scryer",
        text: "En el paso de Preparación de cada fase de Estrategia tira 3D6: si dos o más resultados coinciden, ganas 1 PM. Después, si coincidieron los tres o ya ganaste 2 PM así, no puedes volver a usarlo en la batalla.",
      },
      {
        id: "lod-ghostly-flames",
        name: "Llamas fantasmales",
        englishName: "Ghostly Flames",
        text: "Una vez por punto de inflexión, cuando un enemigo termine de Cargar con agentes tuyos en su zona de control, puedes infligirle 1D3 de daño.",
      },
      {
        id: "lod-seals-of-execration",
        name: "Sellos de execración",
        englishName: "Seals of Execration",
        text: "Una vez por punto de inflexión, cuando un agente tuyo dispare, combata o replique, si sacas dos o más fallos puedes descartar uno para retener otro como éxito normal.",
      },
    ],
  },
  mandrakes: {
    equipment: [
      {
        id: "mk-chain-snare",
        name: "Lazo de cadenas",
        englishName: "Chain Snare",
        text: "Cuando un enemigo vaya a Retroceder desde la zona de control de un agente tuyo que no tenga otros enemigos en la suya, puedes tirar 2D6 (1D6 si el enemigo tiene más Heridas que él): con algún 4+ no puede hacerlo en esa activación o contraacción, sin gastar PA, y no puedes volver a usarlo en este punto de inflexión.",
      },
      {
        id: "mk-shadow-glyph",
        name: "Glifo de sombra",
        englishName: "Shadow Glyph",
        text: 'Una vez por punto de inflexión, al activar un agente tuyo en sombra: hasta su siguiente activación, mientras tenga la orden Oculto y esté en cobertura no puede ser objetivo salvo a 2" o menos. Prevalece sobre las demás reglas.',
      },
      {
        id: "mk-soul-gem",
        name: "Gema de almas",
        englishName: "Soul Gem",
        text: 'Una vez por punto de inflexión, al Disparar con la Ráfaga funesta: hasta el final de la acción tiene Área 1".',
      },
      {
        id: "mk-bone-darts",
        name: "Dardos de hueso",
        englishName: "Bone Darts",
        text: 'Una vez por punto de inflexión, un agente tuyo puede usar el dardo de hueso, arma a distancia: 4 ataques, Impacto 3+, daño 2/4, Alcance 6", Desgarradora, Silenciosa.',
      },
    ],
  },
  murderwing: {
    equipment: [
      {
        id: "mw-clawed-armour",
        name: "Armadura con garras",
        englishName: "Clawed Armour",
        text: "Tus agentes tienen la acción de impulso Carga con garras (0 PA), que se hace durante una Carga tras colocarse por impulso: inflige 1 de daño a un enemigo en su zona de control y la Carga termina.",
      },
      {
        id: "mw-warp-fuel",
        name: "Combustible disforme",
        englishName: "Warp Fuel",
        text: 'Una vez por punto de inflexión, cuando un enemigo termine de Retroceder en su activación y al empezar la acción hubiera un agente tuyo en su zona de control, uno de esos agentes puede Reposicionar o Cargar gratis, usando como máximo 3" de movimiento.',
      },
      {
        id: "mw-bladefins",
        name: "Aletas cortantes",
        englishName: "Bladefins",
        text: "Tus agentes tienen la acción de impulso Corte desde arriba (1 PA), que se hace al Retroceder o Reposicionar tras colocarse por impulso: inflige 1D3+1 de daño a un enemigo en su zona de impulso.",
      },
      {
        id: "mw-vox-casters",
        name: "Vocotransmisores",
        englishName: "Vox-casters",
        text: 'Una vez por punto de inflexión, un agente tuyo sin la orden Oculto puede hacer Grito de vox (1 PA): por cada enemigo a 2" o menos tira 1D6; con 3+ resta 1 a su LPA hasta el final de su siguiente activación.',
      },
    ],
  },
  "nemesis-claw": {
    equipment: [
      {
        id: "nc-chain-snare",
        name: "Lazo de cadenas",
        englishName: "Chain Snare",
        text: "Cuando un enemigo vaya a Retroceder desde la zona de control de un agente tuyo que no tenga otros enemigos en la suya, puedes tirar 2D6 (1D6 si el enemigo tiene más Heridas que él): con algún 4+ no puede hacerlo en esa activación o contraacción, sin gastar PA, y no puedes volver a usarlo en este punto de inflexión.",
      },
      {
        id: "nc-grisly-trophy",
        name: "Trofeo macabro",
        englishName: "Grisly Trophy",
        text: 'Una vez por batalla, cuando un agente tuyo incapacite a un enemigo a 2" o menos, puede ganar una ficha de Trofeo macabro. Los enemigos visibles y a 2" o menos de quien la tenga restan 1 a los Ataques de sus armas.',
      },
      {
        id: "nc-flayed-skin",
        name: "Piel desollada",
        englishName: "Flayed Skin",
        text: 'Un enemigo que dispare, combata o replique contra un agente tuyo a 2" o menos de él no puede repetir sus resultados de 1 en los dados de ataque.',
      },
      {
        id: "nc-comms-jammers",
        name: "Inhibidores de comunicaciones",
        englishName: "Comms Jammers",
        text: 'No se puede sumar LPA a un enemigo que esté a 3" o menos de un agente tuyo. No afecta a cambios ya aplicados.',
      },
    ],
  },
  "nobz-mob": {
    equipment: [
      {
        id: "nm-bosspoles",
        name: "Estandartes de jefe",
        englishName: "Bosspoles",
        text: "Puedes ignorar los cambios al LPA de tus agentes (salvo Grots) y el Impacto de sus armas no puede ser peor que 5+.",
      },
      {
        id: "nm-skav-squig",
        name: "Garrapato rastreador",
        englishName: "Skav Squig",
        text: 'Cuando se active un enemigo visible y a 6" o menos de un agente tuyo (salvo Grots), puedes tirar 1D6: si supera su LPA, resta 1 a su LPA hasta el final de esa activación y no puedes volver a usarlo en la batalla.',
      },
      {
        id: "nm-mek-speshul",
        name: "Especial del mek",
        englishName: "Mek Speshul",
        text: "Una vez por punto de inflexión, al Disparar con un arma akribilladora (salvo el gran akribillador kustom) o una piztola: hasta el final de la acción suma 1 a ambos daños, y por cada dado de ataque que descartes como fallo el tirador sufre 1 de daño al terminar. No se usa al repetir la secuencia con la regla ¡Déjame probar esa! del Grot Pistolero.",
      },
      {
        id: "nm-eavy-armour",
        name: "Armadura pesada",
        englishName: "'Eavy Armour",
        text: 'Tus agentes (salvo Grots) restan 1" a su Movimiento y mejoran 1 su Salvación.',
      },
    ],
  },
  ratlings: {
    equipment: [
      {
        id: "rat-stolen-goods",
        name: "Bienes robados",
        englishName: "Stolen Goods",
        text: "Al terminar la selección de agentes tira 1D3: con 1 pierdes 1 PM, con 2 ganas 1 PM y con 3 tu rival pierde 1 PM.",
      },
      {
        id: "rat-improvised-armour",
        name: "Armadura improvisada",
        englishName: "Improvised Armour",
        text: "Al disparar a tu Bullgryn u Ogryn, sus dados de defensa de 5+ son críticos.",
      },
      {
        id: "rat-purloined-rations",
        name: "Raciones sustraídas",
        englishName: "Purloined Rations",
        text: "Una vez por punto de inflexión, tras tirar los dados de ataque al disparar con un rifle, puedes mejorar 1 su Impacto hasta el final de la secuencia.",
      },
      {
        id: "rat-lucky-round",
        name: "Bala de la suerte",
        englishName: "Lucky Round",
        text: "Una vez por punto de inflexión, tras tirar los dados de ataque al disparar con un rifle, el arma gana Severo hasta el final de la secuencia.",
      },
    ],
  },
  raveners: {
    equipment: [
      {
        id: "rav-chromatospore-camouflage",
        name: "Camuflaje cromatósporo",
        englishName: "Chromatospore Camouflage",
        text: "Al disparar a un agente tuyo, si puede retener salvaciones por cobertura, retiene una más. No se suma a la cobertura mejorada por terreno elevado.",
      },
      {
        id: "rav-heightened-senses",
        name: "Sentidos agudizados",
        englishName: "Heightened Senses",
        text: 'Una vez por batalla, tras tirar por la iniciativa, si tienes un agente bajo tierra y hay un enemigo a 5" o menos de tu túnel, puedes repetir tu dado.',
      },
      {
        id: "rav-acid-blood",
        name: "Sangre ácida",
        englishName: "Acid Blood",
        text: "Cuando un agente tuyo combata o replique y un dado de ataque le inflija daño, tira 1D6: con 5+ inflige 1 de daño al enemigo de esa secuencia.",
      },
      {
        id: "rav-metamorphic-flesh",
        name: "Carne metamórfica",
        englishName: "Metamorphic Flesh",
        text: "Cada vez que un agente tuyo se activa, recupera hasta 1D3 heridas.",
      },
    ],
  },
  sanctifiers: {
    equipment: [
      {
        id: "san-sanctification-orbs",
        name: "Orbes de santificación",
        englishName: "Sanctification Orbs",
        text: 'Una vez por punto de inflexión, un agente tuyo (salvo Querubín, Asesina del Culto de la Muerte y Milagrista), sin enemigos en su zona de control, puede lanzar un orbe (1 PA): elige un enemigo visible a 6" o menos; él y cada otro enemigo a 1" o menos de él tiran 1D6 y con 3+ ganan una ficha de Empapado. Contra ellos tus armas con Llamarada tienen Buscar; la ficha se retira tras usar contra él un arma con Llamarada.',
      },
      {
        id: "san-imperial-cult-symbols",
        name: "Símbolos del culto imperial",
        englishName: "Imperial Cult Symbols",
        text: "Una vez por punto de inflexión, cuando disparen a un agente tuyo que se beneficie del Sermón, al recoger los dados de defensa puedes convertir un crítico retenido del atacante en éxito normal (las reglas de arma ya resueltas no cambian).",
      },
      {
        id: "san-purity-seals",
        name: "Sellos de pureza",
        englishName: "Purity Seals",
        text: "Una vez por punto de inflexión, cuando un agente tuyo dispare o combata, si sacas dos o más fallos puedes descartar uno para retener otro como éxito normal.",
      },
      {
        id: "san-ecclesiarchy-texts",
        name: "Textos de la Eclesiarquía",
        englishName: "Ecclesiarchy Texts",
        text: "En el paso de Preparación de cada fase de Estrategia tira 3D6: si el resultado es menor que las heridas que le quedan a un Orador tuyo, ganas 1 PM. Se tira antes de los gambitos, así que sin Orador en ese momento no se usa.",
      },
    ],
  },
  "scout-squad": {
    equipment: [
      {
        id: "sc-camo-cloak",
        name: "Capa de camuflaje",
        englishName: "Camo Cloak",
        text: "Al disparar a un agente tuyo (salvo el Francotirador), si puede retener salvaciones por cobertura, retiene una más. No se suma a la cobertura mejorada por terreno elevado.",
      },
      {
        id: "sc-targeting-oculars",
        name: "Oculares de puntería",
        englishName: "Targeting Oculars",
        text: "Hasta dos veces por punto de inflexión, al Disparar y elegir blanco: hasta el final de la acción las armas a distancia del agente tienen Letal 5+ y Saturación.",
      },
      {
        id: "sc-combat-blades",
        name: "Hojas de combate",
        englishName: "Combat Blades",
        text: "Tus agentes tienen la hoja de combate, arma cuerpo a cuerpo: 3 ataques, Impacto 3+, daño 4/5. Quien ya la tenga con mejores atributos usa la suya.",
      },
      {
        id: "sc-tactical-vox-link",
        name: "Enlace vox táctico",
        englishName: "Tactical Vox-Link",
        text: "Una vez por punto de inflexión, si tu Sargento está en el killzone, puedes usar el ardid Entrenamiento Astartes o Aspirante Envalentonado por 0 PM.",
      },
    ],
  },
  "spectre-squad": {
    equipment: [
      {
        id: "sp-starshell-flare",
        name: "Bengala",
        englishName: "Starshell Flare",
        text: "Gambito estratégico: un agente tuyo hace gratis la acción de granada aturdidora, sin que cuente para sus límites. Cuando con este gambito cambie el LPA de un enemigo, no puedes volver a usar este equipo en la batalla.",
      },
      {
        id: "sp-advanced-camouflage",
        name: "Camuflaje avanzado",
        englishName: "Advanced Camouflage",
        text: 'Tus agentes (salvo la Baliza Repetidora de Vox) tienen la acción Camuflaje avanzado (1 PA): hasta su siguiente activación, mientras tengan la orden Oculto y estén en cobertura no pueden ser objetivo salvo a 2" o menos. No pueden hacerla si son visibles para un enemigo a 3" o menos.',
      },
      {
        id: "sp-sniper-overwatch",
        name: "Vigilancia de francotirador",
        englishName: "Sniper Overwatch",
        text: "Una vez por punto de inflexión, un agente tuyo puede usar esta arma a distancia: 4 ataques, Impacto 3+, daño 3/3, Devastadora 2, Pesada (solo Carrera), Saturación, Silenciosa.",
      },
      {
        id: "sp-tvid-feed-triangulation",
        name: "Triangulación tvid",
        englishName: "Tvid-Feed Triangulation",
        text: 'Una vez por punto de inflexión, al Disparar y elegir blanco, este no puede estar oscurecido si también es blanco válido para otro agente tuyo o está a 6" o menos de tu Baliza Repetidora de Vox.',
      },
    ],
  },
  "tempestus-aquilons": {
    equipment: [
      {
        id: "ta-tempestus-daggers",
        name: "Dagas Tempestus",
        englishName: "Tempestus Daggers",
        text: "Tus agentes (salvo la Servotorreta) tienen la daga Tempestus, arma cuerpo a cuerpo: 3 ataques, Impacto 4+, daño 3/4.",
      },
      {
        id: "ta-combat-stimms",
        name: "Estimulantes de combate",
        englishName: "Combat Stimms",
        text: "Puedes ignorar los cambios al Movimiento de tus agentes por estar Heridos.",
      },
      {
        id: "ta-drop-augury",
        name: "Augurio de descenso",
        englishName: "Drop Augury",
        text: "Una vez por batalla, al activar un agente tuyo que sigue arriba, antes de gastarlo o aterrizar, puedes mover de nuevo uno de tus marcadores de Descenso, sin acercarlo a la zona de despliegue rival.",
      },
      {
        id: "ta-remote-overseer",
        name: "Supervisor remoto",
        englishName: "Remote Overseer",
        text: "Una vez por batalla, tras tirar por la iniciativa, puedes repetir tu dado.",
      },
    ],
  },
  "vespid-stingwings": {
    equipment: [
      {
        id: "vs-neurostimulant",
        name: "Neuroestimulante",
        englishName: "Neurostimulant",
        text: "En el paso de Preparación, al determinar cuántos puntos de Comunión ganas, puedes tirar dos D3 y quedarte con uno.",
      },
      {
        id: "vs-convergence-stimulant",
        name: "Estimulante de convergencia",
        englishName: "Convergence Stimulant",
        text: "Una vez por punto de inflexión, un agente tuyo puede hacer Recoger marcador o una acción de misión sin que gastes un punto de Comunión.",
      },
      {
        id: "vs-accelerant-stimulant",
        name: "Estimulante acelerante",
        englishName: "Accelerant Stimulant",
        text: 'Cuando un agente tuyo (salvo el Dron) Cargue o Corra, puede mover 1" más; si usa VOLAR, puedes colocarlo 1" más lejos.',
      },
      {
        id: "vs-aggression-stimulant",
        name: "Estimulante de agresión",
        englishName: "Aggression Stimulant",
        text: "Cuando un agente tuyo (salvo el Dron) combata, sus armas cuerpo a cuerpo tienen Incesante.",
      },
    ],
  },
  "wolf-scouts": {
    equipment: [
      {
        id: "ws-wolfteeth-necklaces",
        name: "Collares de colmillos",
        englishName: "Wolfteeth Necklaces",
        text: "Una vez por punto de inflexión, cuando un agente tuyo (salvo el Lobo Fenrisiano) dispare, combata o replique, si sacas dos o más fallos puedes descartar uno para retener otro como éxito normal.",
      },
      {
        id: "ws-talismanic-trophies",
        name: "Trofeos talismánicos",
        englishName: "Talismanic Trophies",
        text: "Cuando un agente tuyo (salvo el Lobo Fenrisiano) totalmente en tu TORMENTA combata o replique, puedes restar 1 al daño que le inflija un éxito normal.",
      },
      {
        id: "ws-frost-weapons",
        name: "Armas de escarcha",
        englishName: "Frost Weapons",
        text: "Mientras un agente tuyo esté totalmente en tu TORMENTA, su hoja de combate (si la tiene) tiene Letal 5+.",
      },
      {
        id: "ws-runic-charms",
        name: "Amuletos rúnicos",
        englishName: "Runic Charms",
        text: "Una vez por punto de inflexión, cuando disparen a un agente tuyo (salvo el Lobo Fenrisiano) totalmente en tu TORMENTA, al empezar la tirada de defensa puedes empeorar en 1 la Penetración del arma en esa secuencia (Penetración 1 se ignora).",
      },
    ],
  },
  "wrecka-krew": {
    equipment: [
      {
        id: "wk-engine-oil",
        name: "Aceite de motor",
        englishName: "Engine Oil",
        text: "Una vez por punto de inflexión, al activar un agente tuyo (salvo el Garrapato Bomba), hasta el final de la activación puedes ignorar los cambios a sus estadísticas por estar Herido, incluidas las de sus armas.",
      },
      {
        id: "wk-glyphs",
        name: "Glifos",
        englishName: "Glyphs",
        text: "Al elegirlo, elige también el ardid ¡Waaagh! o Destrucción: la primera vez que lo uses en la batalla cuesta 0 PM; las siguientes cuesta 0 PM si tienes algún punto Wrecka.",
      },
      {
        id: "wk-drill-rokkits",
        name: "Kohetes taladro",
        englishName: "Drill Rokkits",
        text: "Una vez por punto de inflexión, al Disparar con un Lanzakohetez o Lanzakohetez pesado: hasta el final de la acción el arma pierde Área y tiene Penetración 1.",
      },
      {
        id: "wk-extra-armour",
        name: "Blindaje extra",
        englishName: "Extra Armour",
        text: 'Tus agentes (salvo el Garrapato Bomba) restan 1" a su Movimiento y mejoran 1 su Salvación. No se suma a la mejora de la Barricada portátil.',
      },
    ],
  },
  "xv26-stealth-battlesuits": {
    equipment: [
      {
        id: "xv-advanced-blacksun-filters",
        name: "Filtros Sol Negro avanzados",
        englishName: "Advanced Blacksun Filters",
        text: "Cuando un agente tuyo dispare a un enemigo oscurecido, no tienes que descartar un éxito por ello. El resto de efectos de estar oscurecido se aplica.",
      },
      {
        id: "xv-hardwired-target-locks",
        name: "Fijadores de objetivo",
        englishName: "Hardwired Target Locks",
        text: 'Cuando puedas contraactuar, puede hacerlo un agente tuyo con la orden Oculto a más de 3" de los enemigos: antes cambia su orden a En guardia y en esa contraacción solo puede Disparar.',
      },
      {
        id: "xv-multitrackers",
        name: "Multirrastreadores XV26",
        englishName: "XV26 Multitrackers",
        text: 'Una vez por punto de inflexión, al Disparar con el cañón rotativo (barrido): hasta el final de la acción tiene Ráfaga 2", o Ráfaga 3" sin poder elegir más de un blanco secundario.',
      },
      {
        id: "xv-counter-network-jammers",
        name: "Inhibidores de red",
        englishName: "Counter-Network Jammers",
        text: 'Gambito estratégico: elige un marcador de objetivo o de misión. Hasta el final del punto de inflexión, al determinar su control, el LPA total enemigo que lo disputa cuenta 1 menos si alguno de esos enemigos está a 3" o menos de agentes tuyos. No es un cambio de LPA, así que se acumula con ellos.',
      },
    ],
  },
  "elucidian-starstriders": {
    equipment: [
      {
        id: "es-armoured-undersuit",
        name: "Mono blindado",
        englishName: "Armoured Undersuit",
        text: "Cuando disparan a un agente tuyo con Salvación 5+ (salvo el Cánido), puedes retener un resultado de 4 en defensa como éxito normal.",
      },
      {
        id: "es-hot-shot-capacitor-packs",
        name: "Condensadores de alta potencia",
        englishName: "Hot Shot Capacitor Packs",
        text: "Hasta dos veces por punto de inflexión, al Disparar con pistola láser, rifle láser o pistola láser reliquia: hasta el final del punto de inflexión suma 1 a ambos daños de esa arma, que tiene Sobrecalentamiento y Críticos de penetración 1.",
      },
      {
        id: "es-improved-coordinates-uplink",
        name: "Enlace de coordenadas mejorado",
        englishName: "Improved Coordinates Uplink",
        text: "Al usar un apoyo de la nave, si el blanco está a 6\" o menos de un agente NAVIS tuyo, el blanco no puede estar oscurecido y el arma tiene Saturación.",
      },
      {
        id: "es-rapid-gunnery",
        name: "Artillería rápida",
        englishName: "Rapid Gunnery",
        text: "Una vez por batalla, al elegir un apoyo de la nave, puedes elegir uno que ya se haya usado.",
      },
    ],
  },
  "gellerpox-infected": {
    choices: [
      {
        id: "techno-curse",
        title: "Tecnomaldición",
        hint: "Elige una al terminar de elegir agentes.",
        options: [
          {
            id: "gp-barrelwarp",
            name: "Deformacañones",
            englishName: "Barrelwarp",
            text: "Enemigos a 2\" o menos de un agente tuyo (salvo Alimañas), o a 3\" de un Glitchling: 1 Ataque menos en sus armas a distancia.",
          },
          {
            id: "gp-screaming-rustspikes",
            name: "Púas chirriantes",
            englishName: "Screaming Rustspikes",
            text: "Enemigos en la zona de control de un agente tuyo (salvo Alimañas): si combaten o replican contra ti y descartan algún fallo, sufren 1 de daño.",
          },
          {
            id: "gp-viral-vox-static",
            name: "Estática vox viral",
            englishName: "Viral Vox-static",
            text: "Enemigos a 3\" o menos de un agente tuyo (salvo Alimañas), o a 4\" de un Glitchling: no se les puede sumar LPA.",
          },
        ],
      },
    ],
    equipment: [
      {
        id: "gp-mutoid-vermin",
        name: "Alimañas mutoides",
        englishName: "Mutoid Vermin",
        text: "Al revelarlo, sumas cuatro agentes de Alimañas mutoides a tu comando para la batalla.",
      },
      {
        id: "gp-polluted-stockpile",
        name: "Arsenal contaminado",
        englishName: "Polluted Stockpile",
        text: "Al revelarlo tira 2D6: con 7+ retiras tú una opción de equipo del rival; si no, la retira él de las suyas. No puede volver a elegirla en la secuencia de partida. No puedes elegir esta opción después de elegir agentes.",
      },
      {
        id: "gp-mutated-symptoms",
        name: "Síntomas mutados",
        englishName: "Mutated Symptoms",
        text: "Una vez por batalla, al activar un agente tuyo, gana una Tecnomaldición adicional, distinta de la elegida, hasta el final del punto de inflexión. Las reglas que mencionan a un enemigo afectado por tu Tecnomaldición también cuentan la adicional.",
      },
      {
        id: "gp-plague-bellows",
        name: "Fuelles de plaga",
        englishName: "Plague Bellows",
        text: "Cuando disparan a un Hulk Pesadilla tuyo desde más de 6\", puedes retener un resultado de 3 en defensa como éxito normal.",
      },
    ],
  },
  "blooded": {
    equipment: [
      {
        id: "bl-chaos-sigil",
        name: "Sigilo del Caos",
        englishName: "Chaos Sigil",
        text: "El ardid de tiroteo Recompensa ganada te cuesta 0 PM.",
      },
      {
        id: "bl-sinister-trophies",
        name: "Trofeos siniestros",
        englishName: "Sinister Trophies",
        text: "Cuando un enemigo a 2\" o menos dispara, combate o replica contra un agente tuyo con ficha Sangrienta, el rival no puede repetir sus resultados de 1.",
      },
      {
        id: "bl-symbols-of-bloody-worship",
        name: "Símbolos de culto sangriento",
        englishName: "Symbols of Bloody Worship",
        text: "Cuando un agente tuyo termina una acción en la que infligió daño a algún enemigo y no quedó incapacitado, recupera 1 herida.",
      },
      {
        id: "bl-wicked-blades",
        name: "Hojas perversas",
        englishName: "Wicked Blades",
        text: "Suma 1 a ambos daños de las bayonetas, bayoneta y escudo y hoja improvisada de tus agentes durante la batalla.",
      },
    ],
  },
  "exaction-squad": {
    equipment: [
      {
        id: "ex-reinforced-mirror-visor",
        name: "Visor espejo reforzado",
        englishName: "Reinforced Mirror-Visor",
        text: "Puedes ignorar los cambios al LPA de tus agentes y no les afecta el Choque de las armas enemigas.",
      },
      {
        id: "ex-manacles",
        name: "Grilletes",
        englishName: "Manacles",
        text: "Cuando un enemigo fuese a Retroceder estando en la zona de control de un agente tuyo sin otros enemigos en ella, tira 2D6 (1D6 si el enemigo tiene más Heridas que tu agente): con algún 4+, no puede hacer esa acción en esa activación o contraacción (sin gastar PA) y no puedes volver a usarlo en este punto de inflexión.",
      },
      {
        id: "ex-strobing-phosphor-lumen",
        name: "Lumen estroboscópico",
        englishName: "Strobing Phosphor-Lumen",
        text: "Cuando un enemigo a 2\" o menos dispara, combate o replica contra un agente tuyo, el rival no puede repetir sus resultados de 1.",
      },
      {
        id: "ex-special-issue-shells",
        name: "Cartuchos especiales",
        englishName: "Special Issue Shells",
        text: "Hasta dos veces por punto de inflexión, al Disparar con escopeta de combate, escopeta de ejecutor, pistola escopeta con mira o pistola escopeta, el arma tiene hasta el final de la acción una de: Saturación; Penetración 1 (solo contra Salvación 3+ o mejor); o Ráfaga 1\" (como mucho un blanco secundario).",
      },
    ],
  },
  "death-korps": {
    equipment: [
      {
        id: "dk-chronometer",
        name: "Cronómetro",
        englishName: "Chronometer",
        text: "Una vez por batalla, gambito de estrategia en el primer o segundo punto de inflexión: cada agente tuyo totalmente en tu territorio puede Correr gratis, en el orden que quieras, acabando más cerca de la zona de despliegue o del borde rival. No se puede usar en el mismo punto de inflexión que el ardid Reagrupamiento.",
      },
      {
        id: "dk-comm-beads",
        name: "Microcomunicadores",
        englishName: "Comm-Beads",
        text: "Cuando un Maestro de Guardia o Confidente tuyo emite una orden de la Guardia, en vez de darla a los agentes a 6\" o menos, puedes elegir un agente tuyo que la reciba.",
      },
      {
        id: "dk-hand-axes",
        name: "Hachas de mano",
        englishName: "Hand Axes",
        text: "Tus agentes tienen el hacha de mano, arma cuerpo a cuerpo: 3 ataques, Impacto 4+, daño 3/4.",
      },
      {
        id: "dk-gas-bombardment",
        name: "Bombardeo de gas",
        englishName: "Gas Bombardment",
        text: "Una vez por batalla, gambito de estrategia: coloca tu marcador de Gas (no bajo terreno Vantage). Mientras un agente esté a 3\" o menos, resta 1 a su LPA. Se retira en el paso de Preparación de la siguiente fase de Estrategia.",
      },
    ],
  },
  "hunter-clade": {
    choices: [
      {
        id: "primary-mode",
        title: "Modo primario",
        hint: "El Imperativo al que una vez por batalla puedes quitar la penalización.",
        options: [
          {
            id: "hc-protector",
            name: "Protector",
            englishName: "Protector Imperative",
            text: "A distancia Incesante; cuerpo a cuerpo, 1 peor de Impacto.",
          },
          {
            id: "hc-conqueror",
            name: "Conquistador",
            englishName: "Conqueror Imperative",
            text: "Cuerpo a cuerpo Incesante; a distancia, 1 peor de Impacto.",
          },
          {
            id: "hc-bulwark",
            name: "Baluarte",
            englishName: "Bulwark Imperative",
            text: "Daño Normal de 3 o más, 1 menor; 1\" menos de Movimiento.",
          },
          {
            id: "hc-aggressor",
            name: "Agresor",
            englishName: "Aggressor Imperative",
            text: "1\" más de Movimiento; 1 peor de Salvación.",
          },
        ],
      },
    ],
    equipment: [
      {
        id: "hc-rad-bombardment",
        name: "Bombardeo radiactivo",
        englishName: "Rad Bombardment",
        text: "Una vez por batalla, gambito de estrategia a partir del segundo punto de inflexión: elige un marcador de objetivo o la zona de despliegue rival. Por cada enemigo en la zona de control del objetivo o dentro de la zona, tira 1D6 (resta 1 si alguna parte de su peana está bajo terreno Vantage): con 4+, resta 1 a su LPA hasta el final de su próxima activación; con 6, además sufre 1D3 de daño.",
      },
      {
        id: "hc-redundancy-systems",
        name: "Sistemas redundantes",
        englishName: "Redundancy Systems",
        text: "Una vez por punto de inflexión, al activar un agente tuyo fuera de la zona de control enemiga, recupera hasta D3+2 heridas.",
      },
      {
        id: "hc-refractor-field",
        name: "Campo refractor",
        englishName: "Refractor Field",
        text: "Una vez por punto de inflexión, cuando disparan a un agente tuyo, al empezar a tirar la defensa: la Penetración del arma empeora 1 hasta el final de la secuencia (Penetración 1 se ignora).",
      },
      {
        id: "hc-extremis-mind-link",
        name: "Vínculo mental extremis",
        englishName: "Extremis Mind-Link",
        text: "Una vez por batalla, usas Edicto de control por 0 PM y activas a los dos agentes a la vez, completando sus acciones en cualquier orden.",
      },
    ],
  },
  "kommandos": {
    equipment: [
      {
        id: "km-choppas",
        name: "Choppas",
        englishName: "Choppas",
        text: "Tus agentes (salvo Bomb Squig y Grot) tienen la choppa, arma cuerpo a cuerpo: 3 ataques, Impacto 3+, daño 4/5. Quien ya tenga una mejor usa la suya.",
      },
      {
        id: "km-dynamite",
        name: "Dinamita",
        englishName: "Dynamite",
        text: "Una vez por batalla, un agente tuyo (salvo Bomb Squig y Grot) usa: 5 ataques, Impacto 4+, daño 4/5, Alcance 4\", Área 1\", Pesada (solo Reposicionar), Saturación.",
      },
      {
        id: "km-harpoon",
        name: "Arpón",
        englishName: "Harpoon",
        text: "Una vez por punto de inflexión, un agente tuyo (salvo Bomb Squig y Grot) usa: 4 ataques, Impacto 4+, daño 4/5, Alcance 8\", Letal 5+, Aturdidor.",
      },
      {
        id: "km-collapsible-stocks",
        name: "Culatas plegables",
        englishName: "Collapsible Stocks",
        text: "Quita la regla Alcance a las pistolas shokka y sluggas de tus agentes.",
      },
    ],
  },
  "legionaries": {
    equipment: [
      {
        id: "lg-warded-armour",
        name: "Armadura protegida",
        englishName: "Warded Armour",
        text: "Gambito de estrategia: elige un agente tuyo; su Salvación es 2+ hasta el paso de Preparación de la siguiente fase de Estrategia.",
      },
      {
        id: "lg-tainted-rounds",
        name: "Munición mancillada",
        englishName: "Tainted Rounds",
        text: "Una vez por punto de inflexión, al Disparar con pistola bólter o bólter, el arma tiene Desgarradora hasta el final de la acción.",
      },
      {
        id: "lg-chaos-talismans",
        name: "Talismanes del Caos",
        englishName: "Chaos Talismans",
        text: "Gambito de estrategia: elige una marca. Una vez en cada activación, cuando un agente tuyo con esa marca dispara, combate o replica y saca dos o más fallos, puede sufrir 1D3 de daño para descartar uno y retener otro como éxito normal. Si al disparar ese daño lo incapacita, la acción sigue con sus éxitos.",
      },
      {
        id: "lg-malefic-blades",
        name: "Hojas maléficas",
        englishName: "Malefic Blades",
        text: "Tus agentes tienen la hoja maléfica, arma cuerpo a cuerpo: 5 ataques, Impacto 3+, daño 3/4.",
      },
    ],
  },
  "novitiates": {
    equipment: [
      {
        id: "nv-icon-of-faith",
        name: "Icono de fe",
        englishName: "Icon of Faith",
        text: "Una vez por punto de inflexión, puedes usar hasta dos Actos de fe distintos en una misma secuencia.",
      },
      {
        id: "nv-sanctified-rounds",
        name: "Munición santificada",
        englishName: "Sanctified Rounds",
        text: "Al disparar con rifle automático, pistola automática, pistola bólter reliquia o bólter reliquia, si gastas un punto de Fe el arma tiene Críticos de penetración 1 hasta el final de la secuencia.",
      },
      {
        id: "nv-auto-chastisers",
        name: "Autocastigadores",
        englishName: "Auto-Chastisers",
        text: "Una vez por punto de inflexión, al tirar los dados de ataque de un agente tuyo, puedes infligirle 1 a 3 de daño (sin incapacitarlo) y usar gratis un Acto de fe que cueste como mucho ese daño.",
      },
      {
        id: "nv-holy-embrocations",
        name: "Ungüentos sagrados",
        englishName: "Holy Embrocations",
        text: "Puedes ignorar los cambios al Movimiento de tus agentes por estar heridos.",
      },
    ],
  },
  "pathfinders": {
    equipment: [
      {
        id: "pf-target-analysis-optic",
        name: "Óptica de análisis de blancos",
        englishName: "Target Analysis Optic",
        text: "Una vez por punto de inflexión, al Disparar (salvo Drones): si el blanco tiene alguna ficha de Marcador láser, cuenta con una más hasta el final de la acción (solo el blanco principal).",
      },
      {
        id: "pf-high-intensity-markerlight",
        name: "Marcador láser de alta intensidad",
        englishName: "High-Intensity Markerlight",
        text: "Hasta dos veces por punto de inflexión, al hacer la acción Marcador láser (salvo el MV7), el enemigo gana dos fichas en vez de una.",
      },
      {
        id: "pf-photon-grenade",
        name: "Granada de fotones",
        englishName: "Photon Grenade",
        text: "Una vez por punto de inflexión, un agente con la acción Marcador láser (salvo Drones) puede, por 1 PA y fuera de zona de control enemiga, elegir un enemigo visible y tirar 1D6: con 3+, resta 2\" a su Movimiento hasta el final de su próxima activación.",
      },
      {
        id: "pf-orbital-survey-uplink",
        name: "Enlace de reconocimiento orbital",
        englishName: "Orbital Survey Uplink",
        text: "Una vez por punto de inflexión, al hacer la acción Marcador láser puedes dar la ficha a cualquier enemigo de la zona, aunque no sea visible. No se suma al marcador de alta intensidad ni a la regla Analizar.",
      },
    ],
  },
  "phobos-strike-team": {
    equipment: [
      {
        id: "ps-purity-seals",
        name: "Sellos de pureza",
        englishName: "Purity Seals",
        text: "Una vez por punto de inflexión, cuando un agente tuyo dispara, combate o replica y sacas dos o más fallos: descarta uno para retener otro como éxito normal.",
      },
      {
        id: "ps-additional-utility-grenades",
        name: "Granadas utilitarias adicionales",
        englishName: "Additional Utility Grenades",
        text: "Eliges cuatro granadas utilitarias (humo o aturdidoras). No puedes elegir además las del equipo universal.",
      },
      {
        id: "ps-combat-blades",
        name: "Cuchillas de combate",
        englishName: "Combat Blades",
        text: "Tus agentes tienen la cuchilla de combate, arma cuerpo a cuerpo: 5 ataques, Impacto 3+, daño 3/4.",
      },
      {
        id: "ps-special-issue-ammunition",
        name: "Munición especial",
        englishName: "Special Issue Ammunition",
        text: "Una vez por punto de inflexión, al Disparar con carabina bólter, carabina de tirador u occulus: el arma tiene Penetración 1 hasta el final del punto de inflexión.",
      },
    ],
  },
  "void-dancer-troupe": {
    equipment: [
      {
        id: "vd-wraithbone-talisman",
        name: "Talismán de hueso espectral",
        englishName: "Wraithbone Talisman",
        text: "Una vez por punto de inflexión, cuando un agente tuyo dispara, combate o replica y sacas dos o más fallos: descarta uno para retener otro como éxito normal.",
      },
      {
        id: "vd-shrieker-toxin-rounds",
        name: "Munición tóxica chillona",
        englishName: "Shrieker Toxin Rounds",
        text: "Una vez por punto de inflexión, al Disparar con pistola shuriken o cañón chillón (concentrado): el arma tiene Devastadora 1 hasta el final de la acción.",
      },
      {
        id: "vd-death-mask",
        name: "Máscara mortuoria",
        englishName: "Death Mask",
        text: "Lleva una cuenta de Tragedia: suma 1 cuando cae un agente tuyo con galardón. Al llegar a 3 ganas 1 PM y se deja de contar.",
      },
      {
        id: "vd-understudys-mask",
        name: "Máscara del suplente",
        englishName: "Understudy's Mask",
        text: "Una vez por batalla, al activar un agente tuyo, si el del Papel protagonista ha caído, ese agente pasa a tener el Papel para la batalla.",
      },
    ],
  },
  "warpcoven": {
    choices: [
      {
        id: "boon-destiny",
        title: "Don de Tzeentch: Hechicero del Destino",
        hint: "Cada hechicero lleva un Don distinto para toda la batalla. Si no llevas este hechicero, elige «No lo llevo».",
        noRepeat: true,
        options: [
          {
            id: "wc-destiny-sight",
            name: "Visión incorpórea",
            englishName: "Incorporeal Sight",
            text: "Sus armas a distancia tienen Saturación; cuando dispara, los enemigos no pueden estar oscurecidos.",
          },
          {
            id: "wc-destiny-time",
            name: "Caminar en el tiempo",
            englishName: "Time-Walk",
            text: "Suma 1\" a su Movimiento.",
          },
          {
            id: "wc-destiny-echoes",
            name: "Ecos de la disformidad",
            englishName: "Echoes from the Warp",
            text: "Al contraactuar puede cambiar antes su orden.",
          },
          {
            id: "wc-destiny-swell",
            name: "Oleada disforme",
            englishName: "Warp Swell",
            text: "Suma 1 al daño Normal de sus armas cuerpo a cuerpo.",
          },
          {
            id: "wc-destiny-appendage",
            name: "Apéndice mutante",
            englishName: "Mutant Appendage",
            text: "Tener enemigos en su zona de control no le impide recoger marcadores ni hacer acciones de misión; una vez por activación hace una de ellas (o colocar marcador) por 1 PA menos.",
          },
          {
            id: "wc-destiny-flight",
            name: "Vuelo inmaterial",
            englishName: "Immaterial Flight",
            text: "Una vez por punto de inflexión, al Cargar o Reposicionar en su activación puede volar: retíralo y colócalo totalmente a su Movimiento en horizontal (sin atravesar muros ni escotillas en zonas de combate cerrado). Sin distancia extra al Cargar y, salvo al Cargar, fuera de la zona de control enemiga.",
          },
          {
            id: "wc-destiny-fate",
            name: "Giro del destino",
            englishName: "Twist of Fate",
            text: "Sus armas psíquicas a distancia tienen Críticos de penetración 1.",
          },
          {
            id: "wc-destiny-astral",
            name: "Bombardeo astral",
            englishName: "Astral Bombardment",
            text: "Un arma psíquica a distancia tiene Devastadora 1 (el rayo del destino pasa a 2\" Devastadora 2). Con tormenta de fuego o quemamentes, en cada Disparar elige Buscar (cobertura ligera) o Devastadora 1.",
          },
          {
            id: "wc-destiny-master",
            name: "Maestro del inmaterium",
            englishName: "Master of the Immaterium",
            text: "Suma 3\" a las distancias de sus acciones psíquicas (en Flujo temporal, solo al primer efecto).",
          },
          {
            id: "wc-destiny-none",
            name: "No lo llevo",
            englishName: "Not selected",
            text: "Este hechicero no está en el comando.",
          },
        ],
      },
      {
        id: "boon-tempyrion",
        title: "Don de Tzeentch: Hechicero Tempyrion",
        hint: "Cada hechicero lleva un Don distinto para toda la batalla. Si no llevas este hechicero, elige «No lo llevo».",
        noRepeat: true,
        options: [
          {
            id: "wc-tempyrion-sight",
            name: "Visión incorpórea",
            englishName: "Incorporeal Sight",
            text: "Sus armas a distancia tienen Saturación; cuando dispara, los enemigos no pueden estar oscurecidos.",
          },
          {
            id: "wc-tempyrion-time",
            name: "Caminar en el tiempo",
            englishName: "Time-Walk",
            text: "Suma 1\" a su Movimiento.",
          },
          {
            id: "wc-tempyrion-echoes",
            name: "Ecos de la disformidad",
            englishName: "Echoes from the Warp",
            text: "Al contraactuar puede cambiar antes su orden.",
          },
          {
            id: "wc-tempyrion-swell",
            name: "Oleada disforme",
            englishName: "Warp Swell",
            text: "Suma 1 al daño Normal de sus armas cuerpo a cuerpo.",
          },
          {
            id: "wc-tempyrion-appendage",
            name: "Apéndice mutante",
            englishName: "Mutant Appendage",
            text: "Tener enemigos en su zona de control no le impide recoger marcadores ni hacer acciones de misión; una vez por activación hace una de ellas (o colocar marcador) por 1 PA menos.",
          },
          {
            id: "wc-tempyrion-flight",
            name: "Vuelo inmaterial",
            englishName: "Immaterial Flight",
            text: "Una vez por punto de inflexión, al Cargar o Reposicionar en su activación puede volar: retíralo y colócalo totalmente a su Movimiento en horizontal (sin atravesar muros ni escotillas en zonas de combate cerrado). Sin distancia extra al Cargar y, salvo al Cargar, fuera de la zona de control enemiga.",
          },
          {
            id: "wc-tempyrion-fate",
            name: "Giro del destino",
            englishName: "Twist of Fate",
            text: "Sus armas psíquicas a distancia tienen Críticos de penetración 1.",
          },
          {
            id: "wc-tempyrion-astral",
            name: "Bombardeo astral",
            englishName: "Astral Bombardment",
            text: "Un arma psíquica a distancia tiene Devastadora 1 (el rayo del destino pasa a 2\" Devastadora 2). Con tormenta de fuego o quemamentes, en cada Disparar elige Buscar (cobertura ligera) o Devastadora 1.",
          },
          {
            id: "wc-tempyrion-master",
            name: "Maestro del inmaterium",
            englishName: "Master of the Immaterium",
            text: "Suma 3\" a las distancias de sus acciones psíquicas (en Flujo temporal, solo al primer efecto).",
          },
          {
            id: "wc-tempyrion-none",
            name: "No lo llevo",
            englishName: "Not selected",
            text: "Este hechicero no está en el comando.",
          },
        ],
      },
      {
        id: "boon-warpfire",
        title: "Don de Tzeentch: Hechicero del Fuego Disforme",
        hint: "Cada hechicero lleva un Don distinto para toda la batalla. Si no llevas este hechicero, elige «No lo llevo».",
        noRepeat: true,
        options: [
          {
            id: "wc-warpfire-sight",
            name: "Visión incorpórea",
            englishName: "Incorporeal Sight",
            text: "Sus armas a distancia tienen Saturación; cuando dispara, los enemigos no pueden estar oscurecidos.",
          },
          {
            id: "wc-warpfire-time",
            name: "Caminar en el tiempo",
            englishName: "Time-Walk",
            text: "Suma 1\" a su Movimiento.",
          },
          {
            id: "wc-warpfire-echoes",
            name: "Ecos de la disformidad",
            englishName: "Echoes from the Warp",
            text: "Al contraactuar puede cambiar antes su orden.",
          },
          {
            id: "wc-warpfire-swell",
            name: "Oleada disforme",
            englishName: "Warp Swell",
            text: "Suma 1 al daño Normal de sus armas cuerpo a cuerpo.",
          },
          {
            id: "wc-warpfire-appendage",
            name: "Apéndice mutante",
            englishName: "Mutant Appendage",
            text: "Tener enemigos en su zona de control no le impide recoger marcadores ni hacer acciones de misión; una vez por activación hace una de ellas (o colocar marcador) por 1 PA menos.",
          },
          {
            id: "wc-warpfire-flight",
            name: "Vuelo inmaterial",
            englishName: "Immaterial Flight",
            text: "Una vez por punto de inflexión, al Cargar o Reposicionar en su activación puede volar: retíralo y colócalo totalmente a su Movimiento en horizontal (sin atravesar muros ni escotillas en zonas de combate cerrado). Sin distancia extra al Cargar y, salvo al Cargar, fuera de la zona de control enemiga.",
          },
          {
            id: "wc-warpfire-fate",
            name: "Giro del destino",
            englishName: "Twist of Fate",
            text: "Sus armas psíquicas a distancia tienen Críticos de penetración 1.",
          },
          {
            id: "wc-warpfire-astral",
            name: "Bombardeo astral",
            englishName: "Astral Bombardment",
            text: "Un arma psíquica a distancia tiene Devastadora 1 (el rayo del destino pasa a 2\" Devastadora 2). Con tormenta de fuego o quemamentes, en cada Disparar elige Buscar (cobertura ligera) o Devastadora 1.",
          },
          {
            id: "wc-warpfire-master",
            name: "Maestro del inmaterium",
            englishName: "Master of the Immaterium",
            text: "Suma 3\" a las distancias de sus acciones psíquicas (en Flujo temporal, solo al primer efecto).",
          },
          {
            id: "wc-warpfire-none",
            name: "No lo llevo",
            englishName: "Not selected",
            text: "Este hechicero no está en el comando.",
          },
        ],
      },
    ],
    equipment: [
      {
        id: "wc-ensorcelled-rounds",
        name: "Munición hechizada",
        englishName: "Ensorcelled Rounds",
        text: "Bólteres infernales, pistolas bólter infernales y pistolas automáticas de tus agentes tienen Devastadora 1.",
      },
      {
        id: "wc-daemonmaw-weapons",
        name: "Armas fauces demoníacas",
        englishName: "Daemonmaw Weapons",
        text: "Suma 1 ataque a las armas cuerpo a cuerpo de tus Marines Rúbrica; al replicar tienen Preciso 1.",
      },
      {
        id: "wc-arcane-robes",
        name: "Túnicas arcanas",
        englishName: "Arcane Robes",
        text: "Una vez por punto de inflexión, cuando un dado fuese a infligir daño Crítico a un Hechicero tuyo, inflige daño Normal.",
      },
      {
        id: "wc-sorcerous-scrolls",
        name: "Pergaminos hechiceros",
        englishName: "Sorcerous Scrolls",
        text: "Una vez por batalla, al activar o contraactuar un Hechicero tuyo, elige otro Don para él hasta el final (pierde el anterior; no puede tenerlo otro). Si eliges Ecos al contraactuar, puedes usarlo en el momento.",
      },
    ],
  },
  "wyrmblade": {
    equipment: [
      {
        id: "wy-blasting-charges",
        name: "Cargas de demolición",
        englishName: "Blasting Charges",
        text: "Una vez por punto de inflexión, un Neófito tuyo usa: 4 ataques, Impacto 4+, daño 3/5, Alcance 4\", Área 1\", Saturación.",
      },
      {
        id: "wy-cult-knives",
        name: "Cuchillos del culto",
        englishName: "Cult Knives",
        text: "Tus Neófitos tienen el cuchillo del culto, arma cuerpo a cuerpo: 3 ataques, Impacto 4+, daño 3/4.",
      },
      {
        id: "wy-explosive-traps",
        name: "Trampas explosivas",
        englishName: "Explosive Traps",
        text: "Eliges dos minas del equipo universal (no puedes elegirlas además aparte) y tus agentes las ignoran.",
      },
      {
        id: "wy-spotlights",
        name: "Focos",
        englishName: "Spotlights",
        text: "Cuando un agente tuyo dispara, el blanco no puede estar oscurecido si es visible y está a 6\" o menos de un Neófito tuyo fuera de la zona de control enemiga.",
      },
    ],
  },
  "farstalker-kinband": {
    equipment: [
      {
        id: "fk-piercing-shot",
        name: "Disparo perforante",
        englishName: "Piercing Shot",
        text: "Una vez por punto de inflexión, al Disparar con rifle kroot, escopeta kroot o pistolas kroot dobles (concentrado): Penetración 1 hasta el final de la acción. No junto con Disparo tóxico.",
      },
      {
        id: "fk-toxin-shot",
        name: "Disparo tóxico",
        englishName: "Toxin Shot",
        text: "Una vez por punto de inflexión, al Disparar con rifle kroot, escopeta kroot o pistolas kroot dobles (concentrado): Letal 5+ y Aturdidor hasta el final de la acción. No junto con Disparo perforante.",
      },
      {
        id: "fk-meat",
        name: "Carne",
        englishName: "Meat",
        text: "Una vez por punto de inflexión, al activar un agente tuyo (salvo Sabueso) fuera de control enemigo, recupera hasta D3+1 heridas.",
      },
      {
        id: "fk-trophy",
        name: "Trofeo",
        englishName: "Trophy",
        text: "Una vez por batalla, en la activación de un agente tuyo (salvo Sabueso) fuera de control enemigo, suma 1 a su LPA hasta que termine.",
      },
    ],
  },
  "fellgor-ravagers": {
    equipment: [
      {
        id: "fr-brass-adornments",
        name: "Adornos de latón",
        englishName: "Brass Adornments",
        text: "Una vez por batalla puedes usar Furia animal y Rabia salvaje por 0 PM cada uno.",
      },
      {
        id: "fr-gore-marks",
        name: "Marcas sangrientas",
        englishName: "Gore Marks",
        text: "Una vez por punto de inflexión, cuando un Fellgor tuyo combate o contraataca: inflígele 1 de daño y repite un dado de ataque; si sale fallo, inflígele 1 de daño más.",
      },
      {
        id: "fr-chaos-sigil",
        name: "Sigilo del Caos",
        englishName: "Chaos Sigil",
        text: "Una vez por punto de inflexión, al tirar la defensa contra un disparo a un Fellgor tuyo, reduce en 1 la x de Penetración hasta el final de la secuencia (Penetración 1 queda anulada).",
      },
      {
        id: "fr-war-paint",
        name: "Pintura de guerra",
        englishName: "War Paint",
        text: "Puedes ignorar los cambios al Movimiento de tus agentes por estar heridos.",
      },
    ],
  },
  "hand-of-the-archon": {
    equipment: [
      {
        id: "ha-chain-snare",
        name: "Cadena lazo",
        englishName: "Chain Snare",
        text: "Cuando un enemigo fuera a Retroceder estando en control de un agente tuyo (sin más enemigos en el control de ese agente), tira 2D6, o 1D6 si el enemigo tiene más heridas que tu agente: con algún 4+ no puede hacerlo en esa activación o contraactuación (sin gastar PA) y no vuelves a usar la regla este punto de inflexión.",
      },
      {
        id: "ha-wicked-blades",
        name: "Hojas perversas",
        englishName: "Wicked Blades",
        text: "Suma 1 a los Ataques del juego de cuchillas de tus agentes.",
      },
      {
        id: "ha-toxin-coating",
        name: "Capa de toxina",
        englishName: "Toxin Coating",
        text: "Hasta dos veces por punto de inflexión, al elegir arma cuerpo a cuerpo para combatir o contraatacar, esa arma tiene Letal 5+ hasta el final de la secuencia.",
      },
      {
        id: "ha-refined-poison",
        name: "Veneno refinado",
        englishName: "Refined Poison",
        text: "Hasta dos veces por punto de inflexión, al Disparar con carabina fragmentadora, cañón cristalino, pistola cristalina, rifle cristalino o pistola aguijón, suma 1 a su daño Normal en esa acción.",
      },
    ],
  },
  "hearthkyn-salvagers": {
    equipment: [
      {
        id: "hs-plasma-knives",
        name: "Cuchillos de plasma",
        englishName: "Plasma Knives",
        text: "Tus agentes tienen un cuchillo de plasma cuerpo a cuerpo (Ataques 3, Impacto 4+, Daño 3/5, Letal 5+). El Médico de campaña usa su versión, que es mejor.",
      },
      {
        id: "hs-climbing-rigs",
        name: "Arneses de escalada",
        englishName: "Climbing Rigs",
        text: "En cada activación de un agente tuyo puedes: tratar la distancia vertical al trepar como 2\", o ignorar la distancia vertical al dejarse caer.",
      },
      {
        id: "hs-excavation-tools",
        name: "Herramientas de excavación",
        englishName: "Excavation Tools",
        text: "Tus agentes hacen Recoger marcador por 1 PA menos y no necesitan controlar el marcador, solo disputarlo.",
      },
      {
        id: "hs-writ-of-claim",
        name: "Orden de reclamación",
        englishName: "Writ of Claim",
        text: "Una vez por batalla, si tus agentes disputan dos o más marcadores de objetivo, tras tirar la iniciativa puedes repetir tu dado.",
      },
    ],
  },
  "hierotek-circle": {
    equipment: [
      {
        id: "hk-magnification-conduits",
        name: "Conductos de magnificación",
        englishName: "Magnification Conduits",
        text: "Una vez por punto de inflexión, al disparar un Aprendetek o Criptek tuyo, elige otro agente tuyo (no Plasmacito) En guardia, fuera del control enemigo y visible: en esa acción puede ser el agente activo de Magnificar.",
      },
      {
        id: "hk-phase-shifter",
        name: "Desfasador",
        englishName: "Phase Shifter",
        text: "Una vez por punto de inflexión, al tirar la defensa contra un disparo a un Criptek tuyo, reduce en 1 la x de Penetración hasta el final de la secuencia (Penetración 1 queda anulada).",
      },
      {
        id: "hk-tesseract-cube",
        name: "Cubo teseracto",
        englishName: "Tesseract Cube",
        text: "En Preparación de cada fase de Estrategia, al ganar PM, si un Criptek tuyo sigue en pie, fuera del control enemigo y sin haberse reanimado este punto de inflexión, tira 1D6: con 1 no puedes usar la regla más en la batalla; con 4+ ganas 1 PM. Al ganar 2 PM con ella se agota.",
      },
      {
        id: "hk-tesla-weave",
        name: "Red tesla",
        englishName: "Tesla Weave",
        text: "Una vez por punto de inflexión, cuando un enemigo termina una Carga con agentes tuyos en su zona de control, inflígele 1D3+1 de daño.",
      },
    ],
  },
  "imperial-navy-breachers": {
    equipment: [
      {
        id: "nb-rebreathers",
        name: "Respiradores",
        englishName: "Rebreathers",
        text: "Puedes ignorar los cambios al LPA de tus agentes; no les afecta el Choque de los enemigos.",
      },
      {
        id: "nb-system-override",
        name: "Dispositivo de anulación de sistemas",
        englishName: "System Override Device",
        text: "Una vez por punto de inflexión, un agente tuyo puede hacer Brecha o Manejar escotilla por 1 PA menos.",
      },
      {
        id: "nb-slugs",
        name: "Postas",
        englishName: "Slugs",
        text: "Hasta tres veces por punto de inflexión, al Disparar con una escopeta Navis (largo alcance), mejora en 1 su Impacto, suma 1 a ambos daños y tiene Preciso 1 en esa acción.",
      },
      {
        id: "nb-combat-stimms",
        name: "Estimulantes de combate",
        englishName: "Combat Stimms",
        text: "Puedes ignorar los cambios al Movimiento de tus agentes por estar heridos.",
      },
    ],
  },
  "kasrkin": {
    equipment: [
      {
        id: "ks-foregrip",
        name: "Empuñadura delantera",
        englishName: "Foregrip",
        text: "Al disparar a un enemigo a 3\" o menos, las armas a distancia de su ficha (no las pistolas) tienen Preciso 1.",
      },
      {
        id: "ks-long-range-scope",
        name: "Mira de largo alcance",
        englishName: "Long-range Scope",
        text: "Al disparar a un enemigo a más de 6\", las armas potenciadas tienen Saturación.",
      },
      {
        id: "ks-relics-of-cadia",
        name: "Reliquias de Cadia",
        englishName: "Relics of Cadia",
        text: "Una vez por punto de inflexión, cuando un Kasrkin tuyo dispara, combate o contraataca y saca dos o más fallos, puedes descartar uno para retener otro como éxito normal.",
      },
      {
        id: "ks-combat-daggers",
        name: "Dagas de combate",
        englishName: "Combat Daggers",
        text: "Tus Kasrkin tienen una daga de combate cuerpo a cuerpo (Ataques 3, Impacto 4+, Daño 3/4).",
      },
    ],
  },
  "corsair-voidscarred": {
    equipment: [
      {
        id: "cv-diuturnal-mantles",
        name: "Mantos diuturnos",
        englishName: "Diuturnal Mantles",
        text: "Cuando disparan a un agente tuyo con un arma de Área o Torrente, puedes repetir un dado de defensa. Tus agentes no sufren Devastadora con distancia salvo que sean el blanco.",
      },
      {
        id: "cv-mistfield",
        name: "Campo de niebla",
        englishName: "Mistfield",
        text: "Una vez por punto de inflexión, al tirar la defensa contra un disparo a un agente tuyo desde más de 3\", reduce en 1 la x de Penetración hasta el final de la secuencia (Penetración 1 queda anulada).",
      },
      {
        id: "cv-runes-of-guidance",
        name: "Runas de guía",
        englishName: "Runes of Guidance",
        text: "Una vez por punto de inflexión, cuando tu Vidente del Camino o Tejealmas hace una acción PSÍQUICA (salvo Pliegue disforme), suma 3\" a su distancia. No afecta a las armas psíquicas.",
      },
      {
        id: "cv-star-charts",
        name: "Cartas estelares",
        englishName: "Star Charts",
        text: "Gambito de estrategia: tira 1D3; si el resultado es mayor que el punto de inflexión actual, ganas 1 PM y no puedes usar este gambito el resto de la batalla.",
      },
    ],
  },
};
