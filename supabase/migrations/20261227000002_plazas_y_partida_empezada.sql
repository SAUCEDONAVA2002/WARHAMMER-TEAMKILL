-- Nadie entra a jugar con la partida empezada ni por encima de las plazas del formato.
-- Mirar y volver a la sala siguen permitidos. Quien ya juega en una sala con jugadores de más no se toca.

CREATE OR REPLACE FUNCTION public.team_format_seats(p_team_format text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE WHEN p_team_format = 'duel' THEN 2 ELSE 4 END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_room_player_capacity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room public.rooms%ROWTYPE;
  v_is_entering boolean := true;
  v_active_count integer;
  v_free_slot integer;
BEGIN
  SELECT * INTO v_room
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

  IF TG_OP = 'UPDATE' THEN
    v_is_entering := OLD.is_spectator OR OLD.room_id <> NEW.room_id;
  END IF;

  IF v_is_entering THEN
    IF v_room.status <> 'lobby' THEN
      RAISE EXCEPTION 'PARTIDA_EMPEZADA' USING ERRCODE = 'P0001';
    END IF;

    SELECT COUNT(*)::integer INTO v_active_count
    FROM public.players p
    WHERE p.room_id = NEW.room_id
      AND p.is_spectator = false
      AND p.id <> NEW.id;

    IF v_active_count >= public.team_format_seats(v_room.team_format) THEN
      RAISE EXCEPTION 'SALA_LLENA' USING ERRCODE = 'P0001';
    END IF;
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

  IF v_room.team_format = '2v2' THEN
    NEW.team_group := CASE WHEN NEW.team_slot <= 2 THEN 'A' ELSE 'B' END;
  ELSE
    NEW.team_group := NULL;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.enforce_team_format_seats()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.active_player_count(NEW.id) > public.team_format_seats(NEW.team_format) THEN
    RAISE EXCEPTION 'SALA_LLENA' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_enforce_team_format_seats
  BEFORE UPDATE OF team_format ON public.rooms
  FOR EACH ROW
  WHEN (NEW.team_format IS DISTINCT FROM OLD.team_format)
  EXECUTE FUNCTION public.enforce_team_format_seats();
