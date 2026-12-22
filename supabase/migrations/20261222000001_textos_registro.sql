-- Acentos en los textos del registro. Las funciones no cambian en nada más y conservan sus permisos.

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
    trim(p_display_name) || ' creó la sala ' || v_clean_code || '.',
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
    trim(p_display_name) || CASE WHEN COALESCE(p_as_spectator, false) THEN ' entró como espectador.' ELSE ' se unió a la sala.' END,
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
      v_target.display_name || ' lanzó iniciativa: ' || v_roll || '.',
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
    'Partida iniciada. Punto de Inflexión 1.',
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
    'Comienza el Punto de Inflexión ' || v_next_round || '.',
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
          v_combat.weapon_name || ' infligió ' || p_resolved_damage || ' de daño a ' || v_def_op.custom_name ||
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
        v_combat.weapon_name || ' fue bloqueado sin daño.',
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
            'Sobrecalentamiento: ' || v_atk_op.custom_name || ' sufrió ' || v_hot_dmg || ' de daño.',
            jsonb_build_object('combatId', p_combat_id, 'selfDamage', v_hot_dmg)
          );
        END IF;
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object('combatId', p_combat_id, 'status', p_status, 'hotDamage', v_hot_dmg);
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
      'Aprobado en revisión: ' || v_item.title,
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
