-- Marines de Plaga en la sala SCM6U3: Guerrero dentro, Portador del Icono fuera.
-- No reinicia la partida: no toca daño, orden ni estado de los demás agentes.
-- Idempotente: si el Guerrero ya está y el Icono ya salió, no cambia nada.
-- También inserta el Granadero si la migración anterior aún no se aplicó.

-- 1) Granadero, si falta.
INSERT INTO public.operatives (
  room_id, player_id, template_id, custom_name, role,
  max_wounds, base_apl, portrait_url, sort_order
)
SELECT
  p.room_id, p.id, 'bombardier', 'Granadero Marine de Plaga', 'Granadero',
  14, 3, '',
  COALESCE((SELECT MAX(o.sort_order) + 1 FROM public.operatives o WHERE o.player_id = p.id), 0)
FROM public.players p
JOIN public.rooms r ON r.id = p.room_id
WHERE r.code = 'SCM6U3'
  AND r.status <> 'finished'
  AND p.faction_id = 'plague-marines'
  AND p.is_spectator = false
  AND EXISTS (SELECT 1 FROM public.operatives o WHERE o.player_id = p.id)
  AND NOT EXISTS (
    SELECT 1 FROM public.operatives o
    WHERE o.player_id = p.id AND o.template_id = 'bombardier'
  );

-- 2) Guerrero, si falta (ocupa el lugar del Icono).
INSERT INTO public.operatives (
  room_id, player_id, template_id, custom_name, role,
  max_wounds, base_apl, portrait_url, sort_order
)
SELECT
  p.room_id, p.id, 'warrior', 'Guerrero Marine de Plaga', 'Guerrero',
  14, 3, '',
  COALESCE(
    (SELECT o.sort_order FROM public.operatives o
     WHERE o.player_id = p.id AND o.template_id = 'icon-bearer' LIMIT 1),
    (SELECT MAX(o.sort_order) + 1 FROM public.operatives o WHERE o.player_id = p.id),
    0
  )
FROM public.players p
JOIN public.rooms r ON r.id = p.room_id
WHERE r.code = 'SCM6U3'
  AND r.status <> 'finished'
  AND p.faction_id = 'plague-marines'
  AND p.is_spectator = false
  AND EXISTS (SELECT 1 FROM public.operatives o WHERE o.player_id = p.id)
  AND NOT EXISTS (
    SELECT 1 FROM public.operatives o
    WHERE o.player_id = p.id AND o.template_id = 'warrior'
  );

-- 3) Si el agente activo era el Icono, soltar el puntero antes de retirarlo.
UPDATE public.rooms r
SET active_operative_id = NULL
WHERE r.code = 'SCM6U3'
  AND r.active_operative_id IN (
    SELECT o.id FROM public.operatives o
    JOIN public.players p ON p.id = o.player_id
    WHERE o.room_id = r.id
      AND o.template_id = 'icon-bearer'
      AND p.faction_id = 'plague-marines'
  );

-- 4) Portador del Icono fuera (solo si el Guerrero ya está dentro).
DELETE FROM public.operatives o
USING public.players p, public.rooms r
WHERE o.player_id = p.id
  AND o.room_id = r.id
  AND r.code = 'SCM6U3'
  AND r.status <> 'finished'
  AND p.faction_id = 'plague-marines'
  AND p.is_spectator = false
  AND o.template_id = 'icon-bearer'
  AND EXISTS (
    SELECT 1 FROM public.operatives w
    WHERE w.player_id = p.id AND w.template_id = 'warrior'
  );
