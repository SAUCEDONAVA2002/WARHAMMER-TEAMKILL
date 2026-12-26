/** Fichas que las reglas ponen sobre un agente, cotejadas con el PDF de cada equipo. */

export interface TokenStats {
  apl?: number;
  /** Pulgadas de Movimiento, además de lo que quite estar herido. */
  mov?: number;
  /** Estar herido no le quita Movimiento. */
  sureFooted?: true;
  /** Salvación que tiene mientras la lleva. */
  save?: number;
  /** Empeora 1 el Impacto; no se suma a estar herido. */
  worsened?: true;
  /** Resta 2" al Movimiento; no se suma a estar herido. */
  slowed?: true;
}

export interface TokenGain {
  /** Regla del arma que la pone. */
  rule?: RegExp;
  weapon?: RegExp;
  onlyFor?: readonly string[];
  /** Solo si quien la da era quien atacaba, no quien replicaba. */
  acting?: true;
  /**
   * Sobre el rival: "damage", le hizo daño; "crit", un crítico le hizo daño; "retained", retuvo un crítico, haga daño o
   * no; "alive", basta con que siga en pie. Sobre quien lucha: "kill", incapacitó al rival; "pain", lo hirió o lo
   * incapacitó; "fray", participó en la tirada; "dying", iba a caer; "ward", una defensa suya frenó un dado. "killer":
   * sobre el rival que abatió a uno de los tuyos.
   */
  on: "damage" | "crit" | "retained" | "alive" | "kill" | "pain" | "fray" | "dying" | "ward" | "killer";
  ward?: string;
  /** Heridas que tiene que tener quien cae. */
  minWounds?: number;
  /** Ficha tuya que tenía que llevar quien cae. */
  victim?: string;
  gear?: string;
  /** Depende de algo que la app no ve: lo contesta su dueño. En combate cuerpo a cuerpo no hace falta si es "ranged". */
  ask?: { text: string; when: "ranged" | "always" };
}

export interface TokenLoss {
  /** Regla que la gasta al usarse después de tirar. */
  power?: string;
  /** Con ella se va una ficha por cada dado repetido, en vez de una sola. */
  perDie?: true;
  /** Defensa que la gasta cuando frena un dado. */
  ward?: string;
  /** La gasta el arma de su dueño usada contra quien la lleva. */
  rule?: RegExp;
  /** La gasta esta arma cuando la usa quien la lleva. */
  weapon?: RegExp;
}

export interface TokenDef {
  id: string;
  factionId: string;
  name: string;
  /** Nombre corto para el retrato, si el completo no cabe o se confunde con otro. */
  badge?: string;
  /** Qué hace mientras está puesta, en una línea. */
  text: string;
  /** Sobre quién va, visto por el dueño de la ficha. */
  on: "enemy" | "friend" | "any";
  carriers?: readonly string[];
  except?: readonly string[];
  /** Cuántas admite el mismo agente. Sin él, una. */
  max?: number;
  /** Cómo se llama cada cantidad, si no es un número. */
  levels?: readonly string[];
  /** El dueño solo la tiene sobre un agente a la vez. */
  single?: true;
  /**
   * Hasta cuándo dura; sin él, toda la batalla. "carrier": acaba la siguiente activación de quien la lleva. "restart":
   * empieza la siguiente activación de quien la lleva, que se la puso en la suya. "start": empieza la siguiente activación de quien la lleva. "source": empieza la de quien la puso.
   */
  ends?: "round" | "carrier" | "restart" | "start" | "source";
  /** Agentes que la ponen, cuando dura hasta que se activen o caigan. */
  source?: readonly string[];
  stats?: TokenStats;
  /** Daño al activarse quien la lleva, por cada ficha. */
  hurt?: {
    by: 1 | "D3";
    /** Equipo del dueño que lo sube a 1D3. */
    d3Gear?: string;
    /** Lo que elige después quien la lleva: dejarla, quitarla con 3+ en 1D6 o quitarla con 1 LPA menos en esa activación. */
    exits?: readonly ("stay" | "roll" | "apl")[];
  };
  gain?: TokenGain;
  loss?: TokenLoss;
  /** Quien la lleva también puede quitársela. */
  carrierRemoves?: true;
  /** No cae al llegar a 0 heridas: cae al perder la ficha. */
  undying?: true;
  /** Se gasta para ignorar 1D6 del daño normal recién recibido. */
  soaks?: true;
}

/** Fichas del reglamento: las pone cualquier equipo. */
export const ANY_OWNER = "*";

const team = (factionId: string, defs: readonly Omit<TokenDef, "factionId">[]): TokenDef[] => defs.map((def) => ({ ...def, factionId }));

const UNOBSCURED = "Los enemigos no pueden estar oscurecidos cuando dispara, hasta que empiece su siguiente activación.";
const SPOTTED = "Quien le dispara desde donde pide la regla gana Buscar ligera y no puede estar oscurecido.";
const D3_ON_ACTIVATION = "Al activarse sufre 1D3 de daño.";

const ONE_ORDER = "Al recibir otra orden, quita esta.";

const GROTS = ["nobz-mob-bomb-grot", "nobz-mob-knife-grot", "nobz-mob-gun-grot"];
const MOUNTED = ["clanblade", "stonesinger", "leystalker"];

export const TOKENS: readonly TokenDef[] = [
  ...team(ANY_OWNER, [
    {
      id: "stunned",
      name: "Aturdido",
      text: "Resta 1 a su LPA hasta el final de su próxima activación.",
      on: "any",
      ends: "carrier",
      stats: { apl: -1 },
      gain: { rule: /^aturdidor/i, on: "retained" },
      carrierRemoves: true,
    },
    {
      id: "boosted",
      name: "Reforzado",
      text: "Suma 1 a su LPA hasta el final de su próxima activación.",
      on: "friend",
      ends: "carrier",
      stats: { apl: 1 },
    },
  ]),
  ...team("plague-marines", [
    {
      id: "pm-poison",
      name: "Veneno",
      text: "Al activarse sufre 1 de daño, y las armas con Tóxica* le hacen 1 más.",
      on: "enemy",
      hurt: { by: 1, d3Gear: "pm-poison-vents" },
      gain: { rule: /^veneno/i, on: "damage" },
    },
  ]),
  ...team("raveners", [
    { id: "rav-poison", name: "Veneno", text: D3_ON_ACTIVATION, on: "any", hurt: { by: "D3" }, gain: { rule: /^veneno/i, on: "crit" } },
    {
      id: "rav-dorsal-sac",
      name: "Saco dorsal",
      badge: "Saco",
      text: "Su descarga venenosa gana 1 Ataque y Letal 5+ y pierde el Alcance hasta que la dispare. Quítala si usa Excavar.",
      on: "friend",
      carriers: ["venomspitter"],
      loss: { weapon: /^Descarga venenosa/ },
    },
  ]),
  ...team("nemesis-claw", [
    { id: "nc-terrorchem", name: "Terrorquímica", badge: "Terror", text: D3_ON_ACTIVATION, on: "any", hurt: { by: "D3" }, gain: { rule: /^terrorquímica/i, on: "crit" } },
    {
      id: "nc-trophy",
      name: "Trofeo macabro",
      badge: "Trofeo",
      text: 'Los enemigos visibles a 2" o menos de él tiran 1 Ataque menos.',
      on: "friend",
      single: true,
      gain: {
        on: "kill",
        gear: "nc-grisly-trophy",
        ask: { text: '¿Cayó a 2" o menos y quieres usar el Trofeo macabro (una vez por batalla)?', when: "always" },
      },
    },
  ]),
  ...team("vespid-stingwings", [
    {
      id: "vs-fragment",
      name: "Fragmento de neutrones",
      badge: "Fragmento",
      text: "Al activarse sufre 1D3 de daño por cada una.",
      on: "enemy",
      max: 9,
      hurt: { by: "D3" },
      gain: { rule: /^fragmento de neutrones/i, on: "damage" },
    },
  ]),
  ...team("tempestus-aquilons", [
    {
      id: "ta-detected",
      name: "Detectado",
      text: "Si dispara a un Aquilon, repites un dado de defensa; en combate, cada bloqueo tuyo puede parar dos éxitos.",
      on: "enemy",
      ends: "round",
    },
  ]),
  ...team("mandrakes", [
    {
      id: "mk-balefire",
      name: "Fuego Funesto",
      badge: "Funesto",
      text: "Sobre un enemigo: 1 más a los dos daños y Saturación al dispararle. Sobre una Mandrágora: quien le dispara hace 1 menos.",
      on: "any",
      single: true,
      ends: "source",
      source: ["mandrakes-abyssal"],
    },
    {
      id: "mk-oubliex-off",
      name: "Oubliex apagado",
      badge: "Oubliex",
      text: "Ya ignoró un golpe. Se enciende al prepararse o si incapacita a alguien con la hoja espectral: entonces quítala.",
      on: "friend",
      carriers: ["mandrakes-nightfiend"],
      ends: "round",
      gain: { on: "ward", ward: "Oubliex" },
    },
    {
      id: "mk-haunting-focus",
      name: "Foco Obsesivo",
      badge: "Foco",
      text: "Si va a activarse y tu Fauces del Lamento está preparado, puede activarse antes.",
      on: "enemy",
      single: true,
      ends: "round",
    },
  ]),
  ...team("murderwing", [
    {
      id: "mw-challenge",
      name: "Desafío",
      text: "Contra él, el Campeón del Caos elige una regla para su arma en combate. Si lo incapacita, ganas 1 PM.",
      on: "enemy",
      single: true,
    },
  ]),
  ...team("sanctifiers", [
    {
      id: "san-blaze",
      name: "Llamarada",
      text: "Al activarse sufre 1D3 de daño; después puede apagarla con 3+ en 1D6 o con 1 LPA menos en esa activación.",
      on: "any",
      hurt: { by: "D3", exits: ["roll", "apl"] },
      gain: { rule: /^llamas/i, on: "crit" },
      carrierRemoves: true,
    },
    {
      id: "san-doused",
      name: "Empapado",
      text: "Las armas con Llamas* ganan Buscar contra él, y se quita después de usar una.",
      on: "enemy",
      loss: { rule: /^llamas/i },
    },
  ]),
  ...team("celestian-insidiants", [
    { id: "ci-suspicion", name: "Sospecha", text: "Al dispararle o combatirle, tus armas ganan Castigador.", on: "enemy", ends: "round" },
    {
      id: "ci-inspiring",
      name: "Inspiradora",
      text: "Sus armas ganan Severo. También la gana al cargar.",
      on: "friend",
      gain: { on: "kill", minWounds: 6 },
    },
    {
      id: "ci-ultimatum",
      name: "Ultimátum aceptado",
      badge: "Aceptado",
      text: "El mandoble de tu Mortisanctus tira 1 Ataque más contra él (máximo 5).",
      on: "enemy",
      single: true,
    },
    {
      id: "ci-ultimatum-refused",
      name: "Ultimátum rechazado",
      badge: "Rechazado",
      text: "En combate contra tus Insidiantes tira 1 Ataque menos.",
      on: "enemy",
      single: true,
    },
    {
      id: "ci-ultimatum-won",
      name: "Ultimátum cumplido",
      badge: "Cumplido",
      text: "Su mandoble tira 1 Ataque más el resto de la batalla (máximo 5).",
      on: "friend",
      carriers: ["celestian-insidiants-mortisanctus"],
      gain: { on: "kill", victim: "ci-ultimatum" },
    },
    { id: "ci-ardour", name: "Bendición de Ardor", badge: "Ardor", text: "Suma 1 a su LPA el resto de la batalla.", on: "friend", except: ["celestian-superior"], stats: { apl: 1 } },
    { id: "ci-wrath", name: "Bendición de Ira", badge: "Ira", text: "Sus armas ganan Incesante el resto de la batalla.", on: "friend" },
  ]),
  ...team("brood-brothers", [
    {
      id: "bb-crossfire",
      name: "Fuego Cruzado",
      badge: "Cruzado",
      text: "Al atacarle o replicarle, quita las que quieras: cada una repite un dado de ataque.",
      on: "enemy",
      max: 9,
      gain: { acting: true, on: "alive" },
      loss: { power: "bb-crossfire", perDie: true },
    },
  ]),
  ...team("scout-squad", [
    { id: "sc-target", name: "Objetivo", text: "Tus Exploradores repiten un dado de ataque contra él.", on: "enemy" },
    { id: "sc-track", name: "Rastreado", text: "Tus Exploradores ganan Buscar ligera al dispararle.", on: "enemy", ends: "round" },
    {
      id: "sc-auspex",
      name: "Escaneo Auspex",
      badge: "Auspex",
      text: 'Tus Exploradores no ven oscurecidos a los enemigos a 8" o menos de él.',
      on: "friend",
      carriers: ["tracker"],
      ends: "restart",
    },
    { id: "sc-optics", name: "Óptica", text: UNOBSCURED, on: "friend", carriers: ["sniper"], ends: "restart" },
  ]),
  ...team("angels-of-death", [{ id: "aod-optics", name: "Ópticas", text: UNOBSCURED, on: "friend", carriers: ["aod-eliminator"], ends: "restart" }]),
  ...team("goremongers", [
    {
      id: "gm-tank",
      name: "Tanque de Sangre",
      badge: "Tanque",
      text: "Sube cuando incapacita a alguien en su alcance de control o visible a 2\" o menos, y baja al usar una regla de Sanguavitae.",
      on: "friend",
      max: 2,
      levels: ["medio", "lleno"],
      gain: { on: "kill", ask: { text: '¿Cayó visible a 2" o menos y sube su Tanque de Sangre?', when: "ranged" } },
    },
    {
      id: "gm-bleeding",
      name: "Sangrado",
      text: 'Un Traficante a 8" o menos puede quitarla en su activación para subir su Tanque de Sangre.',
      on: "enemy",
      gain: { weapon: /^Pistolas automáticas gemelas/, onlyFor: ["goremonger-inciter"], on: "damage" },
    },
  ]),
  ...team("nobz-mob", [
    {
      id: "nm-riled",
      name: "Cabreo",
      text: "En guardia puede gastarla para ignorar 1D6 del daño normal que recibe o para sumar 1D3 a un golpe en combate.",
      on: "friend",
      except: GROTS,
      gain: { on: "fray" },
      loss: { power: "nm-riled" },
      soaks: true,
    },
  ]),
  ...team("battleclade", [
    { id: "bc-omniscanner", name: "Omniescáner", badge: "Escaneado", text: "Tus armas ganan Incesante contra él.", on: "enemy" },
    {
      id: "bc-gaze",
      name: "Mirada del Omnissiah",
      badge: "Mirada",
      text: "Tus armas ganan Buscar ligera al dispararle y no puede estar oscurecido.",
      on: "enemy",
      ends: "round",
    },
  ]),
  ...team("exodite-dragon-masters", [
    {
      id: "edm-speed",
      name: "Velocidad",
      text: "4+ si acabó el Esprint a 4\" o más, 7+ si a 7\" o más. Quítala si acaba la activación sin Esprint, retrocedió o avanzó menos.",
      on: "friend",
      carriers: MOUNTED,
      max: 2,
      levels: ["4+", "7+"],
    },
  ]),
  ...team("inquisitorial-agents", [
    { id: "ia-quarry", name: "Presa", text: "Tus armas ganan Incesante contra él. Si cae, puedes elegir otra presa.", on: "enemy", single: true, ends: "round" },
    {
      id: "ia-guidance",
      name: "Guía",
      text: "Al tirar ataque, un fallo pasa a éxito normal o un éxito normal a crítico.",
      on: "friend",
      single: true,
      ends: "source",
      source: ["inquisitorial-agents-mystic"],
    },
    {
      id: "ia-protection",
      name: "Protección",
      text: "Cuando le disparan, un fallo de defensa pasa a éxito normal o un éxito normal a crítico.",
      on: "friend",
      single: true,
      ends: "source",
      source: ["inquisitorial-agents-mystic"],
    },
    {
      id: "ia-denounced",
      name: "Denunciado",
      text: "No puede activarse ni actuar hasta que sea el último, o hasta que se activen tantos de los suyos como salió en el D3.",
      on: "enemy",
      ends: "round",
    },
    {
      id: "ia-chastened",
      name: "Reprendido",
      text: "Pierde la regla de su ficha que eligió tu Hexorcista hasta el final de su próxima activación.",
      on: "enemy",
      ends: "carrier",
    },
  ]),
  ...team("ratlings", [
    { id: "rt-designated", name: "Objetivo designado", badge: "Designado", text: "Los rifles de tus Ratlings ganan Letal 5+ al dispararle.", on: "enemy", single: true, ends: "round" },
    { id: "rt-spotted", name: "Avistado", text: SPOTTED, on: "enemy", ends: "round" },
    { id: "rt-optics", name: "Óptica", text: `${UNOBSCURED} Su rifle estático gana Letal 5+.`, on: "friend", carriers: ["ratlings-sneak"], ends: "restart" },
  ]),
  ...team("xv26-stealth-battlesuits", [
    {
      id: "xv-focused-markerlight",
      name: "Marcador concentrado",
      badge: "Marcador",
      text: "Una vez en este punto de inflexión, uno de los tuyos mejora 1 el Impacto al dispararle.",
      on: "enemy",
      ends: "round",
    },
    {
      id: "xv-photon",
      name: "Granada de fotones",
      badge: "Fotones",
      text: 'Resta 2" a su Movimiento hasta el final de su próxima activación.',
      on: "enemy",
      ends: "carrier",
      stats: { mov: -2 },
    },
  ]),
  ...team("wolf-scouts", [
    {
      id: "ws-senses-severe",
      name: "Sentidos: Severo",
      badge: "Severo",
      text: "Su carabina gana Severo hasta que empiece su siguiente activación.",
      on: "friend",
      carriers: ["wolf-scouts-ojogelido"],
      ends: "restart",
    },
    {
      id: "ws-senses-saturate",
      name: "Sentidos: Saturación",
      badge: "Saturación",
      text: "Su carabina gana Saturación y no ve oscurecidos hasta que empiece su siguiente activación.",
      on: "friend",
      carriers: ["wolf-scouts-ojogelido"],
      ends: "restart",
    },
    {
      id: "ws-call-storm",
      name: "Llamar a la Tormenta",
      badge: "Tormenta",
      text: 'Está oscurecido mientras siga por completo en tu TORMENTA y a más de 3" de quien actúa.',
      on: "friend",
      single: true,
      ends: "source",
      source: ["wolf-scouts-sacerdote-runico"],
    },
  ]),
  // Equipos desclasificados.
  ...team("blooded", [
    { id: "bl-blooded", name: "Sed de Sangre", badge: "Sangre", text: "Sus armas ganan Preciso 1. Las repartes en la fase de estrategia, una por agente.", on: "friend" },
    {
      id: "bl-gaze",
      name: "Mirada de los Dioses",
      badge: "Mirada",
      text: "Con Sed de Sangre, un éxito normal de ataque pasa a crítico. Hacen falta cuatro agentes con esa ficha.",
      on: "friend",
      single: true,
      ends: "round",
    },
    { id: "bl-glory-kill", name: "Muerte gloriosa", badge: "Gloriosa", text: "Tus armas ganan Incesante contra él, o Implacable si quien ataca tiene Sed de Sangre.", on: "enemy", ends: "round" },
    {
      id: "bl-whispered",
      name: "Nombre susurrado en sangre",
      badge: "Nombrado",
      text: "Tu Tirador Certero le dispara como si tuviera Sed de Sangre y la Mirada de los Dioses.",
      on: "enemy",
      single: true,
    },
    { id: "bl-enraged", name: "Estimulante: Enfurecido", badge: "Enfurecido", text: "Sus armas de combate ganan Implacable.", on: "friend" },
    { id: "bl-fortified", name: "Estimulante: Fortificado", badge: "Fortificado", text: "Por cada dado que le haga 3 o más tira 1D6: con 5 o más sufre 1 menos.", on: "friend" },
  ]),
  ...team("corsair-voidscarred", [
    {
      id: "cv-warding-shield",
      name: "Escudo protector",
      badge: "Escudo",
      text: "Ignora el primer dado de daño normal que reciba.",
      on: "friend",
      single: true,
      ends: "source",
      source: ["corsair-way-seeker"],
      loss: { ward: "Escudo protector" },
    },
  ]),
  ...team("death-korps", [
    { id: "dk-take-aim", name: "Orden: Apunten", badge: "Apunten", text: `Sus armas a distancia ganan Incesante, menos el detonador remoto. ${ONE_ORDER}`, on: "friend", ends: "round" },
    { id: "dk-fix-bayonets", name: "Orden: Calen bayonetas", badge: "Bayoneta", text: `Sus armas de combate ganan Incesante. ${ONE_ORDER}`, on: "friend", ends: "round" },
    { id: "dk-dig-in", name: "Orden: Atrincherarse", badge: "Trinchera", text: `En cobertura repite los dados de defensa de un mismo resultado. ${ONE_ORDER}`, on: "friend", ends: "round" },
    { id: "dk-move", name: "Orden: Avancen", badge: "Avancen", text: `Suma 1" a su Movimiento al reposicionarse. ${ONE_ORDER}`, on: "friend", ends: "round" },
  ]),
  ...team("exaction-squad", [
    { id: "es-marked", name: "Marcado por la justicia", badge: "Marcado", text: "Tus armas ganan Castigador contra él.", on: "enemy", single: true, ends: "round" },
    {
      id: "es-veriscant",
      name: "Veriscant",
      text: "Tus armas ganan Letal 5+ y Severo contra él.",
      on: "enemy",
      single: true,
      ends: "source",
      source: ["malocator"],
    },
  ]),
  ...team("farstalker-kinband", [
    { id: "fk-mark", name: "Marca de caza", badge: "Marca", text: "Tus armas ganan Equilibrado contra él.", on: "enemy", single: true, ends: "round" },
    { id: "fk-shriek", name: "Chillido de victoria", badge: "Chillido", text: "Sus armas ganan Equilibrado el resto de la batalla.", on: "friend" },
    { id: "fk-vengeance", name: "Venganza", text: "Las armas de tus demás agentes ganan Implacable contra él el resto de la batalla.", on: "enemy" },
  ]),
  ...team("fellgor-ravagers", [
    {
      id: "fr-frenzy",
      name: "Frenesí",
      text: "Sigue en juego, herido y En guardia. Cae con un crítico, con dos golpes normales o al acabar su activación o reacción.",
      on: "friend",
      ends: "carrier",
      gain: { on: "dying" },
      undying: true,
    },
  ]),
  ...team("hand-of-the-archon", [
    {
      id: "hota-pain",
      name: "Dolor",
      text: "Gasta una para repetir los dados de un mismo resultado, sumar 1 a su LPA, recuperar 1D3+1 heridas o esprintar tras abatir.",
      on: "friend",
      max: 9,
      gain: { on: "pain" },
      loss: { power: "hota-pain" },
    },
    { id: "hota-dark-animus", name: "Ánimo oscuro", badge: "Ánimo", text: "Suma 1 a su LPA hasta que empiece su siguiente activación.", on: "friend", ends: "restart", stats: { apl: 1 } },
    { id: "hota-poison", name: "Veneno", text: D3_ON_ACTIVATION, on: "any", hurt: { by: "D3" } },
    { id: "hota-painbringer", name: "Droga: Portadolor", badge: "Portadolor", text: "Por cada dado que le haga 3 o más tira 1D6: con 6 sufre 1 menos.", on: "friend" },
    { id: "hota-hypex", name: "Droga: Hypex", badge: "Hypex", text: "Estar herido no le quita Movimiento.", on: "friend", stats: { sureFooted: true } },
  ]),
  ...team("hearthkyn-salvagers", [
    {
      id: "hs-grudge",
      name: "Rencor",
      text: "Por cada una, tus agentes convierten un éxito normal en crítico al atacarle o replicarle.",
      on: "enemy",
      max: 9,
      gain: { on: "killer" },
    },
    {
      id: "hs-system-jam",
      name: "Sistemas bloqueados",
      badge: "Bloqueado",
      text: "No puede activarse mientras le quede por activar a otro de los suyos sin esta ficha. Se quita al activarse.",
      on: "enemy",
      ends: "start",
    },
  ]),
  ...team("hierotek-circle", [
    {
      id: "hc-madness",
      name: "Locura",
      text: "Si va a activarse puedes tirar 1D6: con su LPA o más, no se activa esta vez. Si lo consigue, quítala.",
      on: "enemy",
      single: true,
      ends: "source",
      source: ["hierotek-psychomancer"],
    },
    {
      id: "hc-reinforce",
      name: "Metal reforzado",
      badge: "Reforzado",
      text: "Cada dado de 3 o más de daño le hace 1 menos.",
      on: "friend",
      single: true,
      ends: "source",
      source: ["hierotek-technomancer"],
    },
  ]),
  ...team("kasrkin", [
    {
      id: "ks-auspex",
      name: "Escaneo Auspex",
      badge: "Auspex",
      text: 'Tus Kasrkin no ven oscurecidos a los enemigos a 8" o menos de él.',
      on: "friend",
      carriers: ["explorador-kasrkin"],
      ends: "restart",
    },
  ]),
  ...team("legionaries", [
    { id: "lg-khorne", name: "Marca de Khorne", badge: "Khorne", text: "Sus armas de combate ganan Severo.", on: "friend", except: ["legionaries-balefire-acolyte"] },
    { id: "lg-nurgle", name: "Marca de Nurgle", badge: "Nurgle", text: "Por cada dado de 3 o más de daño normal tira 1D6: con 5 o más sufre 1 menos.", on: "friend" },
    { id: "lg-slaanesh", name: "Marca de Slaanesh", badge: "Slaanesh", text: 'Suma 1" a su Movimiento.', on: "friend", stats: { mov: 1 } },
    { id: "lg-tzeentch", name: "Marca de Tzeentch", badge: "Tzeentch", text: "Sus armas a distancia ganan Severo.", on: "friend" },
    { id: "lg-undivided", name: "Marca Indivisa", badge: "Indivisa", text: 'Sus armas ganan Incesante contra enemigos a 6" o menos.', on: "friend" },
    {
      id: "lg-daemon",
      name: "Demonio desatado",
      badge: "Demonio",
      text: "Cada dado de 4 o más de daño le hace 1 menos y su garra gana Incesante y Letal 5+. No recoge marcadores ni hace acciones de misión.",
      on: "friend",
      carriers: ["legionaries-anointed"],
    },
    { id: "lg-warded", name: "Armadura protegida", badge: "Salva 2+", text: "Su Salvación pasa a 2+.", on: "friend", single: true, ends: "round", stats: { save: 2 } },
  ]),
  ...team("novitiates", [
    {
      id: "nov-blaze",
      name: "Llamarada",
      text: "Al activarse sufre 1D3 de daño; antes de actuar puede apagarla con 1 LPA menos en esa activación.",
      on: "any",
      hurt: { by: "D3", exits: ["stay", "apl"] },
      gain: {
        weapon: /^Lanzallamas del Ministorum/,
        on: "crit",
        ask: { text: "¿Usas el ardid de tiroteo que le pone Llamarada? Descuenta su PM.", when: "always" },
      },
      carrierRemoves: true,
    },
    {
      id: "nov-frenzy",
      name: "Azotada al frenesí",
      badge: "Frenesí",
      text: 'Suma 1 a su LPA y 1" a su Movimiento y puede hacer 2 combates en su próxima activación.',
      on: "friend",
      except: ["novitiates-superior"],
      ends: "carrier",
      stats: { apl: 1, mov: 1 },
    },
  ]),
  ...team("pathfinders", [
    {
      id: "pf-markerlight",
      name: "Marcador láser",
      badge: "Marcador",
      text: "Mejora a quien le dispara según cuántas lleve. Quita una la primera vez que se mueva en cada activación.",
      on: "enemy",
      max: 5,
    },
    {
      id: "pf-photon",
      name: "Granada de fotones",
      badge: "Fotones",
      text: 'Resta 2" a su Movimiento y no puede esprintar hasta el final de su próxima activación.',
      on: "enemy",
      ends: "carrier",
      stats: { mov: -2 },
    },
  ]),
  ...team("void-dancer-troupe", [
    {
      id: "vd-cruelty",
      name: "Crueldad humillante",
      badge: "Crueldad",
      text: 'Resta 2" a su Movimiento y empeora 1 su Impacto, sin sumarse a estar herido, hasta el final de su próxima activación.',
      on: "enemy",
      ends: "carrier",
      stats: { worsened: true, slowed: true },
      gain: { rule: /^crueldad humillante/i, on: "damage" },
    },
  ]),
  ...team("warpcoven", [
    {
      id: "wc-mindburn",
      name: "Quemamentes",
      text: "Empeora 1 su Impacto, sin sumarse a estar herido, hasta el final de su próxima activación.",
      on: "any",
      single: true,
      ends: "carrier",
      stats: { worsened: true },
      gain: { rule: /^quemamentes/i, on: "crit" },
    },
    {
      id: "wc-alight",
      name: "En llamas",
      text: "Tus armas ganan Incesante contra él.",
      on: "enemy",
      single: true,
      ends: "source",
      source: ["warpcoven-hechicero-fuego"],
    },
  ]),
  ...team("wyrmblade", [
    {
      id: "wb-soulsight",
      name: "Visión de almas",
      badge: "Visión",
      text: "Contra él, el rifle de tu Sanctus gana Saturación y no lo ve oscurecido, y la biodaga gana Brutal y Equilibrado.",
      on: "enemy",
      single: true,
    },
  ]),
];

export const TOKEN_BY_ID: ReadonlyMap<string, TokenDef> = new Map(TOKENS.map((def) => [def.id, def]));
