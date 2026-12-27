-- El historial se guarda al terminar la partida, no al pedir la revancha.
-- La sala recuerda su registro: así no se duplica y recoge los PV que llegan justo después del final.

ALTER TABLE public.rooms
  ADD COLUMN IF NOT EXISTS history_id uuid REFERENCES public.match_history(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.save_match_history(p_room_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room public.rooms%ROWTYPE;
  v_winner public.players%ROWTYPE;
  v_summary jsonb;
  v_history_id uuid;
BEGIN
  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;

  SELECT * INTO v_winner
  FROM public.players
  WHERE room_id = p_room_id AND is_spectator = false
  ORDER BY victory_points DESC, team_slot ASC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT jsonb_agg(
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
  ) INTO v_summary
  FROM public.players p
  WHERE p.room_id = p_room_id AND p.is_spectator = false;

  IF v_room.history_id IS NOT NULL THEN
    UPDATE public.match_history
    SET rounds_played = GREATEST(1, v_room.round),
        winner_name = v_winner.display_name,
        winner_faction_id = v_winner.faction_id,
        players_summary = v_summary
    WHERE id = v_room.history_id;
    RETURN;
  END IF;

  INSERT INTO public.match_history (
    room_code, mode, team_format, rounds_played, winner_name, winner_faction_id, players_summary
  )
  VALUES (
    v_room.code,
    v_room.mode,
    v_room.team_format,
    GREATEST(1, v_room.round),
    v_winner.display_name,
    v_winner.faction_id,
    v_summary
  )
  RETURNING id INTO v_history_id;

  UPDATE public.rooms SET history_id = v_history_id WHERE id = p_room_id;
END;
$$;

REVOKE ALL ON FUNCTION public.save_match_history(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.save_finished_room()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.save_match_history(NEW.id);
  RETURN NULL;
END;
$$;

CREATE OR REPLACE TRIGGER trg_save_finished_room
  AFTER UPDATE OF status ON public.rooms
  FOR EACH ROW
  WHEN (NEW.status = 'finished' AND OLD.status IS DISTINCT FROM 'finished')
  EXECUTE FUNCTION public.save_finished_room();

-- El punto extra por bajas lo escribe cada teléfono al ver la partida terminada.
CREATE OR REPLACE FUNCTION public.refresh_finished_room()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.rooms
    WHERE id = NEW.room_id AND status = 'finished' AND history_id IS NOT NULL
  ) THEN
    PERFORM public.save_match_history(NEW.room_id);
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE TRIGGER trg_refresh_finished_room
  AFTER UPDATE OF victory_points ON public.players
  FOR EACH ROW
  WHEN (NEW.victory_points IS DISTINCT FROM OLD.victory_points)
  EXECUTE FUNCTION public.refresh_finished_room();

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
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_room_player(p_room_id) THEN
    RAISE EXCEPTION 'FORBIDDEN_SPECTATOR' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_room FROM public.rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ROOM_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  -- Lo terminado ya se guardó solo; esto cubre las partidas que terminaron antes de esta migración.
  IF v_room.status = 'finished' AND v_room.history_id IS NULL THEN
    PERFORM public.save_match_history(p_room_id);
  END IF;
  -- Se suelta antes de poner los marcadores en cero, para que no cambien lo guardado.
  UPDATE public.rooms SET history_id = NULL WHERE id = p_room_id;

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
