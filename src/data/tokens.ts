/** Fichas que las reglas ponen sobre un agente, cotejadas con el PDF de cada equipo. */

export interface TokenStats {
  apl?: number;
  /** Pulgadas de Movimiento, además de lo que quite estar herido. */
  mov?: number;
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
  /** Regla que la gasta al usarse después de tirar; quita una ficha por cada dado repetido. */
  power?: string;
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
   * empieza la siguiente activación de quien la lleva, que se la puso en la suya. "source": empieza la de quien la puso.
   */
  ends?: "round" | "carrier" | "restart" | "source";
  /** Agentes que la ponen, cuando dura hasta que se activen o caigan. */
  source?: readonly string[];
  stats?: TokenStats;
  /** Daño al activarse quien la lleva, por cada ficha. */
  hurt?: {
    by: 1 | "D3";
    /** Equipo del dueño que lo sube a 1D3. */
    d3Gear?: string;
    /** Cómo puede quitársela después: con 3+ en 1D6, o con 1 LPA menos en esa activación. */
    exits?: readonly ("roll" | "apl")[];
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
      text: "Su descarga venenosa gana 1 Ataque y Letal 5+ y pierde el Alcance hasta que la dispare. Quítala si usa Excavar.",
      on: "friend",
      carriers: ["venomspitter"],
      loss: { weapon: /^Descarga venenosa/ },
    },
  ]),
  ...team("nemesis-claw", [
    { id: "nc-terrorchem", name: "Terrorquímica", text: D3_ON_ACTIVATION, on: "any", hurt: { by: "D3" }, gain: { rule: /^terrorquímica/i, on: "crit" } },
    {
      id: "nc-trophy",
      name: "Trofeo macabro",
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
      text: "Sobre un enemigo: 1 más a los dos daños y Saturación al dispararle. Sobre una Mandrágora: quien le dispara hace 1 menos.",
      on: "any",
      single: true,
      ends: "source",
      source: ["mandrakes-abyssal"],
    },
    {
      id: "mk-oubliex-off",
      name: "Oubliex apagado",
      text: "Ya ignoró un golpe. Se enciende al prepararse o si incapacita a alguien con la hoja espectral: entonces quítala.",
      on: "friend",
      carriers: ["mandrakes-nightfiend"],
      ends: "round",
      gain: { on: "ward", ward: "Oubliex" },
    },
    {
      id: "mk-haunting-focus",
      name: "Foco Obsesivo",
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
      text: "El mandoble de tu Mortisanctus tira 1 Ataque más contra él (máximo 5).",
      on: "enemy",
      single: true,
    },
    {
      id: "ci-ultimatum-refused",
      name: "Ultimátum rechazado",
      text: "En combate contra tus Insidiantes tira 1 Ataque menos.",
      on: "enemy",
      single: true,
    },
    {
      id: "ci-ultimatum-won",
      name: "Ultimátum cumplido",
      text: "Su mandoble tira 1 Ataque más el resto de la batalla (máximo 5).",
      on: "friend",
      carriers: ["celestian-insidiants-mortisanctus"],
      gain: { on: "kill", victim: "ci-ultimatum" },
    },
    { id: "ci-ardour", name: "Bendición de Ardor", text: "Suma 1 a su LPA el resto de la batalla.", on: "friend", except: ["celestian-superior"], stats: { apl: 1 } },
    { id: "ci-wrath", name: "Bendición de Ira", text: "Sus armas ganan Incesante el resto de la batalla.", on: "friend" },
  ]),
  ...team("brood-brothers", [
    {
      id: "bb-crossfire",
      name: "Fuego Cruzado",
      text: "Al atacarle o replicarle, quita las que quieras: cada una repite un dado de ataque.",
      on: "enemy",
      max: 9,
      gain: { acting: true, on: "alive" },
      loss: { power: "bb-crossfire" },
    },
  ]),
  ...team("scout-squad", [
    { id: "sc-target", name: "Objetivo", text: "Tus Exploradores repiten un dado de ataque contra él.", on: "enemy" },
    { id: "sc-track", name: "Rastreado", text: "Tus Exploradores ganan Buscar ligera al dispararle.", on: "enemy", ends: "round" },
    {
      id: "sc-auspex",
      name: "Escaneo Auspex",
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
    { id: "bc-omniscanner", name: "Omniescáner", text: "Tus armas ganan Incesante contra él.", on: "enemy" },
    {
      id: "bc-gaze",
      name: "Mirada del Omnissiah",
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
    { id: "rt-designated", name: "Objetivo designado", text: "Los rifles de tus Ratlings ganan Letal 5+ al dispararle.", on: "enemy", single: true, ends: "round" },
    { id: "rt-spotted", name: "Avistado", text: SPOTTED, on: "enemy", ends: "round" },
    { id: "rt-optics", name: "Óptica", text: `${UNOBSCURED} Su rifle estático gana Letal 5+.`, on: "friend", carriers: ["ratlings-sneak"], ends: "restart" },
  ]),
  ...team("xv26-stealth-battlesuits", [
    {
      id: "xv-focused-markerlight",
      name: "Marcador concentrado",
      text: "Una vez en este punto de inflexión, uno de los tuyos mejora 1 el Impacto al dispararle.",
      on: "enemy",
      ends: "round",
    },
    {
      id: "xv-photon",
      name: "Granada de fotones",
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
      text: "Su carabina gana Severo hasta que empiece su siguiente activación.",
      on: "friend",
      carriers: ["wolf-scouts-ojogelido"],
      ends: "restart",
    },
    {
      id: "ws-senses-saturate",
      name: "Sentidos: Saturación",
      text: "Su carabina gana Saturación y no ve oscurecidos hasta que empiece su siguiente activación.",
      on: "friend",
      carriers: ["wolf-scouts-ojogelido"],
      ends: "restart",
    },
    {
      id: "ws-call-storm",
      name: "Llamar a la Tormenta",
      text: 'Está oscurecido mientras siga por completo en tu TORMENTA y a más de 3" de quien actúa.',
      on: "friend",
      single: true,
      ends: "source",
      source: ["wolf-scouts-sacerdote-runico"],
    },
  ]),
];

export const TOKEN_BY_ID: ReadonlyMap<string, TokenDef> = new Map(TOKENS.map((def) => [def.id, def]));
