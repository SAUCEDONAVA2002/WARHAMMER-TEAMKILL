import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import type { PGlite } from "@electric-sql/pglite";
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
} from "../src/types/game";
import type {
  ChooseMeleeDieInput,
  CreateCombatRollInput,
  KeepCombatDiceInput,
  RerollCombatDiceInput,
  ResolveCombatRollInput,
} from "../src/lib/backend";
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
} from "../src/lib/combatStages";
import { becomesWounded, createSeed, parseWeaponRules } from "../src/lib/kt24Rules";
import { armamentFromLogs, currentTemplates } from "../src/lib/armament";
import { combatTokenEntries } from "../src/lib/combatTokens";
import { withTokens } from "../src/lib/tokens";
import { deploymentFromLogs } from "../src/lib/deployment";
import { closeCaptureRound, deriveGameMode, deriveObjectives, LAST_ROUND } from "../src/lib/gameModes";
import { actionUses } from "../src/lib/operativeActions";
import { grenadeShotEntry, grenadeUses, NO_GRENADE_MESSAGE, spendsGrenade, usableGrenade } from "../src/lib/grenades";
import { hideLoadouts, loadoutsFromLogs } from "../src/lib/loadout";
import { effectUses } from "../src/lib/effectUses";
import { skillsInRound } from "../src/lib/skillAtArms";
import { isMapRecord } from "../src/lib/mapGenerator";

interface BunWsData {
  roomCode: string;
}

interface BunWsClient {
  data: BunWsData;
  send(data: string | Uint8Array): number;
  close(code?: number, reason?: string): void;
}

interface BunServeUpgradeServer {
  upgrade(req: Request, options?: { data?: BunWsData }): boolean;
}

interface BunServeConfig {
  port: number;
  hostname: string;
  fetch(
    req: Request,
    server: BunServeUpgradeServer,
  ): Response | Promise<Response | undefined> | undefined;
  websocket: {
    open(ws: BunWsClient): void | Promise<void>;
    message(ws: BunWsClient, message: string | Uint8Array): void | Promise<void>;
    close(ws: BunWsClient): void | Promise<void>;
  };
}

interface BunServerInstance {
  port: number;
  stop(closeActiveConnections?: boolean): void;
}

interface BunRuntimeLike {
  serve(config: BunServeConfig): BunServerInstance;
}

interface OperativeSeedInput {
  templateId: string;
  customName: string;
  role: string;
  maxWounds: number;
  baseApl: number;
  portraitUrl: string;
  sortOrder?: number;
}

interface RulesReviewRow {
  id: string;
  target_version: string;
  base_version: string;
  source_url: string;
  change_kind: "numeric" | "structural" | "new_rule" | "faction_list";
  title: string;
  diff_summary: string;
  diff_payload: Record<string, unknown>;
  status: "pending" | "approved" | "rejected" | "reverted";
  created_at: Date | string;
  reviewed_at: Date | string | null;
}

interface RoomDbRow {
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
  created_at: Date | string;
  updated_at: Date | string;
}

interface PlayerDbRow {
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
  connected_at: Date | string;
  ready: boolean;
}

interface OperativeDbRow {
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
  updated_at: Date | string;
}

interface ActionLogDbRow {
  id: string;
  room_id: string;
  player_id: string | null;
  operative_id: string | null;
  round: number;
  kind: ActionLogEntry["kind"];
  summary: string;
  payload: Record<string, unknown>;
  created_at: Date | string;
}

interface CombatRollDbRow {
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
  created_at: Date | string;
}

interface UndoDbRow {
  id: string;
  room_id: string;
  player_id: string;
  label: string;
  table_name: "operatives" | "players";
  record_id: string;
  previous_state: Record<string, unknown>;
  created_at: Date | string;
}

interface MatchHistoryDbRow {
  id: string;
  room_code: string;
  mode: RoomMode;
  team_format: TeamFormat;
  rounds_played: number;
  winner_name: string;
  winner_faction_id: string;
  players_summary: MatchHistoryRecord["playersSummary"];
  finished_at: Date | string;
}

interface RulesVersionDbRow {
  id: string;
  version: string;
  source: string;
  content_hash: string;
  snapshot_payload: Record<string, unknown>;
  previous_version: string | null;
  previous_payload: Record<string, unknown> | null;
  notes: string;
  is_active: boolean;
  updated_at: Date | string;
}

const PORT = Number(process.env.PORT ?? 8787);
const DATA_DIR = path.resolve(process.cwd(), ".pglite-data");
const MIGRATIONS_DIR = path.resolve(process.cwd(), "supabase/migrations");

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
};

const roomSockets = new Map<string, Set<BunWsClient>>();

class HttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function getBunRuntime(): BunRuntimeLike {
  const bunCandidate = Reflect.get(globalThis, "Bun") as
    | BunRuntimeLike
    | undefined;
  if (!bunCandidate || typeof bunCandidate.serve !== "function") {
    throw new Error("local-server requiere ejecutarse con Bun (bun run local-server/index.ts).");
  }
  return bunCandidate;
}

function toIso(value: Date | string | null | undefined): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value.length > 0) return value;
  return new Date().toISOString();
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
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

function secureRandomD6(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return ((buf[0] ?? 0) % 6) + 1;
}

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

async function readJsonBody<T>(req: Request): Promise<T> {
  const text = await req.text();
  if (!text.trim()) return {} as T;
  return JSON.parse(text) as T;
}

function mapRoom(row: RoomDbRow): RoomRecord {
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
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function mapPlayer(row: PlayerDbRow): PlayerRecord {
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
    connectedAt: toIso(row.connected_at),
    ready: row.ready,
  };
}

function mapOperative(row: OperativeDbRow): OperativeState {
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
    updatedAt: toIso(row.updated_at),
  };
}

function mapLog(row: ActionLogDbRow): ActionLogEntry {
  return {
    id: row.id,
    roomId: row.room_id,
    playerId: row.player_id,
    operativeId: row.operative_id,
    round: row.round,
    kind: row.kind,
    summary: row.summary,
    payload: row.payload ?? {},
    createdAt: toIso(row.created_at),
  };
}

function mapCombat(row: CombatRollDbRow): CombatRollState {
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
    createdAt: toIso(row.created_at),
  };
  if (row.melee_pairs) {
    mapped.meleePairs = row.melee_pairs;
  }
  return mapped;
}

function mapUndo(row: UndoDbRow): UndoEntry {
  return {
    id: row.id,
    roomId: row.room_id,
    playerId: row.player_id,
    label: row.label,
    tableName: row.table_name,
    recordId: row.record_id,
    previousState: row.previous_state ?? {},
    createdAt: toIso(row.created_at),
  };
}

function mapMatchHistory(row: MatchHistoryDbRow): MatchHistoryRecord {
  return {
    id: row.id,
    roomCode: row.room_code,
    mode: row.mode,
    teamFormat: row.team_format,
    roundsPlayed: row.rounds_played,
    winnerName: row.winner_name,
    winnerFactionId: row.winner_faction_id,
    playersSummary: row.players_summary ?? [],
    finishedAt: toIso(row.finished_at),
  };
}

async function loadPGliteConstructor(): Promise<
  new (dataDir?: string) => PGlite
> {
  try {
    const mod = await import("@electric-sql/pglite");
    return mod.PGlite;
  } catch {
    const fallbackHref = new URL(
      "../node_modules/@electric-sql/pglite/dist/index.js",
      import.meta.url,
    ).href;
    const mod = (await import(fallbackHref)) as {
      PGlite: new (dataDir?: string) => PGlite;
    };
    return mod.PGlite;
  }
}

async function initDatabase(): Promise<PGlite> {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
  const PGliteCtor = await loadPGliteConstructor();
  const db = new PGliteCtor(DATA_DIR);
  await db.waitReady;

  await db.exec(`
    CREATE TABLE IF NOT EXISTS public._local_migrations (
      name text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.exec(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        CREATE ROLE anon NOLOGIN;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        CREATE ROLE authenticated NOLOGIN;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
        CREATE ROLE service_role NOLOGIN;
      END IF;
    END $$;

    CREATE SCHEMA IF NOT EXISTS auth;
    CREATE OR REPLACE FUNCTION auth.uid()
    RETURNS uuid
    LANGUAGE sql
    STABLE
    AS $$
      SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid;
    $$;
    CREATE OR REPLACE FUNCTION auth.role()
    RETURNS text
    LANGUAGE sql
    STABLE
    AS $$
      SELECT 'authenticated'::text;
    $$;
  `);

  for (const name of readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort()) {
    const applied = await db.query(`SELECT 1 FROM public._local_migrations WHERE name = $1`, [name]);
    if (applied.rows.length > 0) continue;
    await db.exec(readFileSync(path.join(MIGRATIONS_DIR, name), "utf-8"));
    await db.query(
      `INSERT INTO public._local_migrations (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`,
      [name],
    );
  }

  return db;
}

async function execRpcAsUser<T>(
  db: PGlite,
  userId: string,
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  return db.transaction(async (tx) => {
    await tx.query(`SELECT set_config('app.current_user_id', $1, true)`, [
      userId,
    ]);
    const res = await tx.query<T>(sql, params);
    return res.rows;
  });
}

async function getRulesVersionRecord(db: PGlite): Promise<RulesVersionRecord> {
  const activeRes = await db.query<RulesVersionDbRow>(
    `SELECT * FROM public.rules_versions WHERE is_active = true ORDER BY updated_at DESC LIMIT 1`,
  );
  const pendingRes = await db.query<{ count: string }>(
    `SELECT COUNT(*)::text AS count FROM public.rules_review_queue WHERE status = 'pending'`,
  );
  const active = activeRes.rows[0];
  const pendingCount = Number.parseInt(pendingRes.rows[0]?.count ?? "0", 10) || 0;

  if (!active) {
    return {
      version: "KT24-2026.12",
      source: "Warhammer Community",
      updatedAt: new Date().toISOString(),
      notes: "Semilla inicial oficial KT24-2026.12.",
      pendingReviewCount: pendingCount,
    };
  }

  return {
    version: active.version,
    source: active.source,
    updatedAt: toIso(active.updated_at),
    notes: active.notes,
    pendingReviewCount: pendingCount,
  };
}

async function gameModeLogs(db: PGlite, roomId: string): Promise<ActionLogEntry[]> {
  const res = await db.query<ActionLogDbRow>(
    `SELECT * FROM public.action_logs
     WHERE room_id = $1 AND kind = 'system'
       AND (payload->'skipVs' IS NOT NULL OR payload->'gameMode' IS NOT NULL
         OR payload->'objectiveCapture' IS NOT NULL OR payload->'captureScoredRound' IS NOT NULL)
     ORDER BY created_at DESC LIMIT 120`,
    [roomId],
  );
  return res.rows.map(mapLog);
}

async function scoreCaptureRound(db: PGlite, { room, players }: RoomSnapshot, actorPlayerId: string): Promise<void> {
  const closed = closeCaptureRound(await gameModeLogs(db, room.id), room, players);
  if (!closed) return;
  for (const [playerId, vp] of Object.entries(closed.awards)) {
    await db.query(`UPDATE public.players SET victory_points = LEAST(99, victory_points + $1) WHERE id = $2`, [vp, playerId]);
  }
  await db.query(
    `INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
     VALUES ($1, $2, $3, 'system', $4, $5::jsonb)`,
    [room.id, actorPlayerId, room.round, closed.summary, JSON.stringify(closed.payload)],
  );
}

async function loadRoomSnapshot(db: PGlite, rawCode: string): Promise<RoomSnapshot> {
  const code = normalizeCode(rawCode);
  const roomRes = await db.query<RoomDbRow>(
    `SELECT * FROM public.rooms WHERE code = $1 LIMIT 1`,
    [code],
  );
  const roomRow = roomRes.rows[0];
  if (!roomRow) {
    throw new HttpError(404, "ROOM_NOT_FOUND", `Sala ${code} no encontrada.`);
  }

  const [playersRes, opsRes, logsRes, combatRes, undoRes, rulesVersion, mapRes, diceRes, skillsRes, usesRes, deploymentRes, grenadesRes, armamentRes, tokensRes, modeLogs] =
    await Promise.all([
      db.query<PlayerDbRow>(
        `SELECT * FROM public.players WHERE room_id = $1 ORDER BY is_spectator ASC, team_slot ASC, connected_at ASC`,
        [roomRow.id],
      ),
      db.query<OperativeDbRow>(
        `SELECT * FROM public.operatives WHERE room_id = $1 ORDER BY sort_order ASC, id ASC`,
        [roomRow.id],
      ),
      db.query<ActionLogDbRow>(
        `SELECT * FROM public.action_logs WHERE room_id = $1 ORDER BY created_at DESC LIMIT 80`,
        [roomRow.id],
      ),
      db.query<CombatRollDbRow>(
        `SELECT * FROM public.combat_rolls WHERE room_id = $1 ORDER BY created_at DESC LIMIT 1`,
        [roomRow.id],
      ),
      db.query<UndoDbRow>(
        `SELECT * FROM public.undo_stack WHERE room_id = $1 ORDER BY created_at DESC LIMIT 1`,
        [roomRow.id],
      ),
      getRulesVersionRecord(db),
      db.query<{ map: unknown }>(
        `SELECT payload->'map' AS map FROM public.action_logs
         WHERE room_id = $1 AND kind = 'system' AND payload->'map' IS NOT NULL
         ORDER BY created_at DESC LIMIT 1`,
        [roomRow.id],
      ),
      db.query<{ physical: unknown }>(
        `SELECT payload->'physicalDice' AS physical FROM public.action_logs
         WHERE room_id = $1 AND kind = 'system' AND payload->'physicalDice' IS NOT NULL
         ORDER BY created_at DESC LIMIT 1`,
        [roomRow.id],
      ),
      db.query<ActionLogDbRow>(
        `SELECT * FROM public.action_logs
         WHERE room_id = $1
           AND (payload->'skillAtArms' IS NOT NULL OR payload->'skipVs' IS NOT NULL
             OR payload->'ploy' IS NOT NULL OR payload->'effect' IS NOT NULL
             OR payload->'combatDiscarded' IS NOT NULL)
         ORDER BY created_at DESC LIMIT 300`,
        [roomRow.id],
      ),
      db.query<ActionLogDbRow>(
        `SELECT * FROM public.action_logs
         WHERE room_id = $1
           AND (payload->'skipVs' IS NOT NULL OR payload->'opActionUndo' IS NOT NULL
             OR payload->'opActionBattle' IS NOT NULL OR (round = $2 AND payload->'opAction' IS NOT NULL))
         ORDER BY created_at DESC LIMIT 400`,
        [roomRow.id, roomRow.round],
      ),
      db.query<ActionLogDbRow>(
        `SELECT * FROM public.action_logs
         WHERE room_id = $1
           AND (payload->'skipVs' IS NOT NULL OR payload->'dropZones' IS NOT NULL
             OR payload->'deployGroup' IS NOT NULL OR payload->'deployDone' IS NOT NULL
             OR payload->'loadout' IS NOT NULL OR payload->'loadoutDone' IS NOT NULL)
         ORDER BY created_at DESC LIMIT 60`,
        [roomRow.id],
      ),
      db.query<ActionLogDbRow>(
        `SELECT * FROM public.action_logs
         WHERE room_id = $1
           AND (payload->'skipVs' IS NOT NULL OR payload->'opActionUndo' IS NOT NULL
             OR payload->'grenade' IS NOT NULL OR payload->'combatDiscarded' IS NOT NULL)
         ORDER BY created_at DESC LIMIT 200`,
        [roomRow.id],
      ),
      db.query<ActionLogDbRow>(
        `SELECT * FROM public.action_logs
         WHERE room_id = $1 AND payload->'weaponPicks' IS NOT NULL
         ORDER BY created_at DESC LIMIT 100`,
        [roomRow.id],
      ),
      db.query<ActionLogDbRow>(
        `SELECT * FROM public.action_logs
         WHERE room_id = $1 AND (payload->'skipVs' IS NOT NULL OR payload->'token' IS NOT NULL)
         ORDER BY created_at DESC LIMIT 500`,
        [roomRow.id],
      ),
      gameModeLogs(db, roomRow.id),
    ]);
  const map = mapRes.rows[0]?.map;
  const players = playersRes.rows.map(mapPlayer);
  const setupLogs = deploymentRes.rows.map(mapLog);
  const loadouts = loadoutsFromLogs(setupLogs, players);
  const room = mapRoom(roomRow);
  const armament = armamentFromLogs(armamentRes.rows.map(mapLog));

  return {
    room,
    players,
    operatives: withTokens(tokensRes.rows.map(mapLog), {
      players,
      operatives: currentTemplates(opsRes.rows.map(mapOperative), armament),
      room,
    }),
    logs: hideLoadouts(logsRes.rows.map(mapLog), loadouts),
    activeCombat: combatRes.rows[0] ? mapCombat(combatRes.rows[0]) : null,
    lastUndo: undoRes.rows[0] ? mapUndo(undoRes.rows[0]) : null,
    rulesVersion,
    map: isMapRecord(map) ? map : null,
    physicalDice: diceRes.rows[0]?.physical === true,
    gameMode: deriveGameMode(modeLogs),
    objectives: deriveObjectives(modeLogs),
    skillsAtArms: skillsInRound(skillsRes.rows.map(mapLog), roomRow.round),
    effectUses: effectUses(skillsRes.rows.map(mapLog)),
    actionUses: actionUses(usesRes.rows.map(mapLog)),
    grenadeUses: grenadeUses(grenadesRes.rows.map(mapLog)),
    deployment: deploymentFromLogs(setupLogs),
    loadouts,
    armament,
  };
}

function broadcastToRoom(
  roomCode: string,
  payload:
    | { type: "snapshot"; snapshot: RoomSnapshot }
    | { type: "fx"; event: BroadcastFxEvent },
): void {
  const code = normalizeCode(roomCode);
  const clients = roomSockets.get(code);
  if (!clients || clients.size === 0) return;
  const serialized = JSON.stringify(payload);
  for (const ws of clients) {
    try {
      ws.send(serialized);
    } catch {
      clients.delete(ws);
    }
  }
}

async function assertActivePlayer(
  db: PGlite,
  roomId: string,
  playerId?: string | null,
): Promise<PlayerDbRow> {
  if (!playerId) {
    throw new HttpError(403, "FORBIDDEN_SPECTATOR", "Jugador activo requerido.");
  }
  const res = await db.query<PlayerDbRow>(
    `SELECT * FROM public.players WHERE id = $1 AND room_id = $2 LIMIT 1`,
    [playerId, roomId],
  );
  const player = res.rows[0];
  if (!player) {
    throw new HttpError(404, "PLAYER_NOT_FOUND", "Jugador no encontrado en la sala.");
  }
  if (player.is_spectator) {
    throw new HttpError(
      403,
      "FORBIDDEN_SPECTATOR",
      "Los espectadores tienen acceso de solo lectura.",
    );
  }
  return player;
}

async function insertOperativesForPlayer(
  db: PGlite,
  roomId: string,
  playerId: string,
  operatives: OperativeSeedInput[],
): Promise<void> {
  for (let i = 0; i < operatives.length; i += 1) {
    const item = operatives[i];
    if (!item) continue;
    await db.query(
      `INSERT INTO public.operatives (
        room_id, player_id, template_id, custom_name, role,
        max_wounds, base_apl, portrait_url, sort_order
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        roomId,
        playerId,
        item.templateId,
        item.customName.trim() || `Agente ${i + 1}`,
        item.role || "Operativo",
        Math.max(1, item.maxWounds),
        clamp(item.baseApl, 1, 6),
        item.portraitUrl || "",
        item.sortOrder ?? i,
      ],
    );
  }
}

type CombatPlayers = Pick<
  CombatRollState,
  "attackerPlayerId" | "defenderPlayerId" | "attackerOperativeId" | "defenderOperativeId"
>;

type Queryable = Pick<PGlite, "query">;

async function loadCombatContext(db: Queryable, roomId: string, combat: CombatPlayers): Promise<CombatContext> {
  const side = async (playerId: string, operativeId: string) => {
    const res = await db.query<PlayerDbRow & { max_wounds: number; damage: number }>(
      `SELECT p.*, o.max_wounds, o.damage
       FROM public.players p JOIN public.operatives o ON o.player_id = p.id
       WHERE p.id = $1 AND o.id = $2 AND p.room_id = $3`,
      [playerId, operativeId, roomId],
    );
    const row = res.rows[0];
    if (!row) throw new HttpError(404, "INVALID_COMBAT", "Falta un agente de esta tirada.");
    return sideContext(
      { commandPoints: row.command_points, factionId: row.faction_id },
      { maxWounds: row.max_wounds, damage: row.damage },
    );
  };
  return {
    attacker: await side(combat.attackerPlayerId, combat.attackerOperativeId),
    defender: await side(combat.defenderPlayerId, combat.defenderOperativeId),
  };
}

async function saveCombat(db: Queryable, combatId: string, combat: CombatPatch): Promise<void> {
  await db.query(
    `UPDATE public.combat_rolls
     SET attack_dice = $1::jsonb, defense_dice = $2::jsonb, hot_roll = $3::jsonb, melee_pairs = $4::jsonb,
         resolved_damage = $5, has_critical_banner = $6, status = $7
     WHERE id = $8`,
    [
      JSON.stringify(combat.attackDice),
      JSON.stringify(combat.defenseDice),
      combat.hotRoll ? JSON.stringify(combat.hotRoll) : null,
      combat.meleePairs ? JSON.stringify(combat.meleePairs) : null,
      combat.resolvedDamage,
      combat.hasCriticalBanner,
      combat.status,
      combatId,
    ],
  );
}

/** Bloquea la tirada mientras se decide: dos teléfonos, o dos toques, no la mueven a la vez. */
async function lockCombat(
  db: Queryable,
  roomId: string,
  combatId: string,
  playerId: string,
): Promise<CombatRollState> {
  const res = await db.query<CombatRollDbRow>(
    `SELECT * FROM public.combat_rolls WHERE id = $1 AND room_id = $2 FOR UPDATE`,
    [combatId, roomId],
  );
  const row = res.rows[0];
  if (!row) throw new HttpError(404, "COMBAT_NOT_FOUND", "Tirada de combate no encontrada.");
  if (playerId !== row.attacker_player_id && playerId !== row.defender_player_id) {
    throw new HttpError(403, "FORBIDDEN_COMBAT", "Solo deciden quienes participan en el combate.");
  }
  return mapCombat(row);
}

async function handleApiRequest(
  db: PGlite,
  req: Request,
  url: URL,
): Promise<Response> {
  const method = req.method.toUpperCase();
  const pathname = url.pathname;

  if (method === "GET" && pathname === "/api/health") {
    return jsonRes({ ok: true, engine: "pglite", port: PORT });
  }

  if (method === "GET" && pathname === "/api/match-history") {
    const roomCode = url.searchParams.get("roomCode");
    const res = roomCode
      ? await db.query<MatchHistoryDbRow>(
          `SELECT * FROM public.match_history WHERE room_code = $1 ORDER BY finished_at DESC LIMIT 50`,
          [normalizeCode(roomCode)],
        )
      : await db.query<MatchHistoryDbRow>(
          `SELECT * FROM public.match_history ORDER BY finished_at DESC LIMIT 50`,
        );
    return jsonRes({ items: res.rows.map(mapMatchHistory) });
  }

  if (method === "GET" && pathname === "/api/rules") {
    const activeVersion = await getRulesVersionRecord(db);
    const activeRowRes = await db.query<RulesVersionDbRow>(
      `SELECT * FROM public.rules_versions WHERE is_active = true ORDER BY updated_at DESC LIMIT 1`,
    );
    const queueRes = await db.query<RulesReviewRow>(
      `SELECT * FROM public.rules_review_queue ORDER BY created_at DESC LIMIT 50`,
    );
    const activeRow = activeRowRes.rows[0];
    return jsonRes({
      activeVersion,
      canRevert: Boolean(activeRow?.previous_version),
      previousVersion: activeRow?.previous_version ?? null,
      reviewQueue: queueRes.rows.map((r) => ({
        id: r.id,
        targetVersion: r.target_version,
        baseVersion: r.base_version,
        sourceUrl: r.source_url,
        changeKind: r.change_kind,
        title: r.title,
        diffSummary: r.diff_summary,
        diffPayload: r.diff_payload,
        status: r.status,
        createdAt: toIso(r.created_at),
        reviewedAt: r.reviewed_at ? toIso(r.reviewed_at) : null,
      })),
    });
  }

  const reviewMatch = pathname.match(/^\/api\/rules\/review\/([^/]+)$/);
  if (method === "POST" && reviewMatch?.[1]) {
    const body = await readJsonBody<{ decision?: "approved" | "rejected" }>(req);
    const decision = body.decision;
    if (decision !== "approved" && decision !== "rejected") {
      throw new HttpError(400, "INVALID_DECISION", "Decisión inválida.");
    }
    await execRpcAsUser(
      db,
      "00000000-0000-4000-8000-000000000001",
      `SELECT public.review_rules_queue_item($1, $2)`,
      [reviewMatch[1], decision],
    );
    return handleApiRequest(db, new Request(new URL("/api/rules", url), { method: "GET" }), new URL("/api/rules", url));
  }

  if (method === "POST" && pathname === "/api/rules/revert") {
    await execRpcAsUser(
      db,
      "00000000-0000-4000-8000-000000000001",
      `SELECT public.revert_rules_version()`,
    );
    return handleApiRequest(db, new Request(new URL("/api/rules", url), { method: "GET" }), new URL("/api/rules", url));
  }

  if (method === "POST" && pathname === "/api/rooms") {
    const body = await readJsonBody<{
      userId?: string;
      code?: string;
      mode?: RoomMode;
      teamFormat?: TeamFormat;
      vpMode?: "simple" | "detailed";
      turnTimerSeconds?: number;
      displayName?: string;
      avatarUrl?: string;
      factionId?: string;
      colorHex?: string;
      operatives?: OperativeSeedInput[];
    }>(req);

    const userId = body.userId?.trim() || crypto.randomUUID();
    const displayName = body.displayName?.trim() || "Comandante";
    const code = body.code ? normalizeCode(body.code) : generateRoomCode();
    const rules = await getRulesVersionRecord(db);

    const roomRes = await db.query<RoomDbRow>(
      `INSERT INTO public.rooms (
        code, host_user_id, mode, team_format, status, phase, round,
        turn_timer_seconds, vp_mode, rules_version
      ) VALUES ($1, $2, $3, $4, 'lobby', 'strategy', 1, $5, $6, $7)
      RETURNING *`,
      [
        code,
        userId,
        body.mode === "complete" ? "complete" : "simplified",
        body.teamFormat === "ffa" || body.teamFormat === "2v2"
          ? body.teamFormat
          : "duel",
        Math.max(0, body.turnTimerSeconds ?? 0),
        body.vpMode === "detailed" ? "detailed" : "simple",
        rules.version,
      ],
    );
    const room = roomRes.rows[0];
    if (!room) throw new HttpError(500, "CREATE_FAILED", "No se pudo crear la sala.");

    const playerRes = await db.query<PlayerDbRow>(
      `INSERT INTO public.players (
        room_id, user_id, display_name, avatar_url, faction_id, color_hex,
        team_slot, is_spectator, is_host, ready
      ) VALUES ($1, $2, $3, $4, $5, $6, 1, false, true, false)
      RETURNING *`,
      [
        room.id,
        userId,
        displayName,
        body.avatarUrl ?? "",
        body.factionId || "deathwatch",
        body.colorHex || "#c93a08",
      ],
    );
    const player = playerRes.rows[0];
    if (!player) throw new HttpError(500, "PLAYER_FAILED", "No se pudo registrar al anfitrión.");

    await insertOperativesForPlayer(db, room.id, player.id, body.operatives ?? []);

    await db.query(
      `INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
       VALUES ($1, $2, 1, 'system', $3, $4::jsonb)`,
      [
        room.id,
        player.id,
        `${displayName} creó la sala ${code}.`,
        JSON.stringify({ code }),
      ],
    );

    const snapshot = await loadRoomSnapshot(db, code);
    return jsonRes({ snapshot, playerId: player.id }, 201);
  }

  const roomMatch = pathname.match(/^\/api\/rooms\/([^/]+)(?:\/(.*))?$/);
  if (!roomMatch?.[1]) {
    throw new HttpError(404, "NOT_FOUND", "Ruta API no encontrada.");
  }

  const code = normalizeCode(decodeURIComponent(roomMatch[1]));
  const subPath = roomMatch[2] ?? "";

  if (method === "GET" && subPath === "") {
    const snapshot = await loadRoomSnapshot(db, code);
    return jsonRes({ snapshot });
  }

  if (method === "POST" && subPath === "join") {
    const body = await readJsonBody<{
      userId?: string;
      displayName?: string;
      avatarUrl?: string;
      factionId?: string;
      colorHex?: string;
      asSpectator?: boolean;
      operatives?: OperativeSeedInput[];
    }>(req);

    const userId = body.userId?.trim() || crypto.randomUUID();
    const displayName = body.displayName?.trim() || "Jugador";
    const asSpectator = Boolean(body.asSpectator);

    const roomRes = await db.query<RoomDbRow>(
      `SELECT * FROM public.rooms WHERE code = $1 LIMIT 1`,
      [code],
    );
    const room = roomRes.rows[0];
    if (!room) {
      throw new HttpError(404, "ROOM_NOT_FOUND", `Sala ${code} no encontrada.`);
    }

    const existingRes = await db.query<PlayerDbRow>(
      `SELECT * FROM public.players WHERE room_id = $1 AND user_id = $2 LIMIT 1`,
      [room.id, userId],
    );
    if (existingRes.rows[0]) {
      const snapshot = await loadRoomSnapshot(db, code);
      return jsonRes({ snapshot, playerId: existingRes.rows[0].id });
    }

    const activeCountRes = await db.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM public.players WHERE room_id = $1 AND is_spectator = false`,
      [room.id],
    );
    const activeCount = Number.parseInt(activeCountRes.rows[0]?.count ?? "0", 10) || 0;

    if (!asSpectator && activeCount >= 4) {
      throw new HttpError(
        409,
        "SALA_LLENA",
        "La sala ya tiene 4 jugadores activos. Puedes unirte como espectador.",
      );
    }

    let playerRow: PlayerDbRow | undefined;
    try {
      const inserted = await db.query<PlayerDbRow>(
        `INSERT INTO public.players (
          room_id, user_id, display_name, avatar_url, faction_id, color_hex,
          team_slot, is_spectator, is_host, ready
        ) VALUES ($1, $2, $3, $4, $5, $6, 0, $7, false, false)
        RETURNING *`,
        [
          room.id,
          userId,
          displayName,
          body.avatarUrl ?? "",
          body.factionId || "deathwatch",
          body.colorHex || "#ffb340",
          asSpectator,
        ],
      );
      playerRow = inserted.rows[0];
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("SALA_LLENA")) {
        throw new HttpError(
          409,
          "SALA_LLENA",
          "La sala ya tiene 4 jugadores activos. Puedes unirte como espectador.",
        );
      }
      throw err;
    }

    if (!playerRow) {
      throw new HttpError(500, "JOIN_FAILED", "No se pudo unir a la sala.");
    }

    if (!asSpectator && body.operatives && body.operatives.length > 0) {
      await insertOperativesForPlayer(db, room.id, playerRow.id, body.operatives);
    }

    await db.query(
      `INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
       VALUES ($1, $2, $3, 'system', $4, $5::jsonb)`,
      [
        room.id,
        playerRow.id,
        room.round,
        asSpectator
          ? `${displayName} entró como espectador.`
          : `${displayName} se unió a la sala.`,
        JSON.stringify({ isSpectator: asSpectator }),
      ],
    );

    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    return jsonRes({ snapshot, playerId: playerRow.id });
  }

  const snapshotBefore = await loadRoomSnapshot(db, code);
  const room = snapshotBefore.room;

  if (method === "PATCH" && subPath === "") {
    const body = await readJsonBody<{
      actorPlayerId?: string;
      status?: RoomStatus;
      phase?: GamePhase;
      mode?: RoomMode;
      teamFormat?: TeamFormat;
      vpMode?: "simple" | "detailed";
      turnTimerSeconds?: number;
      activePlayerId?: string | null;
      activeOperativeId?: string | null;
    }>(req);

    await assertActivePlayer(db, room.id, body.actorPlayerId);

    const nextStatus = body.status ?? room.status;
    const nextPhase = body.phase ?? room.phase;
    const nextMode = body.mode ?? room.mode;
    const nextTeamFormat = body.teamFormat ?? room.teamFormat;
    const nextVpMode = body.vpMode ?? room.vpMode;
    const nextTimer =
      body.turnTimerSeconds !== undefined
        ? Math.max(0, body.turnTimerSeconds)
        : room.turnTimerSeconds;
    const nextActivePlayer =
      body.activePlayerId !== undefined ? body.activePlayerId : room.activePlayerId;
    const nextActiveOp =
      body.activeOperativeId !== undefined
        ? body.activeOperativeId
        : room.activeOperativeId;

    if (body.status === "finished" && room.status === "playing" && room.round >= LAST_ROUND && body.actorPlayerId) {
      await scoreCaptureRound(db, snapshotBefore, body.actorPlayerId);
    }

    await db.query(
      `UPDATE public.rooms
       SET status = $1,
           phase = $2,
           mode = $3,
           team_format = $4,
           vp_mode = $5,
           turn_timer_seconds = $6,
           active_player_id = $7,
           active_operative_id = $8
       WHERE id = $9`,
      [
        nextStatus,
        nextPhase,
        nextMode,
        nextTeamFormat,
        nextVpMode,
        nextTimer,
        nextActivePlayer,
        nextActiveOp,
        room.id,
      ],
    );

    if (
      body.teamFormat !== undefined &&
      body.teamFormat !== room.teamFormat
    ) {
      await db.query(
        `UPDATE public.players
         SET team_group = CASE
           WHEN $1 = '2v2' AND is_spectator = false THEN CASE WHEN team_slot <= 2 THEN 'A' ELSE 'B' END
           ELSE NULL
         END
         WHERE room_id = $2`,
        [nextTeamFormat, room.id],
      );
    }

    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });

    if (
      body.activePlayerId !== undefined &&
      body.activePlayerId !== room.activePlayerId &&
      body.activePlayerId
    ) {
      broadcastToRoom(code, {
        type: "fx",
        event: {
          type: "turn",
          roomId: room.id,
          actorPlayerId: body.actorPlayerId ?? body.activePlayerId,
          targetPlayerId: body.activePlayerId,
          timestamp: Date.now(),
        },
      });
    }

    return jsonRes({ snapshot });
  }

  if (method === "POST" && subPath === "start") {
    const body = await readJsonBody<{ actorPlayerId?: string }>(req);
    const actor = await assertActivePlayer(db, room.id, body.actorPlayerId);

    const activePlayers = snapshotBefore.players.filter((p) => !p.isSpectator);
    const firstActiveId =
      room.initiativePlayerId ??
      room.activePlayerId ??
      activePlayers[0]?.id ??
      null;

    // Al iniciar Ronda 1, KT24 otorga 2 PM iniciales + 1 PM de Punto de Inflexión 1 = 3 PM
    await db.query(
      `UPDATE public.players
       SET command_points = CASE WHEN command_points = 0 THEN 3 ELSE command_points END
       WHERE room_id = $1 AND is_spectator = false`,
      [room.id],
    );

    await db.query(
      `UPDATE public.rooms
       SET status = 'playing',
           round = 1,
           phase = 'strategy',
           active_player_id = $1
       WHERE id = $2`,
      [firstActiveId, room.id],
    );

    await db.query(
      `INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
       VALUES ($1, $2, 1, 'round', 'Partida iniciada. Punto de Inflexión 1.', '{}'::jsonb)`,
      [room.id, actor.id],
    );

    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    broadcastToRoom(code, {
      type: "fx",
      event: {
        type: "round",
        roomId: room.id,
        actorPlayerId: actor.id,
        amount: 1,
        label: "Punto de Inflexión 1",
        timestamp: Date.now(),
      },
    });
    if (firstActiveId) {
      broadcastToRoom(code, {
        type: "fx",
        event: {
          type: "turn",
          roomId: room.id,
          actorPlayerId: actor.id,
          targetPlayerId: firstActiveId,
          timestamp: Date.now(),
        },
      });
    }
    return jsonRes({ snapshot });
  }

  const playerScoreMatch = subPath.match(/^players\/([^/]+)\/score$/);
  if (method === "PATCH" && playerScoreMatch?.[1]) {
    const playerId = playerScoreMatch[1];
    const target = await assertActivePlayer(db, room.id, playerId);
    const body = await readJsonBody<{
      victoryPoints?: number;
      vpDelta?: number;
      vpBreakdown?: Partial<VpBreakdown>;
      commandPoints?: number;
      cpDelta?: number;
      automatic?: boolean;
    }>(req);

    const prevBreakdown: VpBreakdown = target.vp_breakdown ?? {
      critOp: 0,
      tacOp: 0,
      killOp: 0,
      primaryOp: 0,
    };

    const nextBreakdown: VpBreakdown = body.vpBreakdown
      ? {
          critOp: Math.max(0, body.vpBreakdown.critOp ?? prevBreakdown.critOp),
          tacOp: Math.max(0, body.vpBreakdown.tacOp ?? prevBreakdown.tacOp),
          killOp: Math.max(0, body.vpBreakdown.killOp ?? prevBreakdown.killOp),
          primaryOp: Math.max(
            0,
            body.vpBreakdown.primaryOp ?? prevBreakdown.primaryOp,
          ),
        }
      : prevBreakdown;

    let nextVp = target.victory_points;
    if (body.victoryPoints !== undefined) {
      nextVp = clamp(body.victoryPoints, 0, 99);
    } else if (body.vpBreakdown) {
      nextVp =
        nextBreakdown.critOp +
        nextBreakdown.tacOp +
        nextBreakdown.killOp +
        nextBreakdown.primaryOp;
    } else if (body.vpDelta !== undefined) {
      nextVp = clamp(target.victory_points + body.vpDelta, 0, 99);
    }

    let nextCp = target.command_points;
    if (body.commandPoints !== undefined) {
      nextCp = clamp(body.commandPoints, 0, 99);
    } else if (body.cpDelta !== undefined) {
      nextCp = clamp(target.command_points + body.cpDelta, 0, 99);
    }

    const previousState = {
      victoryPoints: target.victory_points,
      vpBreakdown: prevBreakdown,
      commandPoints: target.command_points,
    };

    if (!body.automatic) {
      await db.query(
        `INSERT INTO public.undo_stack (room_id, player_id, label, table_name, record_id, previous_state)
         VALUES ($1, $2, $3, 'players', $4, $5::jsonb)`,
        [
          room.id,
          target.id,
          nextVp !== target.victory_points
            ? `VP de ${target.display_name}`
            : `PM de ${target.display_name}`,
          target.id,
          JSON.stringify(previousState),
        ],
      );
    }

    await db.query(
      `UPDATE public.players
       SET victory_points = $1, vp_breakdown = $2::jsonb, command_points = $3
       WHERE id = $4`,
      [nextVp, JSON.stringify(nextBreakdown), nextCp, target.id],
    );

    if (nextVp !== target.victory_points) {
      const diff = nextVp - target.victory_points;
      await db.query(
        `INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
         VALUES ($1, $2, $3, 'vp', $4, $5::jsonb)`,
        [
          room.id,
          target.id,
          room.round,
          `${target.display_name} ${diff > 0 ? `+${diff}` : diff} PV (total ${nextVp}).`,
          JSON.stringify({ delta: diff, total: nextVp }),
        ],
      );
      broadcastToRoom(code, {
        type: "fx",
        event: {
          type: "vp",
          roomId: room.id,
          actorPlayerId: target.id,
          targetPlayerId: target.id,
          amount: diff,
          timestamp: Date.now(),
        },
      });
    } else if (nextCp !== target.command_points) {
      const diff = nextCp - target.command_points;
      await db.query(
        `INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
         VALUES ($1, $2, $3, 'cp', $4, $5::jsonb)`,
        [
          room.id,
          target.id,
          room.round,
          `${target.display_name} ${diff > 0 ? `+${diff}` : diff} PM (total ${nextCp}).`,
          JSON.stringify({ delta: diff, total: nextCp }),
        ],
      );
    }

    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    return jsonRes({ snapshot });
  }

  const playerMatch = subPath.match(/^players\/([^/]+)$/);
  if (method === "PATCH" && playerMatch?.[1]) {
    const playerId = playerMatch[1];
    const target = await assertActivePlayer(db, room.id, playerId);
    const body = await readJsonBody<{
      displayName?: string;
      avatarUrl?: string;
      factionId?: string;
      colorHex?: string;
      ready?: boolean;
      operatives?: OperativeSeedInput[];
    }>(req);

    await db.query(
      `UPDATE public.players
       SET display_name = $1,
           avatar_url = $2,
           faction_id = $3,
           color_hex = $4,
           ready = $5
       WHERE id = $6`,
      [
        body.displayName?.trim() || target.display_name,
        body.avatarUrl !== undefined ? body.avatarUrl : target.avatar_url,
        body.factionId || target.faction_id,
        body.colorHex || target.color_hex,
        body.ready !== undefined ? body.ready : target.ready,
        target.id,
      ],
    );

    if (body.operatives) {
      await db.query(
        `DELETE FROM public.operatives WHERE room_id = $1 AND player_id = $2`,
        [room.id, target.id],
      );
      await insertOperativesForPlayer(db, room.id, target.id, body.operatives);
    }

    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    return jsonRes({ snapshot });
  }

  if (method === "POST" && subPath === "initiative") {
    const body = await readJsonBody<{ playerId?: string }>(req);
    const activePlayers = snapshotBefore.players.filter((p) => !p.isSpectator);
    if (activePlayers.length === 0) {
      throw new HttpError(400, "NO_PLAYERS", "No hay jugadores activos en la sala.");
    }

    let actorId = body.playerId ?? activePlayers[0]?.id ?? "";

    if (body.playerId) {
      await assertActivePlayer(db, room.id, body.playerId);
      const pendingCount = activePlayers.filter(
        (p) => p.initiativeRoll === null,
      ).length;
      if (pendingCount === 0 && room.initiativePlayerId === null) {
        await db.query(
          `UPDATE public.players SET initiative_roll = NULL WHERE room_id = $1 AND is_spectator = false`,
          [room.id],
        );
      }
      const roll = secureRandomD6();
      await db.query(
        `UPDATE public.players SET initiative_roll = $1 WHERE id = $2`,
        [roll, body.playerId],
      );
      const targetPlayer = activePlayers.find((p) => p.id === body.playerId);
      await db.query(
        `INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
         VALUES ($1, $2, $3, 'initiative', $4, $5::jsonb)`,
        [
          room.id,
          body.playerId,
          room.round,
          `${targetPlayer?.displayName ?? "Jugador"} lanzó iniciativa: ${roll}.`,
          JSON.stringify({ roll }),
        ],
      );
    } else {
      for (const p of activePlayers) {
        const roll = secureRandomD6();
        await db.query(
          `UPDATE public.players SET initiative_roll = $1 WHERE id = $2`,
          [roll, p.id],
        );
      }
    }

    const updatedPlayersRes = await db.query<PlayerDbRow>(
      `SELECT * FROM public.players WHERE room_id = $1 AND is_spectator = false ORDER BY team_slot ASC`,
      [room.id],
    );
    const updatedPlayers = updatedPlayersRes.rows;
    const stillPending = updatedPlayers.some((p) => p.initiative_roll === null);

    if (!stillPending && updatedPlayers.length > 0) {
      const maxRoll = Math.max(
        ...updatedPlayers.map((p) => p.initiative_roll ?? 0),
      );
      const winners = updatedPlayers.filter(
        (p) => p.initiative_roll === maxRoll,
      );
      if (winners.length === 1 && winners[0]) {
        const winner = winners[0];
        await db.query(
          `UPDATE public.rooms
           SET initiative_player_id = $1,
               active_player_id = COALESCE(active_player_id, $1)
           WHERE id = $2`,
          [winner.id, room.id],
        );
        await db.query(
          `INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
           VALUES ($1, $2, $3, 'initiative', $4, $5::jsonb)`,
          [
            room.id,
            winner.id,
            room.round,
            `${winner.display_name} gana la iniciativa con ${maxRoll}.`,
            JSON.stringify({ winnerId: winner.id, roll: maxRoll }),
          ],
        );
      } else {
        await db.query(
          `UPDATE public.rooms SET initiative_player_id = NULL WHERE id = $1`,
          [room.id],
        );
        await db.query(
          `INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
           VALUES ($1, NULL, $2, 'initiative', $3, $4::jsonb)`,
          [
            room.id,
            room.round,
            `Empate de iniciativa en ${maxRoll}.`,
            JSON.stringify({ tiedRoll: maxRoll }),
          ],
        );
      }
    }

    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    broadcastToRoom(code, {
      type: "fx",
      event: {
        type: "dice",
        roomId: room.id,
        actorPlayerId: actorId,
        label: "Iniciativa",
        timestamp: Date.now(),
      },
    });
    return jsonRes({ snapshot });
  }

  const operativeMatch = subPath.match(/^operatives\/([^/]+)$/);
  if (method === "PATCH" && operativeMatch?.[1]) {
    const operativeId = operativeMatch[1];
    const opRes = await db.query<OperativeDbRow>(
      `SELECT * FROM public.operatives WHERE id = $1 AND room_id = $2 LIMIT 1`,
      [operativeId, room.id],
    );
    const op = opRes.rows[0];
    if (!op) {
      throw new HttpError(404, "OPERATIVE_NOT_FOUND", "Agente no encontrado.");
    }

    const body = await readJsonBody<{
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
    }>(req);

    const actorId = body.actorPlayerId ?? op.player_id;
    await assertActivePlayer(db, room.id, actorId);

    const previousState = {
      damage: op.damage,
      aplModifier: op.apl_modifier,
      apSpent: op.ap_spent,
      orderState: op.order_state,
      activated: op.activated,
      reacted: op.reacted,
      medicSavedThisRound: op.medic_saved_this_round,
      customName: op.custom_name,
    };

    let nextDamage = op.damage;
    if (body.damage !== undefined) {
      nextDamage = clamp(body.damage, 0, op.max_wounds);
    } else if (body.damageDelta !== undefined) {
      nextDamage = clamp(op.damage + body.damageDelta, 0, op.max_wounds);
    } else if (body.healDelta !== undefined) {
      nextDamage = clamp(op.damage - Math.abs(body.healDelta), 0, op.max_wounds);
    }

    const nextAplMod =
      body.aplModifier !== undefined
        ? clamp(body.aplModifier, -1, 1)
        : op.apl_modifier;
    const nextApSpent =
      body.apSpent !== undefined ? clamp(body.apSpent, 0, 6) : op.ap_spent;
    const nextOrder = body.orderState ?? op.order_state;
    const nextActivated =
      body.activated !== undefined ? body.activated : op.activated;
    const nextReacted = body.reacted !== undefined ? body.reacted : op.reacted;
    const nextMedic =
      body.medicSavedThisRound !== undefined
        ? body.medicSavedThisRound
        : op.medic_saved_this_round;
    const nextCustomName = body.customName?.trim() || op.custom_name;

    await db.query(
      `INSERT INTO public.undo_stack (room_id, player_id, label, table_name, record_id, previous_state)
       VALUES ($1, $2, $3, 'operatives', $4, $5::jsonb)`,
      [
        room.id,
        op.player_id,
        `Cambio en ${op.custom_name}`,
        op.id,
        JSON.stringify(previousState),
      ],
    );

    await db.query(
      `UPDATE public.operatives
       SET damage = $1,
           apl_modifier = $2,
           ap_spent = $3,
           order_state = $4,
           activated = $5,
           reacted = $6,
           medic_saved_this_round = $7,
           custom_name = $8
       WHERE id = $9`,
      [
        nextDamage,
        nextAplMod,
        nextApSpent,
        nextOrder,
        nextActivated,
        nextReacted,
        nextMedic,
        nextCustomName,
        op.id,
      ],
    );

    const fxEvents: BroadcastFxEvent[] = [];
    const dmgDiff = nextDamage - op.damage;
    if (dmgDiff > 0) {
      const incapacitated = nextDamage >= op.max_wounds;
      const remainingAfter = op.max_wounds - nextDamage;
      const becameWounded = becomesWounded(op.max_wounds, op.damage, nextDamage);

      await db.query(
        `INSERT INTO public.action_logs (room_id, player_id, operative_id, round, kind, summary, payload)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [
          room.id,
          op.player_id,
          op.id,
          room.round,
          incapacitated ? "incapacitated" : "damage",
          incapacitated
            ? `${nextCustomName} recibió ${dmgDiff} de daño y quedó INCAPACITADO.`
            : `${nextCustomName} recibió ${dmgDiff} de daño (${remainingAfter}/${op.max_wounds} heridas).`,
          JSON.stringify({ delta: dmgDiff, damage: nextDamage }),
        ],
      );

      fxEvents.push({
        type: incapacitated ? "incapacitated" : "damage",
        roomId: room.id,
        actorPlayerId: actorId,
        targetOperativeId: op.id,
        targetPlayerId: op.player_id,
        amount: dmgDiff,
        timestamp: Date.now(),
      });

      if (becameWounded) {
        fxEvents.push({
          type: "wounded",
          roomId: room.id,
          actorPlayerId: actorId,
          targetOperativeId: op.id,
          targetPlayerId: op.player_id,
          timestamp: Date.now(),
        });
      }
    } else if (dmgDiff < 0) {
      const healed = Math.abs(dmgDiff);
      const remainingAfter = op.max_wounds - nextDamage;
      await db.query(
        `INSERT INTO public.action_logs (room_id, player_id, operative_id, round, kind, summary, payload)
         VALUES ($1, $2, $3, $4, 'heal', $5, $6::jsonb)`,
        [
          room.id,
          op.player_id,
          op.id,
          room.round,
          `${nextCustomName} curó ${healed} ${healed === 1 ? "herida" : "heridas"} (${remainingAfter}/${op.max_wounds}).`,
          JSON.stringify({ healed, damage: nextDamage }),
        ],
      );
      fxEvents.push({
        type: "heal",
        roomId: room.id,
        actorPlayerId: actorId,
        targetOperativeId: op.id,
        targetPlayerId: op.player_id,
        amount: healed,
        timestamp: Date.now(),
      });
    } else if (nextReacted && !op.reacted) {
      await db.query(
        `INSERT INTO public.action_logs (room_id, player_id, operative_id, round, kind, summary, payload)
         VALUES ($1, $2, $3, $4, 'reaction', $5, '{}'::jsonb)`,
        [
          room.id,
          op.player_id,
          op.id,
          room.round,
          `${nextCustomName} usó Contraacción (una acción de 1 PA gratis).`,
        ],
      );
    }

    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    for (const ev of fxEvents) {
      broadcastToRoom(code, { type: "fx", event: ev });
    }
    return jsonRes({ snapshot });
  }

  if (method === "POST" && subPath === "logs") {
    const body = await readJsonBody<{
      playerId?: string;
      operativeId?: string | null;
      kind?: ActionLogEntry["kind"];
      summary?: string;
      payload?: Record<string, unknown>;
      apCost?: number;
    }>(req);

    const actor = await assertActivePlayer(db, room.id, body.playerId);
    const summary = body.summary?.trim();
    if (!summary) {
      throw new HttpError(400, "EMPTY_SUMMARY", "Resumen de acción requerido.");
    }

    let payload = body.payload ?? {};
    if ("grenade" in payload) {
      const before = await loadRoomSnapshot(db, code);
      const state = body.operativeId ? usableGrenade(before, body.operativeId, payload.grenade) : null;
      if (!state) throw new HttpError(409, "NO_GRENADE", NO_GRENADE_MESSAGE);
      payload = { ...payload, grenadeFree: state.free };
    }

    if (body.operativeId && body.apCost) {
      await db.query(
        `UPDATE public.operatives
         SET ap_spent = GREATEST(0, LEAST(6, ap_spent + $1))
         WHERE id = $2 AND room_id = $3`,
        [body.apCost, body.operativeId, room.id],
      );
    }

    await db.query(
      `INSERT INTO public.action_logs (room_id, player_id, operative_id, round, kind, summary, payload)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
      [
        room.id,
        actor.id,
        body.operativeId ?? null,
        room.round,
        body.kind ?? "action",
        summary,
        JSON.stringify(payload),
      ],
    );

    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    return jsonRes({ snapshot });
  }

  if (method === "POST" && subPath === "combat") {
    const body = await readJsonBody<CreateCombatRollInput>(req);
    if (
      !body.attackerPlayerId ||
      !body.defenderPlayerId ||
      !body.attackerOperativeId ||
      !body.defenderOperativeId
    ) {
      throw new HttpError(400, "INVALID_COMBAT", "Faltan datos de atacante/defensor.");
    }
    await assertActivePlayer(db, room.id, body.attackerPlayerId);

    const before = await loadRoomSnapshot(db, code);
    const attacker = before.operatives.find((op) => op.id === body.attackerOperativeId);
    const grenade = spendsGrenade(body) ? usableGrenade(before, body.attackerOperativeId, body.grenade) : null;
    if (spendsGrenade(body) && !grenade) throw new HttpError(409, "NO_GRENADE", NO_GRENADE_MESSAGE);

    const seed = createSeed();
    const rolled = startCombat(body, seed, await loadCombatContext(db, room.id, body));
    const inserted = await db.query<{ id: string }>(
      `INSERT INTO public.combat_rolls (
        room_id, mode, attacker_player_id, defender_player_id,
        attacker_operative_id, defender_operative_id, weapon_name, weapon_rules,
        seed, hit_threshold, crit_threshold, save_threshold, dmg_normal, dmg_crit,
        piercing, in_cover, obscured
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      RETURNING id`,
      [
        room.id,
        rolled.mode,
        body.attackerPlayerId,
        body.defenderPlayerId,
        body.attackerOperativeId,
        body.defenderOperativeId,
        body.weaponName || "Arma",
        JSON.stringify(rolled.weaponRules),
        seed,
        rolled.hitThreshold,
        rolled.critThreshold,
        rolled.saveThreshold,
        rolled.dmgNormal,
        rolled.dmgCrit,
        parseWeaponRules(rolled.weaponRules).piercing,
        rolled.inCover,
        rolled.obscured,
      ],
    );
    const combatId = inserted.rows[0]?.id;
    if (!combatId) throw new HttpError(500, "INVALID_COMBAT", "No se guardó la tirada.");
    await saveCombat(db, combatId, rolled);

    if (grenade && attacker) {
      const entry = grenadeShotEntry(attacker, grenade, combatId);
      await db.query(
        `INSERT INTO public.action_logs (room_id, player_id, operative_id, round, kind, summary, payload)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [room.id, entry.playerId, entry.operativeId, room.round, entry.kind, entry.summary, JSON.stringify(entry.payload)],
      );
    }

    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    broadcastToRoom(code, {
      type: "fx",
      event: {
        type: "clash",
        roomId: room.id,
        actorPlayerId: body.attackerPlayerId,
        targetPlayerId: body.defenderPlayerId,
        targetOperativeId: body.defenderOperativeId,
        label: body.weaponName || "Combate",
        timestamp: Date.now(),
      },
    });
    return jsonRes({ snapshot }, 201);
  }

  const combatStepMatch = subPath.match(/^combat\/([^/]+)\/(reroll|keep)$/);
  if (method === "POST" && combatStepMatch?.[1]) {
    const combatId = combatStepMatch[1];
    const body = await readJsonBody<Partial<RerollCombatDiceInput & KeepCombatDiceInput>>(req);
    const actor = await assertActivePlayer(db, room.id, body.playerId);

    await db.transaction(async (tx) => {
      const combat = await lockCombat(tx, room.id, combatId, actor.id);
      const context = await loadCombatContext(tx, room.id, combat);
      const own: CombatSide = sideOf(combat, actor.id) ?? "defender";
      const rule = combatStepMatch[2] === "reroll" ? body.rule : undefined;
      const cover = rule ? undefined : body.cover;
      if (cover && actor.id !== combat.defenderPlayerId) {
        throw new HttpError(403, "FORBIDDEN_COMBAT", "La cobertura la elige el defensor.");
      }
      const next = rule
        ? rerollDice(combat, own, rule, body.dieIds ?? [], context, body.power)
        : cover
          ? chooseCover(combat, cover, context)
          : keepDice(combat, body.side ?? own, context);
      await saveCombat(tx, combat.id, settleFight(next, context) ?? next);
      if (!rule) return;

      const cost = stepCost(combat, own, rule, body.power);
      if (cost > 0) {
        const paid = await tx.query(
          `UPDATE public.players SET command_points = $1 WHERE id = $2 AND command_points = $3 RETURNING id`,
          [actor.command_points - cost, actor.id, actor.command_points],
        );
        if (paid.rows.length === 0) {
          throw new HttpError(409, "CP_CHANGED", "Tus PM cambiaron mientras decidías. Revísalos y repite.");
        }
        await tx.query(
          `INSERT INTO public.undo_stack (room_id, player_id, label, table_name, record_id, previous_state)
           VALUES ($1, $2, $3, 'players', $2, $4::jsonb)`,
          [
            room.id,
            actor.id,
            `PM de ${actor.display_name}`,
            JSON.stringify({
              victoryPoints: actor.victory_points,
              vpBreakdown: actor.vp_breakdown,
              commandPoints: actor.command_points,
            }),
          ],
        );
      }
      const entry = rerollEntry(
        combat,
        own,
        { rule, dieIds: body.dieIds ?? [], power: body.power },
        { displayName: actor.display_name, commandPoints: actor.command_points },
        room.round,
      );
      await tx.query(
        `INSERT INTO public.action_logs (room_id, player_id, operative_id, round, kind, summary, payload)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [room.id, actor.id, entry.operativeId, room.round, entry.kind, entry.summary, JSON.stringify(entry.payload)],
      );
    });

    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    return jsonRes({ snapshot });
  }

  const combatMeleeMatch = subPath.match(/^combat\/([^/]+)\/melee$/);
  if (method === "POST" && combatMeleeMatch?.[1]) {
    const combatId = combatMeleeMatch[1];
    const body = await readJsonBody<Partial<ChooseMeleeDieInput>>(req);
    const actor = await assertActivePlayer(db, room.id, body.playerId);
    const { order } = body;
    if (!order) throw new HttpError(400, "INVALID_CHOICE", "Falta qué hacer con el dado.");
    await db.transaction(async (tx) => {
      const combat = await lockCombat(tx, room.id, combatId, actor.id);
      if (combatRev(combat) !== body.rev) return;
      const own: CombatSide = sideOf(combat, actor.id) ?? "defender";
      await saveCombat(tx, combat.id, chooseMelee(combat, own, order, await loadCombatContext(tx, room.id, combat)));
    });
    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    return jsonRes({ snapshot });
  }

  const combatAppRollMatch = subPath.match(/^combat\/([^/]+)\/app-roll$/);
  if (method === "POST" && combatAppRollMatch?.[1]) {
    const combatId = combatAppRollMatch[1];
    const body = await readJsonBody<{ playerId?: string }>(req);
    const actor = await assertActivePlayer(db, room.id, body.playerId);
    await db.transaction(async (tx) => {
      const combat = await lockCombat(tx, room.id, combatId, actor.id);
      await saveCombat(tx, combat.id, rollInApp(combat, await loadCombatContext(tx, room.id, combat)));
      await tx.query(
        `INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
         VALUES ($1, $2, $3, 'combat', $4, $5::jsonb)`,
        [
          room.id,
          actor.id,
          room.round,
          rollInAppSummary(actor.display_name, combat.weaponName),
          JSON.stringify({ combatId: combat.id }),
        ],
      );
    });
    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    return jsonRes({ snapshot });
  }

  const combatDiscardMatch = subPath.match(/^combat\/([^/]+)\/discard$/);
  if (method === "POST" && combatDiscardMatch?.[1]) {
    const combatId = combatDiscardMatch[1];
    const body = await readJsonBody<{ playerId?: string }>(req);
    const actor = await assertActivePlayer(db, room.id, body.playerId);
    await db.transaction(async (tx) => {
      const combat = await lockCombat(tx, room.id, combatId, actor.id);
      if (combat.status === "resolved") return;
      await saveCombat(tx, combat.id, DISCARDED_COMBAT);
      await tx.query(
        `INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
         VALUES ($1, $2, $3, 'combat', $4, $5::jsonb)`,
        [
          room.id,
          actor.id,
          room.round,
          `${combat.weaponName}: tirada descartada, sin daño.`,
          JSON.stringify({ combatId: combat.id, combatDiscarded: true }),
        ],
      );
    });
    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    return jsonRes({ snapshot });
  }

  const combatResolveMatch = subPath.match(/^combat\/([^/]+)\/resolve$/);
  if (method === "POST" && combatResolveMatch?.[1]) {
    const combatId = combatResolveMatch[1];
    const body = await readJsonBody<ResolveCombatRollInput>(req);

    const cRes = await db.query<CombatRollDbRow>(
      `SELECT * FROM public.combat_rolls WHERE id = $1 AND room_id = $2 LIMIT 1`,
      [combatId, room.id],
    );
    const combat = cRes.rows[0];
    if (!combat) {
      throw new HttpError(404, "COMBAT_NOT_FOUND", "Tirada de combate no encontrada.");
    }

    const actorId = body.playerId ?? combat.attacker_player_id;
    const actor = await assertActivePlayer(db, room.id, actorId);

    if (combat.status === "rolling") {
      throw new HttpError(409, "COMBAT_ROLLING", "Todavía faltan dados por decidir.");
    }
    if (combat.status === "resolved") return jsonRes({ snapshot: await loadRoomSnapshot(db, code) });

    const before = await loadRoomSnapshot(db, code);
    const stored = mapCombat(combat);
    let final: CombatPatch = stored;
    if (combatSetup(stored).physical) {
      final = settlePhysical(
        stored,
        body.typed ?? { dealt: 0, taken: 0 },
        await loadCombatContext(db, room.id, stored),
      );
      await db.query(
        `UPDATE public.combat_rolls SET hot_roll = $1::jsonb WHERE id = $2 AND status <> 'resolved'`,
        [final.hotRoll ? JSON.stringify(final.hotRoll) : null, combat.id],
      );
    }
    const finalDamage = final.resolvedDamage;

    await execRpcAsUser(
      db,
      actor.user_id,
      `SELECT public.resolve_combat_roll_tx($1, $2, $3::jsonb, $4::jsonb, $5, $6, 'resolved')`,
      [
        combat.id,
        actorId,
        JSON.stringify(combat.defense_dice),
        final.meleePairs ? JSON.stringify(final.meleePairs) : null,
        finalDamage,
        combat.has_critical_banner,
      ],
    );
    for (const entry of combatTokenEntries({ ...stored, ...final }, before)) {
      await db.query(
        `INSERT INTO public.action_logs (room_id, player_id, operative_id, round, kind, summary, payload)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
        [room.id, entry.playerId, entry.operativeId, room.round, entry.kind, entry.summary, JSON.stringify(entry.payload)],
      );
    }

    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    if (finalDamage > 0) {
      const targetOp = snapshot.operatives.find(
        (o) => o.id === combat.defender_operative_id,
      );
      const isDead = targetOp ? targetOp.damage >= targetOp.maxWounds : false;
      broadcastToRoom(code, {
        type: "fx",
        event: {
          type: isDead ? "incapacitated" : "damage",
          roomId: room.id,
          actorPlayerId: actorId,
          targetOperativeId: combat.defender_operative_id,
          targetPlayerId: combat.defender_player_id,
          amount: finalDamage,
          timestamp: Date.now(),
        },
      });
    }
    return jsonRes({ snapshot });
  }

  if (method === "POST" && subPath === "next-round") {
    const body = await readJsonBody<{ actorPlayerId?: string }>(req);
    const actor = await assertActivePlayer(db, room.id, body.actorPlayerId);

    await scoreCaptureRound(db, snapshotBefore, actor.id);
    await execRpcAsUser(
      db,
      actor.user_id,
      `SELECT public.advance_turning_point($1, $2)`,
      [room.id, actor.id],
    );

    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    broadcastToRoom(code, {
      type: "fx",
      event: {
        type: "round",
        roomId: room.id,
        actorPlayerId: actor.id,
        amount: snapshot.room.round,
        label: `Punto de Inflexión ${snapshot.room.round}`,
        timestamp: Date.now(),
      },
    });
    return jsonRes({ snapshot });
  }

  if (method === "POST" && subPath === "round-cp") {
    const body = await readJsonBody<{ actorPlayerId?: string; starterId?: string }>(req);
    const actor = await assertActivePlayer(db, room.id, body.actorPlayerId);
    await execRpcAsUser(db, actor.user_id, `SELECT public.grant_round_cp($1, $2)`, [room.id, body.starterId]);
    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    return jsonRes({ snapshot });
  }

  if (method === "POST" && subPath === "undo") {
    const body = await readJsonBody<{ playerId?: string }>(req);
    if (body.playerId) {
      await assertActivePlayer(db, room.id, body.playerId);
    }

    const undoRes = body.playerId
      ? await db.query<UndoDbRow>(
          `SELECT * FROM public.undo_stack WHERE room_id = $1 AND player_id = $2 ORDER BY created_at DESC LIMIT 1`,
          [room.id, body.playerId],
        )
      : await db.query<UndoDbRow>(
          `SELECT * FROM public.undo_stack WHERE room_id = $1 ORDER BY created_at DESC LIMIT 1`,
          [room.id],
        );

    const entry = undoRes.rows[0];
    if (!entry) {
      return jsonRes({ snapshot: snapshotBefore });
    }

    if (entry.table_name === "operatives") {
      const prev = entry.previous_state;
      await db.query(
        `UPDATE public.operatives
         SET damage = COALESCE($1::integer, damage),
             apl_modifier = COALESCE($2::integer, apl_modifier),
             ap_spent = COALESCE($3::integer, ap_spent),
             order_state = COALESCE($4::text, order_state),
             activated = COALESCE($5::boolean, activated),
             reacted = COALESCE($6::boolean, reacted),
             medic_saved_this_round = COALESCE($7::boolean, medic_saved_this_round),
             custom_name = COALESCE($8::text, custom_name)
         WHERE id = $9`,
        [
          typeof prev.damage === "number" ? prev.damage : null,
          typeof prev.aplModifier === "number" ? prev.aplModifier : null,
          typeof prev.apSpent === "number" ? prev.apSpent : null,
          typeof prev.orderState === "string" ? prev.orderState : null,
          typeof prev.activated === "boolean" ? prev.activated : null,
          typeof prev.reacted === "boolean" ? prev.reacted : null,
          typeof prev.medicSavedThisRound === "boolean"
            ? prev.medicSavedThisRound
            : null,
          typeof prev.customName === "string" ? prev.customName : null,
          entry.record_id,
        ],
      );
    } else if (entry.table_name === "players") {
      const prev = entry.previous_state;
      await db.query(
        `UPDATE public.players
         SET victory_points = COALESCE($1::integer, victory_points),
             vp_breakdown = COALESCE($2::jsonb, vp_breakdown),
             command_points = COALESCE($3::integer, command_points)
         WHERE id = $4`,
        [
          typeof prev.victoryPoints === "number" ? prev.victoryPoints : null,
          prev.vpBreakdown ? JSON.stringify(prev.vpBreakdown) : null,
          typeof prev.commandPoints === "number" ? prev.commandPoints : null,
          entry.record_id,
        ],
      );
    }

    await db.query(`DELETE FROM public.undo_stack WHERE id = $1`, [entry.id]);
    await db.query(
      `INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
       VALUES ($1, $2, $3, 'system', $4, '{}'::jsonb)`,
      [room.id, entry.player_id, room.round, `Deshacer: ${entry.label}.`],
    );

    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    return jsonRes({ snapshot });
  }

  if (method === "POST" && subPath === "rematch") {
    const body = await readJsonBody<{
      actorPlayerId?: string;
      skipVs?: boolean;
    }>(req);
    const actor = await assertActivePlayer(db, room.id, body.actorPlayerId);

    await execRpcAsUser(
      db,
      actor.user_id,
      `SELECT public.rematch_kill_team_room($1, $2, $3)`,
      [room.id, actor.id, Boolean(body.skipVs)],
    );

    const snapshot = await loadRoomSnapshot(db, code);
    broadcastToRoom(code, { type: "snapshot", snapshot });
    broadcastToRoom(code, {
      type: "fx",
      event: {
        type: "round",
        roomId: room.id,
        actorPlayerId: actor.id,
        amount: 1,
        label: "Revancha iniciada",
        timestamp: Date.now(),
      },
    });
    return jsonRes({ snapshot });
  }

  if (method === "POST" && subPath === "fx") {
    const event = await readJsonBody<Omit<BroadcastFxEvent, "timestamp">>(req);
    broadcastToRoom(code, {
      type: "fx",
      event: {
        ...event,
        roomId: room.id,
        timestamp: Date.now(),
      },
    });
    return jsonRes({ ok: true });
  }

  throw new HttpError(404, "NOT_FOUND", `Endpoint no encontrado: ${method} ${pathname}`);
}

async function main(): Promise<void> {
  const db = await initDatabase();
  const bun = getBunRuntime();

  const server = bun.serve({
    port: PORT,
    hostname: "0.0.0.0",
    async fetch(req, srv) {
      const url = new URL(req.url);

      if (url.pathname === "/ws") {
        const roomCode = normalizeCode(url.searchParams.get("roomCode") ?? "");
        if (!roomCode) {
          return new Response("Missing roomCode query param", { status: 400 });
        }
        const upgraded = srv.upgrade(req, { data: { roomCode } });
        if (!upgraded) {
          return new Response("WebSocket upgrade failed", { status: 400 });
        }
        return undefined;
      }

      if (req.method === "OPTIONS") {
        return new Response("ok", { status: 204, headers: CORS_HEADERS });
      }

      if (url.pathname.startsWith("/api/")) {
        try {
          return await handleApiRequest(db, req, url);
        } catch (err) {
          if (err instanceof HttpError) {
            return jsonRes({ error: err.message, code: err.code }, err.status);
          }
          if (err instanceof CombatStageError) {
            return jsonRes({ error: err.message, code: err.code }, 409);
          }
          const message =
            err instanceof Error ? err.message : "Error interno del servidor";
          console.error("[local-server]", err);
          return jsonRes({ error: message, code: "INTERNAL_ERROR" }, 500);
        }
      }

      return new Response("Kill Team Local Server (PGlite + WS)", {
        status: 200,
        headers: CORS_HEADERS,
      });
    },
    websocket: {
      async open(ws) {
        const code = normalizeCode(ws.data.roomCode);
        let clients = roomSockets.get(code);
        if (!clients) {
          clients = new Set<BunWsClient>();
          roomSockets.set(code, clients);
        }
        clients.add(ws);

        try {
          const snapshot = await loadRoomSnapshot(db, code);
          ws.send(JSON.stringify({ type: "snapshot", snapshot }));
        } catch {
          // Room may not exist yet; socket stays subscribed until created.
        }
      },
      message(ws, raw) {
        const text =
          typeof raw === "string" ? raw : new TextDecoder().decode(raw);
        try {
          const parsed = JSON.parse(text) as {
            type?: string;
            event?: BroadcastFxEvent;
          };
          if (parsed.type === "ping") {
            ws.send(JSON.stringify({ type: "pong" }));
            return;
          }
          if (parsed.type === "fx" && parsed.event) {
            broadcastToRoom(ws.data.roomCode, {
              type: "fx",
              event: {
                ...parsed.event,
                timestamp: Date.now(),
              },
            });
          }
        } catch {
          // Ignore malformed client frames.
        }
      },
      close(ws) {
        const code = normalizeCode(ws.data.roomCode);
        const clients = roomSockets.get(code);
        if (clients) {
          clients.delete(ws);
          if (clients.size === 0) {
            roomSockets.delete(code);
          }
        }
      },
    },
  });

  console.log(
    `[local-server] PGlite + WebSocket escuchando en http://0.0.0.0:${server.port} (datos en ${DATA_DIR})`,
  );

  const shutdown = async () => {
    server.stop(true);
    await db.close();
    process.exit(0);
  };

  process.on("SIGINT", () => {
    void shutdown();
  });
  process.on("SIGTERM", () => {
    void shutdown();
  });
}

void main();
