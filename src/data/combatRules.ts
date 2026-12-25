import { parseWeaponRules } from "../lib/kt24Rules";
import type { SkillAtArmsId } from "../lib/skillAtArms";
import type { OperativeState, WeaponProfile } from "../types/game";

export type CombatRole = "attack" | "defend" | "any";
export type CombatKind = "shoot" | "fight";

export interface CombatRule {
  factionId: string;
  /** Agentes a los que se aplica. Sin lista, a todo el equipo. */
  onlyFor?: readonly string[];
  /** Agente propio que debe seguir en pie para que la regla exista. */
  needs?: string;
  /** El agente de `needs` ayuda a los demás, no a sí mismo. */
  othersOnly?: true;
  role: CombatRole;
  /** Sin tipo, vale para disparar y para combatir. */
  kind?: CombatKind;
  /** Habilidad con armas que debe estar elegida esta ronda. */
  skill?: SkillAtArmsId;
  text: string;
}

const TWO_ACTIONS = "Puede hacer 2 disparos o 2 combates en esta activación.";
const NO_PIERCING = "Al dispararle se ignora Penetración.";
const NO_SATURATE = "Al dispararle se ignora Saturación.";
const EXTRA_COVER =
  "Si retiene alguna salvación por cobertura, puede retener una más o convertir una en crítica.";
const IGNORE_ONCE = "Una vez por batalla puede ignorar el daño Normal de un dado.";
const IGNORE_FIGHT = "Una vez por ronda, en combate, puede ignorar el daño de un éxito normal.";
const CRIT_AS_NORMAL = "Puede hacer que un crítico recibido haga daño Normal.";
const LESS_FROM_THREE = "En combate, cada daño Normal o Crítico de 3 o más le hace 1 menos.";
const BLOCK_FIRST = "Puede resolver uno de sus éxitos antes del orden normal si lo usa para bloquear.";
const minusOn = (roll: number): string =>
  `Por cada dado que le haga 3 o más de daño tira 1D6: con ${roll}+ resta 1.`;
const medic = (wounds: string): string =>
  `Si va a caer a 3" o menos del Médico y visible para él, puede quedarse con ${wounds}. Una vez por ronda, sin enemigos en contacto con ninguno de los dos.`;

const NOBS = ["killa-boss", "boss-nob", "dakka-boss", "hacka-boss", "klaw-boss", "klobber-boss", "skorcha-boss"].map((nob) => `nobz-mob-${nob}`);

export const COMBAT_RULES: readonly CombatRule[] = [
  { factionId: "angels-of-death", role: "attack", text: `${TWO_ACTIONS} En dos disparos, al menos uno con arma bólter; si los dos son con rifle bólter de francotirador o bólter pesado, el segundo cuesta 1 PA más.` },
  { factionId: "angels-of-death", role: "any", text: "Aplica tus Tácticas de Capítulo, primaria y secundaria." },
  { factionId: "angels-of-death", onlyFor: ["aod-captain"], role: "defend", text: IGNORE_ONCE },
  { factionId: "angels-of-death", onlyFor: ["aod-eliminator"], role: "defend", kind: "shoot", text: `${NO_SATURATE} ${EXTRA_COVER}` },
  { factionId: "angels-of-death", onlyFor: ["aod-grenadier"], role: "attack", kind: "shoot", text: "Granadero: granadas de fragmentación y krak sin gastar usos limitados, con el Impacto mejorado en 1." },

  { factionId: "blades-of-khaine", role: "attack", text: "Puedes usar una Técnica de Aspecto por activación, cada una una vez por ronda." },
  { factionId: "blades-of-khaine", onlyFor: ["bok-dire-avenger-exarch", "bok-banshee-exarch", "bok-scorpion-exarch"], role: "attack", text: TWO_ACTIONS },
  { factionId: "blades-of-khaine", onlyFor: ["bok-banshee-exarch", "bok-banshee-warrior"], role: "attack", kind: "fight", text: "Máscara Banshee: el acierto del rival empeora 1 (no se suma a estar lesionado)." },
  { factionId: "blades-of-khaine", onlyFor: ["bok-scorpion-exarch", "bok-scorpion-warrior"], role: "attack", kind: "fight", text: "Mandiblásters: antes de tirar puede hacer 2 de daño al enemigo." },
  { factionId: "blades-of-khaine", needs: "bok-dire-avenger-exarch", role: "defend", kind: "shoot", text: 'Si está a 2" o menos del Exarca Vengador y visible para él, se ignora Penetración.' },

  { factionId: "blooded", role: "any", text: "Con una ficha de Ensangrentado, sus armas ganan Preciso 1." },
  { factionId: "blooded", onlyFor: ["bl-sharpshooter"], role: "defend", kind: "shoot", text: "Si retiene alguna salvación por cobertura, puede retener una más." },
  { factionId: "blooded", onlyFor: ["bl-trench-sweeper"], role: "defend", kind: "shoot", text: "Puede repetir los dados de defensa que quiera." },

  { factionId: "brood-brothers", role: "any", text: "Fuego cruzado: puedes retirar fichas del enemigo para repetir un dado de ataque por cada una." },
  { factionId: "brood-brothers", onlyFor: ["bb-patriarch"], role: "defend", kind: "shoot", text: NO_PIERCING },
  { factionId: "brood-brothers", onlyFor: ["bb-primus"], role: "attack", text: TWO_ACTIONS },
  { factionId: "brood-brothers", onlyFor: ["brood-brothers-agitator"], role: "any", kind: "fight", text: IGNORE_FIGHT },
  { factionId: "brood-brothers", onlyFor: ["brood-brothers-veteran"], role: "defend", text: "El daño Normal de 3 o más le hace 1 menos." },
  { factionId: "brood-brothers", needs: "brood-brothers-agitator", role: "any", text: 'Si el enemigo está a 6" o menos del Agitador, puede repetir un dado de ataque.' },
  { factionId: "brood-brothers", needs: "brood-brothers-medic", othersOnly: true, role: "defend", text: medic("1 herida (no vale para el Patriarca)") },

  { factionId: "canoptek-circle", role: "any", text: "Dentro de la matriz de tus obeliscos, sus armas ganan Preciso 1." },
  { factionId: "canoptek-circle", needs: "canoptek-reanimator", othersOnly: true, role: "defend", text: 'Si va a caer a 6" o menos del Reanimador (o ambos en la matriz), puede quedarse con 1 herida. Una vez por ronda, sin enemigos en contacto con ninguno de los dos.' },

  { factionId: "battleclade", needs: "bc-technomedic", othersOnly: true, role: "defend", text: medic("1 herida") },

  { factionId: "celestian-insidiants", role: "defend", text: "Las armas psíquicas de cuerpo a cuerpo pierden sus reglas y hacen como mucho 3/4." },
  { factionId: "celestian-insidiants", role: "any", text: "Si está Inspirando, sus armas ganan Severo." },
  { factionId: "celestian-insidiants", onlyFor: ["celestian-insidiants-warrior"], role: "any", text: "Si está Inspirando, suma 1 al daño Crítico de sus armas." },
  { factionId: "celestian-insidiants", onlyFor: ["celestian-insidiants-mortisanctus"], role: "any", kind: "fight", text: BLOCK_FIRST },

  { factionId: "corsair-voidscarred", role: "attack", kind: "shoot", text: "Con rifle shuriken o rifle largo, si no ha cargado, retrocedido ni reposicionado, gana Preciso 1." },
  { factionId: "corsair-voidscarred", onlyFor: ["corsair-fate-dealer"], role: "defend", kind: "shoot", text: NO_SATURATE },
  { factionId: "corsair-voidscarred", onlyFor: ["corsair-kurnite-hunter"], role: "defend", kind: "fight", text: "La primera vez que replica en la ronda, si está preparado, resuelve su dado primero." },

  { factionId: "death-korps", role: "any", text: "Si recibió una orden, aplícala: Incesante al disparar o combatir, o repetir defensa en cobertura." },
  { factionId: "death-korps", onlyFor: ["death-korps-bruiser"], role: "any", kind: "fight", text: IGNORE_FIGHT },
  { factionId: "death-korps", needs: "death-korps-medic", othersOnly: true, role: "defend", text: medic("1 herida") },

  { factionId: "deathwatch", role: "attack", text: `${TWO_ACTIONS} El segundo disparo cuesta 1 PA más si en los dos usa lanzagranadas auxiliar, cañón frag, incinerador de plasma, bólter Infernus, pistola de plasma o rifle Stalker, o si en alguno usa la bomba de fusión.` },
  { factionId: "deathwatch", role: "attack", text: "Al contraactuar puede hacer gratis otra acción de 1 PA distinta, pero no Combatir y Disparar en la misma contraacción." },
  { factionId: "deathwatch", role: "attack", kind: "shoot", text: 'Munición de edición especial: una vez por ronda, el arma gana Área 1" (no con Ráfaga), Devastadora 1, Letal 5+, Críticos de penetración 1, Saturación o Severo. No con granadas ni bomba de fusión.' },
  { factionId: "deathwatch", onlyFor: ["deathwatch-blademaster"], role: "any", kind: "fight", text: BLOCK_FIRST },
  { factionId: "deathwatch", onlyFor: ["deathwatch-demolisher"], role: "attack", kind: "fight", text: "Su martillo gana Brutal. Si cargó, también Incesante." },
  { factionId: "deathwatch", onlyFor: ["deathwatch-demolisher"], role: "any", kind: "fight", text: `${LESS_FROM_THREE} No se suma a El escudo que mata.` },

  { factionId: "elucidian-starstriders", onlyFor: ["elucia-vhane", "death-cult-executioner"], role: "defend", kind: "shoot", text: NO_PIERCING },
  { factionId: "elucidian-starstriders", onlyFor: ["elucia-vhane"], role: "attack", text: "Contra un enemigo ya herido, sus armas ganan Equilibrado (o Incesante si ya lo tenían)." },
  { factionId: "elucidian-starstriders", onlyFor: ["voidmaster"], role: "defend", text: IGNORE_ONCE },
  { factionId: "elucidian-starstriders", needs: "lectro-maester", role: "defend", kind: "shoot", text: 'A 4" o menos del Lectro-Maester puede repetir un dado de defensa.' },
  { factionId: "elucidian-starstriders", needs: "rejuvenat-adept", othersOnly: true, role: "defend", text: medic("3 heridas") },

  { factionId: "exaction-squad", role: "any", text: "Contra tu marcado, sus armas ganan Castigador." },
  { factionId: "exaction-squad", onlyFor: ["castigator"], role: "defend", text: minusOn(5) },
  { factionId: "exaction-squad", needs: "chirurgant", othersOnly: true, role: "defend", text: medic("1 herida") },

  { factionId: "exodite-dragon-masters", role: "defend", kind: "shoot", text: "Con Velocidad 4+ retiene una defensa normal sin tirarla. Con 7+ puede ser crítica." },

  { factionId: "farstalker-kinband", onlyFor: ["cut-skin"], role: "any", kind: "fight", text: "Por cada dado fallado del rival, hazle 1 de daño." },
  { factionId: "farstalker-kinband", onlyFor: ["cut-skin"], role: "attack", kind: "fight", text: "Tras el primer combate puede repetirlo gratis contra el mismo enemigo si ambos siguen en pie." },

  { factionId: "fellgor-ravagers", onlyFor: ["gorehorn"], role: "attack", kind: "fight", text: "Puede hacer 2 combates en esta activación." },
  { factionId: "fellgor-ravagers", onlyFor: ["toxhorn"], role: "defend", text: "Por cada dado que le haga 3 o más de daño Normal tira 1D6: con 5+ resta 1." },
  { factionId: "fellgor-ravagers", needs: "deathknell", role: "defend", text: 'A 3" o menos del Campanero sin Frenesí, puede hacer que un crítico recibido haga daño Normal.' },
  { factionId: "fellgor-ravagers", role: "defend", text: "Si recibe un crítico, o dos o más dados de daño Normal al dispararle, revisa si gana Frenesí." },

  { factionId: "gellerpox-infected", onlyFor: ["gellerpox-vulgrar", "gellerpox-bloatspawn", "gellerpox-fleshscreamer", "gellerpox-lumberghast", "gellerpox-mutant"], role: "defend", text: minusOn(4) },
  { factionId: "gellerpox-infected", onlyFor: ["gellerpox-mutant"], role: "defend", text: CRIT_AS_NORMAL },
  { factionId: "gellerpox-infected", onlyFor: ["gellerpox-glitchling"], role: "defend", kind: "shoot", text: NO_PIERCING },

  { factionId: "goremongers", onlyFor: ["goremonger-blood-herald"], role: "defend", text: IGNORE_ONCE },
  { factionId: "goremongers", onlyFor: ["goremonger-skullclaimer"], role: "defend", text: CRIT_AS_NORMAL },

  { factionId: "hand-of-the-archon", role: "any", text: "Puedes gastar 1 ficha de Dolor para repetir todos los dados de un mismo resultado." },
  { factionId: "hand-of-the-archon", role: "attack", kind: "shoot", text: "Con rifle de esquirlas, si no ha cargado, retrocedido ni reposicionado, gana Preciso 1." },
  { factionId: "hand-of-the-archon", onlyFor: ["hota-crimson-duellist"], role: "attack", kind: "fight", text: "Puede hacer 2 combates en esta activación." },
  { factionId: "hand-of-the-archon", onlyFor: ["hota-skysplinter-assassin"], role: "attack", kind: "shoot", text: "Si no marca, puede disparar 2 veces, y una de ellas (solo una) debe ser con el alanavaja." },

  { factionId: "hearthkyn-salvagers", role: "any", text: "Por cada ficha de Rencor del enemigo puedes convertir un éxito normal en crítico." },
  { factionId: "hearthkyn-salvagers", onlyFor: ["hearthkyn-theyn"], role: "defend", text: IGNORE_ONCE },
  { factionId: "hearthkyn-salvagers", onlyFor: ["hearthkyn-dozr"], role: "any", kind: "fight", text: "El daño Normal de 4 o más le hace 1 menos." },
  { factionId: "hearthkyn-salvagers", needs: "hearthkyn-field-medic", othersOnly: true, role: "defend", text: medic("1 herida") },

  { factionId: "hernkyn-yaegirs", onlyFor: ["yaegir-riflekyn"], role: "defend", kind: "shoot", text: `${NO_SATURATE} ${EXTRA_COVER}` },
  { factionId: "hernkyn-yaegirs", onlyFor: ["yaegir-theyn"], role: "defend", text: "La primera vez que vaya a caer en la batalla queda con 1 herida y se descartan los dados que falten." },

  { factionId: "hunter-clade", role: "any", text: "Aplica la doctrina activa. Protector: Incesante al disparar y peor acierto en combate. Conquistador: al revés." },
  { factionId: "hunter-clade", role: "defend", text: "Con la doctrina Baluarte, el daño Normal de 3 o más hace 1 menos. Con Agresor, su salvación empeora 1." },

  { factionId: "imperial-navy-breachers", role: "defend", kind: "shoot", text: "Contra Área o Ráfaga puede repetir un dado de defensa (dos si es Granadero)." },
  { factionId: "imperial-navy-breachers", onlyFor: ["breachers-axejack"], role: "defend", text: `Si cargó en esta ronda: ${minusOn(5)}` },

  { factionId: "inquisitorial-agents", onlyFor: ["inquisitorial-questkeeper"], role: "defend", text: minusOn(5) },
  { factionId: "inquisitorial-agents", onlyFor: ["inquisitorial-death-world-veteran"], role: "any", kind: "fight", text: IGNORE_FIGHT },
  { factionId: "inquisitorial-agents", onlyFor: ["inquisitorial-penal-legionnaire"], role: "any", text: "Contra un enemigo que ha perdido heridas, sus armas ganan Implacable." },
  { factionId: "inquisitorial-agents", needs: "inquisitorial-hexorcist", role: "any", text: 'Un enemigo visible a 6" o menos de tu Hexorcista no puede repetir dados.' },

  { factionId: "kasrkin", role: "attack", kind: "shoot", text: "Si no se mueve, puede disparar 2 veces con pistola bólter o arma láser de alta potencia." },
  { factionId: "kasrkin", skill: "for-cadia", role: "attack", kind: "fight", text: "Su primer golpe hace 1 de daño más." },
  { factionId: "kasrkin", skill: "ice-in-your-veins", role: "any", kind: "fight", text: "El primer dado que le haga 3 o más de daño Normal hace 1 menos." },
  { factionId: "kasrkin", skill: "ice-in-your-veins", role: "defend", kind: "shoot", text: "El primer dado que le haga 3 o más de daño Normal hace 1 menos." },
  { factionId: "kasrkin", onlyFor: ["francotirador-kasrkin"], role: "defend", kind: "shoot", text: NO_SATURATE },
  { factionId: "kasrkin", needs: "medico-combate-kasrkin", othersOnly: true, role: "defend", text: medic("1 herida") },

  { factionId: "kommandos", onlyFor: ["kommandos-boss-nob"], role: "attack", kind: "fight", text: "Puede hacer 2 combates en esta activación." },

  { factionId: "legion-of-the-damned", role: "attack", text: "Con Pyromortis 3 o más puede hacer 2 disparos (al menos uno con pistola bólter o bólter) o 2 combates en esta activación." },
  { factionId: "legion-of-the-damned", role: "any", text: "Con Pyromortis 4, sus armas suman 1 a ambos daños." },
  { factionId: "legion-of-the-damned", onlyFor: ["legion-of-the-damned-sergeant"], role: "defend", text: IGNORE_ONCE },

  { factionId: "murderwing", role: "attack", text: `${TWO_ACTIONS} En dos disparos, al menos uno con pistola bólter.` },
  { factionId: "murderwing", onlyFor: ["murderwing-chaos-champion"], role: "any", kind: "fight", text: "Contra quien tenga tu ficha de Desafío, sus armas ganan una a elegir: Equilibrado, Brutal, Castigador, Severo o Choque." },

  { factionId: "nobz-mob", onlyFor: NOBS, role: "attack", kind: "fight", text: "Puede hacer 2 combates en esta activación." },
  { factionId: "nobz-mob", onlyFor: NOBS, role: "attack", kind: "shoot", text: 'Con un Grot amigo visible a 3" o menos puede hacer 2 disparos en esta activación, al menos uno con un arma akribilladora.' },
  { factionId: "nobz-mob", onlyFor: NOBS, role: "any", text: "Con orden En guardia puede gastar su ficha de Cabreo para ignorar 1D6 de daño (no el de Devastadora ni el daño crítico de un dado de ataque) o sumar 1D3 a un golpe en combate." },
  { factionId: "nobz-mob", onlyFor: ["nobz-mob-hacka-boss"], role: "defend", text: "El rival solo puede retener críticos con 6, aunque tenga Letal, Desgarrador o Severo." },
  { factionId: "nobz-mob", onlyFor: ["nobz-mob-klobber-boss"], role: "any", kind: "fight", text: LESS_FROM_THREE },

  { factionId: "legionaries", role: "attack", text: `${TWO_ACTIONS} En dos disparos, al menos uno con pistola bólter o bólter.` },
  { factionId: "legionaries", role: "attack", text: "Marca. Khorne: Severo en combate. Tzeentch: Severo a distancia. Indiviso: Incesante a 6\" o menos." },
  { factionId: "legionaries", role: "defend", text: "Con la marca de Nurgle, por cada dado de 3 o más de daño Normal tira 1D6: con 5+ resta 1." },
  { factionId: "legionaries", onlyFor: ["legionaries-shrivetalon"], role: "defend", kind: "fight", text: "Cuando replica, resuelve su dado primero." },

  { factionId: "mandrakes", role: "defend", kind: "shoot", text: NO_PIERCING },
  { factionId: "mandrakes", onlyFor: ["mandrakes-nightfiend"], role: "defend", text: "Con el oubliex activo tira 1D6 ante un dado de daño: con 5+ lo ignora y el oubliex se apaga." },

  { factionId: "nemesis-claw", role: "attack", text: `${TWO_ACTIONS} En dos disparos, al menos uno con pistola bólter o bólter.` },
  { factionId: "nemesis-claw", role: "defend", kind: "shoot", text: 'Queda oscurecido si está a más de 8" de los enemigos que lo ven y tiene terreno pesado en su alcance de control o parte de la peana bajo terreno elevado.' },
  { factionId: "nemesis-claw", onlyFor: ["nemesis-claw-skinthief"], role: "any", kind: "fight", text: "Todo daño de 3 o más le hace 1 menos." },
  { factionId: "nemesis-claw", onlyFor: ["nemesis-claw-warrior"], role: "any", text: "Contra un enemigo lesionado o con 7 heridas o menos de máximo, sus armas ganan Letal 5+." },
  { factionId: "nemesis-claw", needs: "nemesis-claw-screecher", role: "any", text: 'Un enemigo a 3" o menos de tu Aullador no puede repetir dados de ataque.' },

  { factionId: "novitiates", role: "any", text: "Un acto de Fe por secuencia: 1 punto repite un dado, 2 puntos convierten un éxito normal en crítico." },
  { factionId: "novitiates", onlyFor: ["novitiates-penitent"], role: "attack", kind: "fight", text: "Tras combatir, si sigue en pie, puede hacer otro combate gratis (2 seguidos como máximo)." },
  { factionId: "novitiates", needs: "novitiates-hospitaller", othersOnly: true, role: "defend", text: medic("1 herida") },

  { factionId: "pathfinders", role: "attack", kind: "shoot", text: "Fichas de marcador del objetivo: 1 Saturación y Equilibrado, 2 mejora el acierto, 3 no oscurecido, 4 Buscar ligera, 5 Buscar." },

  { factionId: "phobos-strike-team", role: "attack", text: `${TWO_ACTIONS} En dos disparos, al menos uno con arma bólter.` },
  { factionId: "phobos-strike-team", onlyFor: ["incursor-sergeant", "incursor-marksman", "incursor-minelayer"], role: "attack", kind: "shoot", text: "Los enemigos no pueden estar oscurecidos para él." },
  { factionId: "phobos-strike-team", needs: "infiltrator-helix-adept", othersOnly: true, role: "defend", text: medic("1D3 heridas") },

  { factionId: "plague-marines", role: "attack", text: `${TWO_ACTIONS} En dos disparos, al menos uno con pistola bólter, bólter o arma psíquica.` },
  { factionId: "plague-marines", role: "defend", text: minusOn(4) },
  { factionId: "plague-marines", role: "any", text: "Si inflige daño con Veneno*, el objetivo gana tu ficha de Veneno; al activarse con ella sufre 1 de daño. Tóxica* suma 1 a ambos daños si ya la tenía al empezar la acción." },
  { factionId: "plague-marines", onlyFor: ["bombardier"], role: "attack", kind: "shoot", text: "Granadero: granadas de plaga y krak sin gastar usos limitados, Impacto mejorado en 1 (3+) y granada de plaga con Tóxica*." },
  { factionId: "plague-marines", onlyFor: ["warrior"], role: "defend", kind: "shoot", text: "Fortaleza repulsiva: sus dados de defensa de 5+ son éxitos críticos." },
  { factionId: "plague-marines", onlyFor: ["champion"], role: "any", text: 'Bendición del Abuelo: si un envenenado pierde heridas a 7" o menos, el Campeón recupera hasta esa cantidad (máx. 3 por punto de inflexión).' },
  { factionId: "plague-marines", onlyFor: ["icon-bearer"], role: "any", text: "Su LPA cuenta +1 para controlar marcadores; en territorio enemigo, Contagio cuesta 0 PM." },

  { factionId: "raveners", role: "attack", kind: "fight", text: "Puede hacer 2 combates en esta activación." },
  { factionId: "raveners", onlyFor: ["wrecker"], role: "defend", text: "Todo daño de 4 o más le hace 1 menos." },
  { factionId: "raveners", onlyFor: ["ravener-warrior"], role: "any", text: "Contra un enemigo que ha perdido heridas o que retrocedió en esta ronda, sus armas ganan Letal 5+." },

  { factionId: "sanctifiers", role: "defend", text: "Si le beneficia el Sermón, todo daño de 4 o más le hace 1 menos." },
  { factionId: "sanctifiers", onlyFor: ["miraculist"], role: "defend", text: "La primera vez que vaya a caer en la batalla queda con 1 herida y se descartan los dados que falten." },

  { factionId: "scout-squad", onlyFor: ["sergeant"], role: "attack", text: `${TWO_ACTIONS} En dos disparos, al menos uno con escopeta, pistola bólter o bólter.` },
  { factionId: "scout-squad", role: "any", text: "Contra un enemigo con tu ficha de Objetivo puede repetir un dado de ataque." },
  { factionId: "scout-squad", onlyFor: ["sniper"], role: "defend", kind: "shoot", text: `${NO_SATURATE} ${EXTRA_COVER}` },

  { factionId: "spectre-squad", role: "defend", kind: "shoot", text: EXTRA_COVER },
  { factionId: "spectre-squad", needs: "spectre-squad-loader", othersOnly: true, role: "attack", kind: "shoot", text: "Con el Cargador cerca, puede repetir un dado de ataque." },
  { factionId: "spectre-squad", needs: "field-medicae", othersOnly: true, role: "defend", text: medic("1 herida") },

  { factionId: "tempestus-aquilons", onlyFor: ["tempestus-aquilons-servo-sentry"], role: "attack", kind: "shoot", text: "Puede hacer 2 disparos en esta activación." },
  { factionId: "tempestus-aquilons", onlyFor: ["tempestus-aquilons-marksman"], role: "attack", kind: "shoot", text: 'Desde terreno elevado, contra un enemigo En guardia al menos 2" más abajo, su láser largo gana Severo.' },
  { factionId: "tempestus-aquilons", onlyFor: ["precursor"], role: "attack", kind: "fight", text: "Tras resolver su primer dado puede resolver otro antes que el rival." },

  { factionId: "vespid-stingwings", role: "attack", kind: "shoot", text: "Puedes gastar 1 punto de Comunión para repetir un dado. Si se movió, sus armas de neutrones ganan Penetración 1." },
  { factionId: "vespid-stingwings", onlyFor: ["shadestrain"], role: "defend", kind: "shoot", text: `${NO_PIERCING} Sus salvaciones por cobertura son críticas.` },
  { factionId: "vespid-stingwings", onlyFor: ["oversight-drone"], role: "defend", kind: "shoot", text: NO_PIERCING },

  { factionId: "void-dancer-troupe", role: "attack", text: "Aplica el Galardón que tenga: Equilibrado en combate o a distancia." },
  { factionId: "void-dancer-troupe", role: "defend", kind: "shoot", text: "Si el atacante no retiene críticos, Penetración baja 1." },

  { factionId: "warpcoven", onlyFor: ["warpcoven-hechicero", "warpcoven-rubrica-artillero", "warpcoven-rubrica-portaicono", "warpcoven-rubrica-guerrero"], role: "attack", text: TWO_ACTIONS },
  { factionId: "warpcoven", onlyFor: ["warpcoven-hechicero"], role: "any", text: "Aplica el Don de Tzeentch que elegiste para él." },
  { factionId: "warpcoven", onlyFor: ["warpcoven-rubrica-guerrero"], role: "attack", kind: "shoot", text: "Si no ha cargado ni reposicionado, o si reacciona, gana Incesante." },
  { factionId: "warpcoven", onlyFor: ["warpcoven-tzaangor-campeon"], role: "attack", kind: "fight", text: "Tras su primer combate, si sigue en pie, puede hacer otro gratis." },
  { factionId: "warpcoven", onlyFor: ["warpcoven-tzaangor-campeon", "warpcoven-tzaangor-guerrero", "warpcoven-tzaangor-portaicono"], needs: "warpcoven-tzaangor-portaicono", role: "defend", text: 'A 3" o menos del Portaicono tzaangor y visible para él, el daño Normal de 3 o más hace 1 menos.' },

  { factionId: "wolf-scouts", role: "attack", text: `${TWO_ACTIONS} Con plasma en los dos disparos, el segundo cuesta 1 PA más.` },
  { factionId: "wolf-scouts", onlyFor: ["wolf-scouts-lider-manada"], role: "defend", text: "La primera vez que vaya a caer en la batalla queda con 1 herida." },

  { factionId: "wrecka-krew", onlyFor: ["wrecka-krew-demolisha"], role: "defend", text: "El daño Normal de 4 o más le hace 1 menos. En guardia, también el crítico." },
  { factionId: "wrecka-krew", onlyFor: ["wrecka-krew-krusha"], role: "defend", text: "El atacante solo puede retener críticos con 6, aunque tenga Letal, Desgarrador o Severo." },

  { factionId: "wyrmblade", role: "attack", text: "Si pasó de Oculto a En guardia al activarse, o no era visible, sus armas ganan Incesante." },
  { factionId: "wyrmblade", onlyFor: ["wyrmblade-kelermorph", "wyrmblade-locus", "wyrmblade-sanctus-francotirador", "wyrmblade-sanctus-garra"], role: "defend", kind: "shoot", text: `Al dispararle se ignoran Penetración y Saturación. ${EXTRA_COVER}` },
  { factionId: "wyrmblade", onlyFor: ["wyrmblade-kelermorph"], role: "attack", kind: "shoot", text: "Puede hacer 2 disparos en esta activación." },
  { factionId: "wyrmblade", onlyFor: ["wyrmblade-locus"], role: "attack", kind: "fight", text: "Puede hacer 2 combates en esta activación." },
  { factionId: "wyrmblade", onlyFor: ["wyrmblade-locus"], role: "any", kind: "fight", text: "Puede resolver uno de sus éxitos antes del orden normal si lo usa para bloquear." },

  { factionId: "xv26-stealth-battlesuits", role: "attack", kind: "shoot", text: 'Según dónde esté el objetivo: Preciso 1 a 3" de tu territorio, 2 dentro de él, 3 a 3" de tu zona de despliegue.' },
  { factionId: "xv26-stealth-battlesuits", needs: "xv26-designator", role: "attack", kind: "shoot", text: "Si el Designador tiene marcado al objetivo, el arma gana Severo." },
  { factionId: "xv26-stealth-battlesuits", needs: "xv26-stealth-battlesuits-marker-drone", othersOnly: true, role: "attack", kind: "shoot", text: "Si el Dron Marcador tiene marcado al objetivo, el arma gana Severo." },
];

const COUNTERACT_ANY_ORDER: Readonly<Record<string, readonly string[] | "all">> = {
  "angels-of-death": "all",
  deathwatch: "all",
  "legion-of-the-damned": "all",
  legionaries: "all",
  murderwing: "all",
  "nemesis-claw": "all",
  "phobos-strike-team": "all",
  "plague-marines": "all",
  raveners: "all",
  "wolf-scouts": "all",
  "scout-squad": ["sergeant"],
  warpcoven: [
    "warpcoven-hechicero",
    "warpcoven-rubrica-artillero",
    "warpcoven-rubrica-portaicono",
    "warpcoven-rubrica-guerrero",
  ],
  "xv26-stealth-battlesuits": ["xv26-infiltrator"],
};

/** Equipos y agentes que reaccionan también con la orden Oculto. */
export function counteractsWithAnyOrder(factionId: string, templateId: string): boolean {
  const who = COUNTERACT_ANY_ORDER[factionId];
  return who === "all" || (who?.includes(templateId) ?? false);
}

/** "Posiciones de francotirador" (Ratlings) vuelve Silencioso el perfil estático de sus rifles según dónde estén. */
const SILENT_BY_POSITION: Readonly<Record<string, RegExp>> = { ratlings: /^Rifle .*\(estático\)$/ };

/**
 * Con orden Oculto solo se dispara un arma Silenciosa. La orden se elige al activarse: si el agente aún
 * no jugó esta ronda, la que figura puede ser la de la ronda anterior y no impide disparar.
 */
export function concealedShot(
  factionId: string,
  shooter: Pick<OperativeState, "activated" | "orderState">,
  weapon: Pick<WeaponProfile, "name" | "rules">,
): "clear" | "pending" | "conditional" | "blocked" {
  if (shooter.orderState !== "conceal" || parseWeaponRules(weapon.rules).silent) return "clear";
  if (!shooter.activated) return "pending";
  return SILENT_BY_POSITION[factionId]?.test(weapon.name) ? "conditional" : "blocked";
}

export function combatRulesFor({
  factionId,
  templateId,
  role,
  kind,
  standing,
  skill = null,
}: {
  factionId: string;
  templateId: string;
  role: Exclude<CombatRole, "any">;
  kind: CombatKind;
  /** Agentes del mismo equipo que siguen en pie. */
  standing: readonly string[];
  skill?: SkillAtArmsId | null;
}): string[] {
  const texts = COMBAT_RULES.filter(
    (rule) =>
      rule.factionId === factionId &&
      (rule.role === "any" || rule.role === role) &&
      (!rule.kind || rule.kind === kind) &&
      (!rule.skill || rule.skill === skill) &&
      (!rule.onlyFor || rule.onlyFor.includes(templateId)) &&
      (!rule.needs || standing.includes(rule.needs)) &&
      !(rule.othersOnly && rule.needs === templateId),
  ).map((rule) => rule.text);
  return [...new Set(texts)];
}
