# Fuentes de las miniaturas 3D

Guiones propios que generan los GLB de `public/models/` con Baku 0.7.5
(https://github.com/anomalyco/baku). Baku es GPL-3.0: se usa como programa
externo y no forma parte del juego.

- `baku/kit/`: un guion por tipo de cuerpo, más `equipo.js` para armas y accesorios.
- `baku/kit/hacer.sh` y `correr.sh`: invocan Baku. Llevan rutas absolutas de una carpeta temporal; hay que ajustarlas.
- `empaca.mjs`: comprime el resultado. `malla.py`: revisa las mallas.
