# Tweak: dados por jugador (4 colores)

Pedido de Emil 2026-12-16: 4 tipos de dado, uno por jugador, cada uno con su color.

## Recomendación
No usar un GLB externo como base: los CC0 que hay (Mint white six-sided die, Grab3D dice) traen textura fija y recolorear por jugador + calavera en el 6 sale peor que procedural.

Mejor: dado procedural en Three.js:
- RoundedBoxGeometry (bordes redondeados, profundidad real)
- Texturas de cara generadas en canvas por color de jugador: pips hundidos con sombra, calavera en el 6
- Física cannon-es con paredes invisibles (que ningún dado salga del canvas)
- Resultado predeterminado por semilla compartida (como ya hace la app): la física se ajusta para caer en el valor sorteado, igual en todas las pantallas. Referencia: @3d-dice/dice-box-threejs (ThreeJS + Cannon ES, roll predeterminado "6d6@4,4,4")
- 4 colores de jugador: hueso/crema (Warhammer), naranja, verde, morado; pips en contraste, crítico dorado, éxito verde, sobrecalentamiento rojo (como ya está)
- En ataque vs defensa se ven los dos colores enfrentados, cada jugador reconoce los suyos de un vistazo

## Alternativa GLB CC0 si se quiere probar
- Mint: White Six-Sided Die, GLB 1.2 MB CC0 https://mint.gg/free-3d-models/white-six-sided-die
- Grab3D: Dice rojo/azul/marfil, GLB 780 KB CC0 https://grab3d.com/models/toys/dice/
