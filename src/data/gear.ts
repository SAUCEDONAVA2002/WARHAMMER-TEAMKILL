import type { WeaponProfile } from "../types/game";

type GearWeapon = Omit<WeaponProfile, "id" | "sharedGear">;

export interface GearChange {
  /** Agentes a los que no llega. */
  except?: readonly string[];
  weapon?: GearWeapon;
  /** Una vez por punto de inflexión la usa un solo agente del comando. */
  shared?: true;
  /** Quien ya tenga esa arma usa la suya, con estas reglas de más. */
  ownGains?: readonly string[];
  save?: number;
  mov?: number;
}

const melee = (name: string, atk: number, hit: number, dmgNormal: number, dmgCrit: number, rules: string[] = []): GearWeapon => ({
  name,
  kind: "melee",
  atk,
  hit,
  dmgNormal,
  dmgCrit,
  rules,
});

/** Equipo que da armas o cambia la ficha, según el PDF de cada comando. */
export const GEAR_CHANGES: Readonly<Record<string, GearChange>> = {
  "bb-cult-knives": {
    except: ["bb-patriarch", "bb-primus", "bb-magus", "brood-brothers-psychic-familiar"],
    weapon: melee("Cuchillo del culto", 3, 4, 3, 4),
  },
  "hy-plasma-knives": { weapon: melee("Cuchillo de plasma", 3, 4, 3, 5, ["Letal 5+"]), ownGains: ["Equilibrado"] },
  "ia-combat-daggers": { weapon: melee("Daga de combate", 3, 4, 3, 4) },
  "sc-combat-blades": { weapon: melee("Hoja de combate", 3, 3, 4, 5) },
  "ta-tempestus-daggers": { except: ["tempestus-aquilons-servo-sentry"], weapon: melee("Daga Tempestus", 3, 4, 3, 4) },
  "mk-bone-darts": {
    weapon: { name: "Dardo de hueso", kind: "ranged", atk: 4, hit: 3, dmgNormal: 2, dmgCrit: 4, rules: ['Alcance 6"', "Desgarradora", "Silenciosa"] },
    shared: true,
  },
  "sp-sniper-overwatch": {
    except: ["spectre-squad-vox-relay-beacon"],
    weapon: {
      name: "Vigilancia de francotirador",
      kind: "ranged",
      atk: 4,
      hit: 3,
      dmgNormal: 3,
      dmgCrit: 3,
      rules: ["Devastadora 2", "Pesada (solo Carrera)", "Saturación", "Silenciosa"],
    },
    shared: true,
  },
  "nm-eavy-armour": { except: ["nobz-mob-bomb-grot", "nobz-mob-knife-grot", "nobz-mob-gun-grot"], save: 1, mov: -1 },
  "wk-extra-armour": { except: ["wrecka-krew-garrapato-bomba"], save: 1, mov: -1 },
  "dk-hand-axes": { weapon: melee("Hacha de mano", 3, 4, 3, 4) },
  "km-choppas": { except: ["kommandos-grot"], weapon: melee("Choppa", 3, 3, 4, 5) },
  "km-harpoon": { except: ["kommandos-grot"], weapon: { name: "Arpón", kind: "ranged", atk: 4, hit: 4, dmgNormal: 4, dmgCrit: 5, rules: ['Alcance 8"', "Letal 5+", "Aturdidor"] }, shared: true },
  "lg-malefic-blades": { weapon: melee("Hoja maléfica", 5, 3, 3, 4) },
  "ps-combat-blades": { weapon: melee("Cuchilla de combate", 5, 3, 3, 4) },
  "wy-cult-knives": { except: ["wyrmblade-kelermorph", "wyrmblade-locus", "wyrmblade-sanctus-francotirador", "wyrmblade-sanctus-garra"], weapon: melee("Cuchillo del culto", 3, 4, 3, 4) },
  "wy-blasting-charges": { except: ["wyrmblade-kelermorph", "wyrmblade-locus", "wyrmblade-sanctus-francotirador", "wyrmblade-sanctus-garra"], weapon: { name: "Carga de demolición", kind: "ranged", atk: 4, hit: 4, dmgNormal: 3, dmgCrit: 5, rules: ['Alcance 4"', 'Área 1"', "Saturación"] }, shared: true },
  "hs-plasma-knives": { weapon: melee("Cuchillo de plasma", 3, 4, 3, 5, ["Letal 5+"]) },
  "ks-combat-daggers": { weapon: melee("Daga de combate", 3, 4, 3, 4) },
};
