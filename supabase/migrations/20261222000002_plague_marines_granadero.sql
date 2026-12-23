-- Marines de Plaga: el comando oficial es de 6 (Campeón + 5 de la lista).
-- La app solo sembraba 5 fichas; faltaban Granadero y Guerrero.
-- Inserta el Granadero en jugadores Plaga de salas no terminadas con menos
-- de 6 agentes y sin ese template. No toca daño, orden ni estado de nadie.
-- Idempotente: si ya está, no inserta nada.
INSERT INTO public.operatives (
  room_id, player_id, template_id, custom_name, role,
  max_wounds, base_apl, portrait_url, sort_order
)
SELECT
  p.room_id,
  p.id,
  'bombardier',
  'Granadero Marine de Plaga',
  'Granadero',
  14,
  3,
  '',
  COALESCE((SELECT MAX(o.sort_order) + 1 FROM public.operatives o WHERE o.player_id = p.id), 0)
FROM public.players p
JOIN public.rooms r ON r.id = p.room_id
WHERE p.faction_id = 'plague-marines'
  AND p.is_spectator = false
  AND r.status <> 'finished'
  AND (SELECT COUNT(*) FROM public.operatives o WHERE o.player_id = p.id) BETWEEN 1 AND 5
  AND NOT EXISTS (
    SELECT 1 FROM public.operatives o
    WHERE o.player_id = p.id AND o.template_id = 'bombardier'
  );
