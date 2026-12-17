export interface WeaponRuleGlossaryItem {
  key: string;
  name: string;
  patternHint: string;
  shortSummary: string;
  officialRule: string;
}

export const WEAPON_RULE_GLOSSARY: Record<string, WeaponRuleGlossaryItem> = {
  Alcance: {
    key: "Alcance",
    name: "Alcance",
    patternHint: 'Alcance x"',
    shortSummary: 'Solo dispara a blancos situados a x" o menos.',
    officialRule:
      'El blanco elegido (y cualquier blanco secundario en Área o Ráfaga) debe encontrarse a x" o menos del agente atacante.',
  },
  "Penetración": {
    key: "Penetración",
    name: "Penetración",
    patternHint: "Penetración x",
    shortSummary: "El defensor tira x dados de defensa menos.",
    officialRule:
      "Al resolver la defensa del blanco, reduce en x el número de dados de defensa que el defensor puede tirar (incluyendo dados retenidos por cobertura si excede).",
  },
  "Críticos de penetración": {
    key: "Críticos de penetración",
    name: "Críticos de penetración",
    patternHint: "Críticos de penetración x",
    shortSummary: "Si sacas al menos un crítico, aplica Penetración x.",
    officialRule:
      "Si retienes uno o más éxitos críticos en la tirada de ataque, el arma gana la regla Penetración x durante esa secuencia de disparo.",
  },
  Letal: {
    key: "Letal",
    name: "Letal",
    patternHint: "Letal x+",
    shortSummary: "Los resultados de x+ cuentan como críticos.",
    officialRule:
      "En la tirada de ataque con esta arma, cada resultado igual o superior a x+ se retiene como éxito crítico en lugar de requerir un 6.",
  },
  Sobrecalentamiento: {
    key: "Sobrecalentamiento",
    name: "Sobrecalentamiento",
    patternHint: "Sobrecalentamiento",
    shortSummary: "Tras disparar, tira 1D6 aparte; si es < Impacto, sufres 2x ese resultado.",
    officialRule:
      "Regla oficial KT24: tras resolver cada acción de Disparar con esta arma, tira 1D6 aparte. Si el resultado es estrictamente menor que el atributo Impacto del arma, el tirador sufre daño igual al doble (2x) del número obtenido en ese dado.",
  },
  Choque: {
    key: "Choque",
    name: "Choque",
    patternHint: "Choque",
    shortSummary: "Tu primer golpe crítico en combate descarta un éxito normal rival.",
    officialRule:
      "La primera vez que golpees con un éxito crítico en una secuencia de combate, descarta también uno de los éxitos normales sin resolver de tu oponente (o un crítico si no le quedan normales).",
  },
  "Escudo*": {
    key: "Escudo*",
    name: "Escudo*",
    patternHint: "Escudo*",
    shortSummary: "Cada bloqueo detiene dos éxitos rivales en combate.",
    officialRule:
      "Cuando este agente combate o contraataca usando esta arma, cada uno de tus bloqueos puede asignarse para bloquear hasta dos éxitos sin resolver del oponente en lugar de uno.",
  },
  Desgarradora: {
    key: "Desgarradora",
    name: "Desgarradora",
    patternHint: "Desgarradora",
    shortSummary: "Con al menos un crítico, convierte un éxito normal en crítico.",
    officialRule:
      "Si retienes al menos un éxito crítico en tu tirada de ataque, puedes transformar uno de tus éxitos normales en éxito crítico.",
  },
  "Ráfaga": {
    key: "Ráfaga",
    name: "Ráfaga",
    patternHint: 'Ráfaga x"',
    shortSummary: 'Impacta también a agentes enemigos visibles a x" o menos del blanco.',
    officialRule:
      'Tras disparar al blanco principal, realiza ataques sucesivos contra cada otro agente válido visible para el tirador situado a x" o menos del blanco original (ignorando cobertura frente al blanco si aplica).',
  },
  "Área": {
    key: "Área",
    name: "Área",
    patternHint: 'Área x"',
    shortSummary: 'Ataca a todos los agentes a x" o menos del blanco principal.',
    officialRule:
      'Realiza un ataque separado contra cada agente (amigo o enemigo) situado a x" o menos del blanco principal, usando este mismo perfil y comprobando cobertura desde el blanco principal.',
  },
  "Saturación": {
    key: "Saturación",
    name: "Saturación",
    patternHint: "Saturación",
    shortSummary: "El defensor no puede retener dados automáticos por cobertura.",
    officialRule:
      "El agente defensor no puede retener dados de defensa automáticamente gracias a estar en cobertura contra este ataque.",
  },
  Devastadora: {
    key: "Devastadora",
    name: "Devastadora",
    patternHint: "Devastadora x",
    shortSummary: "Cada crítico inflige x heridas mortales al instante.",
    officialRule:
      "Por cada éxito crítico retenido, inflige inmediatamente x puntos de daño adicionales al objetivo antes de la tirada de defensa. Si especifica distancia, afecta también a agentes en ese radio.",
  },
  Pesada: {
    key: "Pesada",
    name: "Pesada",
    patternHint: "Pesada",
    shortSummary: "No puede disparar si reposicionó, cargó o retrocedió en la activación.",
    officialRule:
      "Un agente no puede disparar con esta arma en la misma activación en que realice Reposicionar, Cargar o Retroceder (si indica solo reposicionar, solo puede combinarla con Correr o permanecer inmóvil según variante).",
  },
  Silenciosa: {
    key: "Silenciosa",
    name: "Silenciosa",
    patternHint: "Silenciosa",
    shortSummary: "Puede disparar incluso con orden de Ocultarse.",
    officialRule:
      "El agente puede realizar la acción de Disparar usando esta arma aunque tenga una orden de Ocultarse.",
  },
  "Posición oculta*": {
    key: "Posición oculta*",
    name: "Posición oculta*",
    patternHint: "Posición oculta*",
    shortSummary: "Solo puede usarse en el primer disparo de toda la batalla.",
    officialRule:
      "Perfil de disparo único: este agente solo puede seleccionar este perfil la primera vez que realice una acción de Disparar durante toda la partida.",
  },
  Preciso: {
    key: "Preciso",
    name: "Preciso",
    patternHint: "Preciso x",
    shortSummary: "Retiene x éxitos normales automáticamente antes de tirar.",
    officialRule:
      "Antes de lanzar tus dados de ataque, puedes apartar x dados directamente como éxitos normales retenidos y tirar solo los restantes.",
  },
  Equilibrado: {
    key: "Equilibrado",
    name: "Equilibrado",
    patternHint: "Equilibrado",
    shortSummary: "Permite repetir un dado de ataque.",
    officialRule:
      "Durante la tirada de ataque con esta arma, puedes volver a lanzar uno de tus dados de ataque.",
  },
  Incesante: {
    key: "Incesante",
    name: "Incesante",
    patternHint: "Incesante",
    shortSummary: "Repite todos los dados de ataque de un mismo valor elegido.",
    officialRule:
      "Después de tirar tus dados de ataque, elige un resultado numérico (por ejemplo todos los 1 o todos los 2) y vuelve a lanzar todos los dados que muestren ese valor.",
  },
  Implacable: {
    key: "Implacable",
    name: "Implacable",
    patternHint: "Implacable",
    shortSummary: "Permite repetir cualquier cantidad de dados de ataque.",
    officialRule:
      "Durante la tirada de ataque, puedes volver a lanzar tantos dados de ataque como desees una vez.",
  },
  Severo: {
    key: "Severo",
    name: "Severo",
    patternHint: "Severo",
    shortSummary: "Si no sacas críticos, asciende un éxito normal a crítico.",
    officialRule:
      "Si en tu tirada de ataque no retienes ningún éxito crítico, puedes convertir uno de tus éxitos normales retenidos en éxito crítico.",
  },
  Aturdidor: {
    key: "Aturdidor",
    name: "Aturdidor",
    patternHint: "Aturdidor",
    shortSummary: "Con un crítico, resta 1 al LPA del blanco.",
    officialRule:
      "Si retienes al menos un éxito crítico con esta arma, el blanco sufre -1 a su atributo LPA hasta el final de su siguiente activación.",
  },
  Brutal: {
    key: "Brutal",
    name: "Brutal",
    patternHint: "Brutal",
    shortSummary: "En combate, el rival solo puede bloquear con críticos.",
    officialRule:
      "Durante una secuencia de combate, los golpes realizados con esta arma solo pueden ser bloqueados por éxitos críticos del oponente.",
  },
  Buscar: {
    key: "Buscar",
    name: "Buscar",
    patternHint: "Buscar",
    shortSummary: "Ignora cobertura al comprobar si un enemigo oculto es blanco válido.",
    officialRule:
      "Al elegir blanco para disparar, el objetivo no obtiene cobertura del terreno (o solo terreno ligero si es Buscar ligero) para evitar ser blanco válido mientras está en Ocultarse.",
  },
  Castigador: {
    key: "Castigador",
    name: "Castigador",
    patternHint: "Castigador",
    shortSummary: "Si sacas al menos un crítico, convierte un fallo en éxito normal.",
    officialRule:
      "Si retienes al menos un éxito crítico en la tirada de ataque, puedes convertir uno de tus dados fallidos en un éxito normal.",
  },
  Impetuosa: {
    key: "Impetuosa",
    name: "Impetuosa",
    patternHint: "Impetuosa",
    shortSummary: "Disparo rápido tras avanzar en campo abierto.",
    officialRule:
      "Permite mantener la presión ofensiva tras Reposicionar, reduciendo restricciones de movimiento al disparar según el perfil del arma.",
  },
  Limitada: {
    key: "Limitada",
    name: "Limitada",
    patternHint: "Limitada x",
    shortSummary: "Solo puede usarse un máximo de x veces por batalla.",
    officialRule:
      "Esta arma tiene munición o cargas restringidas: el agente solo puede seleccionarla para atacar un máximo de x veces durante toda la partida.",
  },
  "Psíquica": {
    key: "Psíquica",
    name: "Psíquica",
    patternHint: "Psíquica",
    shortSummary: "Ataque canalizado desde la Disformidad.",
    officialRule:
      "Los ataques realizados con esta arma se consideran acciones psíquicas a efectos de habilidades antipsíquicas y bonificadores de hechicería.",
  },
  Veneno: {
    key: "Veneno",
    name: "Veneno",
    patternHint: "Veneno",
    shortSummary: "Intoxica al blanco infligiendo desgaste continuo.",
    officialRule:
      "Cuando un ataque con esta arma inflige daño al blanco, este recibe un marcador de Veneno que causa daño adicional al activarse o sufrir impactos.",
  },
  Abrasadora: {
    key: "Abrasadora",
    name: "Abrasadora",
    patternHint: "Abrasadora",
    shortSummary: "Fuego disforme que quema al objetivo tras impactar.",
    officialRule:
      "Al retener éxitos críticos con esta arma, aplica efectos incendiarios adicionales que dañan al objetivo al final de su activación.",
  },
  "Detonar*": {
    key: "Detonar*",
    name: "Detonar*",
    patternHint: "Detonar*",
    shortSummary: "Explosión a quemarropa con riesgo para el atacante.",
    officialRule:
      "Al usar este perfil de demolición en combate cercano, aplica su efecto explosivo en el punto de impacto siguiendo las condiciones de la hoja de datos.",
  },
  "Empujón*": {
    key: "Empujón*",
    name: "Empujón*",
    patternHint: "Empujón*",
    shortSummary: "Desplaza al rival fuera de posición al golpear.",
    officialRule:
      "Cuando golpeas con un éxito usando esta arma en combate, puedes empujar al agente rival fuera de tu zona de control según la regla de la unidad.",
  },
  "Explosivo*": {
    key: "Explosivo*",
    name: "Explosivo*",
    patternHint: "Explosivo*",
    shortSummary: "Carga viviente que estalla contra varios blancos.",
    officialRule:
      "Al activar la detonación, realiza un ataque explosivo contra todos los agentes en alcance cercano y retira la carga viviente tras resolver la secuencia.",
  },
};

const RULE_PREFIX_ORDER = [
  "Críticos de penetración",
  "Penetración crítica",
  "Posición oculta*",
  "Sobrecalentamiento",
  "Desgarradora",
  "Saturación",
  "Devastadora",
  "Equilibrado",
  "Implacable",
  "Silenciosa",
  "Incesante",
  "Castigador",
  "Aturdidor",
  "Penetración",
  "Impetuosa",
  "Abrasadora",
  "Explosivo*",
  "Limitada",
  "Psíquica",
  "Empujón*",
  "Detonar*",
  "Escudo*",
  "Alcance",
  "Ráfaga",
  "Preciso",
  "Pesada",
  "Choque",
  "Severo",
  "Brutal",
  "Buscar",
  "Veneno",
  "Letal",
  "Área",
] as const;

const RULE_ALIASES: Record<string, string> = {
  "penetración crítica": "Críticos de penetración",
  "torrente": "Ráfaga",
};

export function lookupWeaponRule(
  rawRule: string,
): { label: string; entry: WeaponRuleGlossaryItem } | null {
  const cleaned = rawRule.trim();
  if (!cleaned || cleaned === "-") return null;

  const exact = WEAPON_RULE_GLOSSARY[cleaned];
  if (exact) return { label: cleaned, entry: exact };

  const normalized = cleaned.toLowerCase();
  for (const key of RULE_PREFIX_ORDER) {
    if (normalized.startsWith(key.toLowerCase())) {
      const targetKey = RULE_ALIASES[key.toLowerCase()] ?? key;
      const entry = WEAPON_RULE_GLOSSARY[targetKey];
      if (entry) return { label: cleaned, entry };
    }
  }
  if (normalized.startsWith("torrente")) {
    const entry = WEAPON_RULE_GLOSSARY["Ráfaga"];
    if (entry) return { label: cleaned, entry };
  }
  return null;
}

export interface CoreActionEntry {
  id: string;
  name: string;
  apCost: 0 | 1 | 2;
  category: "movimiento" | "combate" | "mision" | "especial";
  summary: string;
  restrictions: string[];
}

export const CORE_ACTIONS: CoreActionEntry[] = [
  {
    id: "reposition",
    name: "Reposicionar",
    apCost: 1,
    category: "movimiento",
    summary:
      "Mueve al agente hasta el valor de su atributo Movimiento (MOV) evitando zonas de control enemigas.",
    restrictions: [
      "No puede usarse si está en la zona de control de un enemigo.",
      "No puede combinarse en la misma activación con Cargar o Retroceder.",
    ],
  },
  {
    id: "dash",
    name: "Correr",
    apCost: 1,
    category: "movimiento",
    summary:
      'Mueve al agente hasta 3" evitando zonas de control enemigas; no permite trepar terreno alto.',
    restrictions: [
      "No puede usarse si está en la zona de control de un enemigo.",
      "No puede combinarse en la misma activación con Cargar.",
    ],
  },
  {
    id: "fall-back",
    name: "Retroceder",
    apCost: 2,
    category: "movimiento",
    summary:
      "Permite salir de la zona de control enemiga moviendo hasta su MOV; debe terminar fuera de toda zona de control rival.",
    restrictions: [
      "Solo disponible si hay al menos un enemigo en su zona de control.",
      "No puede combinarse con Reposicionar o Cargar en la misma activación.",
    ],
  },
  {
    id: "charge",
    name: "Cargar",
    apCost: 1,
    category: "movimiento",
    summary:
      'Mueve hasta MOV + 2" para entrar y finalizar dentro de la zona de control de un agente enemigo.',
    restrictions: [
      "Prohibido con orden de Ocultarse o si ya está en zona de control enemiga.",
      "No puede combinarse con Reposicionar, Correr o Retroceder.",
    ],
  },
  {
    id: "shoot",
    name: "Disparar",
    apCost: 1,
    category: "combate",
    summary:
      "Selecciona un arma a distancia y un blanco válido visible para ejecutar la secuencia de disparo.",
    restrictions: [
      "No puede usarse en zona de control enemiga.",
      "No puede usarse con orden de Ocultarse (salvo arma Silenciosa).",
    ],
  },
  {
    id: "fight",
    name: "Combatir",
    apCost: 1,
    category: "combate",
    summary:
      "Selecciona un arma cuerpo a cuerpo y un enemigo en tu zona de control para intercambiar golpes y bloqueos.",
    restrictions: [
      "Requiere al menos un agente enemigo dentro de la zona de control.",
    ],
  },
  {
    id: "pick-up-marker",
    name: "Recoger / Colocar marcador",
    apCost: 1,
    category: "mision",
    summary:
      "Recoge un marcador elegible en tu zona de control o coloca el marcador que transporta el agente.",
    restrictions: [
      "No puede realizarse si hay un enemigo en zona de control (salvo regla especial).",
    ],
  },
  {
    id: "mission-action",
    name: "Acción de misión",
    apCost: 1,
    category: "mision",
    summary:
      "Ejecuta el objetivo específico del mapa o paquete de misión (piratear terminal, asegurar baliza, sabotear).",
    restrictions: [
      "Sujeta a las condiciones de control y distancia indicadas en la misión activa.",
    ],
  },
  {
    id: "tactical-order",
    name: "Botiquín / Orden táctica",
    apCost: 0,
    category: "especial",
    summary:
      "Acción de especialista sin coste de PA (como Botiquín del Médico o Orden táctica del Sargento).",
    restrictions: [
      "Una vez por activación y normalmente prohibida dentro de zona de control enemiga.",
    ],
  },
];

export interface QuickRuleBlock {
  heading?: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface QuickRuleSection {
  id: string;
  title: string;
  badge: string;
  blocks: QuickRuleBlock[];
}

export const QUICK_RULES_SHEET_URL = "";

export const QUICK_RULES_SECTIONS: QuickRuleSection[] = [
  {
    id: "setup",
    title: "Preparación",
    badge: "Inicio",
    blocks: [
      {
        paragraphs: [
          'Cada jugador reúne su comando en una zona de aniquilación estándar de 30" x 22" con escenografía, regla en pulgadas, dados D6 y marcadores.',
          'Se tira iniciativa inicial y el ganador elige zona de descenso (hasta 3" del borde asignado). Los jugadores alternan desplegando tercios del comando con orden inicial de Ocultarse.',
        ],
      },
    ],
  },
  {
    id: "strategy-phase",
    title: "Fase de Estrategia",
    badge: "Turno",
    blocks: [
      {
        paragraphs: [
          "1. Tirada de iniciativa: ambos tiran 1D6 (empate decide quien no tenía la iniciativa).",
          "2. Generación de PM y preparación de todos los agentes (ficha en cara Apostado).",
          "3. Alternancia de Gambitos Estratégicos y Ardides de Estrategia hasta que ambos jugadores pasen consecutivamente.",
        ],
      },
    ],
  },
  {
    id: "command-points",
    title: "PM (Puntos de Mando)",
    badge: "Recursos",
    blocks: [
      {
        paragraphs: [
          "Cada jugador comienza la batalla con 2 PM.",
          "En el Punto de Inflexión 1, ambos ganan +1 PM. Desde el Punto de Inflexión 2 en adelante, el jugador con iniciativa gana +1 PM y el otro jugador gana +2 PM.",
        ],
        bullets: [
          "Los ardides estándar cuestan 1 PM y solo pueden usarse una vez por punto de inflexión.",
          "Repetición de mando (1 PM): permite repetir un dado de ataque o defensa tras lanzarlo.",
        ],
      },
    ],
  },
  {
    id: "firefight-phase",
    title: "Fase de Tiroteo",
    badge: "Activaciones",
    blocks: [
      {
        paragraphs: [
          "Empezando por quien tiene la iniciativa, los jugadores alternan activando un agente Apostado a la vez.",
          "Al activarse, el agente elige su orden (Trabarse u Ocultarse) y gasta sus PA (hasta su LPA) en acciones distintas salvo que una regla diga lo contrario. Al terminar, pasa a estado Usado.",
        ],
      },
    ],
  },
  {
    id: "orders",
    title: "Órdenes: Trabarse y Ocultarse",
    badge: "Órdenes",
    blocks: [
      {
        heading: "Trabarse",
        paragraphs: [
          "Permite ejecutar todas las acciones, incluidas Disparar, Cargar y Contraacciones.",
        ],
      },
      {
        heading: "Ocultarse",
        paragraphs: [
          "Mientras esté en cobertura, el agente no es blanco válido de disparo enemigo. No puede Disparar (salvo armas con Silenciosa) ni Cargar.",
        ],
      },
    ],
  },
  {
    id: "counteract",
    title: "Contraacción",
    badge: "Reacción",
    blocks: [
      {
        paragraphs: [
          "Si todos tus agentes están Usados pero tu oponente aún tiene agentes Apostados, cuando sea tu turno puedes hacer contraactuar a un agente Usado con orden de Trabarse.",
        ],
        bullets: [
          'Ejecuta gratis una única acción de 1 PA (si mueve, máximo 2").',
          "Cada agente solo puede contraactuar una vez por punto de inflexión.",
        ],
      },
    ],
  },
  {
    id: "wounded",
    title: "Herido (<50% heridas)",
    badge: "Penalizador",
    blocks: [
      {
        paragraphs: [
          "Cuando a un agente le quedan menos de la mitad (o mitad o menos según regla de hoja) de sus heridas iniciales, queda Herido:",
        ],
        bullets: [
          'Su atributo Movimiento se reduce en 2" (mínimo 1").',
          "El atributo Impacto de todas sus armas (disparo y combate) empeora en 1 (ejemplo: 3+ pasa a 4+).",
        ],
      },
    ],
  },
  {
    id: "cover-obscured",
    title: "Cobertura y Oscurecido",
    badge: "Terreno",
    blocks: [
      {
        heading: "Cobertura",
        paragraphs: [
          'Un blanco está en cobertura si hay terreno intermedio a 1" o menos del defensor que bloquea parcialmente líneas de cobertura desde el atacante.',
          "Permite retener 1 dado de defensa automáticamente como éxito normal sin tirarlo (bloqueado por Saturación).",
        ],
      },
      {
        heading: "Oscurecido",
        paragraphs: [
          'Un blanco está oscurecido si la línea visual atraviesa terreno pesado situado a más de 1" tanto del atacante como del defensor.',
          "El atacante debe descartar un éxito crítico retenido y sus críticos restantes pasan a ser éxitos normales (o empeora críticos en KT24).",
        ],
      },
    ],
  },
];
