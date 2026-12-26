export type RoomMode = "simplified" | "complete";
export type TeamFormat = "duel" | "ffa" | "2v2";
export type OperativeOrder = "engage" | "conceal";
export type RoomStatus = "lobby" | "vs" | "playing" | "finished";
export type GamePhase = "strategy" | "firefight";
export type CombatMode = "shoot" | "fight";

export interface WeaponProfile {
  id: string;
  name: string;
  kind: "ranged" | "melee";
  atk: number;
  hit: number; // e.g. 3 for 3+
  dmgNormal: number;
  dmgCrit: number;
  rules: string[];
  /** Granada del equipo o de la regla del agente: no viene en su ficha. */
  grenade?: import("../data/grenades").GrenadeKind;
  /** Equipo que la da una vez por punto de inflexión a todo el comando. */
  sharedGear?: string;
}

export interface OperativeRule {
  name: string;
  description: string;
  apCost?: number; // 0, 1, 2
  /** Veces por activación si es una acción. Sin él, una. */
  perActivation?: number;
}

export interface OperativeTemplate {
  id: string;
  name: string;
  codename: string;
  role: string;
  apl: number;
  mov: number;
  save: number; // e.g. 3 for 3+
  wounds: number;
  /** Diámetro de la peana; en las ovaladas, el lado largo. */
  baseMm: number;
  /** Peanas ovaladas: largo y ancho en mm. */
  baseOval?: [long: number, wide: number];
  /** Otra peana según el arma que lleve la figura. */
  baseNote?: string;
  /** Peana ovalada que sustituye a la redonda cuando se lleva una de estas armas. */
  baseByWeapon?: { weapons: number[]; baseOval: [long: number, wide: number] };
  portraitUrl: string;
  model3dHint?: string;
  weapons: WeaponProfile[];
  rules: OperativeRule[];
  keywords: string[];
}

export interface FactionPloy {
  id: string;
  name: string;
  kind: "strategy" | "firefight";
  cpCost: number;
  description: string;
}

export interface FactionData {
  id: string;
  name: string;
  englishName: string;
  allegiance: "Imperium" | "Caos" | "Xenos";
  accentColor: string;
  iconSvg: string;
  summary: string;
  teamSize: number;
  hasFullDatasheets: boolean;
  heroImages: string[];
  pdfUrl?: string;
  factionRules: OperativeRule[];
  ploys: FactionPloy[];
  operatives: OperativeTemplate[];
}

export interface VpBreakdown {
  critOp: number;
  tacOp: number;
  killOp: number;
  primaryOp: number;
}

export interface PlayerRecord {
  id: string;
  roomId: string;
  userId: string;
  displayName: string;
  avatarUrl: string;
  factionId: string;
  colorHex: string;
  teamSlot: number; // 1..4 (in 2v2: 1&2 = Team A, 3&4 = Team B)
  teamGroup: "A" | "B" | null;
  isSpectator: boolean;
  isHost: boolean;
  victoryPoints: number;
  vpBreakdown: VpBreakdown;
  commandPoints: number;
  initiativeRoll: number | null;
  connectedAt: string;
  ready: boolean;
}

export interface OperativeState {
  id: string;
  roomId: string;
  playerId: string;
  templateId: string;
  customName: string;
  role: string;
  maxWounds: number;
  damage: number;
  baseApl: number;
  aplModifier: number; // -1, 0, +1
  apSpent: number;
  orderState: OperativeOrder;
  activated: boolean;
  reacted: boolean;
  medicSavedThisRound: boolean;
  portraitUrl: string;
  sortOrder: number;
  updatedAt: string;
  /** Fichas que lleva encima. Salen del registro, no de su fila. */
  tokens?: OperativeToken[];
}

export interface OperativeToken {
  id: string;
  /** Dueño de la ficha, no quien la lleva. */
  playerId: string;
  count: number;
  round: number;
  /** Quien la lleva aún no se había activado cuando la recibió. */
  ready: boolean;
  /** Ronda en que ya hizo su daño de activación. */
  hurtRound?: number;
  /** Tirada que la puso. */
  combatId?: string;
}

export interface DiceDieResult {
  id: string;
  value: number; // 1..6
  isSuccess: boolean;
  isCrit: boolean;
  cancelledBy?: string | null;
  autoRetained?: boolean; // e.g., cover save
  /** Regla que cambió el dado al retenerlo. */
  retainedBy?: "severe" | "rending" | "punishing";
  /** Lo que salió antes de repetirlo. Un dado solo se repite una vez. */
  rerolledFrom?: number;
  rerollRule?: RerollRule;
  /** Poder con el que se repitió. */
  rerollPower?: string;
  /** Otra regla ya lo cambió o lo descartó: no se repite ni se cambia más. */
  settled?: boolean;
  /** Su dueño ya decidió: no se puede repetir más. */
  locked?: boolean;
  /** Solo en el primer dado de cada lado: cambia con cada decisión para no pisar la de otro teléfono. */
  rev?: number;
  /** Solo en el primer dado de cada lado: los poderes que su dueño ya usó en esta tirada. */
  powers?: string[];
  /** Al disparar: qué defensas frenaron el daño de este dado. */
  wards?: WardHit[];
  /** Solo en el primer dado de ataque: lo que la tirada necesita y no tiene columna propia. */
  setup?: CombatSetup;
}

export type RerollRule = "balanced" | "ceaseless" | "relentless" | "command" | "team" | "power";

/** Lo que hace una regla que se usa después de tirar. */
export type PowerAction =
  | {
      kind: "reroll";
      /** Sin tope, null. "rival": tantos como dados de ataque haya repetido el rival. */
      limit: number | "rival" | null;
      sameValue?: boolean;
      /** Antes de repetir nada y con menos éxitos que estos. */
      below?: number;
    }
  /** Con dos fallos o más, descarta uno y otro pasa a éxito normal. */
  | { kind: "fix" }
  /** Mejora un paso el dado. Con `value`, solo si salió eso. */
  | { kind: "raise"; from: "fail" | "normal" | "either"; limit: number; value?: number }
  /** El arma gana reglas hasta el final de la tirada. */
  | { kind: "gain"; rules: string[]; firstStrike?: number; /** Suma 1D3 a su primer golpe, sin tope. */ extraStrike?: "D3" }
  /** Mejora 1 el Impacto con los dados ya tirados. */
  | { kind: "sharpen" }
  /** Al recibir un disparo, un dado de daño normal no hace nada. */
  | { kind: "ignore" }
  /** Esa defensa resta sin tirar, y deja como poco ese daño. */
  | { kind: "harden"; ward: string; floor: number }
  | { kind: "noBlocks" };

export interface StagePower {
  id: string;
  name: string;
  text: string;
  /** PM que paga su dueño al usarlo. */
  cost: number;
  /** Ardid de tiroteo que gasta. */
  ploy?: string;
  /** Regla que lo deja a 0 PM: su uso también se apunta. */
  free?: string;
  /** De las que comparten grupo solo se usa una por tirada. */
  group?: string;
  /** Tiene límite de usos: hay que apuntarlo. */
  tracked: boolean;
  action: PowerAction;
}

export interface ReplyWeapon {
  name: string;
  dmgNormal: number;
  dmgCrit: number;
  rules: string[];
}

/** Un disparo de Ráfaga o de Área sigue con otros blancos después del principal. */
export interface CombatSpread {
  primaryId: string;
  /** Agentes que ya recibieron este disparo, incluido el de esta tirada. */
  doneIds: string[];
}

/** Defensa que rebaja el daño de un dado al golpear a quien la lleva. */
export interface DamageWard {
  name: string;
  /** Daño del dado desde el que cuenta. */
  from: number;
  /** Y hasta el que cuenta. */
  to?: number;
  /** También frena críticos. */
  crits?: true;
  /** "normal": el crítico hace el daño Normal del arma. */
  by: number | "half" | "all" | "normal";
  /** Tira 1D6 y funciona desde este resultado. */
  roll?: number;
  /** Frena un solo dado por secuencia. */
  once?: true;
  /** Daño que deja como poco. */
  floor?: number;
}

/** Lo que hizo una defensa con un dado. */
export interface WardHit {
  name: string;
  /** Daño que quitó; 0 si tiró y no salió. */
  by: number;
  roll?: number;
}

/** Qué gana la salvación por cobertura: una más o una crítica, a elección del defensor; una más; las dos cosas; o todas críticas. */
export type CoverBonus = "choice" | "extra" | "both" | "crits";

/** Reglas de un lado que la app ya aplicó o que tiene que aplicar durante la tirada. */
export interface SideEffects {
  /** Lo aplicado, con palabras: lo ve toda la sala. */
  lines?: string[];
  /** Lo que su dueño puede usar después de tirar. */
  powers?: StagePower[];
  /** El rival le impide repetir dados. */
  noRerolls?: boolean;
  wards?: DamageWard[];
  /** Sus dados de defensa son críticos desde este resultado. */
  critSave?: number;
  cover?: CoverBonus;
  /** Dado de defensa que retiene sin tirar aunque no tenga cobertura. */
  kept?: "normal" | "crit";
  /** Quien le dispara descarta un éxito, sin estar oscurecido. */
  blurred?: boolean;
  /** No descarta un éxito al disparar a un oscurecido. */
  keepsObscured?: boolean;
  /** Sus éxitos normales pueden bloquear críticos. */
  duels?: boolean;
  /** No le afecta Choque. */
  steady?: boolean;
  /** Daño que hace al empezar el combate, antes de resolver dados. */
  opening?: number;
  /** Daño que suma su primer golpe. */
  firstStrike?: number;
  /** No cae por heridas: cae con un crítico o con dos golpes. */
  undying?: boolean;
}

export interface CombatSetup {
  effects?: Partial<Record<"attacker" | "defender", SideEffects>>;
  stormShield?: boolean;
  vantageCover?: boolean;
  /** "pending": el ataque ya se cerró y el defensor aún no ha contestado. */
  coverChoice?: "pending" | "crit" | "extra";
  reply?: ReplyWeapon;
  spread?: CombatSpread;
  /** Se tira con dados de verdad: la app dice qué tirar y el daño se escribe a mano. */
  physical?: { attacks: number; replyAttacks: number };
  /** Lados que dejaron que la app decida el resto de sus dados cuerpo a cuerpo. */
  autoMelee?: ("attacker" | "defender")[];
}

export interface CombatRollState {
  id: string;
  roomId: string;
  mode: CombatMode;
  attackerPlayerId: string;
  defenderPlayerId: string;
  attackerOperativeId: string;
  defenderOperativeId: string;
  weaponName: string;
  weaponRules: string[];
  seed: string;
  hitThreshold: number;
  critThreshold: number;
  saveThreshold: number;
  dmgNormal: number;
  dmgCrit: number;
  piercing: number;
  inCover: boolean;
  obscured: boolean;
  attackDice: DiceDieResult[];
  defenseDice: DiceDieResult[];
  hotRoll: {
    triggered: boolean;
    dieValue: number;
    selfDamage: number;
    threshold: number;
  } | null;
  meleePairs?: Array<{
    actor: "attacker" | "defender";
    action: "strike" | "block" | "devastate" | "opening";
    dieId: string;
    targetDieId?: string;
    damageDealt: number;
    wards?: WardHit[];
  }>;
  resolvedDamage: number;
  hasCriticalBanner: "attack" | "defense" | null;
  status: "rolling" | "defense_ready" | "resolved";
  createdAt: string;
}

export interface ActionLogEntry {
  id: string;
  roomId: string;
  playerId: string | null;
  operativeId: string | null;
  round: number;
  kind:
    | "damage"
    | "heal"
    | "incapacitated"
    | "vp"
    | "cp"
    | "round"
    | "action"
    | "combat"
    | "initiative"
    | "reaction"
    | "system";
  summary: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface UndoEntry {
  id: string;
  roomId: string;
  playerId: string;
  label: string;
  tableName: "operatives" | "players";
  recordId: string;
  previousState: Record<string, unknown>;
  createdAt: string;
}

export interface RoomRecord {
  id: string;
  code: string;
  hostUserId: string;
  mode: RoomMode;
  teamFormat: TeamFormat;
  status: RoomStatus;
  phase: GamePhase;
  round: number;
  activePlayerId: string | null;
  activeOperativeId: string | null;
  initiativePlayerId: string | null;
  turnTimerSeconds: number; // 0 = off by default
  vpMode: "simple" | "detailed";
  rulesVersion: string;
  createdAt: string;
  updatedAt: string;
}

export interface MatchHistoryRecord {
  id: string;
  roomCode: string;
  mode: RoomMode;
  teamFormat: TeamFormat;
  roundsPlayed: number;
  winnerName: string;
  winnerFactionId: string;
  playersSummary: Array<{
    displayName: string;
    factionId: string;
    colorHex: string;
    vp: number;
    eliminatedCount: number;
  }>;
  finishedAt: string;
}

export interface RulesVersionRecord {
  version: string;
  source: string;
  updatedAt: string;
  notes: string;
  pendingReviewCount: number;
}

export interface RoomSnapshot {
  room: RoomRecord;
  players: PlayerRecord[];
  operatives: OperativeState[];
  logs: ActionLogEntry[];
  activeCombat: CombatRollState | null;
  lastUndo: UndoEntry | null;
  rulesVersion: RulesVersionRecord;
  map?: RoomMapRecord | null;
  /** Los dados se tiran en la mesa y la app solo dice qué tirar. */
  physicalDice?: boolean;
  gameMode?: import("../lib/gameModes").GameModeId;
  objectives?: import("../lib/gameModes").ObjectiveState[];
  /** Habilidad con armas elegida esta ronda, por jugador. */
  skillsAtArms?: Record<string, import("../lib/skillAtArms").SkillAtArmsId>;
  /** Acciones hechas esta ronda y las que tienen límite por partida. */
  actionUses?: import("../lib/operativeActions").ActionUse[];
  /** Zonas elegidas y grupos colocados en la ronda 1. */
  deployment?: import("../lib/deployment").DeploymentRecord | null;
  /** Tácticas y equipo elegidos antes de la partida. */
  loadouts?: import("../lib/loadout").LoadoutRecord;
  /** Armas elegidas al armar cada comando, por jugador. */
  armament?: Record<string, import("../lib/armament").ArmamentRecord>;
  /** Granadas ya usadas en esta partida. */
  grenadeUses?: import("../lib/grenades").GrenadeUse[];
  /** Ardides y reglas con límite de usos ya usados en esta partida, en orden. */
  effectUses?: import("../lib/effectUses").EffectUse[];
}

/** El mapa se regenera igual en cada teléfono a partir de estos datos. */
export interface RoomMapRecord {
  seed: string;
  players: 2 | 3 | 4;
  density: "low" | "medium" | "high";
  /** Sin valor en los mapas guardados antes de Killzone: Volkus. */
  scenario?: "volkus" | "generic";
  /** Mesa de 3 jugadores. Sin valor en los mapas guardados antes de la rectangular: son hexagonales. */
  board?: "hex" | "rectangle";
  generatorVersion: number;
}

export interface BroadcastFxEvent {
  type: "damage" | "heal" | "wounded" | "incapacitated" | "vp" | "round" | "turn" | "dice" | "clash" | "crit";
  roomId: string;
  actorPlayerId: string;
  targetOperativeId?: string;
  targetPlayerId?: string;
  amount?: number;
  label?: string;
  timestamp: number;
}
