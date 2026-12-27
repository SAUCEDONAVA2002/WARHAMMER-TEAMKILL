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
  RerollRule,
  RoomMode,
  RoomRecord,
  RoomSnapshot,
  RoomStatus,
  RulesVersionRecord,
  TeamFormat,
  UndoEntry,
  VpBreakdown,
} from "../types/game";
import {
  chooseMelee,
  combatRev,
  combatSetup,
  CombatStageError,
  DISCARDED_COMBAT,
  chooseCover,
  keepDice,
  rerollDice,
  rerollEntry,
  rollInApp,
  rollInAppSummary,
  settleFight,
  settlePhysical,
  sideContext,
  sideOf,
  startCombat,
  stepCost,
  type CombatContext,
  type CombatPatch,
  type CombatSide,
  type CombatStart,
  type MeleeOrder,
  type TypedDamage,
} from "./combatStages";
import { armamentFromLogs, currentTemplates } from "./armament";
import { combatTokenEntries } from "./combatTokens";
import { withTokens } from "./tokens";
import { becomesWounded, createSeed, parseWeaponRules } from "./kt24Rules";
import type { VantageCover } from "./kt24Rules";
import { deploymentFromLogs } from "./deployment";
import type { GrenadeKind } from "../data/grenades";
import { grenadeShotEntry, grenadeUses, NO_GRENADE_MESSAGE, spendsGrenade, usableGrenade } from "./grenades";
import { hideLoadouts, loadoutsFromLogs } from "./loadout";
import { actionUses } from "./operativeActions";
import { effectUses } from "./effectUses";
import { skillsInRound } from "./skillAtArms";
import { isMapRecord } from "./mapGenerator";
import { joinErrorOf } from "./joinErrors";
import { HISTORY_HOURS } from "./matchHistory";
import { closeCaptureRound, deriveGameMode, deriveObjectives, LAST_ROUND } from "./gameModes";

export type ConnectionState = "connected" | "reconnecting" | "disconnected";

export interface OperativeSeedInput {
  templateId: string;
  customName: string;
  role: string;
  maxWounds: number;
  baseApl: number;
  portraitUrl: string;
  sortOrder?: number;
  /** Armas elegidas; no van a la tabla, se guardan en el registro (`armamentEntry`). */
  weapons?: readonly number[];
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
  /** PA que gasta el agente. En negativo, los devuelve. */
  apCost?: number;
}

export interface CreateCombatRollInput extends CombatStart {
  attackerPlayerId: string;
  defenderPlayerId: string;
  attackerOperativeId: string;
  defenderOperativeId: string;
  weaponName: string;
  grenade?: GrenadeKind;
}

export interface RerollCombatDiceInput {
  playerId: string;
  rule: RerollRule;
  dieIds: string[];
  /** Con la regla "power", cuál. */
  power?: string;
}

export interface KeepCombatDiceInput {
  playerId: string;
  /** De quién se cierra la decisión: la propia, o la del rival si dejó de responder. */
  side: CombatSide;
  /** Solo el defensor: cómo guarda la cobertura mejorada de Vantage. */
  cover?: VantageCover;
}

export interface ChooseMeleeDieInput {
  playerId: string;
  /** El `rev` que veía el teléfono: si la tirada ya avanzó, la elección no se guarda. */
  rev: number;
  order: MeleeOrder;
}

export interface ResolveCombatRollInput {
  playerId?: string;
  /** Solo con dados de verdad; con los de la app el daño ya está calculado. */
  typed?: TypedDamage;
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
      grant_round_cp: {
        Args: {
          p_room_id: string;
          p_starter_player_id: string;
        };
        Returns: { granted: boolean };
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
const knownRooms = new Map<string, Pick<RoomRow, "id" | "round">>();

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
  const joinError = joinErrorOf(error.message);
  if (joinError) return new BackendError(joinError.message, joinError.code, 409);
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


// Reparación de escuadras Marines de Plaga sembradas antes de que existieran
// Granadero y Guerrero (el workflow de migraciones no puede aplicarlas sin
// secretos de Supabase en GitHub). Solo toca al jugador propio, no reinicia
// la partida y no cambia daño, orden ni estado de los demás agentes.
async function repairPlagueMarinesSquad(
  sb: ReturnType<typeof getSupabaseClient>,
  room: RoomRow,
  players: PlayerRow[],
  operatives: OperativeRow[],
  userId: string,
): Promise<boolean> {
  if (room.status === "finished") return false;
  const me = players.find(
    (p) => p.user_id === userId && !p.is_spectator && p.faction_id === "plague-marines",
  );
  if (!me) return false;
  const mine = operatives.filter((o) => o.player_id === me.id);
  if (mine.length === 0) return false;
  const templates = new Set(mine.map((o) => o.template_id));
  const maxSort = mine.reduce((m, o) => Math.max(m, o.sort_order), -1);
  let changed = false;
  let nextSort = maxSort + 1;

  const insert = async (templateId: string, name: string, role: string) => {
    const { error } = await sb.from("operatives").insert({
      room_id: room.id,
      player_id: me.id,
      template_id: templateId,
      custom_name: name,
      role,
      max_wounds: 14,
      base_apl: 3,
      portrait_url: "",
      sort_order: nextSort++,
    });
    if (error) throw error;
    templates.add(templateId);
    changed = true;
  };

  // Escuadra vieja de 5: falta el Granadero para llegar a 6.
  if (!templates.has("bombardier") && mine.length < 6) {
    await insert("bombardier", "Granadero Marine de Plaga", "Granadero");
  }

  // Sala SCM6U3: Guerrero dentro, Portador del Icono fuera.
  if (room.code === "SCM6U3") {
    if (!templates.has("warrior")) {
      await insert("warrior", "Guerrero Marine de Plaga", "Guerrero");
    }
    const icon = mine.find((o) => o.template_id === "icon-bearer");
    if (icon && templates.has("warrior")) {
      if (room.active_operative_id === icon.id) {
        await sb.from("rooms").update({ active_operative_id: null }).eq("id", room.id);
      }
      const { error } = await sb.from("operatives").delete().eq("id", icon.id);
      if (error) throw error;
      changed = true;
    }
  }
  return changed;
}

const GAME_MODE_LOGS =
  "payload->skipVs.not.is.null,payload->gameMode.not.is.null,payload->objectiveCapture.not.is.null,payload->captureScoredRound.not.is.null";

export async function fetchSnapshot(roomCode: string): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const data = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}`,
    );
    return data.snapshot;
  }

  const userId = await getCurrentUserId();
  const sb = getSupabaseClient();
  const readRoom = async (): Promise<RoomRow> => {
    const { data, error } = await sb.from("rooms").select("*").eq("code", code).maybeSingle();
    if (error) throw mapSupabaseError(error);
    if (!data) throw new BackendError(`Sala ${code} no encontrada.`, "ROOM_NOT_FOUND", 404);
    return data;
  };
  // Con la sala ya conocida, su fila se pide a la vez que el resto y se ahorra una ida y vuelta.
  let firstRead: RoomRow | null = null;
  const { id: roomId, round } = knownRooms.get(code) ?? (firstRead = await readRoom());

  const [
    roomRow,
    playersRes,
    operativesRes,
    logsRes,
    combatRes,
    undoRes,
    rulesRes,
    pendingRes,
    mapRes,
    diceRes,
    modeRes,
    skillsRes,
    usesRes,
    deploymentRes,
    grenadesRes,
    armamentRes,
    tokensRes,
  ] = await Promise.all([
    firstRead ?? readRoom(),
    sb
      .from("players")
      .select("*")
      .eq("room_id", roomId)
      .order("is_spectator", { ascending: true })
      .order("team_slot", { ascending: true })
      .order("connected_at", { ascending: true }),
    sb
      .from("operatives")
      .select("*")
      .eq("room_id", roomId)
      .order("sort_order", { ascending: true })
      .order("id", { ascending: true }),
    sb
      .from("action_logs")
      .select("*")
      .eq("room_id", roomId)
      .order("created_at", { ascending: false })
      .limit(80),
    sb
      .from("combat_rolls")
      .select("*")
      .eq("room_id", roomId)
      .order("created_at", { ascending: false })
      .limit(1),
    sb
      .from("undo_stack")
      .select("*")
      .eq("room_id", roomId)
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
      .eq("room_id", roomId)
      .eq("kind", "system")
      .not("payload->map", "is", null)
      .order("created_at", { ascending: false })
      .limit(1),
    sb
      .from("action_logs")
      .select("payload")
      .eq("room_id", roomId)
      .eq("kind", "system")
      .not("payload->physicalDice", "is", null)
      .order("created_at", { ascending: false })
      .limit(1),
    sb
      .from("action_logs")
      .select("*")
      .eq("room_id", roomId)
      .eq("kind", "system")
      .or(GAME_MODE_LOGS)
      .order("created_at", { ascending: false })
      .limit(120),
    sb
      .from("action_logs")
      .select("*")
      .eq("room_id", roomId)
      .or(
        "payload->skillAtArms.not.is.null,payload->skipVs.not.is.null,payload->ploy.not.is.null,payload->effect.not.is.null,payload->combatDiscarded.not.is.null",
      )
      .order("created_at", { ascending: false })
      .limit(300),
    sb
      .from("action_logs")
      .select("*")
      .eq("room_id", roomId)
      .or(
        `payload->skipVs.not.is.null,payload->opActionUndo.not.is.null,payload->opActionBattle.not.is.null,and(round.eq.${round},payload->opAction.not.is.null)`,
      )
      .order("created_at", { ascending: false })
      .limit(400),
    sb
      .from("action_logs")
      .select("*")
      .eq("room_id", roomId)
      .or(
        "payload->skipVs.not.is.null,payload->dropZones.not.is.null,payload->deployGroup.not.is.null,payload->deployDone.not.is.null,payload->loadout.not.is.null,payload->loadoutDone.not.is.null",
      )
      .order("created_at", { ascending: false })
      .limit(60),
    sb
      .from("action_logs")
      .select("*")
      .eq("room_id", roomId)
      .or("payload->skipVs.not.is.null,payload->opActionUndo.not.is.null,payload->grenade.not.is.null,payload->combatDiscarded.not.is.null")
      .order("created_at", { ascending: false })
      .limit(200),
    sb
      .from("action_logs")
      .select("*")
      .eq("room_id", roomId)
      .not("payload->weaponPicks", "is", null)
      .order("created_at", { ascending: false })
      .limit(100),
    sb
      .from("action_logs")
      .select("*")
      .eq("room_id", roomId)
      .or("payload->skipVs.not.is.null,payload->token.not.is.null")
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  knownRooms.set(code, { id: roomRow.id, round: roomRow.round });
  if (roomRow.id !== roomId || roomRow.round !== round) return fetchSnapshot(code);

  if (playersRes.error) throw mapSupabaseError(playersRes.error);
  if (operativesRes.error) throw mapSupabaseError(operativesRes.error);

  try {
    const repaired = await repairPlagueMarinesSquad(
      sb,
      roomRow,
      playersRes.data,
      operativesRes.data,
      userId,
    );
    if (repaired) return fetchSnapshot(code);
  } catch (err) {
    console.warn("No se pudo reparar la escuadra Marines de Plaga", err);
  }
  if (logsRes.error) throw mapSupabaseError(logsRes.error);
  if (combatRes.error) throw mapSupabaseError(combatRes.error);
  if (undoRes.error) throw mapSupabaseError(undoRes.error);
  if (rulesRes.error) throw mapSupabaseError(rulesRes.error);
  if (mapRes.error) throw mapSupabaseError(mapRes.error);
  if (diceRes.error) throw mapSupabaseError(diceRes.error);
  if (skillsRes.error) throw mapSupabaseError(skillsRes.error);
  if (usesRes.error) throw mapSupabaseError(usesRes.error);
  if (deploymentRes.error) throw mapSupabaseError(deploymentRes.error);
  if (grenadesRes.error) throw mapSupabaseError(grenadesRes.error);
  if (armamentRes.error) throw mapSupabaseError(armamentRes.error);
  if (tokensRes.error) throw mapSupabaseError(tokensRes.error);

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
  const players = playersRes.data.map(mapPlayerRow);
  const setupLogs = deploymentRes.data.map(mapActionLogRow);
  const loadouts = loadoutsFromLogs(setupLogs, players);
  const room = mapRoomRow(roomRow);
  const armament = armamentFromLogs(armamentRes.data.map(mapActionLogRow));

  return {
    room,
    players,
    operatives: withTokens(tokensRes.data.map(mapActionLogRow), {
      players,
      operatives: currentTemplates(operativesRes.data.map(mapOperativeRow), armament),
      room,
    }),
    logs: hideLoadouts(logsRes.data.map(mapActionLogRow), loadouts),
    activeCombat: combatRes.data[0]
      ? mapCombatRollRow(combatRes.data[0])
      : null,
    lastUndo: undoRes.data[0] ? mapUndoRow(undoRes.data[0]) : null,
    rulesVersion,
    map: isMapRecord(map) ? map : null,
    physicalDice: diceRes.data[0]?.payload.physicalDice === true,
    gameMode: deriveGameMode((modeRes.data ?? []).map(mapActionLogRow)),
    objectives: deriveObjectives((modeRes.data ?? []).map(mapActionLogRow)),
    skillsAtArms: skillsInRound(skillsRes.data.map(mapActionLogRow), roomRow.round),
    effectUses: effectUses(skillsRes.data.map(mapActionLogRow)),
    actionUses: actionUses(usesRes.data.map(mapActionLogRow)),
    grenadeUses: grenadeUses(grenadesRes.data.map(mapActionLogRow)),
    deployment: deploymentFromLogs(setupLogs),
    loadouts,
    armament,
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

  if (patch.status === "finished" && before.room.status === "playing" && before.room.round >= LAST_ROUND) {
    await scoreCaptureRound(before, patch.actorPlayerId);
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
    const remainingAfter = op.maxWounds - nextDamage;
    const becameWounded = becomesWounded(op.maxWounds, op.damage, nextDamage);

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
      summary: `${nextCustomName} curó ${healed} ${healed === 1 ? "herida" : "heridas"} (${remainingAfter}/${op.maxWounds}).`,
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
      summary: `${nextCustomName} usó Contraacción (una acción de 1 PA gratis).`,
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

  await getCurrentUserId();
  const sb = getSupabaseClient();
  const [roomRes, opRes] = await Promise.all([
    sb.from("rooms").select("id, round").eq("code", code).maybeSingle(),
    input.operativeId && input.apCost
      ? sb.from("operatives").select("id, ap_spent").eq("id", input.operativeId).maybeSingle()
      : null,
  ]);
  if (roomRes.error) throw mapSupabaseError(roomRes.error);
  if (opRes?.error) throw mapSupabaseError(opRes.error);
  const room = roomRes.data;
  if (!room) throw new BackendError(`Sala ${code} no encontrada.`, "ROOM_NOT_FOUND", 404);

  let payload = input.payload ?? {};
  if ("grenade" in payload) {
    const before = await fetchSnapshot(code);
    const state = input.operativeId ? usableGrenade(before, input.operativeId, payload.grenade) : null;
    if (!state) throw new BackendError(NO_GRENADE_MESSAGE, "NO_GRENADE", 409);
    payload = { ...payload, grenadeFree: state.free };
  }

  if (opRes?.data && input.apCost) {
    const { error: apError } = await sb
      .from("operatives")
      .update({ ap_spent: clamp(opRes.data.ap_spent + input.apCost, 0, 6) })
      .eq("id", opRes.data.id);
    if (apError) throw mapSupabaseError(apError);
  }

  const { error } = await sb.from("action_logs").insert({
    room_id: room.id,
    player_id: input.playerId,
    operative_id: input.operativeId ?? null,
    round: room.round,
    kind: input.kind ?? "action",
    summary: input.summary.trim(),
    payload,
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
  const attacker = before.operatives.find((op) => op.id === input.attackerOperativeId);
  const grenade = spendsGrenade(input) ? usableGrenade(before, input.attackerOperativeId, input.grenade) : null;
  if (spendsGrenade(input) && !grenade) throw new BackendError(NO_GRENADE_MESSAGE, "NO_GRENADE", 409);
  const seed = createSeed();
  const rolled = startCombat(input, seed, combatContext(before, input));

  const sb = getSupabaseClient();
  const { data: created, error } = await sb.from("combat_rolls").insert({
    room_id: before.room.id,
    mode: input.mode,
    attacker_player_id: input.attackerPlayerId,
    defender_player_id: input.defenderPlayerId,
    attacker_operative_id: input.attackerOperativeId,
    defender_operative_id: input.defenderOperativeId,
    weapon_name: input.weaponName,
    weapon_rules: rolled.weaponRules,
    seed,
    hit_threshold: rolled.hitThreshold,
    crit_threshold: rolled.critThreshold,
    save_threshold: rolled.saveThreshold,
    dmg_normal: rolled.dmgNormal,
    dmg_crit: rolled.dmgCrit,
    piercing: parseWeaponRules(rolled.weaponRules).piercing,
    in_cover: rolled.inCover,
    obscured: rolled.obscured,
    ...combatPatchRow(rolled),
  }).select("id").single();
  if (error) throw mapSupabaseError(error);

  if (grenade && attacker) {
    const { playerId, operativeId, ...entry } = grenadeShotEntry(attacker, grenade, created.id);
    const { error: logError } = await sb.from("action_logs").insert({
      ...entry,
      room_id: before.room.id,
      player_id: playerId,
      operative_id: operativeId,
      round: before.room.round,
    });
    if (logError) throw mapSupabaseError(logError);
  }

  await broadcastFx(code, {
    type: "clash",
    roomId: before.room.id,
    actorPlayerId: input.attackerPlayerId,
    targetPlayerId: input.defenderPlayerId,
    targetOperativeId: input.defenderOperativeId,
    label: input.weaponName,
  });

  return fetchSnapshot(code);
}

function combatPatchRow(combat: CombatPatch) {
  return {
    attack_dice: combat.attackDice,
    defense_dice: combat.defenseDice,
    hot_roll: combat.hotRoll,
    melee_pairs: combat.meleePairs ?? null,
    resolved_damage: combat.resolvedDamage,
    has_critical_banner: combat.hasCriticalBanner,
    status: combat.status,
  };
}

function combatContext(
  snapshot: RoomSnapshot,
  combat: Pick<
    CombatRollState,
    "attackerPlayerId" | "defenderPlayerId" | "attackerOperativeId" | "defenderOperativeId"
  >,
): CombatContext {
  const side = (playerId: string, operativeId: string) => {
    const player = snapshot.players.find((p) => p.id === playerId);
    const operative = snapshot.operatives.find((op) => op.id === operativeId);
    if (!player || !operative) {
      throw new BackendError("Falta un agente de esta tirada.", "INVALID_COMBAT", 404);
    }
    return sideContext(player, operative);
  };
  return {
    attacker: side(combat.attackerPlayerId, combat.attackerOperativeId),
    defender: side(combat.defenderPlayerId, combat.defenderOperativeId),
  };
}

function stageError(err: unknown): unknown {
  return err instanceof CombatStageError ? new BackendError(err.message, err.code, 409) : err;
}

function activeCombatOf(snapshot: RoomSnapshot, combatRollId: string, playerId: string) {
  const combat = snapshot.activeCombat;
  if (!combat || combat.id !== combatRollId) {
    throw new BackendError("Tirada de combate no encontrada.", "COMBAT_NOT_FOUND", 404);
  }
  if (playerId !== combat.attackerPlayerId && playerId !== combat.defenderPlayerId) {
    throw new BackendError("Solo deciden quienes participan en el combate.", "FORBIDDEN_COMBAT", 403);
  }
  return combat;
}

/**
 * Guarda el paso siguiente solo si nadie movió antes esos dados: `rev` cambia con cada decisión.
 * En cuerpo a cuerpo cada lado escribe sus dados, y quien cierra el último abre los golpes, salvo que el
 * rival ya haya elegido el primero.
 */
async function saveCombatStep(
  before: RoomSnapshot,
  combat: CombatRollState,
  side: CombatSide,
  next: CombatPatch,
): Promise<boolean> {
  const sb = getSupabaseClient();
  // Sin tirada de defensa todavía (cobertura por elegir), la versión está en los dados de ataque.
  const onAttack = side === "attacker" || (combat.mode === "shoot" && combat.defenseDice.length === 0);
  const column = onAttack ? "attack_dice" : "defense_dice";
  const dice = onAttack ? combat.attackDice : combat.defenseDice;
  const nextDice = onAttack ? next.attackDice : next.defenseDice;
  const { data, error } = await sb
    .from("combat_rolls")
    .update(combat.mode === "fight" ? { [column]: nextDice } : combatPatchRow(next))
    .eq("id", combat.id)
    .eq("status", "rolling")
    .filter(`${column}->0->>rev`, "eq", String(dice[0]?.rev))
    .select();
  if (error) throw mapSupabaseError(error);
  const row = data[0];
  if (!row) return false;

  const settled = settleFight(mapCombatRollRow(row), combatContext(before, combat));
  if (settled) {
    const { error: settleErr } = await sb
      .from("combat_rolls")
      .update(combatPatchRow(settled))
      .eq("id", combat.id)
      .eq("status", "rolling")
      .is("melee_pairs", null);
    if (settleErr) throw mapSupabaseError(settleErr);
  }
  return true;
}

export async function rerollCombatDice(
  roomCode: string,
  combatRollId: string,
  input: RerollCombatDiceInput,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/combat/${encodeURIComponent(combatRollId)}/reroll`,
      { method: "POST", body: JSON.stringify(input) },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const combat = activeCombatOf(before, combatRollId, input.playerId);
  const side: CombatSide = sideOf(combat, input.playerId) ?? "defender";
  const player = before.players.find((p) => p.id === input.playerId);
  if (!player) throw new BackendError("Jugador no encontrado.", "PLAYER_NOT_FOUND", 404);

  let next: CombatPatch;
  try {
    next = rerollDice(combat, side, input.rule, input.dieIds, combatContext(before, combat), input.power);
  } catch (err: unknown) {
    throw stageError(err);
  }

  const sb = getSupabaseClient();
  const cost = stepCost(combat, side, input.rule, input.power);
  const left = player.commandPoints - cost;
  if (cost > 0) {
    const { data, error } = await sb
      .from("players")
      .update({ command_points: left })
      .eq("id", player.id)
      .eq("command_points", player.commandPoints)
      .select("id");
    if (error) throw mapSupabaseError(error);
    if (data.length === 0) {
      throw new BackendError("Tus PM cambiaron mientras decidías. Revísalos y repite.", "CP_CHANGED", 409);
    }
  }

  const saved = await saveCombatStep(before, combat, side, next).catch(async (err: unknown) => {
    if (cost > 0) await refundCommandPoints(player.id, cost);
    throw err;
  });
  if (!saved) {
    if (cost > 0) await refundCommandPoints(player.id, cost);
    return fetchSnapshot(code);
  }

  if (cost > 0) {
    const { error } = await sb.from("undo_stack").insert({
      room_id: before.room.id,
      player_id: player.id,
      label: `PM de ${player.displayName}`,
      table_name: "players",
      record_id: player.id,
      previous_state: {
        victoryPoints: player.victoryPoints,
        vpBreakdown: player.vpBreakdown,
        commandPoints: player.commandPoints,
      },
    });
    if (error) throw mapSupabaseError(error);
  }
  const entry = rerollEntry(combat, side, input, player, before.room.round);
  await sb.from("action_logs").insert({
    room_id: before.room.id,
    player_id: player.id,
    operative_id: entry.operativeId,
    round: before.room.round,
    kind: entry.kind,
    summary: entry.summary,
    payload: entry.payload,
  });
  return fetchSnapshot(code);
}

async function refundCommandPoints(playerId: string, amount: number): Promise<void> {
  const sb = getSupabaseClient();
  const { data, error } = await sb.from("players").select("command_points").eq("id", playerId).single();
  if (error) throw mapSupabaseError(error);
  const { error: refundErr } = await sb
    .from("players")
    .update({ command_points: data.command_points + amount })
    .eq("id", playerId);
  if (refundErr) throw mapSupabaseError(refundErr);
}

export async function keepCombatDice(
  roomCode: string,
  combatRollId: string,
  input: KeepCombatDiceInput,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/combat/${encodeURIComponent(combatRollId)}/keep`,
      { method: "POST", body: JSON.stringify(input) },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const combat = activeCombatOf(before, combatRollId, input.playerId);
  if (input.cover && input.playerId !== combat.defenderPlayerId) {
    throw new BackendError("La cobertura la elige el defensor.", "FORBIDDEN_COMBAT", 403);
  }
  let next: CombatPatch;
  try {
    const context = combatContext(before, combat);
    next = input.cover ? chooseCover(combat, input.cover, context) : keepDice(combat, input.side, context);
  } catch (err: unknown) {
    throw stageError(err);
  }
  await saveCombatStep(before, combat, input.side, next);
  return fetchSnapshot(code);
}

/** Gasta un dado en cuerpo a cuerpo: golpear, bloquear o lo que decida la app. */
export async function chooseMeleeDie(
  roomCode: string,
  combatRollId: string,
  input: ChooseMeleeDieInput,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/combat/${encodeURIComponent(combatRollId)}/melee`,
      { method: "POST", body: JSON.stringify(input) },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const combat = activeCombatOf(before, combatRollId, input.playerId);
  if (combatRev(combat) !== input.rev) return before;
  let next: CombatPatch;
  try {
    next = chooseMelee(combat, sideOf(combat, input.playerId) ?? "defender", input.order, combatContext(before, combat));
  } catch (err: unknown) {
    throw stageError(err);
  }
  const { error } = await getSupabaseClient()
    .from("combat_rolls")
    .update(combatPatchRow(next))
    .eq("id", combat.id)
    .eq("status", "rolling")
    .filter("attack_dice->0->>rev", "eq", String(input.rev));
  if (error) throw mapSupabaseError(error);
  return fetchSnapshot(code);
}

/** Tira en la app un ataque que esperaba dados físicos. */
export async function rollCombatInApp(
  roomCode: string,
  combatRollId: string,
  playerId: string,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/combat/${encodeURIComponent(combatRollId)}/app-roll`,
      { method: "POST", body: JSON.stringify({ playerId }) },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const combat = activeCombatOf(before, combatRollId, playerId);
  let next: CombatPatch;
  try {
    next = rollInApp(combat, combatContext(before, combat));
  } catch (err: unknown) {
    throw stageError(err);
  }
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from("combat_rolls")
    .update(combatPatchRow(next))
    .eq("id", combat.id)
    .eq("status", "defense_ready")
    .not("attack_dice->0->setup->physical", "is", null)
    .select("id");
  if (error) throw mapSupabaseError(error);
  const player = before.players.find((p) => p.id === playerId);
  if (data.length > 0 && player) {
    await sb.from("action_logs").insert({
      room_id: before.room.id,
      player_id: playerId,
      round: before.room.round,
      kind: "combat",
      summary: rollInAppSummary(player.displayName, combat.weaponName),
      payload: { combatId: combat.id },
    });
  }
  return fetchSnapshot(code);
}

/** Descarta la tirada para toda la sala, sin aplicar daño. */
export async function discardCombatRoll(
  roomCode: string,
  combatRollId: string,
  playerId: string,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/combat/${encodeURIComponent(combatRollId)}/discard`,
      { method: "POST", body: JSON.stringify({ playerId }) },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const combat = activeCombatOf(before, combatRollId, playerId);
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from("combat_rolls")
    .update(combatPatchRow(DISCARDED_COMBAT))
    .eq("id", combat.id)
    .neq("status", "resolved")
    .select("id");
  if (error) throw mapSupabaseError(error);
  if (data.length > 0) {
    await sb.from("action_logs").insert({
      room_id: before.room.id,
      player_id: playerId,
      round: before.room.round,
      kind: "combat",
      summary: `${combat.weaponName}: tirada descartada, sin daño.`,
      payload: { combatId: combat.id, combatDiscarded: true },
    });
  }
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

  if (combat.status === "rolling") {
    throw new BackendError("Todavía faltan dados por decidir.", "COMBAT_ROLLING", 409);
  }

  if (combat.status === "resolved") return before;

  const actorId = input.playerId ?? combat.attackerPlayerId;
  const sb = getSupabaseClient();
  let final: CombatPatch = combat;
  if (combatSetup(combat).physical) {
    final = settlePhysical(combat, input.typed ?? { dealt: 0, taken: 0 }, combatContext(before, combat));
    const { data, error: typedErr } = await sb
      .from("combat_rolls")
      .update({ hot_roll: final.hotRoll })
      .eq("id", combat.id)
      .neq("status", "resolved")
      .select("id");
    if (typedErr) throw mapSupabaseError(typedErr);
    if (data.length === 0) return fetchSnapshot(code);
  }
  const finalDamage = final.resolvedDamage;

  const { error } = await sb.rpc("resolve_combat_roll_tx", {
    p_combat_id: combat.id,
    p_actor_player_id: actorId,
    p_defense_dice: combat.defenseDice,
    p_melee_pairs: final.meleePairs ?? null,
    p_resolved_damage: finalDamage,
    p_has_critical_banner: combat.hasCriticalBanner,
    p_status: "resolved",
  });
  if (error) throw mapSupabaseError(error);

  const tokens = combatTokenEntries({ ...combat, ...final }, before);
  if (tokens.length > 0) {
    const { error: tokenError } = await sb.from("action_logs").insert(
      tokens.map(({ playerId, operativeId, ...entry }) => ({
        ...entry,
        room_id: before.room.id,
        player_id: playerId,
        operative_id: operativeId,
        round: before.room.round,
      })),
    );
    if (tokenError) throw mapSupabaseError(tokenError);
  }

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

async function scoreCaptureRound({ room, players }: RoomSnapshot, actorPlayerId: string): Promise<void> {
  const sb = getSupabaseClient();
  const { data, error } = await sb
    .from("action_logs")
    .select("*")
    .eq("room_id", room.id)
    .eq("kind", "system")
    .or(GAME_MODE_LOGS)
    .order("created_at", { ascending: false })
    .limit(120);
  if (error) throw mapSupabaseError(error);
  const closed = closeCaptureRound(data.map(mapActionLogRow), room, players);
  if (!closed) return;
  for (const player of players) {
    const vp = closed.awards[player.id];
    if (!vp) continue;
    const { error: vpError } = await sb
      .from("players")
      .update({ victory_points: clamp(player.victoryPoints + vp, 0, 99) })
      .eq("id", player.id);
    if (vpError) throw mapSupabaseError(vpError);
  }
  const { error: logError } = await sb.from("action_logs").insert({
    room_id: room.id,
    player_id: actorPlayerId,
    operative_id: null,
    round: room.round,
    kind: "system",
    summary: closed.summary,
    payload: closed.payload,
  });
  if (logError) throw mapSupabaseError(logError);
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
  await scoreCaptureRound(before, actorPlayerId);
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

/** Da los PM de la ronda una vez, cuando ya se sabe quién tiene la iniciativa. */
export async function grantRoundCp(
  roomCode: string,
  actorPlayerId: string,
  starterId: string,
): Promise<RoomSnapshot> {
  const code = normalizeCode(roomCode);
  if (!isSupabaseConfigured()) {
    const res = await localFetch<{ snapshot: RoomSnapshot }>(
      `/api/rooms/${encodeURIComponent(code)}/round-cp`,
      { method: "POST", body: JSON.stringify({ actorPlayerId, starterId }) },
    );
    return res.snapshot;
  }

  const before = await fetchSnapshot(code);
  const { error } = await getSupabaseClient().rpc("grant_round_cp", {
    p_room_id: before.room.id,
    p_starter_player_id: starterId,
  });
  // Sin la migración no existe la función, y esa base ya dio los PM al avanzar de ronda.
  if (error && error.code !== "PGRST202") throw mapSupabaseError(error);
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

/** Partidas terminadas hace menos de `HISTORY_HOURS`. Las anteriores siguen en la base, solo no se muestran. */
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
    .gte("finished_at", new Date(Date.now() - HISTORY_HOURS * 3_600_000).toISOString())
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

export interface AccountState { email: string | null; isAnonymous: boolean; userId: string | null; }

export async function getAccountState(): Promise<AccountState> {
  if (!isSupabaseConfigured()) return { email: null, isAnonymous: true, userId: null };
  const { data } = await getSupabaseClient().auth.getSession();
  const user = data.session?.user;
  return { email: user?.email ?? null, isAnonymous: !user?.email, userId: user?.id ?? null };
}

export async function signUpWithEmail(email: string, password: string): Promise<AccountState> {
  const sb = getSupabaseClient();
  const { data: sessionRes } = await sb.auth.getSession();
  // Si ya juega como anónimo, se vincula la cuenta para no perder sus salas.
  if (sessionRes.session?.user && !sessionRes.session.user.email) {
    const { error } = await sb.auth.updateUser({ email, password });
    if (error) throw new BackendError(error.message, "AUTH_ERROR", 401);
  } else {
    const { error } = await sb.auth.signUp({ email, password });
    if (error) throw new BackendError(error.message, "AUTH_ERROR", 401);
  }
  return getAccountState();
}

export async function signInWithEmail(email: string, password: string): Promise<AccountState> {
  const { error } = await getSupabaseClient().auth.signInWithPassword({ email, password });
  if (error) throw new BackendError(error.message, "AUTH_ERROR", 401);
  return getAccountState();
}

export async function signOutAccount(): Promise<void> {
  await getSupabaseClient().auth.signOut();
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
  rerollCombatDice,
  keepCombatDice,
  chooseMeleeDie,
  rollCombatInApp,
  discardCombatRoll,
  resolveCombatRoll,
  advanceRound,
  grantRoundCp,
  undoLastChange,
  rematchRoom,
  broadcastFx,
  fetchMatchHistory,
  fetchRulesStatus,
  reviewRulesChange,
  revertRulesVersion,
  subscribeRoom,
  getAccountState,
  signUpWithEmail,
  signInWithEmail,
  signOutAccount,
} as const;
