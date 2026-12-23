-- Correcciones de la partida del 22 de diciembre:
-- el golpe se apunta a quien atacó, la réplica se aplica sola y los PM llegan después de la iniciativa.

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
  v_reply_dmg integer := 0;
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
          v_combat.attacker_player_id,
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
        v_combat.attacker_player_id,
        v_combat.defender_operative_id,
        v_room.round,
        'combat',
        v_combat.weapon_name || ' fue bloqueado sin daño.',
        jsonb_build_object('combatId', p_combat_id, 'damage', 0)
      );
    END IF;

    IF v_combat.mode = 'fight' THEN
      SELECT COALESCE(SUM((step->>'damageDealt')::integer), 0) INTO v_reply_dmg
      FROM jsonb_array_elements(
        CASE WHEN jsonb_typeof(COALESCE(p_melee_pairs, v_combat.melee_pairs)) = 'array'
          THEN COALESCE(p_melee_pairs, v_combat.melee_pairs) ELSE '[]'::jsonb END
      ) AS step
      WHERE step->>'actor' = 'defender' AND step->>'action' <> 'block';

      IF v_reply_dmg > 0 THEN
        SELECT * INTO v_atk_op FROM public.operatives WHERE id = v_combat.attacker_operative_id FOR UPDATE;
        IF FOUND THEN
          v_new_atk_dmg := LEAST(v_atk_op.max_wounds, v_atk_op.damage + v_reply_dmg);
          UPDATE public.operatives SET damage = v_new_atk_dmg WHERE id = v_atk_op.id;

          INSERT INTO public.action_logs (room_id, player_id, operative_id, round, kind, summary, payload)
          VALUES (
            v_combat.room_id,
            v_combat.defender_player_id,
            v_atk_op.id,
            v_room.round,
            CASE WHEN v_new_atk_dmg >= v_atk_op.max_wounds THEN 'incapacitated' ELSE 'damage' END,
            'Réplica: ' || v_atk_op.custom_name || ' sufrió ' || v_reply_dmg || ' de daño' ||
              CASE WHEN v_new_atk_dmg >= v_atk_op.max_wounds THEN ' (INCAPACITADO).' ELSE '.' END,
            jsonb_build_object('combatId', p_combat_id, 'replyDamage', v_reply_dmg)
          );
        END IF;
      END IF;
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

  -- La ronda empieza sin iniciativa ni turno: los PM se dan cuando se sabe quién la tiene.
  UPDATE public.players SET initiative_roll = NULL WHERE room_id = p_room_id AND is_spectator = false;

  UPDATE public.rooms
  SET round = v_next_round,
      phase = 'strategy',
      active_operative_id = NULL,
      active_player_id = NULL,
      initiative_player_id = NULL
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

CREATE OR REPLACE FUNCTION public.grant_round_cp(
  p_room_id uuid,
  p_starter_player_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room public.rooms%ROWTYPE;
  v_holder uuid;
  v_active_count integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_active_room_player(p_room_id) THEN
    RAISE EXCEPTION 'FORBIDDEN_SPECTATOR' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ROOM_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.players
    WHERE id = p_starter_player_id AND room_id = p_room_id AND is_spectator = false
  ) THEN
    RAISE EXCEPTION 'PLAYER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  v_holder := COALESCE(v_room.initiative_player_id, p_starter_player_id);
  UPDATE public.rooms SET initiative_player_id = v_holder WHERE id = p_room_id;

  -- La primera ronda ya se cobró al empezar; las demás, una sola vez.
  IF v_room.round <= 1 OR EXISTS (
    SELECT 1 FROM public.action_logs
    WHERE room_id = p_room_id AND round = v_room.round AND kind = 'cp' AND payload ? 'roundCp'
  ) THEN
    RETURN jsonb_build_object('granted', false);
  END IF;

  SELECT COUNT(*)::integer INTO v_active_count
  FROM public.players
  WHERE room_id = p_room_id AND is_spectator = false;

  UPDATE public.players
  SET command_points = command_points + CASE WHEN v_active_count <= 2 AND id <> v_holder THEN 2 ELSE 1 END
  WHERE room_id = p_room_id AND is_spectator = false;

  INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
  VALUES (
    p_room_id,
    v_holder,
    v_room.round,
    'cp',
    CASE WHEN v_active_count <= 2
      THEN 'PM de la ronda: 1 para quien tiene la iniciativa y 2 para el rival.'
      ELSE 'PM de la ronda: 1 para cada jugador.' END,
    jsonb_build_object('roundCp', v_room.round)
  );

  RETURN jsonb_build_object('granted', true);
END;
$$;

REVOKE ALL ON FUNCTION public.grant_round_cp(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.grant_round_cp(uuid, uuid) TO authenticated, service_role;
