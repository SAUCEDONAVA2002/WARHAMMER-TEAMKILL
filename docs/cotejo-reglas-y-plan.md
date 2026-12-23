# Cotejo oficial y plan (2026-12-22)
Fuentes: Lite Rules, Core Rules Update Log dic-2026, Approved Ops y Universal Equipment (Warhammer Community, 2026-12-02).
## Correcciones a la nota de Emil
- Defensa D6=6 NO bloquea 2: bloquea 1 normal o 1 crítico. Inverso: 2 normales bloquean 1 crítico (solo disparo).
- Ardid de tiroteo NO va siempre antes de dados: cada uno en su momento (muchos tras tirar).
- En guardia solo Close Quarters o regla de equipo, no universal.
- Muerte manual +1PV es house rule; oficial Kill Op va por grados.
- No hay reacción genérica: contraactuar (todos agotados, Enfrentar, 1AP gratis excepto Guard, máx 1, mover <=2") + interrupción En guardia + represalia melee.
- Melee: atacante primero alternando; 2 normales no bloquean crítico.
- Cobertura != oscurecido; misma pieza no da ambas, elige defensor. Oculto+cobertura = no objetivo válido.
- Destrabar 2AP, no con Reposition/Charge, sin ataque gratis enemigo.
- Elevado/Vantage: Accurate 1 vs Enfrentar >=2" abajo; Oculto abajo sin cobertura Ligera pero cover save mejorado; ignora Pesado conectado para oscurecido.
- Granadas: equipo universal seleccionado, 2 usos explosivas frag/krak, 2 utilidad.
- Fases: Estrategia (iniciativa/CP/ardides estratégicos alternando) y Tiroteo, 4 puntos de inflexión.
## Ya en la app
Tiempo real Supabase, salas, heridas, VP/PM, dados, ardides como datos, LPA, cobertura/oscurecido toggles, contraactuar elegibilidad.
## Plan por fases (sin romper salas, mismo diseño)
1. Motor único kt24Rules en backend/local; melee persistente con daño al atacante; state jsonb en players/operatives.
2. Selector ardid en su ventana real + gasto PM + 1 uso se apaga; equipo facción y granadas con usos; tácticas capítulo/facción/universal seleccionables.
3. Gating acciones (Oculto no dispara/carga salvo Silenciosa; ocultar acciones que el agente no tenga; destrabar/En guardia con estado; animación reacción).
4. Mapa con orientación, cobertura/paredes/puertas y terreno; peanas faltantes por facción; armas/minis seleccionables por operador.
5. Muerte manual +1PV house rule idempotente al incapacitar.

## Errata diciembre 2026 aplicada
- Dominate: 2 tokens con Heridas 13+ (antes 12).
- Volkus: huecos/vent del Stronghold = Bloqueante, sin disparar entre pisos.
- Granada aturdidora: falla 3+, 2+ si objetivo válido.
- Incapacitado: máx 1 acción gratis antes de retirarse; su jugador ordena sus reglas.
- Stats cambiadas en acción aplican al terminar; reglas de arma inmediato.
- Precedencia 5 activo / 6 iniciativa. Marcador cargado = distancia del portador.
