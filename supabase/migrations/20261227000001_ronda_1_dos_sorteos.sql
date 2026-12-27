-- La ronda 1 sortea dos veces: una para la zona de despliegue y otra en la fase de Estrategia.
-- Al resolver cada sorteo se vacían los dados, para que el siguiente empiece con todos por tirar.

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

  -- La ronda 1 lleva dos sorteos: los dados del primero no cuentan para el segundo.
  IF v_room.round <= 1 THEN
    UPDATE public.players SET initiative_roll = NULL WHERE room_id = p_room_id AND is_spectator = false;
  END IF;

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
