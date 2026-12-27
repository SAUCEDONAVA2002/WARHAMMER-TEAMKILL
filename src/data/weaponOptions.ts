/**
 * Armas que puede llevar cada operativo según la lista de su comando (PDF oficial de cada equipo;
 * Nobz y Legión de los Condenados, Wahapedia). Los números son los de `<templateId>-wN`.
 * Quien no aparece lleva todas las armas de su ficha.
 */
export type WeaponOption = readonly number[];

const any = (...weapons: number[]): WeaponOption[] => weapons.map((weapon) => [weapon]);

/** Una alternativa de cada grupo. */
const cross = (...groups: WeaponOption[][]): WeaponOption[] =>
  groups.reduce<WeaponOption[]>((done, group) => done.flatMap((head) => group.map((tail) => [...head, ...tail])), [[]]);

const tau = cross([[1, 2], [3, 4]], [[5]]);

export const WEAPON_OPTIONS: Record<string, Record<string, WeaponOption[]>> = {
  "angels-of-death": {
    "aod-assault-sgt": [...cross(any(1, 2), any(5, 6, 7, 8)), [3, 4, 5]],
    "aod-intercessor-gunner": cross([[1], [4], [5, 6]], [[2, 3, 7]]),
    "aod-intercessor-warrior": cross([[1], [2], [3, 4]], [[5]]),
    "angels-of-death-intercessor-sergeant": cross([[1], [2], [3, 4]], any(5, 6, 7, 8, 9)),
  },
  battleclade: {
    "bc-combat-servitor": cross(any(3, 1, 2), [[4]]),
    "bc-gun-servitor": cross([[1], [2, 3]], [[4]]),
  },
  "blades-of-khaine": {
    "bok-dire-avenger-exarch": [[1, 5], [3, 6], [4, 2], [4], [7, 2], [7]],
    "bok-banshee-exarch": [[4], [1, 3], [1, 5], [1, 2, 6], [2, 6, 5]],
    "bok-scorpion-exarch": [[1, 3], [1, 4], [2, 5]],
  },
  blooded: {
    "bl-chieftain": [...cross(any(1, 4), any(8, 10)), [2, 8], [3, 7], [5, 6, 9]],
    "bl-gunner": cross([[1], [2, 3], [4], [5, 6]], [[7]]),
  },
  "brood-brothers": {
    "bb-commander": [[1, 5], [2, 4], [3, 6]],
    "bb-gunner": cross([[1], [2, 3], [4], [5, 6]], [[7]]),
  },
  "canoptek-circle": {
    "canoptek-tomb-crawler": cross([[2, 3], [1]], [[4]]),
    "canoptek-warrior": cross([[1], [2, 3]], [[4]]),
  },
  "celestian-insidiants": {
    "celestian-superior": [[1, 4], [2, 3, 4]],
  },
  "corsair-voidscarred": {
    "corsair-felarch": [[3, 2, 4], [1, 4]],
    "corsair-gunner": cross(any(1, 2), [[3, 4]]),
    "corsair-heavy-gunner": cross([[1, 2], [4]], [[3, 5]]),
    "corsair-warrior": [[1, 3], [2, 4]],
  },
  "death-korps": {
    "death-korps-watchmaster": [[2, 6], ...cross([[1], [3, 4], [5]], any(7, 8))],
    "death-korps-confidant": [...cross(any(2, 3), [[5]]), ...cross(any(1, 4), [[6]])],
    "death-korps-gunner": cross([[1], [2, 3], [4], [5, 6]], [[7]]),
  },
  "elucidian-starstriders": {
    voidsman: [[1, 4], [2, 3, 4]],
  },
  "exaction-squad": {
    "proctor-exactant": [[1, 2, 5], [3, 4]],
    gunner: cross([[1], [2, 3], [4]], [[5]]),
  },
  "farstalker-kinband": {
    "kill-broker": cross(any(1, 2), [[3]]),
    "heavy-gunner": cross(any(1, 2), [[3]]),
    warrior: cross(any(1, 2), [[3]]),
  },
  "exodite-dragon-masters": {
    stonesinger: [[1, 2, 3, 4], [1, 2, 3, 4, 5]],
  },
  "fellgor-ravagers": {
    ironhorn: [[1, 5], [2, 3, 4]],
    warrior: [[1, 2], [1, 3]],
  },
  "gellerpox-infected": {
    "gellerpox-mutant": [[1, 2], [1, 3]],
  },
  "hand-of-the-archon": {
    "hota-archsybarite": [[2, 7], [2, 4], [2, 6], [3, 5], [1, 7]],
    "hota-gunner": cross(any(1, 2), [[3]]),
    "hota-heavy-gunner": cross([[1], [2, 3]], [[4]]),
  },
  "hearthkyn-salvagers": {
    "hearthkyn-theyn": cross(any(1, 2, 3, 4, 5, 6), any(7, 8)),
    "hearthkyn-kinlynk": cross(any(1, 2), [[3]]),
    "hearthkyn-lokatr": cross(any(1, 2), [[3]]),
    "hearthkyn-kognitaar": cross(any(1, 2), [[3]]),
    "hearthkyn-lugger": cross(any(1, 2), [[3]]),
    "hearthkyn-warrior": cross(any(1, 2), [[3]]),
    "hearthkyn-gunner": cross([[1], [2], [3, 4], [5, 6], [7]], [[8]]),
  },
  "hernkyn-yaegirs": {
    "yaegir-warrior": [[1, 5], [2, 3, 4]],
  },
  "hierotek-circle": {
    "hierotek-chronomancer": [[1, 3], [2, 4]],
    "hierotek-immortal-despotek": cross(any(1, 2), [[3]]),
    "hierotek-immortal-guardian": cross(any(1, 2), [[3]]),
  },
  "hunter-clade": {
    "hunter-infiltrator-princeps": cross(any(1, 2), any(3, 4)),
    "hunter-infiltrator-warrior": cross(any(1, 2), any(3, 4)),
    "hunter-ruststalker-warrior": any(1, 2),
    "hunter-ranger-alpha": [[2, 6], [3, 7], ...cross(any(1, 4), any(5, 8))],
    "hunter-ranger-gunner": cross([[1], [2, 3], [4, 5]], [[6]]),
    "hunter-vanguard-alpha": [[4, 6], [2, 7], ...cross(any(1, 3), any(5, 8))],
    "hunter-vanguard-gunner": cross([[1], [2, 3], [4, 5]], [[6]]),
  },
  "imperial-navy-breachers": {
    "breachers-sergeant-at-arms": [[3, 4, 6], ...cross(any(1, 2), any(5, 7))],
    "breachers-gunner": cross([[1], [2, 3], [4, 5]], [[6]]),
  },
  "inquisitorial-agents": {
    "inquisitorial-gun-servitor": cross([[1, 2], [3], [4, 5]], [[6]]),
    "inquisitorial-agents-scion-gunner": cross([[1], [2, 3], [4, 5], [6], [7, 8]], [[9]]),
  },
  kasrkin: {
    "sargento-kasrkin": [[1, 8], [2, 7], [3, 8], [4, 5, 6]],
    "artillero-kasrkin": cross([[7, 8], [6], [2, 3], [1], [4, 5]], [[9]]),
  },
  kommandos: {
    "kommandos-boss-nob": cross([[1]], any(2, 3)),
  },
  "legion-of-the-damned": {
    "legion-of-the-damned-sergeant": [[1, 4], [2, 3, 5]],
    "legion-of-the-damned-gunner": cross([[1]], [[2], [3, 4]], [[5]]),
  },
  legionaries: {
    "legionaries-aspiring-champion": cross([[1, 2], [3]], any(4, 5, 6, 7)),
    "legionaries-chosen": cross([[1, 2], [3]], [[4]]),
    "legionaries-gunner": cross([[1]], [[2], [3], [4, 5]], [[6]]),
    "legionaries-warrior": [[2, 4], [1, 3]],
    "legionaries-heavy-gunner": cross([[1]], [[2, 3], [4, 5], [6, 7]], [[8]]),
    "legionaries-icon-bearer": [[2, 4], [1, 3]],
  },
  murderwing: {
    "murderwing-chaos-lord": [...cross([[1], [2, 3]], any(4, 5, 6)), [7]],
    "murderwing-chaos-champion": cross([[1], [2, 3]], any(4, 5)),
    "murderwing-raptor": cross([[1], [2, 3]], [[4]]),
    "murderwing-skysear": cross([[1]], [[2], [3], [4, 5]], [[6]]),
  },
  "nemesis-claw": {
    "nemesis-claw-visionary": [[1, 5], [1, 6], [1, 7], [2, 3, 4]],
    "nemesis-claw-gunner": cross([[1]], [[2], [3], [4, 5]], [[6]]),
    "nemesis-claw-heavy-gunner": cross([[1]], [[2, 3], [4, 5]], [[6]]),
    "nemesis-claw-warrior": [[1, 3], [2, 4]],
  },
  "nobz-mob": {
    "nobz-mob-killa-boss": [...cross(any(7, 8), [[1, 2], [5]]), [3, 4, 6]],
    "nobz-mob-boss-nob": cross(any(4, 5), [[1, 2], [3]]),
    "nobz-mob-klobber-boss": cross([[1, 2], [3]], [[4]]),
  },
  novitiates: {
    "novitiates-superior": [[1, 2, 6], [4, 5], [3, 6]],
    "novitiates-militant": [[1, 3], [2, 4]],
  },
  pathfinders: {
    "pathfinders-weapons-expert": cross([[1, 2], [3]], [[4]]),
  },
  "phobos-strike-team": {
    "reiver-sergeant": [[2, 3], [1, 4]],
    "reiver-warrior": [[2, 3], [1, 4]],
  },
  ratlings: {
    fixer: cross([[1], [2, 3]], [[4]]),
    bullgryn: cross(any(1, 2), any(3, 4)),
  },
  sanctifiers: {
    missionary: [[3, 1, 6], [3, 8], [2, 7], [4, 5, 1, 6, 7]],
  },
  "scout-squad": {
    sergeant: [[1, 5], [3, 5], [2, 4]],
    warrior: [[1, 5], [3, 5], [2, 4]],
    "heavy-gunner": cross([[1]], [[2, 3], [4, 5]], [[6]]),
  },
  "spectre-squad": {
    "field-medicae": cross(any(1, 2), [[3]]),
    grenadier: cross(any(1, 2), [[3]]),
    trooper: cross(any(1, 2), [[3]]),
    "spectre-squad-guide": cross(any(1, 2), [[3]]),
    "spectre-squad-vox-operator": cross(any(1, 2), [[3]]),
    gunner: cross([[1], [2, 3]], [[4]]),
  },
  "tempestus-aquilons": {
    tempestor: [[2, 6], [3, 4], [1, 5]],
    "tempestus-aquilons-servo-sentry": [[1], [2, 3], [4, 5]],
  },
  "void-dancer-troupe": {
    "lead-player": cross(any(3, 1, 2), any(4, 5, 6, 7, 8)),
    "player-kiss": cross(any(3, 1, 2), [[4]]),
    "player-caress": cross(any(3, 1, 2), [[4]]),
    "player-neuro": cross(any(1, 4, 5), any(2, 3)),
    shadowseer: cross([[1]], any(3, 2), [[4]]),
  },
  warpcoven: {
    "warpcoven-hechicero": cross([[1]], [[2, 7], [7, 8], [3, 7]]),
    "warpcoven-hechicero-tempyrion": cross([[4]], [[2, 7], [7, 8], [3, 7]]),
    "warpcoven-hechicero-fuego": cross([[5, 6]], [[2, 7], [7, 8], [3, 7]]),
    "warpcoven-rubrica-artillero": cross([[1, 2], [3]], [[4]]),
    "warpcoven-tzaangor-campeon": any(1, 2),
    "warpcoven-tzaangor-guerrero": [[1, 2], [3], [4]],
  },
  "wrecka-krew": {
    "wrecka-krew-nob-jefe": [[1, 5], [2, 3, 4]],
    "wrecka-krew-artillero-kazatanques": cross(any(1, 2), [[3]]),
    "wrecka-krew-kohetero-kazatanques": [[2, 1, 4], [2, 3, 4]],
  },
  wyrmblade: {
    "wyrmblade-neofito-artillero": cross([[1], [2, 3], [4]], [[5]]),
    "wyrmblade-neofito-portaicono": cross(any(1, 2), [[3]]),
    "wyrmblade-neofito-lider": [[1, 7], [4, 7], ...cross(any(2, 3, 5), any(6, 8, 9))],
    "wyrmblade-neofito-pesado": cross([[1, 2], [3], [4, 5]], [[6]]),
    "wyrmblade-neofito-guerrero": cross(any(1, 2), [[3]]),
  },
  "xv26-stealth-battlesuits": {
    "xv26-shasvre": cross([[1, 2], [3, 4]], [[5, 6]]),
    "xv26-liberator": cross([[1, 2], [4, 5]], [[3, 6]]),
    "xv26-infiltrator": tau,
    "xv26-neutraliser": tau,
    "xv26-designator": tau,
    "xv26-lodestar": tau,
  },
};

/** Parte de una opción que no es un arma y por tanto no tiene perfil. */
const OPTION_EXTRAS: Record<string, Record<string, Record<string, string>>> = {
  "blades-of-khaine": { "bok-dire-avenger-exarch": { "4": "Escudo Destellante", "7": "Escudo Destellante" } },
  sanctifiers: { missionary: { "3,8": "Reliquia sagrada", "2,7": "Reliquia sagrada" } },
};

interface WeaponLimit {
  max: number;
  /** Cuenta el operativo cuya opción lleva alguna de estas armas. */
  picks: Record<string, number[]>;
}

const onceEach = (templateId: string, ...weapons: number[]): WeaponLimit[] =>
  weapons.map((weapon) => ({ max: 1, picks: { [templateId]: [weapon] } }));

const WEAPON_LIMITS: Record<string, WeaponLimit[]> = {
  battleclade: [
    { max: 1, picks: { "bc-combat-servitor": [2] } },
    { max: 3, picks: { "bc-combat-servitor": [1] } },
    ...onceEach("bc-gun-servitor", 1, 2),
  ],
  blooded: [...onceEach("bl-gunner", 1, 2, 4), { max: 1, picks: { "bl-gunner": [5], "bl-chieftain": [5] } }],
  "brood-brothers": onceEach("bb-gunner", 1, 2, 4, 5),
  "canoptek-circle": onceEach("canoptek-tomb-crawler", 1),
  "corsair-voidscarred": [{ max: 1, picks: { "corsair-gunner": [1], "corsair-heavy-gunner": [4] } }],
  "death-korps": onceEach("death-korps-gunner", 1, 2, 4, 5),
  "elucidian-starstriders": [
    { max: 3, picks: { voidsman: [1] } },
    { max: 1, picks: { voidsman: [2] } },
  ],
  "exaction-squad": onceEach("gunner", 1, 2, 4),
  "gellerpox-infected": [
    { max: 1, picks: { "gellerpox-mutant": [2] } },
    { max: 2, picks: { "gellerpox-mutant": [3] } },
  ],
  "hand-of-the-archon": [{ max: 2, picks: { "hota-archsybarite": [1], "hota-gunner": [1], "hota-heavy-gunner": [1] } }],
  "hearthkyn-salvagers": onceEach("hearthkyn-gunner", 1, 2, 3, 5, 7),
  "hunter-clade": [1, 2, 4].map((weapon) => ({ max: 1, picks: { "hunter-ranger-gunner": [weapon], "hunter-vanguard-gunner": [weapon] } })),
  "imperial-navy-breachers": onceEach("breachers-gunner", 1, 2, 4),
  "inquisitorial-agents": [
    ...onceEach("inquisitorial-gun-servitor", 1, 3, 4),
    ...onceEach("inquisitorial-agents-scion-gunner", 1, 2, 4, 6, 7),
    { max: 1, picks: { "inquisitorial-gun-servitor": [3], "inquisitorial-agents-scion-gunner": [6] } },
    { max: 3, picks: { "inquisitorial-gun-servitor": [3, 4], "inquisitorial-agents-scion-gunner": [2, 6, 7] } },
  ],
  kasrkin: onceEach("artillero-kasrkin", 1, 2, 4, 6, 7),
  murderwing: [
    {
      max: 2,
      picks: {
        "murderwing-chaos-lord": [2],
        "murderwing-chaos-champion": [2],
        "murderwing-raptor": [2],
        "murderwing-skysear": [3, 4],
      },
    },
  ],
  sanctifiers: [
    { max: 1, picks: { missionary: [1] } },
    { max: 1, picks: { missionary: [3] } },
    { max: 1, picks: { missionary: [2, 4] } },
  ],
  "scout-squad": onceEach("heavy-gunner", 2, 4),
  "void-dancer-troupe": [
    { max: 1, picks: { "lead-player": [1], "player-kiss": [1], "player-caress": [1], "player-neuro": [4] } },
    { max: 1, picks: { "lead-player": [2], "player-kiss": [2], "player-caress": [2], "player-neuro": [1], shadowseer: [2] } },
  ],
  warpcoven: [
    ...onceEach("warpcoven-hechicero", 1, 4, 5, 3),
    ...onceEach("warpcoven-rubrica-artillero", 1),
  ],
  wyrmblade: [...onceEach("wyrmblade-neofito-artillero", 1, 2, 4), ...onceEach("wyrmblade-neofito-pesado", 1, 3, 4)],
  "xv26-stealth-battlesuits": [
    {
      max: 2,
      picks: {
        "xv26-shasvre": [3],
        "xv26-liberator": [4],
        "xv26-infiltrator": [3],
        "xv26-neutraliser": [3],
        "xv26-designator": [3],
        "xv26-lodestar": [3],
      },
    },
  ],
};

/** Opciones de la ficha; vacío si no hay nada que elegir. */
export const weaponOptionsOf = (factionId: string, templateId: string): WeaponOption[] =>
  WEAPON_OPTIONS[factionId]?.[templateId] ?? [];

export const optionExtra = (factionId: string, templateId: string, option: WeaponOption): string =>
  OPTION_EXTRAS[factionId]?.[templateId]?.[option.join(",")] ?? "";

export const weaponNumber = (weaponId: string): number => Number(weaponId.slice(weaponId.lastIndexOf("-w") + 2));

export interface ArmedCopy {
  templateId: string;
  /** Opción que eligió el jugador; sin ella vale la primera que respete los topes. */
  choice?: number;
}

/**
 * Índice de la opción de cada miniatura (null si su ficha no tiene opciones), sin pasar ningún tope.
 * Las elecciones del jugador mandan y las demás se acomodan alrededor. Null si no hay forma legal.
 */
function assign(factionId: string, copies: readonly ArmedCopy[], isStrict: boolean): Array<number | null> | null {
  const limits = WEAPON_LIMITS[factionId] ?? [];
  const used = limits.map(() => 0);
  const result: Array<number | null> = copies.map(() => null);
  const order = copies.map((_, index) => index).sort((a, b) => Number(copies[b]?.choice !== undefined) - Number(copies[a]?.choice !== undefined));

  const place = (position: number): boolean => {
    const index = order[position];
    const copy = index === undefined ? undefined : copies[index];
    if (index === undefined || !copy) return true;
    const options = weaponOptionsOf(factionId, copy.templateId);
    if (options.length === 0) return place(position + 1);
    const preferred = copy.choice !== undefined && options[copy.choice] ? copy.choice : undefined;
    const candidates =
      preferred === undefined
        ? options.map((_, option) => option)
        : isStrict
          ? [preferred]
          : [preferred, ...options.map((_, option) => option).filter((option) => option !== preferred)];
    for (const candidate of candidates) {
      const weapons = options[candidate] ?? [];
      const hits = limits.flatMap(({ picks }, at) => (picks[copy.templateId]?.some((w) => weapons.includes(w)) ? [at] : []));
      if (hits.some((at) => (used[at] ?? 0) >= (limits[at]?.max ?? 0))) continue;
      hits.forEach((at) => (used[at] = (used[at] ?? 0) + 1));
      result[index] = candidate;
      if (place(position + 1)) return true;
      hits.forEach((at) => (used[at] = (used[at] ?? 0) - 1));
      result[index] = null;
    }
    return false;
  };

  return place(0) ? result : null;
}

export const resolveArmament = (factionId: string, copies: readonly ArmedCopy[]): Array<number | null> =>
  assign(factionId, copies, false) ?? copies.map(({ templateId }) => (weaponOptionsOf(factionId, templateId).length > 0 ? 0 : null));

/** Si esta miniatura puede tomar esa opción sin deshacer lo que el jugador eligió para las demás. */
export function canChoose(factionId: string, copies: readonly ArmedCopy[], index: number, choice: number): boolean {
  const resolved = resolveArmament(factionId, copies);
  const wanted = copies.map((copy, at) => ({
    templateId: copy.templateId,
    choice: at === index ? choice : copy.choice === resolved[at] ? copy.choice : undefined,
  }));
  return assign(factionId, wanted, true) !== null;
}
