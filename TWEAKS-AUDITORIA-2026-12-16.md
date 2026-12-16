# Tweaks auditoría 2026-12-16 (commits fa09fe5 y 3f611de)

Auditoría visual real en móvil 390px y 320px, app local (PGlite), dos jugadores.
Typecheck OK. Dados 3D: filas máx 5 y cámara auto-fit funcionan, ningún dado
se sale del canvas en 390px. Pestañas/barra inferior del tablero: sin texto
cortado en 390/320.

## Fallo real: figurita a color rota en VS y Biblioteca

- La pantalla VS (390 y 320) muestra imagen rota: el alt «Figurita de Kasrkin»
  se empalma con SLOT y COMANDANTE. Verificado en DOM: las 4 imágenes del VS
  apuntan a `/operatives/kasrkin/op-01.jpg` con `naturalWidth = 0`.
- Misma causa en Biblioteca: la tarjeta Kasrkin (y las demás facciones salvo
  Vigías) muestra el hero roto en negro con solo el alt.
- Causa: `leadMiniature()` en `VsHyperFrames.tsx` elige rutas `/operatives/...`
  del manifiesto, pero `public/operatives/` no existe en el repo ni en local
  (en `public/` solo hay favicon, `factions/` y `deathwatch/`). Vite responde
  el HTML del SPA, por eso no se ve un 404 en red.

### Arreglo pedido (uno de los dos, el primero preferido)

1. Subir los recortes a `public/operatives/<facción>/op-XX.jpg` (como .b64 si
   el push es por snapshot, con script de restauración), para que VS y
   Biblioteca carguen la figurita a color de verdad.
2. O, mientras no estén los archivos: que `leadMiniature()` y el hero de
   Biblioteca caigan a una imagen existente (`/factions/...`) y que el `<img>`
   tenga `onError` que lo oculte, para que nunca se vea el alt empalmado.

Además: el avatar del VS sale como cuadro negro roto cuando no hay foto real;
usar el icono de facción como fallback visible en vez de `<img>` vacío.

## Menor

- En el encabezado del tablero sigue el monograma «AQ» junto a COMANDANTE;
  el commit lo quitó del VS, falta quitarlo también ahí (icono de facción o
  foto real).
