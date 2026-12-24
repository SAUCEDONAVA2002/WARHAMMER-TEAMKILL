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
  options: readonly LoadoutOption[];
}

export interface FactionLoadout {
  choices?: readonly LoadoutChoice[];
  equipment: readonly LoadoutOption[];
}

export const MAX_EQUIPMENT = 4;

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
    text: "Al dispararles, sus dados de defensa de 5+ son críticos. Al replicar, el primer dado que les haga 3 o más de daño normal hace 1 menos.",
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

/** Equipo de cada facción. Las que no están aquí no pasan por la selección previa a la partida. */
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
};
