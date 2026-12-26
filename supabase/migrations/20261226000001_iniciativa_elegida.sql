-- La iniciativa es de quien empieza la ronda, no de quien ganó la tirada: ese jugador cobra 1 PM y el rival 2.
-- El inicio de cada ronda guarda quién la tenía, porque en un empate decide el otro jugador.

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
    jsonb_build_object('round', v_next_round, 'activePlayers', v_active_count, 'hadInitiative', v_room.initiative_player_id)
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

  -- Quien gana la tirada decide quién tiene la iniciativa: puede dársela al rival.
  UPDATE public.rooms SET initiative_player_id = p_starter_player_id WHERE id = p_room_id;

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
  SET command_points = command_points + CASE WHEN v_active_count <= 2 AND id <> p_starter_player_id THEN 2 ELSE 1 END
  WHERE room_id = p_room_id AND is_spectator = false;

  INSERT INTO public.action_logs (room_id, player_id, round, kind, summary, payload)
  VALUES (
    p_room_id,
    p_starter_player_id,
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
        'Empate de iniciativa en ' || v_max_roll || '.',
        jsonb_build_object('tiedRoll', v_max_roll)
      );
    END IF;
  END IF;

  RETURN jsonb_build_object('winnerId', v_winner_id, 'pending', v_pending_count);
END;
$$;
