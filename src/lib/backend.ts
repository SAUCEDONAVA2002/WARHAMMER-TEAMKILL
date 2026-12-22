/// <reference types="vite/client" />

import {
  createClient,
  type RealtimeChannel,
  type SupabaseClient,
} from "@supabase/supabase-js";
import type {
  ActionLogEntry,
  BroadcastFxEvent,
  CombatMode,
  CombatRollState,
  DiceDieResult,
  GamePhase,
  MatchHistoryRecord,
  OperativeOrder,
  OperativeState,
  PlayerRecord,
  RoomMode,
  RoomRecord,
  RoomSnapshot,
  RoomStatus,
  RulesVersionRecord,
  TeamFormat,
  UndoEntry,
  VpBreakdown,
} from "../types/game";
import { isMapRecord } from "./mapGenerator";

export type ConnectionState = "connected" | "reconnecting" | "disconnected";

export interface OperativeSeedInput {
  templateId: string;
  customName: string;
  role: string;
  maxWounds: number;
  baseApl: number;
  portraitUrl: string;
  sortOrder?: number;
}

export interface CreateRoomInput {
  code?: string;
  mode?: RoomMode;
  teamFormat?: TeamFormat;
  vpMode?: "simple" | "detailed";
  turnTimerSeconds?: number;
  displayName: string;
  avatarUrl?: string;
  factionId?: string;
  colorHex?: string;
  operatives?: OperativeSeedInput[];
}

export interface JoinRoomInput {
  code: string;
  displayName: string;
  avatarUrl?: string;
  factionId?: string;
  colorHex?: string;
  asSpectator?: boolean;
  operatives?: OperativeSeedInput[];
}

export interface JoinRoomResult {
  snapshot: RoomSnapshot;
  playerId: string;
}

export interface UpdateRoomInput {
  actorPlayerId: string;
  status?: RoomStatus;
  phase?: GamePhase;
  mode?: RoomMode;
  teamFormat?: TeamFormat;
  vpMode?: "simple" | "detailed";
  turnTimerSeconds?: number;
  activePlayerId?: string | null;
  activeOperativeId?: string | null;
}

export interface UpdatePlayerInput {
  displayName?: string;
  avatarUrl?: string;
  factionId?: string;
  colorHex?: string;
  ready?: boolean;
  operatives?: OperativeSeedInput[];
}

export interface UpdateOperativeInput {
  actorPlayerId?: string;
  damage?: number;
  damageDelta?: number;
  healDelta?: number;
  orderState?: OperativeOrder;
  aplModifier?: number;
  apSpent?: number;
  activated?: boolean;
  reacted?: boolean;
  medicSavedThisRound?: boolean;
  customName?: string;
}

export interface UpdatePlayerScoreInput {
  victoryPoints?: number;
  vpDelta?: number;
  vpBreakdown?: Partial<VpBreakdown>;
  commandPoints?: number;
  cpDelta?: number;
  /** Lo calcula la app a partir de las bajas: no ocupa el botón de deshacer. */
  automatic?: boolean;
}

export interface LogActionInput {
  playerId: string;
  operativeId?: string | null;
  kind?: ActionLogEntry["kind"];
  summary: string;
  payload?: Record<string, unknown>;
  apCost?: number;
}

export interface CreateCombatRollInput {
  mode: CombatMode;
  attackerPlayerId: string;
  defenderPlayerId: string;
  attackerOperativeId: string;
  defenderOperativeId: string;
  weaponName: string;
  weaponRules: string[];
  attacks: number;
  hitThreshold: number;
  critThreshold?: number;
  saveThreshold: number;
  dmgNormal: number;
  dmgCrit: number;
  piercing?: number;
  inCover?: boolean;
  obscured?: boolean;
}

export interface RollCombatDefenseInput {
  playerId?: string;
  defenderAttacks?: number;
  defenderHitThreshold?: number;
  defenderCritThreshold?: number;
}

export interface ResolveCombatRollInput {
  playerId?: string;
  meleePairs?: CombatRollState["meleePairs"];
  resolvedDamage?: number;
  hasCriticalBanner?: "attack" | "defense" | null;
}

export interface RematchOptions {
  skipVs?: boolean;
}

export interface RulesReviewItem {
  id: string;
  targetVersion: string;
  baseVersion: string;
  sourceUrl: string;
  changeKind: "numeric" | "structural" | "new_rule" | "faction_list";
  title: string;
  diffSummary: string;
  diffPayload: Record<string, unknown>;
  status: "pending" | "approved" | "rejected" | "reverted";
  createdAt: string;
  reviewedAt: string | null;
}

export interface RulesStatusPayload {
  activeVersion: RulesVersionRecord;
  canRevert: boolean;
  previousVersion: string | null;
  reviewQueue: RulesReviewItem[];
}

export class BackendError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code = "BACKEND_ERROR", status = 400) {
    super(message);
    this.name = "BackendError";
    this.code = code;
    this.status = status;
  }
}

type RoomRow = {
  id: string;
  code: string;
  host_user_id: string;
  mode: RoomMode;
  team_format: TeamFormat;
  status: RoomStatus;
  phase: GamePhase;
  round: number;
  active_player_id: string | null;
  active_operative_id: string | null;
  initiative_player_id: string | null;
  turn_timer_seconds: number;
  vp_mode: "simple" | "detailed";
  rules_version: string;
  created_at: string;
  updated_at: string;
};

type PlayerRow = {
  id: string;
  room_id: string;
  user_id: string;
  display_name: string;
  avatar_url: string;
  faction_id: string;
  color_hex: string;
  team_slot: number;
  team_group: "A" | "B" | null;
  is_spectator: boolean;
  is_host: boolean;
  victory_points: number;
  vp_breakdown: VpBreakdown;
  command_points: number;
  initiative_roll: number | null;
  connected_at: string;
  ready: boolean;
};

type OperativeRow = {
  id: string;
  room_id: string;
  player_id: string;
  template_id: string;
  custom_name: string;
  role: string;
  max_wounds: number;
  damage: number;
  base_apl: number;
  apl_modifier: number;
  ap_spent: number;
  order_state: OperativeOrder;
  activated: boolean;
  reacted: boolean;
  medic_saved_this_round: boolean;
  portrait_url: string;
  sort_order: number;
  updated_at: string;
};

type ActionLogRow = {
  id: string;
  room_id: string;
  player_id: string | null;
  operative_id: string | null;
  round: number;
  kind: ActionLogEntry["kind"];
  summary: string;
  payload: Record<string, unknown>;
  created_at: string;
};

type CombatRollRow = {
  id: string;
  room_id: string;
  mode: CombatMode;
  attacker_player_id: string;
  defender_player_id: string;
  attacker_operative_id: string;
  defender_operative_id: string;
  weapon_name: string;
  weapon_rules: string[];
  seed: string;
  hit_threshold: number;
  crit_threshold: number;
  save_threshold: number;
  dmg_normal: number;
  dmg_crit: number;
  piercing: number;
  in_cover: boolean;
  obscured: boolean;
  attack_dice: DiceDieResult[];
  defense_dice: DiceDieResult[];
  hot_roll: CombatRollState["hotRoll"];
  melee_pairs: CombatRollState["meleePairs"] | null;
  resolved_damage: number;
  has_critical_banner: "attack" | "defense" | null;
  status: CombatRollState["status"];
  created_at: string;
};

type UndoRow = {
  id: string;
  room_id: string;
  player_id: string;
  label: string;
  table_name: "operatives" | "players";
  record_id: string;
  previous_state: Record<string, unknown>;
  created_at: string;
};

type MatchHistoryRow = {
  id: string;
  room_code: string;
  mode: RoomMode;
  team_format: TeamFormat;
  rounds_played: number;
  winner_name: string;
  winner_faction_id: string;
  players_summary: MatchHistoryRecord["playersSummary"];
  finished_at: string;
};

type RulesVersionRow = {
  id: string;
  version: string;
  source: string;
  content_hash: string;
  snapshot_payload: Record<string, unknown>;
  previous_version: string | null;
  previous_payload: Record<string, unknown> | null;
  notes: string;
  is_active: boolean;
  updated_at: string;
};

type RulesReviewRow = {
  id: string;
  target_version: string;
  base_version: string;
  source_url: string;
  change_kind: "numeric" | "structural" | "new_rule" | "faction_list";
  title: string;
  diff_summary: string;
  diff_payload: Record<string, unknown>;
  status: "pending" | "approved" | "rejected" | "reverted";
  created_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
};

type KillTeamDatabase = {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      rooms: {
        Row: RoomRow;
        Insert: Partial<RoomRow> & { code: string; host_user_id: string };
        Update: Partial<RoomRow>;
        Relationships: [];
      };
      players: {
        Row: PlayerRow;
        Insert: Partial<PlayerRow> & {
          room_id: string;
          user_id: string;
          display_name: string;
        };
        Update: Partial<PlayerRow>;
        Relationships: [];
      };
      operatives: {
        Row: OperativeRow;
        Insert: Partial<OperativeRow> & {
          room_id: string;
          player_id: string;
          template_id: string;
          custom_name: string;
          role: string;
          max_wounds: number;
        };
        Update: Partial<OperativeRow>;
        Relationships: [];
      };
      action_logs: {
        Row: ActionLogRow;
        Insert: Partial<ActionLogRow> & {
          room_id: string;
          round: number;
          kind: ActionLogEntry["kind"];
          summary: string;
        };
        Update: Partial<ActionLogRow>;
        Relationships: [];
      };
      combat_rolls: {
        Row: CombatRollRow;
        Insert: Partial<CombatRollRow> & {
          room_id: string;
          mode: CombatMode;
          attacker_player_id: string;
          defender_player_id: string;
          attacker_operative_id: string;
          defender_operative_id: string;
          weapon_name: string;
          seed: string;
          hit_threshold: number;
          save_threshold: number;
          dmg_normal: number;
          dmg_crit: number;
        };
        Update: Partial<CombatRollRow>;
        Relationships: [];
      };
      undo_stack: {
        Row: UndoRow;
        Insert: Partial<UndoRow> & {
          room_id: string;
          player_id: string;
          label: string;
          table_name: "operatives" | "players";
          record_id: string;
          previous_state: Record<string, unknown>;
        };
        Update: Partial<UndoRow>;
        Relationships: [];
      };
      match_history: {
        Row: MatchHistoryRow;
        Insert: Partial<MatchHistoryRow> & {
          room_code: string;
          mode: RoomMode;
          team_format: TeamFormat;
          rounds_played: number;
          winner_name: string;
          winner_faction_id: string;
        };
        Update: Partial<MatchHistoryRow>;
        Relationships: [];
      };
      rules_versions: {
        Row: RulesVersionRow;
        Insert: Partial<RulesVersionRow> & {
          version: string;
          source: string;
        };
        Update: Partial<RulesVersionRow>;
        Relationships: [];
      };
      rules_review_queue: {
        Row: RulesReviewRow;
        Insert: Partial<RulesReviewRow> & {
          target_version: string;
          base_version: string;
          source_url: string;
          change_kind: "numeric" | "structural" | "new_rule" | "faction_list";
          title: string;
          diff_summary: string;
        };
        Update: Partial<RulesReviewRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_kill_team_room: {
        Args: {
          p_code: string;
          p_mode: string;
          p_team_format: string;
          p_vp_mode: string;
          p_turn_timer_seconds: number;
          p_display_name: string;
          p_avatar_url: string;
          p_faction_id: string;
          p_color_hex: string;
          p_operatives: OperativeSeedInput[];
        };
        Returns: { roomId: string; playerId: string; code: string };
      };
      join_kill_team_room: {
        Args: {
          p_code: string;
          p_display_name: string;
          p_avatar_url: string;
          p_faction_id: string;
          p_color_hex: string;
          p_as_spectator: boolean;
          p_operatives: OperativeSeedInput[];
        };
        Returns: {
          roomId: string;
          playerId: string;
          code: string;
          isSpectator: boolean;
        };
      };
      set_player_operatives: {
        Args: {
          p_room_id: string;
          p_player_id: string;
          p_faction_id: string;
          p_operatives: OperativeSeedInput[];
        };
        Returns: undefined;
      };
      roll_kill_team_initiative: {
        Args: {
          p_room_id: string;
          p_player_id: string | null;
        };
        Returns: { winnerId: string | null; pending: number };
      };
      start_kill_team_match: {
        Args: {
          p_room_id: string;
          p_actor_player_id: string;
        };
        Returns: { roomId: string; activePlayerId: string | null };
      };
      advance_turning_point: {
        Args: {
          p_room_id: string;
          p_actor_player_id: string;
        };
        Returns: { round: number };
      };
      resolve_combat_roll_tx: {
        Args: {
          p_combat_id: string;
          p_actor_player_id: string;
          p_defense_dice: DiceDieResult[];
          p_melee_pairs: CombatRollState["meleePairs"] | null;
          p_resolved_damage: number;
          p_has_critical_banner: "attack" | "defense" | null;
          p_status: CombatRollState["status"];
        };
        Returns: { combatId: string; status: string; hotDamage: number };
      };
      rematch_kill_team_room: {
        Args: {
          p_room_id: string;
          p_actor_player_id: string;
          p_skip_vs: boolean;
        };
        Returns: { roomId: string; status: RoomStatus };
      };
      review_rules_queue_item: {
        Args: {
          p_queue_id: string;
          p_decision: "approved" | "rejected";
        };
        Returns: { id: string; status: string };
      };
      revert_rules_version: {
        Args: Record<PropertyKey, never>;
        Returns: { revertedTo: string };
      };
    };
  };
};

const LOCAL_USER_STORAGE_KEY = "kt_local_user_id";
let memoryFallbackUserId: string | null = null;
let supabaseClientSingleton: SupabaseClient<KillTeamDatabase, "public"> | null =
  null;
let authInFlight: Promise<string> | null = null;

const activeSupabaseChannels = new Map<string, RealtimeChannel>();
const activeLocalSockets = new Map<string, WebSocket>();

function getEnvString(value: string | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

export function isSupabaseConfigured(): boolean {
  const url = getEnvString(import.meta.env.VITE_SUPABASE_URL);
  const key = getEnvString(import.meta.env.VITE_SUPABASE_ANON_KEY);
  return url.length > 0 && key.length > 0;
}

function getSupabaseClient(): SupabaseClient<KillTeamDatabase, "public"> {
  if (supabaseClientSingleton) return supabaseClientSingleton;
  const url = getEnvString(import.meta.env.VITE_SUPABASE_URL);
  const key = getEnvString(import.meta.env.VITE_SUPABASE_ANON_KEY);
  if (!url || !key) {
    throw new BackendError(
      "Supabase no esta configurado en .env.",
      "SUPABASE_NOT_CONFIGURED",
      500,
    );
  }
  supabaseClientSingleton = createClient<KillTeamDatabase, "public">(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
    realtime: {
      params: {
        eventsPerSecond: 20,
      },
    },
  });
  return supabaseClientSingleton;
}

function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function generateRoomCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => alphabet[b % alphabet.length] ?? "K")
    .join("");
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getLocalApiBase(): string {
  return getEnvString(import.meta.env.VITE_LOCAL_API_URL).replace(/\/+$/, "");
}

function getLocalWsUrl(roomCode: string): string {
  const code = encodeURIComponent(normalizeCode(roomCode));
  const explicit = getLocalApiBase();
  if (explicit) {
    const parsed = new URL(explicit);
    parsed.protocol = parsed.protocol === "https:" ? "wss:" : "ws:";
    parsed.pathname = "/ws";
    parsed.search = `roomCode=${code}`;
    return parsed.toString();
  }
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/ws?roomCode=${code}`;
}

async function localFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${getLocalApiBase()}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const text = await res.text();
  let parsed: Record<string, unknown> = {};
  if (text.trim()) {
    parsed = JSON.parse(text) as Record<string, unknown>;
  }

  if (!res.ok) {
    const errMsg =
      typeof parsed.error === "string"
        ? parsed.error
        : `Error HTTP ${res.status}`;
    const errCode =
      typeof parsed.code === "string" ? parsed.code : "LOCAL_API_ERROR";
    throw new BackendError(errMsg, errCode, res.status);
  }

  return parsed as T;
}

export async function getCurrentUserId(): Promise<string> {
  if (!isSupabaseConfigured()) {
    try {
      const existing = window.localStorage.getItem(LOCAL_USER_STORAGE_KEY);
      if (existing && existing.length >= 32) return existing;
      const fresh = crypto.randomUUID();
      window.localStorage.setItem(LOCAL_USER_STORAGE_KEY, fresh);
      return fresh;
    } catch {
      if (!memoryFallbackUserId) {
        memoryFallbackUserId = crypto.randomUUID();
      }
      return memoryFallbackUserId;
    }
  }

  if (authInFlight) return authInFlight;

  authInFlight = (async () => {
    const sb = getSupabaseClient();
    const { data: sessionRes, error: sessionErr } = await sb.auth.getSession();
    if (sessionErr) {
      throw new BackendError(sessionErr.message, "AUTH_ERROR", 401);
    }
    if (sessionRes.session?.user?.id) {
      return sessionRes.session.user.id;
    }
    const { data, error } = await sb.auth.signInAnonymously();
    if (error || !data.user?.id) {
      throw new BackendError(
        error?.message ?? "No se pudo autenticar anonimamente en Supabase.",
        "AUTH_ERROR",
        401,
      );
    }
    return data.user.id;
  })();

  try {
    return await authInFlight;
  } finally {
    authInFlight = null;
  }
}

function mapRoomRow(row: RoomRow): RoomRecord {
  return {
    id: row.id,
    code: row.code,
    hostUserId: row.host_user_id,
    mode: row.mode,
    teamFormat: row.team_format,
    status: row.status,
    phase: row.phase,
    round: row.round,
    activePlayerId: row.active_player_id,
    activeOperativeId: row.active_operative_id,
    initiativePlayerId: row.initiative_player_id,
    turnTimerSeconds: row.turn_timer_seconds,
    vpMode: row.vp_mode,
    rulesVersion: row.rules_version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapPlayerRow(row: PlayerRow): PlayerRecord {
  return {
    id: row.id,
    roomId: row.room_id,
    userId: row.user_id,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    factionId: row.faction_id,
    colorHex: row.color_hex,
    teamSlot: row.team_slot,
    teamGroup: row.team_group,
    isSpectator: row.is_spectator,
    isHost: row.is_host,
    victoryPoints: row.victory_points,
    vpBreakdown: row.vp_breakdown ?? {
      critOp: 0,
      tacOp: 0,
      killOp: 0,
      primaryOp: 0,
    },
    commandPoints: row.command_points,
    initiativeRoll: row.initiative_roll,
    connectedAt: row.connected_at,
    ready: row.ready,
  };
}

function mapOperativeRow(row: OperativeRow): OperativeState {
  return {
    id: row.id,
    roomId: row.room_id,
    playerId: row.player_id,
    templateId: row.template_id,
    customName: row.custom_name,
    role: row.role,
    maxWounds: row.max_wounds,
    damage: row.damage,
    baseApl: row.base_apl,
    aplModifier: row.apl_modifier,
    apSpent: row.ap_spent,
    orderState: row.order_state,
    activated: row.activated,
    reacted: row.reacted,
    medicSavedThisRound: row.medic_saved_this_round,
    portraitUrl: row.portrait_url,
    sortOrder: row.sort_order,
    updatedAt: row.updated_at,
  };
}

function mapActionLogRow(row: ActionLogRow): ActionLogEntry {
  return {
    id: row.id,
    roomId: row.room_id,
    playerId: row.player_id,
    operativeId: row.operative_id,
    round: row.round,
    kind: row.kind,
    summary: row.summary,
    payload: row.payload ?? {},
    createdAt: row.created_at,
  };
}

function mapCombatRollRow(row: CombatRollRow): CombatRollState {
  const mapped: CombatRollState = {
    id: row.id,
    roomId: row.room_id,
    mode: row.mode,
    attackerPlayerId: row.attacker_player_id,
    defenderPlayerId: row.defender_player_id,
    attackerOperativeId: row.attacker_operative_id,
    defenderOperativeId: row.defender_operative_id,
    weaponName: row.weapon_name,
    weaponRules: row.weapon_rules ?? [],
    seed: row.seed,
    hitThreshold: row.hit_threshold,
    critThreshold: row.crit_threshold,
    saveThreshold: row.save_threshold,
    dmgNormal: row.dmg_normal,
    dmgCrit: row.dmg_crit,
    piercing: row.piercing,
    inCover: row.in_cover,
    obscured: row.obscured,
    attackDice: row.attack_dice ?? [],
    defenseDice: row.defense_dice ?? [],
    hotRoll: row.hot_roll,
    resolvedDamage: row.resolved_damage,
    hasCriticalBanner: row.has_critical_banner,
    status: row.status,
    createdAt: row.created_at,
  };
  if (row.melee_pairs) {
    mapped.meleePairs = row.melee_pairs;
  }
  return mapped;
}

function mapUndoRow(row: UndoRow): UndoEntry {
  return {
    id: row.id,
    roomId: row.room_id,
    playerId: row.player_id,
    label: row.label,
    tableName: row.table_name,
    recordId: row.record_id,
    previousState: row.previous_state ?? {},
    createdAt: row.created_at,
  };
}

function mapSupabaseError(error: { message: string; code?: string }): BackendError {
  if (error.message.includes("SALA_LLENA")) {
    return new BackendError(
      "La sala ya tiene 4 jugadores activos. Puedes unirte como espectador.",
      "SALA_LLENA",
      409,
    );
  }
  if (error.message.includes("ROOM_NOT_FOUND")) {
    return new BackendError("Sala no encontrada.", "ROOM_NOT_FOUND", 404);
  }
  if (error.message.includes("FORBIDDEN_SPECTATOR")) {
    return new BackendError(
      "Los espectadores tienen acceso de solo lectura.",
      "FORBIDDEN_SPECTATOR",
      403,
    );
  }
  return new BackendError(error.message, error.code ?? "SUPABASE_ERROR", 400);
}

function createSeededRng(seedHex: string): () => number {
  let state = 0x9e3779b9;
  for (let i = 0; i < seedHex.length; i += 1) {
    state = Math.imul(state ^ seedHex.charCodeAt(i), 0x85ebca6b) >>> 0;
  }
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rollSeededD6(rng: () => number): number {
  return Math.floor(rng() * 6) + 1;
}

function randomHexSeed(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function parseRuleNumber(rules: string[], pattern: RegExp): number | null {
  for (const rule of rules) {
    const match = rule.match(pattern);
    if (match?.[1]) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

function hasRule(rules: string[], pattern: RegExp): boolean {
  return rules.some((rule) => pattern.test(rule));
}

function buildAttackDice(params: {
  seed: string;
  attacks: number;
  hitThreshold: number;
  critThreshold: number;
  dmgNormal: number;
  weaponRules: string[];
  obscured: boolean;
}): {
  attackDice: DiceDieResult[];
  hotRoll: CombatRollState["hotRoll"];
  hasCriticalBanner: "attack" | null;
} {
  const rng = createSeededRng(params.seed);
  const lethalOverride = parseRuleNumber(
    params.weaponRules,
    /^(?:Letal|Lethal)\s+(\d+)\+$/i,
  );
  const effectiveCrit = clamp(lethalOverride ?? params.critThreshold, 2, 6);
  const effectiveHit = clamp(params.hitThreshold, 2, 6);
  const isHot = hasRule(params.weaponRules, /Sobrecalentamiento|Hot/i);
  const hasRending = hasRule(params.weaponRules, /Desgarradora|Rending/i);
  const hasSevere = hasRule(params.weaponRules, /Severo|Severe/i);
  const hasPunishing = hasRule(params.weaponRules, /Castigadora|Punishing/i);

  const dice: DiceDieResult[] = [];
  let minVal = 6;
  let hasOne = false;

  for (let i = 0; i < Math.max(1, params.attacks); i += 1) {
    const value = rollSeededD6(rng);
    if (value < minVal) minVal = value;
    if (value === 1) hasOne = true;

    const rawCrit = !params.obscured && value >= effectiveCrit;
    const isSuccess = value >= effectiveHit || value >= effectiveCrit;
    dice.push({
      id: `atk-${i}-${value}`,
      value,
      isSuccess,
      isCrit: rawCrit,
      cancelledBy: null,
      isHotFail: isHot && value === 1,
    });
  }

  if (hasRending && !params.obscured && dice.some((d) => d.isCrit)) {
    const normalHit = dice.find((d) => d.isSuccess && !d.isCrit);
    if (normalHit) normalHit.isCrit = true;
  }

  if (hasSevere && !params.obscured && !dice.some((d) => d.isCrit)) {
    const normalHit = dice.find((d) => d.isSuccess && !d.isCrit);
    if (normalHit) normalHit.isCrit = true;
  }

  if (hasPunishing && dice.some((d) => d.isCrit)) {
    const failDie = dice.find((d) => !d.isSuccess);
    if (failDie) failDie.isSuccess = true;
  }

  if (params.obscured) {
    const normalToDiscard = dice.find((d) => d.isSuccess && !d.isCrit);
    if (normalToDiscard) normalToDiscard.cancelledBy = "obscured";
  }

  const hotRoll: CombatRollState["hotRoll"] = isHot
    ? {
        triggered: hasOne,
        dieValue: hasOne ? 1 : minVal,
        selfDamage: hasOne ? Math.max(0, params.dmgNormal) : 0,
        threshold: effectiveHit,
      }
    : null;

  return {
    attackDice: dice,
    hotRoll,
    hasCriticalBanner: dice.some((d) => d.isCrit && !d.cancelledBy)
      ? "attack"
      : null,
  };
}

function resolveShootDefenseAndDamage(params: {
  seed: string;
  attackDice: DiceDieResult[];
  saveThreshold: number;
  piercing: number;
  weaponRules: string[];
  inCover: boolean;
  dmgNormal: number;
  dmgCrit: number;
}): {
  attackDice: DiceDieResult[];
  defenseDice: DiceDieResult[];
  resolvedDamage: number;
  hasCriticalBanner: "attack" | "defense" | null;
} {
  const rng = createSeededRng(`${params.seed}:def`);
  const atkDice = params.attackDice.map((d) => ({ ...d }));

  const hasAtkCrit = atkDice.some((d) => d.isCrit && !d.cancelledBy);
  const piercingCrits =
    parseRuleNumber(
      params.weaponRules,
      /(?:Penetración Crítica|Piercing Crits)\s+(\d+)/i,
    ) ?? 0;
  const totalPiercing = params.piercing + (hasAtkCrit ? piercingCrits : 0);
  const hasSaturate = hasRule(params.weaponRules, /Saturación|Saturate/i);

  const defenseCount = Math.max(0, 3 - totalPiercing);
  const defDice: DiceDieResult[] = [];
  const effectiveSave = clamp(params.saveThreshold, 2, 6);

  const useCoverAuto = params.inCover && !hasSaturate && defenseCount > 0;
  if (useCoverAuto) {
    defDice.push({
      id: "def-cover",
      value: effectiveSave,
      isSuccess: true,
      isCrit: false,
      autoRetained: true,
    });
  }

  const rolledCount = useCoverAuto ? defenseCount - 1 : defenseCount;
  for (let i = 0; i < rolledCount; i += 1) {
    const value = rollSeededD6(rng);
    const isCrit = value === 6;
    const isSuccess = value >= effectiveSave || isCrit;
    defDice.push({
      id: `def-${i}-${value}`,
      value,
      isSuccess,
      isCrit,
    });
  }

  const defCrits = defDice.filter((d) => d.isCrit);
  const defNormals = defDice.filter((d) => d.isSuccess && !d.isCrit);
  let defenseCritCancelledSomething = false;

  for (const defCrit of defCrits) {
    const targetCrit = atkDice.find((d) => d.isCrit && !d.cancelledBy);
    if (targetCrit) {
      targetCrit.cancelledBy = defCrit.id;
      defenseCritCancelledSomething = true;
      continue;
    }
    const targetNormal = atkDice.find((d) => d.isSuccess && !d.cancelledBy);
    if (targetNormal) {
      targetNormal.cancelledBy = defCrit.id;
      defenseCritCancelledSomething = true;
    }
  }

  const unusedNormals: DiceDieResult[] = [];
  for (const defNorm of defNormals) {
    const targetNormal = atkDice.find(
      (d) => d.isSuccess && !d.isCrit && !d.cancelledBy,
    );
    if (targetNormal) {
      targetNormal.cancelledBy = defNorm.id;
    } else {
      unusedNormals.push(defNorm);
    }
  }

  while (unusedNormals.length >= 2) {
    const d1 = unusedNormals.shift();
    const d2 = unusedNormals.shift();
    const targetCrit = atkDice.find((d) => d.isCrit && !d.cancelledBy);
    if (targetCrit && d1 && d2) {
      targetCrit.cancelledBy = `${d1.id}+${d2.id}`;
    } else {
      break;
    }
  }

  let totalDamage = 0;
  let remainingCrits = 0;
  for (const die of atkDice) {
    if (die.isSuccess && !die.cancelledBy) {
      if (die.isCrit) {
        totalDamage += params.dmgCrit;
        remainingCrits += 1;
      } else {
        totalDamage += params.dmgNormal;
      }
    }
  }

  let banner: "attack" | "defense" | null = null;
  if (defenseCritCancelledSomething && remainingCrits === 0) {
    banner = "defense";
  } else if (remainingCrits > 0) {
    banner = "attack";
  } else if (defenseCritCancelledSomething) {
    banner = "defense";
  }

  return {
    attackDice: atkDice,
    defenseDice: defDice,
    resolvedDamage: totalDamage,
    hasCriticalBanner: banner,
  };
}

function isBroadcastFxEvent(value: unknown): value is BroadcastFxEvent {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.type === "string" &&
    typeof record.roomId === "string" &&
    typeof record.actorPlayerId === "string" &&
    typeof record.timestamp === "number"
  );
}

export async function fetchSnapshot(roomCode: string): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const data = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}`,
    );
    return data.snapshot;
  }

  await getCurrentUserId();
  const sb = getSupabaseClient();
  const { data: roomRow, error: roomErr } = await sb
    .from("rooms")
    .select("*")
    .eq("code", code)
    .maybeSingle();

  if (roomErr) throw mapSupabaseError(roomErr);
  if (!roomRow) {
    throw new BackendError(`Sala ${code} no encontrada.`, "ROOM_NOT_FOUND", 404);
  }

  const [
    playersRes,
    operativesRes,
    logsRes,
    combatRes,
    undoRes,
    rulesRes,
    pendingRes,
    mapRes,
    diceRes,
  ] = await Promise.all([
    sb
      .from("players")
      .select("*")
      .eq("room_id", roomRow.id)
      .order("is_spectator", { ascending: true })
      .order("team_slot", { ascending: true })
      .order("connected_at", { ascending: true }),
    sb
      .from("operatives")
      .select("*")
      .eq("room_id", roomRow.id)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true }),
    sb
      .from("action_logs")
      .select("*")
      .eq("room_id", roomRow.id)
      .order("created_at", { ascending: false })
      .limit(80),
    sb
      .from("combat_rolls")
      .select("*")
      .eq("room_id", roomRow.id)
      .order("created_at", { ascending: false })
      .limit(1),
    sb
      .from("undo_stack")
      .select("*")
      .eq("room_id", roomRow.id)
      .order("created_at", { ascending: false })
      .limit(1),
    sb
      .from("rules_versions")
      .select("*")
      .eq("is_active", true)
      .order("updated_at", { ascending: false })
      .limit(1),
    sb
      .from("rules_review_queue")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    sb
      .from("action_logs")
      .select("payload")
      .eq("room_id", roomRow.id)
      .eq("kind", "system")
      .not("payload->map", "is", null)
      .order("created_at", { ascending: false })
      .limit(1),
    sb
      .from("action_logs")
      .select("payload")
      .eq("room_id", roomRow.id)
      .eq("kind", "system")
      .not("payload->physicalDice", "is", null)
      .order("created_at", { ascending: false })
      .limit(1),
  ]);

  if (playersRes.error) throw mapSupabaseError(playersRes.error);
  if (operativesRes.error) throw mapSupabaseError(operativesRes.error);
  if (logsRes.error) throw mapSupabaseError(logsRes.error);
  if (combatRes.error) throw mapSupabaseError(combatRes.error);
  if (undoRes.error) throw mapSupabaseError(undoRes.error);
  if (rulesRes.error) throw mapSupabaseError(rulesRes.error);
  if (mapRes.error) throw mapSupabaseError(mapRes.error);
  if (diceRes.error) throw mapSupabaseError(diceRes.error);

  const map = mapRes.data[0]?.payload.map;
  const activeRule = rulesRes.data[0];
  const rulesVersion: RulesVersionRecord = activeRule
    ? {
        version: activeRule.version,
        source: activeRule.source,
        updatedAt: activeRule.updated_at,
        notes: activeRule.notes,
        pendingReviewCount: pendingRes.count ?? 0,
      }
    : {
        version: roomRow.rules_version,
        source: "Warhammer Community",
        updatedAt: roomRow.updated_at,
        notes: "Semilla inicial oficial KT24-2026.12.",
        pendingReviewCount: pendingRes.count ?? 0,
      };

  return {
    room: mapRoomRow(roomRow),
    players: playersRes.data.map(mapPlayerRow),
    operatives: operativesRes.data.map(mapOperativeRow),
    logs: logsRes.data.map(mapActionLogRow),
    activeCombat: combatRes.data[0]
      ? mapCombatRollRow(combatRes.data[0])
      : null,
    lastUndo: undoRes.data[0] ? mapUndoRow(undoRes.data[0]) : null,
    rulesVersion,
    map: isMapRecord(map) ? map : null,
    physicalDice: diceRes.data[0]?.payload.physicalDice === true,
  };
}

export async function createRoom(
  input: CreateRoomInput,
): Promise<JoinRoomResult> {
  const userId = await getCurrentUserId();
  const code = input.code ? normalizeCode(input.code) : generateRoomCode();

  if (!isSupabaseConfigured()) {
    return localFetch<JoinRoomResult>("/api/rooms", {
      method: "POST",
      body: JSON.stringify({
        userId,
        code,
        mode: input.mode ?? "simplified",
        teamFormat: input.teamFormat ?? "duel",
        vpMode: input.vpMode ?? "simple",
        turnTimerSeconds: input.turnTimerSeconds ?? 0,
        displayName: input.displayName,
        avatarUrl: input.avatarUrl ?? "",
        factionId: input.factionId ?? "deathwatch",
        colorHex: input.colorHex ?? "#c93a08",
        operatives: input.operatives ?? [],
      }),
    });
  }

  const sb = getSupabaseClient();
  const { data, error } = await sb.rpc("create_kill_team_room", {
    p_code: code,
    p_mode: input.mode ?? "simplified",
    p_team_format: input.teamFormat ?? "duel",
    p_vp_mode: input.vpMode ?? "simple",
    p_turn_timer_seconds: input.turnTimerSeconds ?? 0,
    p_display_name: input.displayName,
    p_avatar_url: input.avatarUrl ?? "",
    p_faction_id: input.factionId ?? "deathwatch",
    p_color_hex: input.colorHex ?? "#c93a08",
    p_operatives: input.operatives ?? [],
  });

  if (error || !data) {
    throw mapSupabaseError(error ?? { message: "No se pudo crear la sala." });
  }

  const snapshot = await fetchSnapshot(data.code);
  return { snapshot, playerId: data.playerId };
}

export async function joinRoom(input: JoinRoomInput): Promise<JoinRoomResult> {
  const userId = await getCurrentUserId();
  const code = normalizeCode(input.code);

  if (!isSupabaseConfigured()) {
    return localFetch<JoinRoomResult>(`/api/rooms/${encodeURIComponent(code)}/join`, {
      method: "POST",
      body: JSON.stringify({
        userId,
        displayName: input.displayName,
        avatarUrl: input.avatarUrl ?? "",
        factionId: input.factionId ?? "deathwatch",
        colorHex: input.colorHex ?? "#ffb340",
        asSpectator: Boolean(input.asSpectator),
        operatives: input.operatives ?? [],
      }),
    });
  }

  const sb = getSupabaseClient();
  const { data, error } = await sb.rpc("join_kill_team_room", {
    p_code: code,
    p_display_name: input.displayName,
    p_avatar_url: input.avatarUrl ?? "",
    p_faction_id: input.factionId ?? "deathwatch",
    p_color_hex: input.colorHex ?? "#ffb340",
    p_as_spectator: Boolean(input.asSpectator),
    p_operatives: input.operatives ?? [],
  });

  if (error || !data) {
    throw mapSupabaseError(error ?? { message: "No se pudo unir a la sala." });
  }

  const snapshot = await fetchSnapshot(data.code);
  return { snapshot, playerId: data.playerId };
}

export async function updateRoom(
  roomCode: string,
  patch: UpdateRoomInput,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}`,
      {
        method: "PATCH",
        body: JSON.stringify(patch),
      },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const sb = getSupabaseClient();
  const updatePayload: Partial<RoomRow> = {};
  if (patch.status !== undefined) updatePayload.status = patch.status;
  if (patch.phase !== undefined) updatePayload.phase = patch.phase;
  if (patch.mode !== undefined) updatePayload.mode = patch.mode;
  if (patch.teamFormat !== undefined) updatePayload.team_format = patch.teamFormat;
  if (patch.vpMode !== undefined) updatePayload.vp_mode = patch.vpMode;
  if (patch.turnTimerSeconds !== undefined) {
    updatePayload.turn_timer_seconds = Math.max(0, patch.turnTimerSeconds);
  }
  if (patch.activePlayerId !== undefined) {
    updatePayload.active_player_id = patch.activePlayerId;
  }
  if (patch.activeOperativeId !== undefined) {
    updatePayload.active_operative_id = patch.activeOperativeId;
  }

  const { error } = await sb
    .from("rooms")
    .update(updatePayload)
    .eq("id", before.room.id);

  if (error) throw mapSupabaseError(error);

  if (
    patch.activePlayerId !== undefined &&
    patch.activePlayerId !== before.room.activePlayerId &&
    patch.activePlayerId
  ) {
    await broadcastFx(code, {
      type: "turn",
      roomId: before.room.id,
      actorPlayerId: patch.actorPlayerId,
      targetPlayerId: patch.activePlayerId,
    });
  }

  return fetchSnapshot(code);
}

export async function updatePlayer(
  roomCode: string,
  playerId: string,
  patch: UpdatePlayerInput,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/players/${encodeURIComponent(playerId)}`,
      {
        method: "PATCH",
        body: JSON.stringify(patch),
      },
    );
    return res.snapshot;
  }

  const snapshot = await fetchSnapshot(code);
  const sb = getSupabaseClient();
  const updatePayload: Partial<PlayerRow> = {};
  if (patch.displayName !== undefined) {
    updatePayload.display_name = patch.displayName.trim();
  }
  if (patch.avatarUrl !== undefined) updatePayload.avatar_url = patch.avatarUrl;
  if (patch.factionId !== undefined) updatePayload.faction_id = patch.factionId;
  if (patch.colorHex !== undefined) updatePayload.color_hex = patch.colorHex;
  if (patch.ready !== undefined) updatePayload.ready = patch.ready;

  if (Object.keys(updatePayload).length > 0) {
    const { error } = await sb
      .from("players")
      .update(updatePayload)
      .eq("id", playerId);
    if (error) throw mapSupabaseError(error);
  }

  if (patch.operatives) {
    const current = snapshot.players.find((p) => p.id === playerId);
    const { error: opsErr } = await sb.rpc("set_player_operatives", {
      p_room_id: snapshot.room.id,
      p_player_id: playerId,
      p_faction_id: patch.factionId ?? current?.factionId ?? "deathwatch",
      p_operatives: patch.operatives,
    });
    if (opsErr) throw mapSupabaseError(opsErr);
  }

  return fetchSnapshot(code);
}

export async function startMatch(
  roomCode: string,
  actorPlayerId: string,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/start`,
      {
        method: "POST",
        body: JSON.stringify({ actorPlayerId }),
      },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const sb = getSupabaseClient();
  const { data, error } = await sb.rpc("start_kill_team_match", {
    p_room_id: before.room.id,
    p_actor_player_id: actorPlayerId,
  });
  if (error) throw mapSupabaseError(error);

  await broadcastFx(code, {
    type: "round",
    roomId: before.room.id,
    actorPlayerId,
    amount: 1,
    label: "Punto de Inflexión 1",
  });
  if (data?.activePlayerId) {
    await broadcastFx(code, {
      type: "turn",
      roomId: before.room.id,
      actorPlayerId,
      targetPlayerId: data.activePlayerId,
    });
  }

  return fetchSnapshot(code);
}

export async function rollInitiative(
  roomCode: string,
  playerId?: string,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/initiative`,
      {
        method: "POST",
        body: JSON.stringify({ playerId }),
      },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const sb = getSupabaseClient();
  const { error } = await sb.rpc("roll_kill_team_initiative", {
    p_room_id: before.room.id,
    p_player_id: playerId ?? null,
  });
  if (error) throw mapSupabaseError(error);

  const actorId =
    playerId ??
    before.players.find((p) => !p.isSpectator)?.id ??
    "";
  await broadcastFx(code, {
    type: "dice",
    roomId: before.room.id,
    actorPlayerId: actorId,
    label: "Iniciativa",
  });

  return fetchSnapshot(code);
}

export async function updateOperative(
  roomCode: string,
  operativeId: string,
  patch: UpdateOperativeInput,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/operatives/${encodeURIComponent(operativeId)}`,
      {
        method: "PATCH",
        body: JSON.stringify(patch),
      },
    );
    return res.snapshot;
  }

  await getCurrentUserId();
  const sb = getSupabaseClient();
  const [opRes, roomRes] = await Promise.all([
    sb.from("operatives").select("*").eq("id", operativeId).maybeSingle(),
    sb.from("rooms").select("*").eq("code", code).maybeSingle(),
  ]);
  if (opRes.error) throw mapSupabaseError(opRes.error);
  if (roomRes.error) throw mapSupabaseError(roomRes.error);
  if (!opRes.data || !roomRes.data) {
    throw new BackendError("Agente no encontrado.", "OPERATIVE_NOT_FOUND", 404);
  }
  const op = mapOperativeRow(opRes.data);
  const room = mapRoomRow(roomRes.data);
  const actorId = patch.actorPlayerId ?? op.playerId;

  let nextDamage = op.damage;
  if (patch.damage !== undefined) {
    nextDamage = clamp(patch.damage, 0, op.maxWounds);
  } else if (patch.damageDelta !== undefined) {
    nextDamage = clamp(op.damage + patch.damageDelta, 0, op.maxWounds);
  } else if (patch.healDelta !== undefined) {
    nextDamage = clamp(op.damage - Math.abs(patch.healDelta), 0, op.maxWounds);
  }

  const nextAplModifier =
    patch.aplModifier !== undefined
      ? clamp(patch.aplModifier, -1, 1)
      : op.aplModifier;
  const nextApSpent =
    patch.apSpent !== undefined ? clamp(patch.apSpent, 0, 6) : op.apSpent;
  const nextOrder = patch.orderState ?? op.orderState;
  const nextActivated =
    patch.activated !== undefined ? patch.activated : op.activated;
  const nextReacted = patch.reacted !== undefined ? patch.reacted : op.reacted;
  const nextMedic =
    patch.medicSavedThisRound !== undefined
      ? patch.medicSavedThisRound
      : op.medicSavedThisRound;
  const nextCustomName = patch.customName?.trim() || op.customName;

  const previousState: Record<string, unknown> = {
    damage: op.damage,
    aplModifier: op.aplModifier,
    apSpent: op.apSpent,
    orderState: op.orderState,
    activated: op.activated,
    reacted: op.reacted,
    medicSavedThisRound: op.medicSavedThisRound,
    customName: op.customName,
  };

  const undoWrite = sb.from("undo_stack").insert({
    room_id: room.id,
    player_id: op.playerId,
    label: `Cambio en ${op.customName}`,
    table_name: "operatives",
    record_id: op.id,
    previous_state: previousState,
  });

  const updateWrite = sb
    .from("operatives")
    .update({
      damage: nextDamage,
      apl_modifier: nextAplModifier,
      ap_spent: nextApSpent,
      order_state: nextOrder,
      activated: nextActivated,
      reacted: nextReacted,
      medic_saved_this_round: nextMedic,
      custom_name: nextCustomName,
    })
    .eq("id", op.id);
  const [undoRes, updateRes] = await Promise.all([undoWrite, updateWrite]);
  if (undoRes.error) throw mapSupabaseError(undoRes.error);
  if (updateRes.error) throw mapSupabaseError(updateRes.error);

  const dmgDiff = nextDamage - op.damage;
  if (dmgDiff > 0) {
    const incapacitated = nextDamage >= op.maxWounds;
    const remainingBefore = op.maxWounds - op.damage;
    const remainingAfter = op.maxWounds - nextDamage;
    const becameWounded =
      !incapacitated &&
      remainingBefore > op.maxWounds / 2 &&
      remainingAfter <= op.maxWounds / 2;

    await sb.from("action_logs").insert({
      room_id: room.id,
      player_id: op.playerId,
      operative_id: op.id,
      round: room.round,
      kind: incapacitated ? "incapacitated" : "damage",
      summary: incapacitated
        ? `${nextCustomName} recibió ${dmgDiff} de daño y quedó INCAPACITADO.`
        : `${nextCustomName} recibió ${dmgDiff} de daño (${remainingAfter}/${op.maxWounds} heridas).`,
      payload: { delta: dmgDiff, damage: nextDamage },
    });

    await broadcastFx(code, {
      type: incapacitated ? "incapacitated" : "damage",
      roomId: room.id,
      actorPlayerId: actorId,
      targetOperativeId: op.id,
      targetPlayerId: op.playerId,
      amount: dmgDiff,
    });
    if (becameWounded) {
      await broadcastFx(code, {
        type: "wounded",
        roomId: room.id,
        actorPlayerId: actorId,
        targetOperativeId: op.id,
        targetPlayerId: op.playerId,
      });
    }
  } else if (dmgDiff < 0) {
    const healed = Math.abs(dmgDiff);
    const remainingAfter = op.maxWounds - nextDamage;
    await sb.from("action_logs").insert({
      room_id: room.id,
      player_id: op.playerId,
      operative_id: op.id,
      round: room.round,
      kind: "heal",
      summary: `${nextCustomName} curó ${healed} heridas (${remainingAfter}/${op.maxWounds}).`,
      payload: { healed, damage: nextDamage },
    });

    await broadcastFx(code, {
      type: "heal",
      roomId: room.id,
      actorPlayerId: actorId,
      targetOperativeId: op.id,
      targetPlayerId: op.playerId,
      amount: healed,
    });
  } else if (nextReacted && !op.reacted) {
    await sb.from("action_logs").insert({
      room_id: room.id,
      player_id: op.playerId,
      operative_id: op.id,
      round: room.round,
      kind: "reaction",
      summary: `${nextCustomName} usó Contraacción (1 LPA).`,
      payload: {},
    });
  }

  return fetchSnapshot(code);
}

export async function updatePlayerScore(
  roomCode: string,
  playerId: string,
  patch: UpdatePlayerScoreInput,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/players/${encodeURIComponent(playerId)}/score`,
      {
        method: "PATCH",
        body: JSON.stringify(patch),
      },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const target = before.players.find((p) => p.id === playerId);
  if (!target) {
    throw new BackendError("Jugador no encontrado.", "PLAYER_NOT_FOUND", 404);
  }
  if (target.isSpectator) {
    throw new BackendError(
      "Los espectadores tienen acceso de solo lectura.",
      "FORBIDDEN_SPECTATOR",
      403,
    );
  }

  const nextBreakdown: VpBreakdown = patch.vpBreakdown
    ? {
        critOp: Math.max(0, patch.vpBreakdown.critOp ?? target.vpBreakdown.critOp),
        tacOp: Math.max(0, patch.vpBreakdown.tacOp ?? target.vpBreakdown.tacOp),
        killOp: Math.max(0, patch.vpBreakdown.killOp ?? target.vpBreakdown.killOp),
        primaryOp: Math.max(
          0,
          patch.vpBreakdown.primaryOp ?? target.vpBreakdown.primaryOp,
        ),
      }
    : target.vpBreakdown;

  let nextVp = target.victoryPoints;
  if (patch.victoryPoints !== undefined) {
    nextVp = clamp(patch.victoryPoints, 0, 99);
  } else if (patch.vpBreakdown) {
    nextVp =
      nextBreakdown.critOp +
      nextBreakdown.tacOp +
      nextBreakdown.killOp +
      nextBreakdown.primaryOp;
  } else if (patch.vpDelta !== undefined) {
    nextVp = clamp(target.victoryPoints + patch.vpDelta, 0, 99);
  }

  let nextCp = target.commandPoints;
  if (patch.commandPoints !== undefined) {
    nextCp = clamp(patch.commandPoints, 0, 99);
  } else if (patch.cpDelta !== undefined) {
    nextCp = clamp(target.commandPoints + patch.cpDelta, 0, 99);
  }

  const sb = getSupabaseClient();
  if (!patch.automatic) {
    const { error: undoErr } = await sb.from("undo_stack").insert({
      room_id: before.room.id,
      player_id: target.id,
      label:
        nextVp !== target.victoryPoints
          ? `VP de ${target.displayName}`
          : `PM de ${target.displayName}`,
      table_name: "players",
      record_id: target.id,
      previous_state: {
        victoryPoints: target.victoryPoints,
        vpBreakdown: target.vpBreakdown,
        commandPoints: target.commandPoints,
      },
    });
    if (undoErr) throw mapSupabaseError(undoErr);
  }

  const { error: updateErr } = await sb
    .from("players")
    .update({
      victory_points: nextVp,
      vp_breakdown: nextBreakdown,
      command_points: nextCp,
    })
    .eq("id", target.id);
  if (updateErr) throw mapSupabaseError(updateErr);

  if (nextVp !== target.victoryPoints) {
    const diff = nextVp - target.victoryPoints;
    await sb.from("action_logs").insert({
      room_id: before.room.id,
      player_id: target.id,
      round: before.room.round,
      kind: "vp",
      summary: `${target.displayName} ${diff > 0 ? `+${diff}` : diff} PV (total ${nextVp}).`,
      payload: { delta: diff, total: nextVp },
    });
    await broadcastFx(code, {
      type: "vp",
      roomId: before.room.id,
      actorPlayerId: target.id,
      targetPlayerId: target.id,
      amount: diff,
    });
  } else if (nextCp !== target.commandPoints) {
    const diff = nextCp - target.commandPoints;
    await sb.from("action_logs").insert({
      room_id: before.room.id,
      player_id: target.id,
      round: before.room.round,
      kind: "cp",
      summary: `${target.displayName} ${diff > 0 ? `+${diff}` : diff} PM (total ${nextCp}).`,
      payload: { delta: diff, total: nextCp },
    });
  }

  return fetchSnapshot(code);
}

export async function logAction(
  roomCode: string,
  input: LogActionInput,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/logs`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const sb = getSupabaseClient();

  if (input.operativeId && input.apCost && input.apCost > 0) {
    const op = before.operatives.find((o) => o.id === input.operativeId);
    if (op) {
      await sb
        .from("operatives")
        .update({ ap_spent: clamp(op.apSpent + input.apCost, 0, 6) })
        .eq("id", op.id);
    }
  }

  const { error } = await sb.from("action_logs").insert({
    room_id: before.room.id,
    player_id: input.playerId,
    operative_id: input.operativeId ?? null,
    round: before.room.round,
    kind: input.kind ?? "action",
    summary: input.summary.trim(),
    payload: input.payload ?? {},
  });
  if (error) throw mapSupabaseError(error);

  return fetchSnapshot(code);
}

export async function createCombatRoll(
  roomCode: string,
  input: CreateCombatRollInput,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/combat`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const seed = randomHexSeed();
  const parsedPiercing =
    input.piercing ??
    parseRuleNumber(
      input.weaponRules,
      /^(?:Penetración|Piercing|AP)\s*(\d+)$/i,
    ) ??
    0;

  const rolled = buildAttackDice({
    seed,
    attacks: input.attacks,
    hitThreshold: input.hitThreshold,
    critThreshold: input.critThreshold ?? 6,
    dmgNormal: input.dmgNormal,
    weaponRules: input.weaponRules,
    obscured: Boolean(input.obscured),
  });

  const sb = getSupabaseClient();
  const { error } = await sb.from("combat_rolls").insert({
    room_id: before.room.id,
    mode: input.mode,
    attacker_player_id: input.attackerPlayerId,
    defender_player_id: input.defenderPlayerId,
    attacker_operative_id: input.attackerOperativeId,
    defender_operative_id: input.defenderOperativeId,
    weapon_name: input.weaponName,
    weapon_rules: input.weaponRules,
    seed,
    hit_threshold: clamp(input.hitThreshold, 2, 6),
    crit_threshold: clamp(input.critThreshold ?? 6, 2, 6),
    save_threshold: clamp(input.saveThreshold, 2, 6),
    dmg_normal: Math.max(0, input.dmgNormal),
    dmg_crit: Math.max(0, input.dmgCrit),
    piercing: Math.max(0, parsedPiercing),
    in_cover: Boolean(input.inCover),
    obscured: Boolean(input.obscured),
    attack_dice: rolled.attackDice,
    defense_dice: [],
    hot_roll: rolled.hotRoll,
    resolved_damage: 0,
    has_critical_banner: rolled.hasCriticalBanner,
    status: "defense_ready",
  });
  if (error) throw mapSupabaseError(error);

  await broadcastFx(code, {
    type: "clash",
    roomId: before.room.id,
    actorPlayerId: input.attackerPlayerId,
    targetPlayerId: input.defenderPlayerId,
    targetOperativeId: input.defenderOperativeId,
    label: input.weaponName,
  });
  if (rolled.hasCriticalBanner === "attack") {
    await broadcastFx(code, {
      type: "crit",
      roomId: before.room.id,
      actorPlayerId: input.attackerPlayerId,
      targetOperativeId: input.defenderOperativeId,
      label: "¡EXITO CRITICO!",
    });
  }

  return fetchSnapshot(code);
}

export async function rollCombatDefense(
  roomCode: string,
  combatRollId: string,
  input: RollCombatDefenseInput = {},
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/combat/${encodeURIComponent(combatRollId)}/defense`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const combat = before.activeCombat;
  if (!combat || combat.id !== combatRollId) {
    throw new BackendError(
      "Tirada de combate no encontrada.",
      "COMBAT_NOT_FOUND",
      404,
    );
  }
  const actorId = input.playerId ?? combat.defenderPlayerId;
  const sb = getSupabaseClient();

  if (combat.mode === "fight") {
    const rng = createSeededRng(`${combat.seed}:melee-def`);
    const count = Math.max(1, input.defenderAttacks ?? 3);
    const hit = clamp(input.defenderHitThreshold ?? combat.saveThreshold, 2, 6);
    const crit = clamp(input.defenderCritThreshold ?? 6, 2, 6);
    const defDice: DiceDieResult[] = [];
    for (let i = 0; i < count; i += 1) {
      const value = rollSeededD6(rng);
      defDice.push({
        id: `def-${i}-${value}`,
        value,
        isSuccess: value >= hit || value >= crit,
        isCrit: value >= crit,
      });
    }
    const { error } = await sb
      .from("combat_rolls")
      .update({ defense_dice: defDice })
      .eq("id", combat.id);
    if (error) throw mapSupabaseError(error);
  } else {
    const resolved = resolveShootDefenseAndDamage({
      seed: combat.seed,
      attackDice: combat.attackDice,
      saveThreshold: combat.saveThreshold,
      piercing: combat.piercing,
      weaponRules: combat.weaponRules,
      inCover: combat.inCover,
      dmgNormal: combat.dmgNormal,
      dmgCrit: combat.dmgCrit,
    });

    const { error } = await sb
      .from("combat_rolls")
      .update({
        attack_dice: resolved.attackDice,
        defense_dice: resolved.defenseDice,
        resolved_damage: resolved.resolvedDamage,
        has_critical_banner: resolved.hasCriticalBanner,
      })
      .eq("id", combat.id);
    if (error) throw mapSupabaseError(error);

    if (resolved.hasCriticalBanner === "defense") {
      await broadcastFx(code, {
        type: "crit",
        roomId: before.room.id,
        actorPlayerId: actorId,
        targetOperativeId: combat.attackerOperativeId,
        label: "¡DEFENSA CRITICA!",
      });
    }
  }

  await broadcastFx(code, {
    type: "dice",
    roomId: before.room.id,
    actorPlayerId: actorId,
    label: "Defensa",
  });

  return fetchSnapshot(code);
}

export async function resolveCombatRoll(
  roomCode: string,
  combatRollId: string,
  input: ResolveCombatRollInput = {},
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/combat/${encodeURIComponent(combatRollId)}/resolve`,
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const combat = before.activeCombat;
  if (!combat || combat.id !== combatRollId) {
    throw new BackendError(
      "Tirada de combate no encontrada.",
      "COMBAT_NOT_FOUND",
      404,
    );
  }

  const actorId = input.playerId ?? combat.attackerPlayerId;
  const finalDamage = Math.max(
    0,
    input.resolvedDamage !== undefined
      ? input.resolvedDamage
      : combat.resolvedDamage,
  );
  const finalBanner =
    input.hasCriticalBanner !== undefined
      ? input.hasCriticalBanner
      : combat.hasCriticalBanner;

  const sb = getSupabaseClient();
  const { error } = await sb.rpc("resolve_combat_roll_tx", {
    p_combat_id: combat.id,
    p_actor_player_id: actorId,
    p_defense_dice: combat.defenseDice,
    p_melee_pairs: input.meleePairs ?? null,
    p_resolved_damage: finalDamage,
    p_has_critical_banner: finalBanner,
    p_status: "resolved",
  });
  if (error) throw mapSupabaseError(error);

  const snapshot = await fetchSnapshot(code);
  if (finalDamage > 0) {
    const targetOp = snapshot.operatives.find(
      (o) => o.id === combat.defenderOperativeId,
    );
    const isDead = targetOp ? targetOp.damage >= targetOp.maxWounds : false;
    await broadcastFx(code, {
      type: isDead ? "incapacitated" : "damage",
      roomId: snapshot.room.id,
      actorPlayerId: actorId,
      targetOperativeId: combat.defenderOperativeId,
      targetPlayerId: combat.defenderPlayerId,
      amount: finalDamage,
    });
  }
  return snapshot;
}

export async function advanceRound(
  roomCode: string,
  actorPlayerId: string,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/next-round`,
      {
        method: "POST",
        body: JSON.stringify({ actorPlayerId }),
      },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const sb = getSupabaseClient();
  const { data, error } = await sb.rpc("advance_turning_point", {
    p_room_id: before.room.id,
    p_actor_player_id: actorPlayerId,
  });
  if (error) throw mapSupabaseError(error);

  const nextRound = data?.round ?? before.room.round + 1;
  await broadcastFx(code, {
    type: "round",
    roomId: before.room.id,
    actorPlayerId,
    amount: nextRound,
    label: `Punto de Inflexión ${nextRound}`,
  });

  return fetchSnapshot(code);
}

export async function undoLastChange(
  roomCode: string,
  playerId: string,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/undo`,
      {
        method: "POST",
        body: JSON.stringify({ playerId }),
      },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const sb = getSupabaseClient();
  const { data: rows, error } = await sb
    .from("undo_stack")
    .select("*")
    .eq("room_id", before.room.id)
    .eq("player_id", playerId)
    .order("created_at", { ascending: false })
    .limit(1);

  if (error) throw mapSupabaseError(error);
  const entry = rows[0];
  if (!entry) return before;

  const prev = entry.previous_state;
  if (entry.table_name === "operatives") {
    const restoreOp: Partial<OperativeRow> = {};
    if (typeof prev.damage === "number") restoreOp.damage = prev.damage;
    if (typeof prev.aplModifier === "number") {
      restoreOp.apl_modifier = prev.aplModifier;
    }
    if (typeof prev.apSpent === "number") restoreOp.ap_spent = prev.apSpent;
    if (prev.orderState === "engage" || prev.orderState === "conceal") {
      restoreOp.order_state = prev.orderState;
    }
    if (typeof prev.activated === "boolean") restoreOp.activated = prev.activated;
    if (typeof prev.reacted === "boolean") restoreOp.reacted = prev.reacted;
    if (typeof prev.medicSavedThisRound === "boolean") {
      restoreOp.medic_saved_this_round = prev.medicSavedThisRound;
    }
    if (typeof prev.customName === "string") {
      restoreOp.custom_name = prev.customName;
    }
    const { error: opErr } = await sb
      .from("operatives")
      .update(restoreOp)
      .eq("id", entry.record_id);
    if (opErr) throw mapSupabaseError(opErr);
  } else if (entry.table_name === "players") {
    const restorePlayer: Partial<PlayerRow> = {};
    if (typeof prev.victoryPoints === "number") {
      restorePlayer.victory_points = prev.victoryPoints;
    }
    if (prev.vpBreakdown && typeof prev.vpBreakdown === "object") {
      restorePlayer.vp_breakdown = prev.vpBreakdown as VpBreakdown;
    }
    if (typeof prev.commandPoints === "number") {
      restorePlayer.command_points = prev.commandPoints;
    }
    const { error: plErr } = await sb
      .from("players")
      .update(restorePlayer)
      .eq("id", entry.record_id);
    if (plErr) throw mapSupabaseError(plErr);
  }

  await sb.from("undo_stack").delete().eq("id", entry.id);
  await sb.from("action_logs").insert({
    room_id: before.room.id,
    player_id: entry.player_id,
    round: before.room.round,
    kind: "system",
    summary: `Deshacer: ${entry.label}.`,
    payload: {},
  });

  return fetchSnapshot(code);
}

export async function rematchRoom(
  roomCode: string,
  actorPlayerId: string,
  options: RematchOptions = {},
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/rematch`,
      {
        method: "POST",
        body: JSON.stringify({
          actorPlayerId,
          skipVs: Boolean(options.skipVs),
        }),
      },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const sb = getSupabaseClient();
  const { error } = await sb.rpc("rematch_kill_team_room", {
    p_room_id: before.room.id,
    p_actor_player_id: actorPlayerId,
    p_skip_vs: Boolean(options.skipVs),
  });
  if (error) throw mapSupabaseError(error);

  await broadcastFx(code, {
    type: "round",
    roomId: before.room.id,
    actorPlayerId,
    amount: 1,
    label: "Revancha iniciada",
  });

  return fetchSnapshot(code);
}

export async function broadcastFx(
  roomCode: string,
  event: Omit<BroadcastFxEvent, "timestamp">,
): Promise<void> {
  const code = normalizeCode(roomCode);
  const fullEvent: BroadcastFxEvent = {
    ...event,
    timestamp: Date.now(),
  };

  if (!isSupabaseConfigured()) {
    const ws = activeLocalSockets.get(code);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "fx", event: fullEvent }));
      return;
    }
    await localFetch<{ ok: boolean }>(
      `/api/rooms/${encodeURIComponent(code)}/fx`,
      {
        method: "POST",
        body: JSON.stringify(fullEvent),
      },
    );
    return;
  }

  const channel = activeSupabaseChannels.get(code);
  if (channel) {
    await channel.send({
      type: "broadcast",
      event: "fx",
      payload: fullEvent,
    });
  }
}

export async function fetchMatchHistory(
  roomCode?: string,
): Promise<MatchHistoryRecord[]> {
  if (!isSupabaseConfigured()) {
    const qs = roomCode
      ? `?roomCode=${encodeURIComponent(normalizeCode(roomCode))}`
      : "";
    const res = await localFetch<{ items: MatchHistoryRecord[] }>(
      `/api/match-history${qs}`,
    );
    return res.items;
  }

  await getCurrentUserId();
  const sb = getSupabaseClient();
  let query = sb
    .from("match_history")
    .select("*")
    .order("finished_at", { ascending: false })
    .limit(50);

  if (roomCode) {
    query = query.eq("room_code", normalizeCode(roomCode));
  }

  const { data, error } = await query;
  if (error) throw mapSupabaseError(error);

  return data.map((row) => ({
    id: row.id,
    roomCode: row.room_code,
    mode: row.mode,
    teamFormat: row.team_format,
    roundsPlayed: row.rounds_played,
    winnerName: row.winner_name,
    winnerFactionId: row.winner_faction_id,
    playersSummary: row.players_summary ?? [],
    finishedAt: row.finished_at,
  }));
}

export async function fetchRulesStatus(): Promise<RulesStatusPayload> {
  if (!isSupabaseConfigured()) {
    return localFetch<RulesStatusPayload>("/api/rules");
  }

  await getCurrentUserId();
  const sb = getSupabaseClient();
  const [versionsRes, queueRes] = await Promise.all([
    sb
      .from("rules_versions")
      .select("*")
      .eq("is_active", true)
      .order("updated_at", { ascending: false })
      .limit(1),
    sb
      .from("rules_review_queue")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  if (versionsRes.error) throw mapSupabaseError(versionsRes.error);
  if (queueRes.error) throw mapSupabaseError(queueRes.error);

  const active = versionsRes.data[0];
  const reviewQueue: RulesReviewItem[] = queueRes.data.map((row) => ({
    id: row.id,
    targetVersion: row.target_version,
    baseVersion: row.base_version,
    sourceUrl: row.source_url,
    changeKind: row.change_kind,
    title: row.title,
    diffSummary: row.diff_summary,
    diffPayload: row.diff_payload ?? {},
    status: row.status,
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at,
  }));

  const pendingCount = reviewQueue.filter((i) => i.status === "pending").length;

  return {
    activeVersion: active
      ? {
          version: active.version,
          source: active.source,
          updatedAt: active.updated_at,
          notes: active.notes,
          pendingReviewCount: pendingCount,
        }
      : {
          version: "KT24-2026.12",
          source: "Warhammer Community",
          updatedAt: new Date().toISOString(),
          notes: "Semilla inicial oficial KT24-2026.12.",
          pendingReviewCount: pendingCount,
        },
    canRevert: Boolean(active?.previous_version),
    previousVersion: active?.previous_version ?? null,
    reviewQueue,
  };
}

export async function reviewRulesChange(
  queueId: string,
  decision: "approved" | "rejected",
): Promise<RulesStatusPayload> {
  if (!isSupabaseConfigured()) {
    return localFetch<RulesStatusPayload>(
      `/api/rules/review/${encodeURIComponent(queueId)}`,
      {
        method: "POST",
        body: JSON.stringify({ decision }),
      },
    );
  }

  await getCurrentUserId();
  const sb = getSupabaseClient();
  const { error } = await sb.rpc("review_rules_queue_item", {
    p_queue_id: queueId,
    p_decision: decision,
  });
  if (error) throw mapSupabaseError(error);
  return fetchRulesStatus();
}

export async function revertRulesVersion(): Promise<RulesStatusPayload> {
  if (!isSupabaseConfigured()) {
    return localFetch<RulesStatusPayload>("/api/rules/revert", {
      method: "POST",
    });
  }

  await getCurrentUserId();
  const sb = getSupabaseClient();
  const { error } = await sb.rpc("revert_rules_version");
  if (error) throw mapSupabaseError(error);
  return fetchRulesStatus();
}

export function subscribeRoom(
  roomCode: string,
  onSnapshot: (snapshot: RoomSnapshot) => void,
  onFx: (event: BroadcastFxEvent) => void,
  onConnectionChange?: (state: ConnectionState) => void,
): () => void {
  const code = normalizeCode(roomCode);
  let disposed = false;

  if (!isSupabaseConfigured()) {
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let attempt = 0;

    const refreshSnapshot = () => {
      if (disposed) return;
      void fetchSnapshot(code)
        .then((snapshot) => {
          if (!disposed) onSnapshot(snapshot);
        })
        .catch(() => {
          // Will recover on next reconnect or online event.
        });
    };

    const scheduleReconnect = () => {
      if (disposed || reconnectTimer !== null) return;
      const delayMs = Math.min(5000, 500 * Math.pow(2, attempt));
      attempt = Math.min(attempt + 1, 5);
      onConnectionChange?.(
        typeof navigator !== "undefined" && !navigator.onLine
          ? "disconnected"
          : "reconnecting",
      );
      reconnectTimer = window.setTimeout(() => {
        reconnectTimer = null;
        connect();
      }, delayMs);
    };

    const connect = () => {
      if (disposed) return;
      try {
        ws = new WebSocket(getLocalWsUrl(code));
      } catch {
        scheduleReconnect();
        return;
      }
      activeLocalSockets.set(code, ws);

      ws.addEventListener("open", () => {
        if (disposed) return;
        attempt = 0;
        onConnectionChange?.("connected");
        refreshSnapshot();
      });

      ws.addEventListener("message", (msgEvent) => {
        if (disposed || typeof msgEvent.data !== "string") return;
        try {
          const parsed = JSON.parse(msgEvent.data) as {
            type?: string;
            snapshot?: RoomSnapshot;
            event?: BroadcastFxEvent;
          };
          if (parsed.type === "snapshot" && parsed.snapshot) {
            onSnapshot(parsed.snapshot);
          } else if (parsed.type === "fx" && parsed.event) {
            onFx(parsed.event);
          }
        } catch {
          // Ignore malformed WS frame.
        }
      });

      ws.addEventListener("close", () => {
        if (activeLocalSockets.get(code) === ws) {
          activeLocalSockets.delete(code);
        }
        if (!disposed) scheduleReconnect();
      });

      ws.addEventListener("error", () => {
        if (!disposed && ws && ws.readyState !== WebSocket.OPEN) {
          onConnectionChange?.("reconnecting");
        }
      });
    };

    const handleOnline = () => {
      if (disposed) return;
      refreshSnapshot();
      if (!ws || ws.readyState === WebSocket.CLOSED) {
        if (reconnectTimer !== null) {
          window.clearTimeout(reconnectTimer);
          reconnectTimer = null;
        }
        attempt = 0;
        connect();
      }
    };

    const handleOffline = () => {
      if (!disposed) onConnectionChange?.("disconnected");
    };

    const handleVisibility = () => {
      if (!disposed && document.visibilityState === "visible") {
        handleOnline();
      }
    };

    onConnectionChange?.("reconnecting");
    connect();
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      disposed = true;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (reconnectTimer !== null) window.clearTimeout(reconnectTimer);
      if (ws) {
        if (activeLocalSockets.get(code) === ws) {
          activeLocalSockets.delete(code);
        }
        ws.close();
      }
    };
  }

  // Modo Supabase Cloud: postgres_changes + broadcast + relectura completa al reconectar
  const sb = getSupabaseClient();
  let channel: RealtimeChannel | null = null;
  let refreshTimer: number | null = null;
  let refreshBusy = false;
  let refreshQueued = false;

  const triggerFullRefresh = async () => {
    if (disposed) return;
    if (refreshBusy) {
      refreshQueued = true;
      return;
    }
    refreshBusy = true;
    try {
      const snapshot = await fetchSnapshot(code);
      if (!disposed) onSnapshot(snapshot);
    } catch {
      // Ignore transient offline refresh failure.
    } finally {
      refreshBusy = false;
      if (refreshQueued && !disposed) {
        refreshQueued = false;
        void triggerFullRefresh();
      }
    }
  };

  const scheduleCoalescedRefresh = () => {
    if (disposed || refreshTimer !== null) return;
    refreshTimer = window.setTimeout(() => {
      refreshTimer = null;
      void triggerFullRefresh();
    }, 45);
  };

  const handleOnline = () => {
    if (disposed) return;
    void triggerFullRefresh();
  };

  const handleOffline = () => {
    if (!disposed) onConnectionChange?.("disconnected");
  };

  const handleVisibility = () => {
    if (!disposed && document.visibilityState === "visible") {
      void triggerFullRefresh();
    }
  };

  window.addEventListener("online", handleOnline);
  window.addEventListener("offline", handleOffline);
  document.addEventListener("visibilitychange", handleVisibility);

  onConnectionChange?.("reconnecting");

  void (async () => {
    try {
      const initial = await fetchSnapshot(code);
      if (disposed) return;
      onSnapshot(initial);
      const roomId = initial.room.id;

      channel = sb.channel(`kt-room:${code}`, {
        config: {
          broadcast: { self: false },
        },
      });
      activeSupabaseChannels.set(code, channel);

      channel
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "rooms",
            filter: `id=eq.${roomId}`,
          },
          () => scheduleCoalescedRefresh(),
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "players",
            filter: `room_id=eq.${roomId}`,
          },
          () => scheduleCoalescedRefresh(),
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "operatives",
            filter: `room_id=eq.${roomId}`,
          },
          () => scheduleCoalescedRefresh(),
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "action_logs",
            filter: `room_id=eq.${roomId}`,
          },
          () => scheduleCoalescedRefresh(),
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "combat_rolls",
            filter: `room_id=eq.${roomId}`,
          },
          () => scheduleCoalescedRefresh(),
        )
        .on("broadcast", { event: "fx" }, (msg) => {
          if (!disposed && isBroadcastFxEvent(msg.payload)) {
            onFx(msg.payload);
          }
        })
        .subscribe((status) => {
          if (disposed) return;
          if (status === "SUBSCRIBED") {
            onConnectionChange?.("connected");
            void triggerFullRefresh();
          } else if (status === "CLOSED") {
            onConnectionChange?.("disconnected");
          } else {
            onConnectionChange?.("reconnecting");
          }
        });
    } catch {
      if (!disposed) onConnectionChange?.("disconnected");
    }
  })();

  return () => {
    disposed = true;
    window.removeEventListener("online", handleOnline);
    window.removeEventListener("offline", handleOffline);
    document.removeEventListener("visibilitychange", handleVisibility);
    if (refreshTimer !== null) window.clearTimeout(refreshTimer);
    if (channel) {
      if (activeSupabaseChannels.get(code) === channel) {
        activeSupabaseChannels.delete(code);
      }
      void sb.removeChannel(channel);
    }
  };
}

export const backend = {
  isSupabaseConfigured,
  getCurrentUserId,
  fetchSnapshot,
  createRoom,
  joinRoom,
  updateRoom,
  updatePlayer,
  startMatch,
  rollInitiative,
  updateOperative,
  updatePlayerScore,
  logAction,
  createCombatRoll,
  rollCombatDefense,
  resolveCombatRoll,
  advanceRound,
  undoLastChange,
  rematchRoom,
  broadcastFx,
  fetchMatchHistory,
  fetchRulesStatus,
  reviewRulesChange,
  revertRulesVersion,
  subscribeRoom,
} as const;
