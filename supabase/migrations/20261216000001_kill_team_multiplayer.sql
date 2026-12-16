-- Kill Team Multijugador (KT24) - Migracion principal Postgres
-- Compatible con Supabase Cloud y PGlite local.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pgcrypto') THEN
    CREATE EXTENSION IF NOT EXISTS pgcrypto;
  END IF;
END $$;

-- ============================================================================
-- 1. Tablas principales
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (char_length(code) BETWEEN 4 AND 12),
  host_user_id uuid NOT NULL,
  mode text NOT NULL DEFAULT 'simplified' CHECK (mode IN ('simplified', 'complete')),
  team_format text NOT NULL DEFAULT 'duel' CHECK (team_format IN ('duel', 'ffa', '2v2')),
  status text NOT NULL DEFAULT 'lobby' CHECK (status IN ('lobby', 'vs', 'playing', 'finished')),
  phase text NOT NULL DEFAULT 'strategy' CHECK (phase IN ('strategy', 'firefight')),
  round integer NOT NULL DEFAULT 1 CHECK (round >= 1),
  active_player_id uuid,
  active_operative_id uuid,
  initiative_player_id uuid,
  turn_timer_seconds integer NOT NULL DEFAULT 0 CHECK (turn_timer_seconds >= 0),
  vp_mode text NOT NULL DEFAULT 'simple' CHECK (vp_mode IN ('simple', 'detailed')),
  rules_version text NOT NULL DEFAULT 'KT24-2026.12',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  display_name text NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 1 AND 48),
  avatar_url text NOT NULL DEFAULT '',
  faction_id text NOT NULL DEFAULT 'deathwatch',
  color_hex text NOT NULL DEFAULT '#c93a08',
  team_slot integer NOT NULL DEFAULT 0 CHECK (team_slot BETWEEN 0 AND 4),
  team_group text CHECK (team_group IN ('A', 'B') OR team_group IS NULL),
  is_spectator boolean NOT NULL DEFAULT false,
  is_host boolean NOT NULL DEFAULT false,
  victory_points integer NOT NULL DEFAULT 0 CHECK (victory_points >= 0),
  vp_breakdown jsonb NOT NULL DEFAULT '{"critOp":0,"tacOp":0,"killOp":0,"primaryOp":0}'::jsonb,
  command_points integer NOT NULL DEFAULT 0 CHECK (command_points >= 0),
  initiative_roll integer CHECK ((initiative_roll BETWEEN 1 AND 6) OR initiative_roll IS NULL),
  connected_at timestamptz NOT NULL DEFAULT now(),
  ready boolean NOT NULL DEFAULT false,
  CONSTRAINT players_room_user_unique UNIQUE (room_id, user_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS players_active_slot_unique_idx
  ON public.players (room_id, team_slot)
  WHERE is_spectator = false AND team_slot BETWEEN 1 AND 4;

CREATE INDEX IF NOT EXISTS players_room_id_idx ON public.players (room_id);
CREATE INDEX IF NOT EXISTS players_user_id_idx ON public.players (user_id);

CREATE TABLE IF NOT EXISTS public.operatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  template_id text NOT NULL,
  custom_name text NOT NULL CHECK (char_length(trim(custom_name)) BETWEEN 1 AND 64),
  role text NOT NULL,
  max_wounds integer NOT NULL CHECK (max_wounds >= 1),
  damage integer NOT NULL DEFAULT 0 CHECK (damage >= 0),
  base_apl integer NOT NULL DEFAULT 2 CHECK (base_apl BETWEEN 1 AND 6),
  apl_modifier integer NOT NULL DEFAULT 0 CHECK (apl_modifier BETWEEN -1 AND 1),
  ap_spent integer NOT NULL DEFAULT 0 CHECK (ap_spent >= 0),
  order_state text NOT NULL DEFAULT 'conceal' CHECK (order_state IN ('engage', 'conceal')),
  activated boolean NOT NULL DEFAULT false,
  reacted boolean NOT NULL DEFAULT false,
  medic_saved_this_round boolean NOT NULL DEFAULT false,
  portrait_url text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS operatives_room_player_idx
  ON public.operatives (room_id, player_id, sort_order);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'rooms_active_player_fk'
  ) THEN
    ALTER TABLE public.rooms
      ADD CONSTRAINT rooms_active_player_fk
      FOREIGN KEY (active_player_id) REFERENCES public.players(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'rooms_initiative_player_fk'
  ) THEN
    ALTER TABLE public.rooms
      ADD CONSTRAINT rooms_initiative_player_fk
      FOREIGN KEY (initiative_player_id) REFERENCES public.players(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'rooms_active_operative_fk'
  ) THEN
    ALTER TABLE public.rooms
      ADD CONSTRAINT rooms_active_operative_fk
      FOREIGN KEY (active_operative_id) REFERENCES public.operatives(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.action_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  player_id uuid REFERENCES public.players(id) ON DELETE SET NULL,
  operative_id uuid REFERENCES public.operatives(id) ON DELETE SET NULL,
  round integer NOT NULL DEFAULT 1 CHECK (round >= 1),
  kind text NOT NULL CHECK (
    kind IN (
      'damage',
      'heal',
      'incapacitated',
      'vp',
      'cp',
      'round',
      'action',
      'combat',
      'initiative',
      'reaction',
      'system'
    )
  ),
  summary text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS action_logs_room_created_idx
  ON public.action_logs (room_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.combat_rolls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  mode text NOT NULL CHECK (mode IN ('shoot', 'fight')),
  attacker_player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  defender_player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  attacker_operative_id uuid NOT NULL REFERENCES public.operatives(id) ON DELETE CASCADE,
  defender_operative_id uuid NOT NULL REFERENCES public.operatives(id) ON DELETE CASCADE,
  weapon_name text NOT NULL,
  weapon_rules jsonb NOT NULL DEFAULT '[]'::jsonb,
  seed text NOT NULL,
  hit_threshold integer NOT NULL CHECK (hit_threshold BETWEEN 2 AND 6),
  crit_threshold integer NOT NULL DEFAULT 6 CHECK (crit_threshold BETWEEN 2 AND 6),
  save_threshold integer NOT NULL CHECK (save_threshold BETWEEN 2 AND 6),
  dmg_normal integer NOT NULL CHECK (dmg_normal >= 0),
  dmg_crit integer NOT NULL CHECK (dmg_crit >= 0),
  piercing integer NOT NULL DEFAULT 0 CHECK (piercing >= 0),
  in_cover boolean NOT NULL DEFAULT false,
  obscured boolean NOT NULL DEFAULT false,
  attack_dice jsonb NOT NULL DEFAULT '[]'::jsonb,
  defense_dice jsonb NOT NULL DEFAULT '[]'::jsonb,
  hot_roll jsonb,
  melee_pairs jsonb,
  resolved_damage integer NOT NULL DEFAULT 0 CHECK (resolved_damage >= 0),
  has_critical_banner text CHECK (has_critical_banner IN ('attack', 'defense') OR has_critical_banner IS NULL),
  status text NOT NULL DEFAULT 'rolling' CHECK (status IN ('rolling', 'defense_ready', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS combat_rolls_room_created_idx
  ON public.combat_rolls (room_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.undo_stack (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  label text NOT NULL,
  table_name text NOT NULL CHECK (table_name IN ('operatives', 'players')),
  record_id uuid NOT NULL,
  previous_state jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS undo_stack_room_created_idx
  ON public.undo_stack (room_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.match_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code text NOT NULL,
  mode text NOT NULL CHECK (mode IN ('simplified', 'complete')),
  team_format text NOT NULL CHECK (team_format IN ('duel', 'ffa', '2v2')),
  rounds_played integer NOT NULL CHECK (rounds_played >= 1),
  winner_name text NOT NULL,
  winner_faction_id text NOT NULL,
  players_summary jsonb NOT NULL DEFAULT '[]'::jsonb,
  finished_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS match_history_finished_idx
  ON public.match_history (finished_at DESC);

CREATE TABLE IF NOT EXISTS public.rules_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version text NOT NULL UNIQUE,
  source text NOT NULL,
  content_hash text NOT NULL DEFAULT '',
  snapshot_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  previous_version text,
  previous_payload jsonb,
  notes text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rules_review_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_version text NOT NULL,
  base_version text NOT NULL,
  source_url text NOT NULL,
  change_kind text NOT NULL CHECK (change_kind IN ('numeric', 'structural', 'new_rule', 'faction_list')),
  title text NOT NULL,
  diff_summary text NOT NULL,
  diff_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'reverted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid
);

CREATE INDEX IF NOT EXISTS rules_review_queue_status_idx
  ON public.rules_review_queue (status, created_at DESC);

-- ============================================================================
-- 2. Funciones de soporte y triggers de integridad
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_rooms_updated_at ON public.rooms;
CREATE TRIGGER trg_rooms_updated_at
  BEFORE UPDATE ON public.rooms
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_operatives_updated_at ON public.operatives;
CREATE TRIGGER trg_operatives_updated_at
  BEFORE UPDATE ON public.operatives
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_rules_versions_updated_at ON public.rules_versions;
CREATE TRIGGER trg_rules_versions_updated_at
  BEFORE UPDATE ON public.rules_versions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.is_room_member(p_room_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.players p
    WHERE p.room_id = p_room_id
      AND p.user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_room_player(p_room_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.players p
    WHERE p.room_id = p_room_id
      AND p.user_id = auth.uid()
      AND p.is_spectator = false
  );
$$;

CREATE OR REPLACE FUNCTION public.active_player_count(p_room_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::integer
  FROM public.players p
  WHERE p.room_id = p_room_id
    AND p.is_spectator = false;
$$;

CREATE OR REPLACE FUNCTION public.enforce_room_player_capacity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_active_count integer;
  v_team_format text;
  v_free_slot integer;
BEGIN
  SELECT team_format INTO v_team_format
  FROM public.rooms
  WHERE id = NEW.room_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ROOM_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF NEW.is_spectator THEN
    NEW.team_slot := 0;
    NEW.team_group := NULL;
    RETURN NEW;
  END IF;

  SELECT COUNT(*)::integer INTO v_active_count
  FROM public.players p
  WHERE p.room_id = NEW.room_id
    AND p.is_spectator = false
    AND p.id <> NEW.id;

  IF v_active_count >= 4 THEN
    RAISE EXCEPTION 'SALA_LLENA' USING ERRCODE = 'P0001';
  END IF;

  IF NEW.team_slot IS NULL OR NEW.team_slot < 1 OR NEW.team_slot > 4 THEN
    SELECT s.slot INTO v_free_slot
    FROM generate_series(1, 4) AS s(slot)
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.players p
      WHERE p.room_id = NEW.room_id
        AND p.is_spectator = false
        AND p.team_slot = s.slot
        AND p.id <> NEW.id
    )
    ORDER BY s.slot
    LIMIT 1;

    IF v_free_slot IS NULL THEN
      RAISE EXCEPTION 'SALA_LLENA' USING ERRCODE = 'P0001';
    END IF;
    NEW.team_slot := v_free_slot;
  END IF;

  IF v_team_format = '2v2' THEN
    NEW.team_group := CASE WHEN NEW.team_slot <= 2 THEN 'A' ELSE 'B' END;
  ELSE
    NEW.team_group := NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_room_player_capacity ON public.players;
CREATE TRIGGER trg_enforce_room_player_capacity
  BEFORE INSERT OR UPDATE ON public.players
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_room_player_capacity();

CREATE OR REPLACE FUNCTION public.sync_team_groups_on_format_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.team_format IS DISTINCT FROM OLD.team_format THEN
    UPDATE public.players
    SET team_group = CASE
      WHEN NEW.team_format = '2v2' AND is_spectator = false THEN
        CASE WHEN team_slot <= 2 THEN 'A' ELSE 'B' END
      ELSE NULL
    END
    WHERE room_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_team_groups ON public.rooms;
CREATE TRIGGER trg_sync_team_groups
  AFTER UPDATE OF team_format ON public.rooms
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_team_groups_on_format_change();

-- ============================================================================
-- 3. Funciones RPC transaccionales para salas, iniciativa, combate y rondas
-- ============================================================================

CREATE OR REPLACE FUNCTION public.create_kill_team_room(
  p_code text,
  p_mode text,
  p_team_format text,
  p_vp_mode text,
  p_turn_timer_seconds integer,
  p_display_name text,
  p_avatar_url text,
  p_faction_id text,
  p_color_hex text,
  p_operatives jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_room_id uuid;
  v_player_id uuid;
  v_clean_code text := upper(regexp_replace(trim(p_code), '[^A-Za-z0-9]', '', 'g'));
  v_rules_version text;
  v_item jsonb;
  v_idx integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = '42501';
  END IF;

  IF char_length(v_clean_code) < 4 OR char_length(v_clean_code) > 12 THEN
    RAISE EXCEPTION 'INVALID_ROOM_CODE' USING ERRCODE = '22023';
  END IF;

  SELECT version INTO v_rules_version
  FROM public.rules_versions
  WHERE is_active = true
  ORDER BY updated_at DESC
  LIMIT 1;

  v_rules_version := COALESCE(v_rules_version, 'KT24-2026.12');

  INSERT INTO public.rooms (
    code,
    host_user_id,
    mode,
    team_format,
    status,
    phase,
    round,
    turn_timer_seconds,
    vp_mode,
    rules_version
  )
  VALUES (
    v_clean_code,
    v_uid,
    CASE WHEN p_mode IN ('simplified', 'complete') THEN p_mode ELSE 'simplified' END,
    CASE WHEN p_team_format IN ('duel', 'ffa', '2v2') THEN p_team_format ELSE 'duel' END,
    'lobby',
    'strategy',
    1,
    GREATEST(0, COALESCE(p_turn_timer_seconds, 0)),
    CASE WHEN p_vp_mode IN ('simple', 'detailed') THEN p_vp_mode ELSE 'simple' END,
    v_rules_version
  )
  RETURNING id INTO v_room_id;

  INSERT INTO public.players (
    room_id,
    user_id,
    display_name,
    avatar_url,
    faction_id,
    color_hex,
    team_slot,
    is_spectator,
    is_host,
    ready
  )
  VALUES (
    v_room_id,
    v_uid,
    trim(p_display_name),
    COALESCE(p_avatar_url, ''),
    COALESCE(NULLIF(trim(p_faction_id), ''), 'deathwatch'),
    COALESCE(NULLIF(trim(p_color_hex), ''), '#c93a08'),
    1,
    false,
    true,
    false
  )
  RETURNING id INTO v_player_id;

  IF jsonb_typeof(p_operatives) = 'array' THEN
    FOR v_item IN SELECT value FROM jsonb_array_elements(p_operatives) LOOP
      INSERT INTO public.operatives (
        room_id,
        player_id,
        template_id,
        custom_name,
        role,
        max_wounds,
        base_apl,
        portrait_url,
        sort_order
      )
      VALUES (
        v_room_id,
        v_player_id,
        COALESCE(v_item->>'templateId', 'operative-' || v_idx),
        COALESCE(NULLIF(trim(v_item->>'customName'), ''), 'Agente ' || (v_idx + 1)),
        COALESCE(v_item->>'role', 'Operativo'),
        GREATEST(1, COALESCE((v_item->>'maxWounds')::integer, 10)),
        GREATEST(1, LEAST(6, COALESCE((v_item->>'baseApl')::integer, 2))),
        COALESCE(v_item->>'portraitUrl', ''),
        COALESCE((v_item->>'sortOrder')::integer, v_idx)
      );
      v_idx := v_idx + 1;
    END LOOP;
  END IF;

  INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
  VALUES (
    v_room_id,
    v_player_id,
    1,
    'system',
    trim(p_display_name) || ' creo la sala ' || v_clean_code || '.',
    jsonb_build_object('code', v_clean_code, 'mode', p_mode, 'teamFormat', p_team_format)
  );

  RETURN jsonb_build_object('roomId', v_room_id, 'playerId', v_player_id, 'code', v_clean_code);
END;
$$;

CREATE OR REPLACE FUNCTION public.join_kill_team_room(
  p_code text,
  p_display_name text,
  p_avatar_url text,
  p_faction_id text,
  p_color_hex text,
  p_as_spectator boolean DEFAULT false,
  p_operatives jsonb DEFAULT '[]'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_code text := upper(regexp_replace(trim(p_code), '[^A-Za-z0-9]', '', 'g'));
  v_room public.rooms%ROWTYPE;
  v_existing_player public.players%ROWTYPE;
  v_player_id uuid;
  v_active_count integer;
  v_item jsonb;
  v_idx integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_room
  FROM public.rooms
  WHERE code = v_clean_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ROOM_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  SELECT * INTO v_existing_player
  FROM public.players
  WHERE room_id = v_room.id
    AND user_id = v_uid;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'roomId', v_room.id,
      'playerId', v_existing_player.id,
      'code', v_room.code,
      'isSpectator', v_existing_player.is_spectator
    );
  END IF;

  SELECT COUNT(*)::integer INTO v_active_count
  FROM public.players
  WHERE room_id = v_room.id
    AND is_spectator = false;

  IF NOT COALESCE(p_as_spectator, false) AND v_active_count >= 4 THEN
    RAISE EXCEPTION 'SALA_LLENA' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.players (
    room_id,
    user_id,
    display_name,
    avatar_url,
    faction_id,
    color_hex,
    team_slot,
    is_spectator,
    is_host,
    ready
  )
  VALUES (
    v_room.id,
    v_uid,
    trim(p_display_name),
    COALESCE(p_avatar_url, ''),
    COALESCE(NULLIF(trim(p_faction_id), ''), 'deathwatch'),
    COALESCE(NULLIF(trim(p_color_hex), ''), '#ffb340'),
    0,
    COALESCE(p_as_spectator, false),
    false,
    false
  )
  RETURNING id INTO v_player_id;

  IF NOT COALESCE(p_as_spectator, false) AND jsonb_typeof(p_operatives) = 'array' THEN
    FOR v_item IN SELECT value FROM jsonb_array_elements(p_operatives) LOOP
      INSERT INTO public.operatives (
        room_id,
        player_id,
        template_id,
        custom_name,
        role,
        max_wounds,
        base_apl,
        portrait_url,
        sort_order
      )
      VALUES (
        v_room.id,
        v_player_id,
        COALESCE(v_item->>'templateId', 'operative-' || v_idx),
        COALESCE(NULLIF(trim(v_item->>'customName'), ''), 'Agente ' || (v_idx + 1)),
        COALESCE(v_item->>'role', 'Operativo'),
        GREATEST(1, COALESCE((v_item->>'maxWounds')::integer, 10)),
        GREATEST(1, LEAST(6, COALESCE((v_item->>'baseApl')::integer, 2))),
        COALESCE(v_item->>'portraitUrl', ''),
        COALESCE((v_item->>'sortOrder')::integer, v_idx)
      );
      v_idx := v_idx + 1;
    END LOOP;
  END IF;

  INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
  VALUES (
    v_room.id,
    v_player_id,
    v_room.round,
    'system',
    trim(p_display_name) || CASE WHEN COALESCE(p_as_spectator, false) THEN ' entro como espectador.' ELSE ' se unio a la sala.' END,
    jsonb_build_object('isSpectator', COALESCE(p_as_spectator, false))
  );

  RETURN jsonb_build_object(
    'roomId', v_room.id,
    'playerId', v_player_id,
    'code', v_room.code,
    'isSpectator', COALESCE(p_as_spectator, false)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.set_player_operatives(
  p_room_id uuid,
  p_player_id uuid,
  p_faction_id text,
  p_operatives jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_player public.players%ROWTYPE;
  v_item jsonb;
  v_idx integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_player
  FROM public.players
  WHERE id = p_player_id
    AND room_id = p_room_id
    AND user_id = v_uid
    AND is_spectator = false;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'FORBIDDEN_SPECTATOR' USING ERRCODE = '42501';
  END IF;

  UPDATE public.players
  SET faction_id = COALESCE(NULLIF(trim(p_faction_id), ''), faction_id)
  WHERE id = p_player_id;

  DELETE FROM public.operatives
  WHERE room_id = p_room_id
    AND player_id = p_player_id;

  IF jsonb_typeof(p_operatives) = 'array' THEN
    FOR v_item IN SELECT value FROM jsonb_array_elements(p_operatives) LOOP
      INSERT INTO public.operatives (
        room_id,
        player_id,
        template_id,
        custom_name,
        role,
        max_wounds,
        base_apl,
        portrait_url,
        sort_order
      )
      VALUES (
        p_room_id,
        p_player_id,
        COALESCE(v_item->>'templateId', 'operative-' || v_idx),
        COALESCE(NULLIF(trim(v_item->>'customName'), ''), 'Agente ' || (v_idx + 1)),
        COALESCE(v_item->>'role', 'Operativo'),
        GREATEST(1, COALESCE((v_item->>'maxWounds')::integer, 10)),
        GREATEST(1, LEAST(6, COALESCE((v_item->>'baseApl')::integer, 2))),
        COALESCE(v_item->>'portraitUrl', ''),
        COALESCE((v_item->>'sortOrder')::integer, v_idx)
      );
      v_idx := v_idx + 1;
    END LOOP;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.roll_kill_team_initiative(
  p_room_id uuid,
  p_player_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_room public.rooms%ROWTYPE;
  v_target public.players%ROWTYPE;
  v_roll integer;
  v_max_roll integer;
  v_top_count integer;
  v_winner_id uuid;
  v_winner_name text;
  v_pending_count integer;
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_room_player(p_room_id) THEN
    RAISE EXCEPTION 'FORBIDDEN_SPECTATOR' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ROOM_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF p_player_id IS NOT NULL THEN
    SELECT * INTO v_target
    FROM public.players
    WHERE id = p_player_id AND room_id = p_room_id AND is_spectator = false;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'PLAYER_NOT_FOUND' USING ERRCODE = 'P0002';
    END IF;

    SELECT COUNT(*)::integer INTO v_pending_count
    FROM public.players
    WHERE room_id = p_room_id AND is_spectator = false AND initiative_roll IS NULL;

    IF v_pending_count = 0 AND v_room.initiative_player_id IS NULL THEN
      UPDATE public.players
      SET initiative_roll = NULL
      WHERE room_id = p_room_id AND is_spectator = false;
    END IF;

    v_roll := abs(('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::int) % 6 + 1;
    UPDATE public.players SET initiative_roll = v_roll WHERE id = v_target.id;

    INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
    VALUES (
      p_room_id,
      v_target.id,
      v_room.round,
      'initiative',
      v_target.display_name || ' lanzo iniciativa: ' || v_roll || '.',
      jsonb_build_object('roll', v_roll)
    );
  ELSE
    FOR v_target IN
      SELECT * FROM public.players
      WHERE room_id = p_room_id AND is_spectator = false
      ORDER BY team_slot ASC
    LOOP
      v_roll := abs(('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::int) % 6 + 1;
      UPDATE public.players SET initiative_roll = v_roll WHERE id = v_target.id;
    END LOOP;
  END IF;

  SELECT COUNT(*)::integer INTO v_pending_count
  FROM public.players
  WHERE room_id = p_room_id AND is_spectator = false AND initiative_roll IS NULL;

  IF v_pending_count = 0 THEN
    SELECT MAX(initiative_roll) INTO v_max_roll
    FROM public.players
    WHERE room_id = p_room_id AND is_spectator = false;

    SELECT COUNT(*)::integer INTO v_top_count
    FROM public.players
    WHERE room_id = p_room_id AND is_spectator = false AND initiative_roll = v_max_roll;

    IF v_top_count = 1 THEN
      SELECT id, display_name INTO v_winner_id, v_winner_name
      FROM public.players
      WHERE room_id = p_room_id AND is_spectator = false AND initiative_roll = v_max_roll
      LIMIT 1;

      UPDATE public.rooms
      SET initiative_player_id = v_winner_id,
          active_player_id = COALESCE(active_player_id, v_winner_id)
      WHERE id = p_room_id;

      INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
      VALUES (
        p_room_id,
        v_winner_id,
        v_room.round,
        'initiative',
        v_winner_name || ' gana la iniciativa con ' || v_max_roll || '.',
        jsonb_build_object('winnerId', v_winner_id, 'roll', v_max_roll)
      );
    ELSE
      UPDATE public.rooms SET initiative_player_id = NULL WHERE id = p_room_id;
      INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
      VALUES (
        p_room_id,
        NULL,
        v_room.round,
        'initiative',
        'Empate de iniciativa en ' || v_max_roll || '. Repitan tirada.',
        jsonb_build_object('tiedRoll', v_max_roll)
      );
    END IF;
  END IF;

  RETURN jsonb_build_object('winnerId', v_winner_id, 'pending', v_pending_count);
END;
$$;

CREATE OR REPLACE FUNCTION public.start_kill_team_match(
  p_room_id uuid,
  p_actor_player_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_room public.rooms%ROWTYPE;
  v_first_active uuid;
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_room_player(p_room_id) THEN
    RAISE EXCEPTION 'FORBIDDEN_SPECTATOR' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ROOM_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  SELECT id INTO v_first_active
  FROM public.players
  WHERE room_id = p_room_id AND is_spectator = false
  ORDER BY team_slot ASC
  LIMIT 1;

  v_first_active := COALESCE(v_room.initiative_player_id, v_room.active_player_id, v_first_active);

  UPDATE public.players
  SET command_points = CASE WHEN command_points = 0 THEN 3 ELSE command_points END
  WHERE room_id = p_room_id AND is_spectator = false;

  UPDATE public.rooms
  SET status = 'playing',
      round = 1,
      phase = 'strategy',
      active_player_id = v_first_active
  WHERE id = p_room_id;

  INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
  VALUES (
    p_room_id,
    p_actor_player_id,
    1,
    'round',
    'Partida iniciada. Punto de Inflexion 1.',
    '{}'::jsonb
  );

  RETURN jsonb_build_object('roomId', p_room_id, 'activePlayerId', v_first_active);
END;
$$;

CREATE OR REPLACE FUNCTION public.advance_turning_point(
  p_room_id uuid,
  p_actor_player_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_room public.rooms%ROWTYPE;
  v_next_round integer;
  v_active_count integer;
  v_player public.players%ROWTYPE;
  v_cp_gain integer;
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_room_player(p_room_id) THEN
    RAISE EXCEPTION 'FORBIDDEN_SPECTATOR' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ROOM_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  v_next_round := v_room.round + 1;

  UPDATE public.operatives
  SET activated = false,
      reacted = false,
      ap_spent = 0,
      medic_saved_this_round = false
  WHERE room_id = p_room_id;

  SELECT COUNT(*)::integer INTO v_active_count
  FROM public.players
  WHERE room_id = p_room_id AND is_spectator = false;

  FOR v_player IN
    SELECT * FROM public.players
    WHERE room_id = p_room_id AND is_spectator = false
    ORDER BY team_slot ASC
  LOOP
    IF v_next_round <= 1 THEN
      v_cp_gain := 1;
    ELSIF v_active_count <= 2 THEN
      v_cp_gain := CASE WHEN v_player.id = v_room.initiative_player_id THEN 1 ELSE 2 END;
    ELSE
      v_cp_gain := 1;
    END IF;

    UPDATE public.players
    SET command_points = command_points + v_cp_gain
    WHERE id = v_player.id;
  END LOOP;

  UPDATE public.rooms
  SET round = v_next_round,
      phase = 'strategy',
      active_operative_id = NULL,
      active_player_id = COALESCE(v_room.initiative_player_id, v_room.active_player_id)
  WHERE id = p_room_id;

  INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
  VALUES (
    p_room_id,
    p_actor_player_id,
    v_next_round,
    'round',
    'Comienza el Punto de Inflexion ' || v_next_round || '.',
    jsonb_build_object('round', v_next_round, 'activePlayers', v_active_count)
  );

  RETURN jsonb_build_object('round', v_next_round);
END;
$$;

CREATE OR REPLACE FUNCTION public.resolve_combat_roll_tx(
  p_combat_id uuid,
  p_actor_player_id uuid,
  p_defense_dice jsonb,
  p_melee_pairs jsonb,
  p_resolved_damage integer,
  p_has_critical_banner text,
  p_status text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_combat public.combat_rolls%ROWTYPE;
  v_room public.rooms%ROWTYPE;
  v_def_op public.operatives%ROWTYPE;
  v_atk_op public.operatives%ROWTYPE;
  v_new_def_dmg integer;
  v_hot_dmg integer := 0;
  v_new_atk_dmg integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_combat FROM public.combat_rolls WHERE id = p_combat_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'COMBAT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.players p
    WHERE p.room_id = v_combat.room_id
      AND p.user_id = v_uid
      AND p.is_spectator = false
      AND p.id IN (v_combat.attacker_player_id, v_combat.defender_player_id)
  ) THEN
    RAISE EXCEPTION 'FORBIDDEN_SPECTATOR' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_room FROM public.rooms WHERE id = v_combat.room_id;

  UPDATE public.combat_rolls
  SET defense_dice = COALESCE(p_defense_dice, defense_dice),
      melee_pairs = COALESCE(p_melee_pairs, melee_pairs),
      resolved_damage = GREATEST(0, COALESCE(p_resolved_damage, 0)),
      has_critical_banner = p_has_critical_banner,
      status = CASE WHEN p_status IN ('rolling', 'defense_ready', 'resolved') THEN p_status ELSE status END
  WHERE id = p_combat_id;

  IF p_status = 'resolved' AND v_combat.status <> 'resolved' THEN
    IF GREATEST(0, COALESCE(p_resolved_damage, 0)) > 0 THEN
      SELECT * INTO v_def_op FROM public.operatives WHERE id = v_combat.defender_operative_id FOR UPDATE;
      IF FOUND THEN
        v_new_def_dmg := LEAST(v_def_op.max_wounds, v_def_op.damage + GREATEST(0, p_resolved_damage));

        INSERT INTO public.undo_stack (room_id, player_id, label, table_name, record_id, previous_state)
        VALUES (
          v_combat.room_id,
          v_def_op.player_id,
          'Combate: ' || v_def_op.custom_name,
          'operatives',
          v_def_op.id,
          jsonb_build_object(
            'damage', v_def_op.damage,
            'aplModifier', v_def_op.apl_modifier,
            'apSpent', v_def_op.ap_spent,
            'orderState', v_def_op.order_state,
            'activated', v_def_op.activated,
            'reacted', v_def_op.reacted,
            'medicSavedThisRound', v_def_op.medic_saved_this_round,
            'customName', v_def_op.custom_name
          )
        );

        UPDATE public.operatives SET damage = v_new_def_dmg WHERE id = v_def_op.id;

        INSERT INTO public.action_logs (room_id, player_id, operative_id, round, kind, summary, payload)
        VALUES (
          v_combat.room_id,
          p_actor_player_id,
          v_def_op.id,
          v_room.round,
          CASE WHEN v_new_def_dmg >= v_def_op.max_wounds THEN 'incapacitated' ELSE 'combat' END,
          v_combat.weapon_name || ' infligio ' || p_resolved_damage || ' de dano a ' || v_def_op.custom_name ||
            CASE WHEN v_new_def_dmg >= v_def_op.max_wounds THEN ' (INCAPACITADO).' ELSE '.' END,
          jsonb_build_object('combatId', p_combat_id, 'damage', p_resolved_damage)
        );
      END IF;
    ELSE
      INSERT INTO public.action_logs (room_id, player_id, operative_id, round, kind, summary, payload)
      VALUES (
        v_combat.room_id,
        p_actor_player_id,
        v_combat.defender_operative_id,
        v_room.round,
        'combat',
        v_combat.weapon_name || ' fue bloqueado sin dano.',
        jsonb_build_object('combatId', p_combat_id, 'damage', 0)
      );
    END IF;

    IF v_combat.hot_roll IS NOT NULL AND COALESCE((v_combat.hot_roll->>'triggered')::boolean, false) THEN
      v_hot_dmg := GREATEST(0, COALESCE((v_combat.hot_roll->>'selfDamage')::integer, 0));
      IF v_hot_dmg > 0 THEN
        SELECT * INTO v_atk_op FROM public.operatives WHERE id = v_combat.attacker_operative_id FOR UPDATE;
        IF FOUND THEN
          v_new_atk_dmg := LEAST(v_atk_op.max_wounds, v_atk_op.damage + v_hot_dmg);
          UPDATE public.operatives SET damage = v_new_atk_dmg WHERE id = v_atk_op.id;

          INSERT INTO public.action_logs (room_id, player_id, operative_id, round, kind, summary, payload)
          VALUES (
            v_combat.room_id,
            v_atk_op.player_id,
            v_atk_op.id,
            v_room.round,
            CASE WHEN v_new_atk_dmg >= v_atk_op.max_wounds THEN 'incapacitated' ELSE 'damage' END,
            'Sobrecalentamiento: ' || v_atk_op.custom_name || ' sufrio ' || v_hot_dmg || ' de dano.',
            jsonb_build_object('combatId', p_combat_id, 'selfDamage', v_hot_dmg)
          );
        END IF;
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object('combatId', p_combat_id, 'status', p_status, 'hotDamage', v_hot_dmg);
END;
$$;

CREATE OR REPLACE FUNCTION public.rematch_kill_team_room(
  p_room_id uuid,
  p_actor_player_id uuid,
  p_skip_vs boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_room public.rooms%ROWTYPE;
  v_winner public.players%ROWTYPE;
  v_summary jsonb;
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_room_player(p_room_id) THEN
    RAISE EXCEPTION 'FORBIDDEN_SPECTATOR' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ROOM_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  SELECT * INTO v_winner
  FROM public.players
  WHERE room_id = p_room_id AND is_spectator = false
  ORDER BY victory_points DESC, team_slot ASC
  LIMIT 1;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'displayName', p.display_name,
        'factionId', p.faction_id,
        'colorHex', p.color_hex,
        'vp', p.victory_points,
        'eliminatedCount', (
          SELECT COUNT(*)::integer
          FROM public.operatives o
          WHERE o.player_id = p.id AND o.damage >= o.max_wounds
        )
      )
      ORDER BY p.victory_points DESC, p.team_slot ASC
    ),
    '[]'::jsonb
  ) INTO v_summary
  FROM public.players p
  WHERE p.room_id = p_room_id AND p.is_spectator = false;

  IF v_winner.id IS NOT NULL THEN
    INSERT INTO public.match_history (
      room_code,
      mode,
      team_format,
      rounds_played,
      winner_name,
      winner_faction_id,
      players_summary
    )
    VALUES (
      v_room.code,
      v_room.mode,
      v_room.team_format,
      GREATEST(1, v_room.round),
      v_winner.display_name,
      v_winner.faction_id,
      v_summary
    );
  END IF;

  UPDATE public.players
  SET victory_points = 0,
      vp_breakdown = '{"critOp":0,"tacOp":0,"killOp":0,"primaryOp":0}'::jsonb,
      command_points = CASE WHEN COALESCE(p_skip_vs, false) THEN 3 ELSE 0 END,
      initiative_roll = NULL,
      ready = false
  WHERE room_id = p_room_id AND is_spectator = false;

  UPDATE public.operatives
  SET damage = 0,
      apl_modifier = 0,
      ap_spent = 0,
      order_state = 'conceal',
      activated = false,
      reacted = false,
      medic_saved_this_round = false
  WHERE room_id = p_room_id;

  DELETE FROM public.undo_stack WHERE room_id = p_room_id;
  DELETE FROM public.combat_rolls WHERE room_id = p_room_id;

  UPDATE public.rooms
  SET status = CASE WHEN COALESCE(p_skip_vs, false) THEN 'playing' ELSE 'vs' END,
      phase = 'strategy',
      round = 1,
      active_player_id = NULL,
      active_operative_id = NULL,
      initiative_player_id = NULL
  WHERE id = p_room_id;

  INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
  VALUES (
    p_room_id,
    p_actor_player_id,
    1,
    'system',
    'Revancha iniciada. Marcadores y heridas reiniciados.',
    jsonb_build_object('skipVs', COALESCE(p_skip_vs, false))
  );

  RETURN jsonb_build_object('roomId', p_room_id, 'status', CASE WHEN COALESCE(p_skip_vs, false) THEN 'playing' ELSE 'vs' END);
END;
$$;

CREATE OR REPLACE FUNCTION public.review_rules_queue_item(
  p_queue_id uuid,
  p_decision text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_item public.rules_review_queue%ROWTYPE;
  v_current public.rules_versions%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = '42501';
  END IF;

  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'INVALID_DECISION' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_item FROM public.rules_review_queue WHERE id = p_queue_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'QUEUE_ITEM_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.rules_review_queue
  SET status = p_decision,
      reviewed_at = now(),
      reviewed_by = v_uid
  WHERE id = p_queue_id;

  IF p_decision = 'approved' THEN
    SELECT * INTO v_current
    FROM public.rules_versions
    WHERE is_active = true
    ORDER BY updated_at DESC
    LIMIT 1;

    UPDATE public.rules_versions SET is_active = false WHERE is_active = true;

    INSERT INTO public.rules_versions (
      version,
      source,
      content_hash,
      snapshot_payload,
      previous_version,
      previous_payload,
      notes,
      is_active
    )
    VALUES (
      v_item.target_version,
      'Warhammer Community',
      COALESCE(v_item.diff_payload->>'hash', ''),
      COALESCE(v_item.diff_payload->'after', v_current.snapshot_payload, '{}'::jsonb),
      v_current.version,
      v_current.snapshot_payload,
      'Aprobado en revision: ' || v_item.title,
      true
    )
    ON CONFLICT (version) DO UPDATE
    SET is_active = true,
        notes = EXCLUDED.notes,
        snapshot_payload = EXCLUDED.snapshot_payload,
        previous_version = EXCLUDED.previous_version,
        previous_payload = EXCLUDED.previous_payload,
        updated_at = now();
  END IF;

  RETURN jsonb_build_object('id', p_queue_id, 'status', p_decision);
END;
$$;

CREATE OR REPLACE FUNCTION public.revert_rules_version()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_current public.rules_versions%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_current
  FROM public.rules_versions
  WHERE is_active = true
  ORDER BY updated_at DESC
  LIMIT 1;

  IF NOT FOUND OR v_current.previous_version IS NULL THEN
    RAISE EXCEPTION 'NO_PREVIOUS_VERSION' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.rules_versions SET is_active = false WHERE is_active = true;

  UPDATE public.rules_versions
  SET is_active = true,
      notes = 'Revertido desde ' || v_current.version
  WHERE version = v_current.previous_version;

  RETURN jsonb_build_object('revertedTo', v_current.previous_version);
END;
$$;

-- ============================================================================
-- 4. Row Level Security (RLS)
-- ============================================================================

ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.operatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.action_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.combat_rolls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.undo_stack ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.match_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rules_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rules_review_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS rooms_select_policy ON public.rooms;
CREATE POLICY rooms_select_policy ON public.rooms
  FOR SELECT TO authenticated
  USING (public.is_room_member(id) OR host_user_id = auth.uid());

DROP POLICY IF EXISTS rooms_insert_policy ON public.rooms;
CREATE POLICY rooms_insert_policy ON public.rooms
  FOR INSERT TO authenticated
  WITH CHECK (host_user_id = auth.uid());

DROP POLICY IF EXISTS rooms_update_policy ON public.rooms;
CREATE POLICY rooms_update_policy ON public.rooms
  FOR UPDATE TO authenticated
  USING (public.is_active_room_player(id))
  WITH CHECK (public.is_active_room_player(id));

DROP POLICY IF EXISTS rooms_delete_policy ON public.rooms;
CREATE POLICY rooms_delete_policy ON public.rooms
  FOR DELETE TO authenticated
  USING (host_user_id = auth.uid());

DROP POLICY IF EXISTS players_select_policy ON public.players;
CREATE POLICY players_select_policy ON public.players
  FOR SELECT TO authenticated
  USING (public.is_room_member(room_id));

DROP POLICY IF EXISTS players_insert_policy ON public.players;
CREATE POLICY players_insert_policy ON public.players
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND (is_spectator = true OR public.active_player_count(room_id) < 4)
  );

DROP POLICY IF EXISTS players_update_policy ON public.players;
CREATE POLICY players_update_policy ON public.players
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND is_spectator = false)
  WITH CHECK (user_id = auth.uid() AND is_spectator = false);

DROP POLICY IF EXISTS players_delete_policy ON public.players;
CREATE POLICY players_delete_policy ON public.players
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS operatives_select_policy ON public.operatives;
CREATE POLICY operatives_select_policy ON public.operatives
  FOR SELECT TO authenticated
  USING (public.is_room_member(room_id));

DROP POLICY IF EXISTS operatives_insert_policy ON public.operatives;
CREATE POLICY operatives_insert_policy ON public.operatives
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.players p
      WHERE p.id = operatives.player_id
        AND p.room_id = operatives.room_id
        AND p.user_id = auth.uid()
        AND p.is_spectator = false
    )
  );

DROP POLICY IF EXISTS operatives_update_policy ON public.operatives;
CREATE POLICY operatives_update_policy ON public.operatives
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.players p
      WHERE p.id = operatives.player_id
        AND p.user_id = auth.uid()
        AND p.is_spectator = false
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.players p
      WHERE p.id = operatives.player_id
        AND p.user_id = auth.uid()
        AND p.is_spectator = false
    )
  );

DROP POLICY IF EXISTS operatives_delete_policy ON public.operatives;
CREATE POLICY operatives_delete_policy ON public.operatives
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.players p
      WHERE p.id = operatives.player_id
        AND p.user_id = auth.uid()
        AND p.is_spectator = false
    )
  );

DROP POLICY IF EXISTS action_logs_select_policy ON public.action_logs;
CREATE POLICY action_logs_select_policy ON public.action_logs
  FOR SELECT TO authenticated
  USING (public.is_room_member(room_id));

DROP POLICY IF EXISTS action_logs_insert_policy ON public.action_logs;
CREATE POLICY action_logs_insert_policy ON public.action_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_active_room_player(room_id));

DROP POLICY IF EXISTS combat_rolls_select_policy ON public.combat_rolls;
CREATE POLICY combat_rolls_select_policy ON public.combat_rolls
  FOR SELECT TO authenticated
  USING (public.is_room_member(room_id));

DROP POLICY IF EXISTS combat_rolls_insert_policy ON public.combat_rolls;
CREATE POLICY combat_rolls_insert_policy ON public.combat_rolls
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_active_room_player(room_id)
    AND EXISTS (
      SELECT 1 FROM public.players p
      WHERE p.id = combat_rolls.attacker_player_id
        AND p.user_id = auth.uid()
        AND p.is_spectator = false
    )
  );

DROP POLICY IF EXISTS combat_rolls_update_policy ON public.combat_rolls;
CREATE POLICY combat_rolls_update_policy ON public.combat_rolls
  FOR UPDATE TO authenticated
  USING (
    public.is_active_room_player(room_id)
    AND EXISTS (
      SELECT 1 FROM public.players p
      WHERE p.id IN (combat_rolls.attacker_player_id, combat_rolls.defender_player_id)
        AND p.user_id = auth.uid()
        AND p.is_spectator = false
    )
  )
  WITH CHECK (public.is_active_room_player(room_id));

DROP POLICY IF EXISTS undo_stack_select_policy ON public.undo_stack;
CREATE POLICY undo_stack_select_policy ON public.undo_stack
  FOR SELECT TO authenticated
  USING (public.is_room_member(room_id));

DROP POLICY IF EXISTS undo_stack_insert_policy ON public.undo_stack;
CREATE POLICY undo_stack_insert_policy ON public.undo_stack
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.players p
      WHERE p.id = undo_stack.player_id
        AND p.room_id = undo_stack.room_id
        AND p.user_id = auth.uid()
        AND p.is_spectator = false
    )
  );

DROP POLICY IF EXISTS undo_stack_delete_policy ON public.undo_stack;
CREATE POLICY undo_stack_delete_policy ON public.undo_stack
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.players p
      WHERE p.id = undo_stack.player_id
        AND p.user_id = auth.uid()
        AND p.is_spectator = false
    )
  );

DROP POLICY IF EXISTS match_history_select_policy ON public.match_history;
CREATE POLICY match_history_select_policy ON public.match_history
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS match_history_insert_policy ON public.match_history;
CREATE POLICY match_history_insert_policy ON public.match_history
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.rooms r
      JOIN public.players p ON p.room_id = r.id
      WHERE r.code = match_history.room_code
        AND p.user_id = auth.uid()
        AND p.is_spectator = false
    )
  );

DROP POLICY IF EXISTS rules_versions_select_policy ON public.rules_versions;
CREATE POLICY rules_versions_select_policy ON public.rules_versions
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS rules_review_queue_select_policy ON public.rules_review_queue;
CREATE POLICY rules_review_queue_select_policy ON public.rules_review_queue
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS rules_review_queue_update_policy ON public.rules_review_queue;
CREATE POLICY rules_review_queue_update_policy ON public.rules_review_queue
  FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (status IN ('pending', 'approved', 'rejected', 'reverted'));

-- ============================================================================
-- 5. Permisos de API y publicacion supabase_realtime
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    GRANT USAGE ON SCHEMA public TO anon, authenticated;
    GRANT SELECT ON public.rules_versions TO anon, authenticated;
    GRANT SELECT, INSERT, UPDATE, DELETE ON
      public.rooms,
      public.players,
      public.operatives,
      public.action_logs,
      public.combat_rolls,
      public.undo_stack,
      public.match_history,
      public.rules_review_queue
    TO authenticated;

    GRANT EXECUTE ON FUNCTION
      public.create_kill_team_room(text, text, text, text, integer, text, text, text, text, jsonb),
      public.join_kill_team_room(text, text, text, text, text, boolean, jsonb),
      public.set_player_operatives(uuid, uuid, text, jsonb),
      public.roll_kill_team_initiative(uuid, uuid),
      public.start_kill_team_match(uuid, uuid),
      public.advance_turning_point(uuid, uuid),
      public.resolve_combat_roll_tx(uuid, uuid, jsonb, jsonb, integer, text, text),
      public.rematch_kill_team_room(uuid, uuid, boolean),
      public.review_rules_queue_item(uuid, text),
      public.revert_rules_version()
    TO authenticated;
  END IF;
END $$;

ALTER TABLE public.rooms REPLICA IDENTITY FULL;
ALTER TABLE public.players REPLICA IDENTITY FULL;
ALTER TABLE public.operatives REPLICA IDENTITY FULL;
ALTER TABLE public.action_logs REPLICA IDENTITY FULL;
ALTER TABLE public.combat_rolls REPLICA IDENTITY FULL;

DO $$
DECLARE
  v_all_tables boolean;
  v_table text;
  v_tables text[] := ARRAY['rooms', 'players', 'operatives', 'action_logs', 'combat_rolls'];
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    SELECT puballtables INTO v_all_tables
    FROM pg_publication
    WHERE pubname = 'supabase_realtime';

    IF NOT COALESCE(v_all_tables, false) THEN
      FOREACH v_table IN ARRAY v_tables LOOP
        IF NOT EXISTS (
          SELECT 1
          FROM pg_publication_tables
          WHERE pubname = 'supabase_realtime'
            AND schemaname = 'public'
            AND tablename = v_table
        ) THEN
          EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', v_table);
        END IF;
      END LOOP;
    END IF;
  END IF;
END $$;

-- ============================================================================
-- 6. Semilla inicial de version de reglas (KT24-2026.12)
-- ============================================================================

INSERT INTO public.rules_versions (
  version,
  source,
  content_hash,
  snapshot_payload,
  notes,
  is_active
)
VALUES (
  'KT24-2026.12',
  'Warhammer Community',
  'seed-kt24-2026-12',
  jsonb_build_object(
    'edition', 'Kill Team 2024 (3a Edicion)',
    'downloadsUrl', 'https://www.warhammer-community.com/en-gb/downloads/kill-team/',
    'turningPoints', 4,
    'startingCp', 2,
    'round1Cp', 1,
    'duelCp', jsonb_build_object('initiative', 1, 'rival', 2),
    'multiplayerCp', 1
  ),
  'Semilla inicial oficial KT24-2026.12 desde Warhammer Community.',
  true
)
ON CONFLICT (version) DO NOTHING;

-- ============================================================================
-- 7. Limpieza programada de salas viejas (>24h) via pg_cron si existe
-- ============================================================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron')
     AND EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'cron') THEN
    IF NOT EXISTS (
      SELECT 1 FROM cron.job WHERE jobname = 'cleanup-stale-kill-team-rooms'
    ) THEN
      PERFORM cron.schedule(
        'cleanup-stale-kill-team-rooms',
        '0 * * * *',
        $cmd$DELETE FROM public.rooms WHERE updated_at < now() - interval '24 hours';$cmd$
      );
    END IF;
  END IF;
END $$;
