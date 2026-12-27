export interface WeaponRuleGlossaryItem {
  key: string;
  name: string;
  patternHint: string;
  shortSummary: string;
  officialRule: string;
}

export const WEAPON_RULE_GLOSSARY: Record<string, WeaponRuleGlossaryItem> = {
  Alcance: {
    key: "Alcance",
    name: "Alcance",
    patternHint: 'Alcance x"',
    shortSummary: 'Solo dispara a blancos situados a x" o menos.',
    officialRule:
      'Solo son blancos válidos los agentes a x" o menos del agente activo. También limita a los blancos secundarios de Ráfaga; a los de Área no, porque no se eligen: se miden desde el blanco principal.',
  },
  "Penetración": {
    key: "Penetración",
    name: "Penetración",
    patternHint: "Penetración x",
    shortSummary: "El defensor tira x dados de defensa menos.",
    officialRule:
      "Al resolver la defensa del blanco, reduce en x el número de dados de defensa que el defensor puede tirar (incluyendo dados retenidos por cobertura si excede).",
  },
  "Críticos de penetración": {
    key: "Críticos de penetración",
    name: "Críticos de penetración",
    patternHint: "Críticos de penetración x",
    shortSummary: "Si sacas al menos un crítico, aplica Penetración x.",
    officialRule:
      "Si retienes uno o más éxitos críticos en la tirada de ataque, el arma gana la regla Penetración x durante esa secuencia de disparo.",
  },
  Letal: {
    key: "Letal",
    name: "Letal",
    patternHint: "Letal x+",
    shortSummary: "Los resultados de x+ cuentan como críticos.",
    officialRule:
      "En la tirada de ataque con esta arma, cada resultado igual o superior a x+ se retiene como éxito crítico en lugar de requerir un 6.",
  },
  Sobrecalentamiento: {
    key: "Sobrecalentamiento",
    name: "Sobrecalentamiento",
    patternHint: "Sobrecalentamiento",
    shortSummary: "Tras disparar, tira 1D6 aparte; si es < Impacto, sufres 2x ese resultado.",
    officialRule:
      "Regla oficial KT24: tras resolver cada acción de Disparar con esta arma, tira 1D6 aparte. Si el resultado es estrictamente menor que el atributo Impacto del arma, el tirador sufre daño igual al doble (2x) del número obtenido en ese dado.",
  },
  Choque: {
    key: "Choque",
    name: "Choque",
    patternHint: "Choque",
    shortSummary: "Tu primer golpe crítico en combate descarta un éxito normal rival.",
    officialRule:
      "La primera vez que golpees con un éxito crítico en una secuencia de combate, descarta también uno de los éxitos normales sin resolver de tu oponente (o un crítico si no le quedan normales).",
  },
  "Escudo*": {
    key: "Escudo*",
    name: "Escudo*",
    patternHint: "Escudo*",
    shortSummary: "Cada bloqueo detiene dos éxitos rivales en combate.",
    officialRule:
      "Cuando este agente combate o contraataca usando esta arma, cada uno de tus bloqueos puede asignarse para bloquear hasta dos éxitos sin resolver del oponente en lugar de uno.",
  },
  Desgarradora: {
    key: "Desgarradora",
    name: "Desgarradora",
    patternHint: "Desgarradora",
    shortSummary: "Con al menos un crítico, convierte un éxito normal en crítico.",
    officialRule:
      "Si retienes al menos un éxito crítico en tu tirada de ataque, puedes transformar uno de tus éxitos normales en éxito crítico.",
  },
  "Ráfaga": {
    key: "Ráfaga",
    name: "Ráfaga",
    patternHint: 'Ráfaga x"',
    shortSummary: 'Dispara también a otros blancos válidos a x" o menos del principal.',
    officialRule:
      'Elige un blanco principal y luego cualquier cantidad de otros blancos válidos a x" o menos de él que no estén en la zona de control de tus agentes. Dispara contra todos en el orden que quieras, con una secuencia aparte para cada uno.',
  },
  "Área": {
    key: "Área",
    name: "Área",
    patternHint: 'Área x"',
    shortSummary: 'Ataca también a todos los agentes visibles a x" o menos del blanco principal.',
    officialRule:
      'Tras disparar al blanco principal, dispara con una secuencia aparte contra cada otro agente (amigo o enemigo) visible para él y a x" o menos de él, aunque tenga orden de Ocultarse. Están en cobertura u oscurecidos si el blanco principal lo estaba.',
  },
  "Saturación": {
    key: "Saturación",
    name: "Saturación",
    patternHint: "Saturación",
    shortSummary: "El defensor no puede retener dados automáticos por cobertura.",
    officialRule:
      "El agente defensor no puede retener dados de defensa automáticamente gracias a estar en cobertura contra este ataque.",
  },
  Devastadora: {
    key: "Devastadora",
    name: "Devastadora",
    patternHint: "Devastadora x",
    shortSummary: "Cada crítico retenido inflige x de daño al instante.",
    officialRule:
      "Cada éxito crítico retenido inflige de inmediato x de daño al blanco. Si la regla empieza con una distancia, también a cada otro agente visible para el blanco y a esa distancia o menos de él. El éxito no se descarta: se resuelve después con normalidad.",
  },
  Pesada: {
    key: "Pesada",
    name: "Pesada",
    patternHint: "Pesada",
    shortSummary: "No se puede usar y mover en la misma activación o contraacción.",
    officialRule:
      "Un agente no puede usar esta arma en una activación o contraacción en la que se haya movido, ni moverse después de usarla. Si nombra un movimiento, solo permite ese: Pesada (solo Correr) deja Correr y nada más.",
  },
  Silenciosa: {
    key: "Silenciosa",
    name: "Silenciosa",
    patternHint: "Silenciosa",
    shortSummary: "Puede disparar incluso con orden de Ocultarse.",
    officialRule:
      "El agente puede realizar la acción de Disparar usando esta arma aunque tenga una orden de Ocultarse.",
  },
  "Posición oculta*": {
    key: "Posición oculta*",
    name: "Posición oculta*",
    patternHint: "Posición oculta*",
    shortSummary: "Solo puede usarse en el primer disparo de toda la batalla.",
    officialRule:
      "Perfil de disparo único: este agente solo puede seleccionar este perfil la primera vez que realice una acción de Disparar durante toda la partida.",
  },
  Preciso: {
    key: "Preciso",
    name: "Preciso",
    patternHint: "Preciso x",
    shortSummary: "Retiene x éxitos normales automáticamente antes de tirar.",
    officialRule:
      "Antes de lanzar tus dados de ataque, puedes apartar hasta x dados directamente como éxitos normales retenidos y tirar solo los restantes. Si el arma tiene Preciso más de una vez, puedes tratarlo como un solo Preciso 2.",
  },
  Equilibrado: {
    key: "Equilibrado",
    name: "Equilibrado",
    patternHint: "Equilibrado",
    shortSummary: "Permite repetir un dado de ataque.",
    officialRule:
      "Durante la tirada de ataque con esta arma, puedes volver a lanzar uno de tus dados de ataque.",
  },
  Incesante: {
    key: "Incesante",
    name: "Incesante",
    patternHint: "Incesante",
    shortSummary: "Repite todos los dados de ataque de un mismo valor elegido.",
    officialRule:
      "Después de tirar tus dados de ataque, elige un resultado numérico (por ejemplo todos los 1 o todos los 2) y vuelve a lanzar todos los dados que muestren ese valor.",
  },
  Implacable: {
    key: "Implacable",
    name: "Implacable",
    patternHint: "Implacable",
    shortSummary: "Permite repetir cualquier cantidad de dados de ataque.",
    officialRule:
      "Durante la tirada de ataque, puedes volver a lanzar tantos dados de ataque como desees una vez.",
  },
  Severo: {
    key: "Severo",
    name: "Severo",
    patternHint: "Severo",
    shortSummary: "Si no sacas críticos, asciende un éxito normal a crítico.",
    officialRule:
      "Si en tu tirada de ataque no retienes ningún éxito crítico, puedes convertir uno de tus éxitos normales retenidos en éxito crítico. Devastadora y Críticos de penetración sí se aplican con él; Castigador y Desgarradora no.",
  },
  Aturdidor: {
    key: "Aturdidor",
    name: "Aturdidor",
    patternHint: "Aturdidor",
    shortSummary: "Con un crítico, resta 1 al LPA del blanco.",
    officialRule:
      "Si retienes al menos un éxito crítico con esta arma, el blanco sufre -1 a su atributo LPA hasta el final de su siguiente activación.",
  },
  Brutal: {
    key: "Brutal",
    name: "Brutal",
    patternHint: "Brutal",
    shortSummary: "En combate, el rival solo puede bloquear con críticos.",
    officialRule:
      "Durante una secuencia de combate, los golpes realizados con esta arma solo pueden ser bloqueados por éxitos críticos del oponente.",
  },
  Buscar: {
    key: "Buscar",
    name: "Buscar",
    patternHint: "Buscar",
    shortSummary: "Ignora cobertura al comprobar si un enemigo oculto es blanco válido.",
    officialRule:
      "Al elegir blanco para disparar, el objetivo no obtiene cobertura del terreno (o solo terreno ligero si es Buscar ligero) para evitar ser blanco válido mientras está en Ocultarse.",
  },
  Castigador: {
    key: "Castigador",
    name: "Castigador",
    patternHint: "Castigador",
    shortSummary: "Si sacas al menos un crítico, convierte un fallo en éxito normal.",
    officialRule:
      "Si retienes al menos un éxito crítico en la tirada de ataque, puedes convertir uno de tus dados fallidos en un éxito normal.",
  },
  Impetuosa: {
    key: "Impetuosa",
    name: "Impetuosa",
    patternHint: "Impetuosa",
    shortSummary: "Disparo rápido tras avanzar en campo abierto.",
    officialRule:
      "Permite mantener la presión ofensiva tras Reposicionar, reduciendo restricciones de movimiento al disparar según el perfil del arma.",
  },
  Limitada: {
    key: "Limitada",
    name: "Limitada",
    patternHint: "Limitada x",
    shortSummary: "Solo puede usarse un máximo de x veces por batalla.",
    officialRule:
      "Esta arma tiene munición o cargas restringidas: el agente solo puede seleccionarla para atacar un máximo de x veces durante toda la partida.",
  },
  "Psíquica": {
    key: "Psíquica",
    name: "Psíquica",
    patternHint: "Psíquica",
    shortSummary: "Ataque canalizado desde la Disformidad.",
    officialRule:
      "Los ataques realizados con esta arma se consideran acciones psíquicas a efectos de habilidades antipsíquicas y bonificadores de hechicería.",
  },
  Veneno: {
    key: "Veneno",
    name: "Veneno",
    patternHint: "Veneno",
    shortSummary: "Intoxica al blanco infligiendo desgaste continuo.",
    officialRule:
      "Si el ataque inflige daño, el blanco gana una ficha de Veneno del dueño del arma si no la tenía. Al activarse con ella sufre daño: 1 con los Marines de Plaga, 1D3 con los Mantifex, que solo la ponen con críticos.",
  },
  Abrasadora: {
    key: "Abrasadora",
    name: "Abrasadora",
    patternHint: "Abrasadora",
    shortSummary: "Fuego disforme que quema al objetivo tras impactar.",
    officialRule:
      "Al retener éxitos críticos con esta arma, aplica efectos incendiarios adicionales que dañan al objetivo al final de su activación.",
  },
  "Detonar*": {
    key: "Detonar*",
    name: "Detonar*",
    patternHint: "Detonar*",
    shortSummary: "Explosión a quemarropa con riesgo para el atacante.",
    officialRule:
      "Al usar este perfil de demolición en combate cercano, aplica su efecto explosivo en el punto de impacto siguiendo las condiciones de la hoja de datos.",
  },
  "Empujón*": {
    key: "Empujón*",
    name: "Empujón*",
    patternHint: "Empujón*",
    shortSummary: "Desplaza al rival fuera de posición al golpear.",
    officialRule:
      "Cuando golpeas con un éxito usando esta arma en combate, puedes empujar al agente rival fuera de tu zona de control según la regla de la unidad.",
  },
  "Cazador táctil*": {
    key: "Cazador táctil*",
    name: "Cazador táctil*",
    patternHint: "Cazador táctil*",
    shortSummary: "Golpe extra contra agentes agotados.",
    officialRule:
      "Al combatir con esta arma contra un agente agotado, la primera vez que golpees con un éxito crítico en la secuencia puedes resolver de inmediato otro de tus éxitos como golpe, antes que tu rival.",
  },
  "Desollar*": {
    key: "Desollar*",
    name: "Desollar*",
    patternHint: "Desollar*",
    shortSummary: "Un crítico da una ficha de Dolor a un aliado.",
    officialRule:
      "Al usar esta arma, la primera vez que golpees con un éxito crítico en la secuencia, puedes elegir un agente Mano del Arconte amigo a 6\" o menos de este agente para que gane una ficha de Dolor.",
  },
  "Explosivo*": {
    key: "Explosivo*",
    name: "Explosivo*",
    patternHint: "Explosivo*",
    shortSummary: "Carga viviente que estalla contra varios blancos.",
    officialRule:
      "Al activar la detonación, realiza un ataque explosivo contra todos los agentes en alcance cercano y retira la carga viviente tras resolver la secuencia.",
  },
  "Antorcha aérea*": {
    key: "Antorcha aérea*",
    name: "Antorcha aérea*",
    patternHint: "Antorcha aérea*",
    shortSummary: "Solo se usa durante la acción Asalto de Antorcha Aérea.",
    officialRule:
      "Solo puede usarse durante la acción Asalto de Antorcha Aérea. No elijas un blanco válido: dispara contra cada agente dentro de la zona de la antorcha, salvo los que estén por completo bajo terreno elevado. No cuentan como a cubierto ni oscurecidos. Resuelve cada secuencia por separado, del agente más lejano al más cercano.",
  },
  "Quemamentes*": {
    key: "Quemamentes*",
    name: "Quemamentes*",
    patternHint: "Quemamentes*",
    shortSummary: "Con daño crítico, el blanco recibe una ficha de Quemamentes.",
    officialRule:
      "Al resolver los dados de ataque, si infliges daño con algún éxito crítico, el blanco gana una de tus fichas de Quemamentes si no la tiene ya. Su efecto está en la hoja de datos del agente.",
  },
  "Salva*": {
    key: "Salva*",
    name: "Salva*",
    patternHint: "Salva*",
    shortSummary: "Dispara a hasta dos blancos válidos distintos.",
    officialRule:
      "Elige hasta dos blancos válidos distintos que no estén en la zona de control de agentes amigos. Dispara contra ambos en el orden que quieras y tira cada secuencia por separado.",
  },
  "Antipsíquico*": {
    key: "Antipsíquico*",
    name: "Antipsíquico*",
    patternHint: "Antipsíquico*",
    shortSummary: "Gana Letal 5+ contra agentes PSÍQUICOS.",
    officialRule:
      "Cuando se use esta arma contra un agente con la palabra clave PSÍQUICO, tiene la regla Letal 5+.",
  },
  "Destierro dimensional*": {
    key: "Destierro dimensional*",
    name: "Destierro dimensional*",
    patternHint: "Destierro dimensional*",
    shortSummary: "Tira 2D6: si superas las heridas restantes, el blanco cae.",
    officialRule:
      "Después de usar esta arma, si infligiste daño o retuviste algún éxito crítico, tira 2D6. Si el resultado es mayor que las heridas restantes del blanco, queda incapacitado, por encima de las reglas que lo impedirían.",
  },
  "Magnificar*": {
    key: "Magnificar*",
    name: "Magnificar*",
    patternHint: "Magnificar*",
    shortSummary: "Dispara a través de otro agente amigo que vea al blanco.",
    officialRule:
      "Al disparar, si este agente ve al blanco y también ve a otro Apprentek o Criptek amigo con orden de Enfrentarse y fuera de la zona de control enemiga, puedes usar esta regla. Consulta el efecto completo en la hoja de datos.",
  },
  "Crueldad humillante*": {
    key: "Crueldad humillante*",
    name: "Crueldad humillante*",
    patternHint: "Crueldad humillante*",
    shortSummary: 'El blanco herido pierde 2" de Movimiento y empeora su Impacto en 1.',
    officialRule:
      'Si el blanco no queda incapacitado pero recibe daño, gana una de tus fichas de Crueldad humillante si no la tiene ya. Mientras la tenga, resta 2" a su Movimiento y empeora en 1 el Impacto de sus armas.',
  },
  "Cazacabezas*": {
    key: "Cazacabezas*",
    name: "Cazacabezas*",
    patternHint: "Cazacabezas*",
    shortSummary: "Al incapacitar, recupera D3 heridas y sube su daño crítico.",
    officialRule:
      "Cuando este agente incapacita a otro con esta arma, tira un D3. Recupera esa cantidad de heridas, salvo que tenga una ficha de Frenesí, y hasta el final de la batalla suma el resultado al daño crítico de su Hiendecráneos, con máximo de 8.",
  },
  "Golpes feroces*": {
    key: "Golpes feroces*",
    name: "Golpes feroces*",
    patternHint: "Golpes feroces*",
    shortSummary: "Gana Incesante cuando combate.",
    officialRule:
      "Cuando este agente combate, esta arma tiene la regla Incesante.",
  },
  "Personalizada*": {
    key: "Personalizada*",
    name: "Personalizada*",
    patternHint: "Personalizada*",
    shortSummary: "Elige hasta dos reglas para esta arma antes de la batalla.",
    officialRule:
      "Al terminar de elegir agentes, escoge hasta dos de estas reglas para esta arma durante toda la batalla: Equilibrado, Letal 5+, Críticos de penetración 1, Desgarradora o Saturación.",
  },
  "Modificada*": {
    key: "Modificada*",
    name: "Modificada*",
    patternHint: "Modificada*",
    shortSummary: "Elige hasta dos mejoras para esta arma antes de la batalla.",
    officialRule:
      "Al terminar de elegir agentes, escoge hasta dos de estas mejoras para toda la batalla: +1 al daño normal, +1 al daño crítico, Equilibrado, Brutal, Letal 5+ o Desgarradora.",
  },
  "Reprimir*": {
    key: "Reprimir*",
    name: "Reprimir*",
    patternHint: "Reprimir*",
    shortSummary: "Cada bloqueo detiene dos éxitos; al contraatacar resuelve primero.",
    officialRule:
      "Cada uno de tus bloqueos puede bloquear dos éxitos sin resolver en vez de uno. Si este agente contraataca, tú resuelves el primer dado de ataque.",
  },
  "Hipersentido*": {
    key: "Hipersentido*",
    name: "Hipersentido*",
    patternHint: "Hipersentido*",
    shortSummary: "Los enemigos no pueden estar oscurecidos.",
    officialRule:
      "Cuando este agente dispara con este perfil, los agentes enemigos no pueden estar oscurecidos.",
  },
  "Terrorquímica*": {
    key: "Terrorquímica*",
    name: "Terrorquímica*",
    patternHint: "Terrorquímica*",
    shortSummary: "Con daño crítico, el blanco recibe una ficha de Terrorquímica.",
    officialRule:
      "Al resolver los dados de ataque, si infliges daño con algún éxito crítico, incluido el de Devastadora, el blanco gana una de tus fichas de Terrorquímica si no la tiene ya. Su efecto está en las reglas del equipo.",
  },
  "Zarpazo*": {
    key: "Zarpazo*",
    name: "Zarpazo*",
    patternHint: "Zarpazo*",
    shortSummary: "Tras combatir, puede combatir gratis contra otro enemigo.",
    officialRule:
      "Después de combatir con este perfil, si el agente no queda incapacitado, puede hacer de inmediato otra acción de Combate gratis con el mismo perfil. Solo puede combatir una vez por activación contra cada enemigo en su zona de control.",
  },
  "Festín*": {
    key: "Festín*",
    name: "Festín*",
    patternHint: "Festín*",
    shortSummary: "Contra heridos: +1 ataque y Letal 5+.",
    officialRule:
      "Cuando se use esta arma contra un agente herido, suma 1 a sus Ataques y tiene la regla Letal 5+.",
  },
  "Aplastar*": {
    key: "Aplastar*",
    name: "Aplastar*",
    patternHint: "Aplastar*",
    shortSummary: 'Al golpear, empuja al enemigo 1" y lo sigue.',
    officialRule:
      'Cada vez que golpees, puedes mover al enemigo hasta 1" en línea recta alejándolo de este agente. Después mueve a este agente hasta 1" en línea recta, y debe terminar en la zona de control de ese enemigo.',
  },
  "Pulsa*": {
    key: "Pulsa*",
    name: "Pulsa*",
    patternHint: "Pulsa*",
    shortSummary: "Coloca una ficha de Pulsa que acumula puntos y hace daño.",
    officialRule:
      "No elijas un blanco válido: coloca tu marcador de Pulsa a la vista de este agente. Gana 1 punto de Pulsa y 1 más por cada éxito de ataque, con máximo de 3 adicionales. El daño se resuelve según la hoja de datos.",
  },
  "Drenar vida*": {
    key: "Drenar vida*",
    name: "Drenar vida*",
    patternHint: "Drenar vida*",
    shortSummary: "El daño que inflige cura a un aliado cercano.",
    officialRule:
      'Al elegir esta arma puedes usar esta regla. Elige un Legionario amigo visible y a 6" o menos: por cada dado de ataque que inflija daño, recupera 1 herida. Consulta el efecto de los críticos en la hoja de datos.',
  },
  "Apuntado*": {
    key: "Apuntado*",
    name: "Apuntado*",
    patternHint: "Apuntado*",
    shortSummary: 'No se usa si el agente se movió más de 3".',
    officialRule:
      'Este agente no puede usar esta arma en una activación en la que se haya movido más de 3", ni moverse más de 3" en una activación en la que la haya usado. No impide la acción de Guardia.',
  },
  "Golpe al alma*": {
    key: "Golpe al alma*",
    name: "Golpe al alma*",
    patternHint: "Golpe al alma*",
    shortSummary: "La defensa se compara con el LPA del blanco, no con su Salvación.",
    officialRule:
      "Los dados de defensa se leen distinto: cada resultado igual o menor que el LPA del blanco es un éxito y los mayores fallan. Un 1 siempre es éxito crítico y un 6 siempre falla. La app no hace este cambio sola.",
  },
  "Enredar*": {
    key: "Enredar*",
    name: "Enredar*",
    patternHint: "Enredar*",
    shortSummary: "Cada bloqueo detiene dos éxitos rivales en combate.",
    officialRule:
      "Cuando este agente combate o contraataca con esta arma, cada uno de tus bloqueos puede bloquear dos éxitos sin resolver en vez de uno.",
  },
  "Aguijón*": {
    key: "Aguijón*",
    name: "Aguijón*",
    patternHint: "Aguijón*",
    shortSummary: 'Si incapacita, daña a quienes estén a 2".',
    officialRule:
      'Cuando un enemigo queda incapacitado por esta arma, antes de retirarlo inflige D3 de daño a cada otro agente visible para él y a 2" o menos. Tira por separado para cada uno. Si alguno cae por esta regla, se repite.',
  },
  "Machacar*": {
    key: "Machacar*",
    name: "Machacar*",
    patternHint: "Machacar*",
    shortSummary: "Al golpear, una tirada enfrentada puede sumar hasta 3 de daño.",
    officialRule:
      "Cada vez que golpees, tú y tu oponente tiran un dado. Suma 1 a tu resultado si el blanco tiene 9 Heridas o menos. Si ganas, inflige daño adicional igual a la diferencia, con máximo de 3.",
  },
  "Tóxica*": {
    key: "Tóxica*",
    name: "Tóxica*",
    patternHint: "Tóxica*",
    shortSummary: "+1 a ambos daños contra envenenados.",
    officialRule:
      "Cuando se use esta arma contra un enemigo que ya tenía una de tus fichas de Veneno al empezar la acción, suma 1 a su daño normal y a su daño crítico.",
  },
  "Contraataque*": {
    key: "Contraataque*",
    name: "Contraataque*",
    patternHint: "Contraataque*",
    shortSummary: "Bloquear con un crítico también inflige daño crítico.",
    officialRule:
      "Cada vez que bloquees con un éxito crítico, también puedes infligir al enemigo de esa secuencia el daño crítico de esta arma.",
  },
  "Furia ferviente*": {
    key: "Furia ferviente*",
    name: "Furia ferviente*",
    patternHint: "Furia ferviente*",
    shortSummary: "Gana Incesante cuando combate.",
    officialRule:
      "Cuando este agente combate con esta arma, tiene la regla Incesante.",
  },
  "Impacto de fuerza*": {
    key: "Impacto de fuerza*",
    name: "Impacto de fuerza*",
    patternHint: "Impacto de fuerza*",
    shortSummary: "Gana Brutal si cargó en esta activación.",
    officialRule:
      "Cuando este agente combate con esta arma, si hizo la acción de Carga durante la activación, tiene la regla Brutal.",
  },
  "Haz*": {
    key: "Haz*",
    name: "Haz*",
    patternHint: "Haz*",
    shortSummary: "Cada crítico daña a los demás agentes en la línea del haz.",
    officialRule:
      "Al disparar, cada éxito crítico retenido inflige de inmediato D3 de daño a cada otro agente situado en una misma línea de haz. Tira por separado para cada uno. El blanco no se ve afectado.",
  },
  "Ofrenda de sangre*": {
    key: "Ofrenda de sangre*",
    name: "Ofrenda de sangre*",
    patternHint: "Ofrenda de sangre*",
    shortSummary: "El primer golpe crítico da una ficha de Sangre.",
    officialRule:
      "Cuando este agente combate o contraataca con esta arma, la primera vez que golpees con un éxito crítico en la secuencia, ganas una ficha de Sangre.",
  },
  "Llamas*": {
    key: "Llamas*",
    name: "Llamas*",
    patternHint: "Llamas*",
    shortSummary: "Con daño crítico, el blanco arde y recibe D3 al activarse.",
    officialRule:
      "Si infliges daño con algún éxito crítico, el blanco gana una de tus fichas de Llamas si no la tiene ya. Cuando se active un agente con esa ficha, inflígele D3 de daño. Luego su jugador decide cómo apagarla según las reglas del equipo.",
  },
  "Envuelto en llamas*": {
    key: "Envuelto en llamas*",
    name: "Envuelto en llamas*",
    patternHint: "Envuelto en llamas*",
    shortSummary: "Ataca solo alrededor de quien la usa.",
    officialRule:
      "Puede dispararse en la zona de control de un enemigo. No elijas un blanco válido: este agente es siempre el blanco principal, pero solo disparas contra los blancos secundarios.",
  },
  "Ira de la tierra*": {
    key: "Ira de la tierra*",
    name: "Ira de la tierra*",
    patternHint: "Ira de la tierra*",
    shortSummary: "Letal 5+ contra blancos en cobertura.",
    officialRule: "Si el blanco está en cobertura, esta arma tiene Letal 5+.",
  },
  "Ráfaga gemela*": {
    key: "Ráfaga gemela*",
    name: "Ráfaga gemela*",
    patternHint: "Ráfaga gemela*",
    shortSummary: "Dispara a hasta dos blancos válidos distintos.",
    officialRule:
      'Elige hasta dos blancos válidos distintos que no estén en la zona de control de agentes amigos. Dispara contra ambos en el orden que quieras y tira cada secuencia por separado. Ráfaga 0" significa que no hay blancos secundarios.',
  },
  "Ritual*": {
    key: "Ritual*",
    name: "Ritual*",
    patternHint: "Ritual*",
    shortSummary: "El primer daño en combate aumenta su Depósito de Sangre.",
    officialRule:
      "Cuando se use esta arma, la primera vez que inflijas daño a un agente en su zona de control durante la secuencia, puedes aumentar el Depósito de Sangre de este agente. Se suma a las reglas normales para aumentarlo.",
  },
  "Arrastrar*": {
    key: "Arrastrar*",
    name: "Arrastrar*",
    patternHint: "Arrastrar*",
    shortSummary: 'Mueve al blanco 2" por cada éxito no bloqueado.',
    officialRule:
      'Al disparar, antes de infligir daño, puedes mover al blanco hasta 2" por cada éxito de ataque no bloqueado. Debe terminar lo más cerca posible de este agente.',
  },
  "Bípode*": {
    key: "Bípode*",
    name: "Bípode*",
    patternHint: "Bípode*",
    shortSummary: "Gana Incesante si el agente no se ha movido.",
    officialRule:
      "Al disparar con esta arma, si el agente no se ha movido durante la activación, o si es una contraacción, tiene la regla Incesante. Puede moverse después de disparar.",
  },
  "Barrido de fase*": {
    key: "Barrido de fase*",
    name: "Barrido de fase*",
    patternHint: "Barrido de fase*",
    shortSummary: "Tras combatir, puede combatir gratis contra otro enemigo.",
    officialRule:
      "Después de combatir con este perfil, si el agente sigue en pie, puede hacer de inmediato otra acción de Combatir gratis con el mismo perfil. Solo puede combatir así una vez por activación o contraacción contra cada enemigo en su zona de control.",
  },
  "Fragmento de neutrones*": {
    key: "Fragmento de neutrones*",
    name: "Fragmento de neutrones*",
    patternHint: "Fragmento de neutrones*",
    shortSummary: "Si el blanco sobrevive, recibe una ficha que lo daña al activarse.",
    officialRule:
      "Si resolviste algún dado de ataque y el blanco no queda incapacitado, gana una de tus fichas de Fragmento de neutrones. Al activarse sufre D3 de daño por cada una que tenga, con tiradas separadas.",
  },
  "Acecho*": {
    key: "Acecho*",
    name: "Acecho*",
    patternHint: "Acecho*",
    shortSummary: "Letal 5+ con terreno en su zona de control.",
    officialRule:
      "Cuando este agente combate o contraataca con esta arma, si tiene terreno Ligero o Pesado en su zona de control, el arma tiene Letal 5+.",
  },
  "Bombardeo de neutrones*": {
    key: "Bombardeo de neutrones*",
    name: "Bombardeo de neutrones*",
    patternHint: "Bombardeo de neutrones*",
    shortSummary: 'Deja un marcador que daña a quien pase a 2".',
    officialRule:
      'Coloca uno de tus marcadores de Lluvia de neutrones en la zona de control del blanco principal. Una vez por activación, un enemigo que entre a 2" o menos de uno sufre D3 de daño. No se acumula.',
  },
  "Estrujar*": {
    key: "Estrujar*",
    name: "Estrujar*",
    patternHint: "Estrujar*",
    shortSummary: "Tras el combate, una tirada enfrentada puede sumar hasta 6 de daño.",
    officialRule:
      "Al terminar de resolver los dados, si ninguno de los dos queda incapacitado, haz una tirada enfrentada, con dados extra según los críticos, para infligir daño adicional, con máximo de 6. Consulta el detalle en la hoja de datos.",
  },
  "Rociada*": {
    key: "Rociada*",
    name: "Rociada*",
    patternHint: "Rociada*",
    shortSummary: "Dispara a cualquier número de blancos válidos.",
    officialRule:
      "Elige cualquier número de blancos válidos distintos que no estén en la zona de control de agentes amigos. Tira una secuencia por separado para cada uno.",
  },
  "Quemar*": {
    key: "Quemar*",
    name: "Quemar*",
    patternHint: "Quemar*",
    shortSummary: 'Coloca un marcador a 6" y dispara a todos los que estén en su zona.',
    officialRule:
      'No elijas un blanco válido: coloca un marcador a 6" o menos y dispara a cada agente visible en su zona. No cuentan como a cubierto, pero pueden estar oscurecidos.',
  },
  "¡Kabum!*": {
    key: "¡Kabum!*",
    name: "¡Kabum!*",
    patternHint: "¡Kabum!*",
    shortSummary: "Solo se usa cuando este agente queda incapacitado.",
    officialRule:
      "Cuando este agente quede incapacitado, tira 1 o 2 D6: con algún 4+ dispara gratis esta arma antes de retirarlo.",
  },
};

const RULE_PREFIX_ORDER = [
  "Antorcha aérea*",
  "Quemamentes*",
  "Salva*",
  "Antipsíquico*",
  "Destierro dimensional*",
  "Magnificar*",
  "Crueldad humillante*",
  "Cazacabezas*",
  "Golpes feroces*",
  "Personalizada*",
  "Modificada*",
  "Reprimir*",
  "Hipersentido*",
  "Terrorquímica*",
  "Zarpazo*",
  "Festín*",
  "Aplastar*",
  "Pulsa*",
  "Drenar vida*",
  "Apuntado*",
  "Golpe al alma*",
  "Enredar*",
  "Aguijón*",
  "Machacar*",
  "Tóxica*",
  "Contraataque*",
  "Furia ferviente*",
  "Impacto de fuerza*",
  "Haz*",
  "Ofrenda de sangre*",
  "Llamas*",
  "Envuelto en llamas*",
  "Ráfaga gemela*",
  "Ira de la tierra*",
  "Ritual*",
  "Arrastrar*",
  "Bípode*",
  "Barrido de fase*",
  "Fragmento de neutrones*",
  "Bombardeo de neutrones*",
  "Acecho*",
  "Estrujar*",
  "Rociada*",
  "Quemar*",
  "¡Kabum!*",
  "Críticos de penetración",
  "Penetración crítica",
  "Posición oculta*",
  "Sobrecalentamiento",
  "Desgarradora",
  "Saturación",
  "Devastadora",
  "Equilibrado",
  "Implacable",
  "Silenciosa",
  "Incesante",
  "Castigador",
  "Aturdidor",
  "Penetración",
  "Impetuosa",
  "Abrasadora",
  "Explosivo*",
  "Desollar*",
  "Cazador táctil*",
  "Limitada",
  "Psíquica",
  "Empujón*",
  "Detonar*",
  "Escudo*",
  "Alcance",
  "Ráfaga",
  "Preciso",
  "Pesada",
  "Choque",
  "Severo",
  "Brutal",
  "Buscar",
  "Veneno",
  "Letal",
  "Área",
] as const;

const RULE_ALIASES: Record<string, string> = {
  "penetración crítica": "Críticos de penetración",
  "torrente": "Ráfaga",
};

export function lookupWeaponRule(
  rawRule: string,
): { label: string; entry: WeaponRuleGlossaryItem } | null {
  const cleaned = rawRule.trim();
  if (!cleaned || cleaned === "-") return null;

  const exact = WEAPON_RULE_GLOSSARY[cleaned];
  if (exact) return { label: cleaned, entry: exact };

  const normalized = cleaned.toLowerCase().replace(/^\d+"\s*/, "");
  for (const key of RULE_PREFIX_ORDER) {
    if (normalized.startsWith(key.toLowerCase())) {
      const targetKey = RULE_ALIASES[key.toLowerCase()] ?? key;
      const entry = WEAPON_RULE_GLOSSARY[targetKey];
      if (entry) return { label: cleaned, entry };
    }
  }
  if (normalized.startsWith("torrente")) {
    const entry = WEAPON_RULE_GLOSSARY["Ráfaga"];
    if (entry) return { label: cleaned, entry };
  }
  return null;
}

export interface CoreActionEntry {
  id: string;
  name: string;
  apCost: 0 | 1 | 2;
  category: "movimiento" | "combate" | "mision" | "especial";
  summary: string;
  restrictions: string[];
  /** Acciones que no caben en la misma activación. */
  notWith?: readonly string[];
}

export const CORE_ACTIONS: CoreActionEntry[] = [
  {
    id: "reposition",
    name: "Reposicionar",
    apCost: 1,
    category: "movimiento",
    summary:
      "Mueve al agente hasta el valor de su atributo Movimiento (MOV) evitando zonas de control enemigas.",
    restrictions: [
      "No puede usarse si está en la zona de control de un enemigo.",
      "No puede combinarse en la misma activación con Cargar o Retroceder.",
    ],
    notWith: ["charge", "fall-back"],
  },
  {
    id: "dash",
    name: "Correr",
    apCost: 1,
    category: "movimiento",
    summary:
      'Mueve al agente hasta 3" evitando zonas de control enemigas; no permite trepar terreno alto.',
    restrictions: [
      "No puede usarse si está en la zona de control de un enemigo.",
      "No puede combinarse en la misma activación con Cargar.",
    ],
    notWith: ["charge"],
  },
  {
    id: "fall-back",
    name: "Retroceder",
    apCost: 2,
    category: "movimiento",
    summary:
      "Permite salir de la zona de control enemiga moviendo hasta su MOV; debe terminar fuera de toda zona de control rival.",
    restrictions: [
      "Solo disponible si hay al menos un enemigo en su zona de control.",
      "No puede combinarse con Reposicionar o Cargar en la misma activación.",
    ],
    notWith: ["reposition", "charge"],
  },
  {
    id: "charge",
    name: "Cargar",
    apCost: 1,
    category: "movimiento",
    summary:
      'Mueve hasta MOV + 2" para entrar y finalizar dentro de la zona de control de un agente enemigo.',
    restrictions: [
      "Prohibido con orden de Ocultarse o si ya está en zona de control enemiga.",
      "No puede combinarse con Reposicionar, Correr o Retroceder.",
    ],
    notWith: ["reposition", "dash", "fall-back"],
  },
  {
    id: "shoot",
    name: "Disparar",
    apCost: 1,
    category: "combate",
    summary:
      "Selecciona un arma a distancia y un blanco válido visible para ejecutar la secuencia de disparo.",
    restrictions: [
      "No puede usarse en zona de control enemiga.",
      "No puede usarse con orden de Ocultarse (salvo arma Silenciosa).",
      "El blanco no puede estar en la zona de control de otro de tus agentes.",
    ],
  },
  {
    id: "fight",
    name: "Combatir",
    apCost: 1,
    category: "combate",
    summary:
      "Selecciona un arma cuerpo a cuerpo y un enemigo en tu zona de control para intercambiar golpes y bloqueos.",
    restrictions: [
      "Requiere al menos un agente enemigo dentro de la zona de control.",
    ],
  },
  {
    id: "pick-up-marker",
    name: "Recoger / Colocar marcador",
    apCost: 1,
    category: "mision",
    summary:
      "Recoge un marcador elegible en tu zona de control o coloca el marcador que transporta el agente.",
    restrictions: [
      "No puede realizarse si hay un enemigo en zona de control (salvo regla especial).",
    ],
  },
  {
    id: "mission-action",
    name: "Acción de misión",
    apCost: 1,
    category: "mision",
    summary:
      "Ejecuta el objetivo específico del mapa o paquete de misión (piratear terminal, asegurar baliza, sabotear).",
    restrictions: [
      "Sujeta a las condiciones de control y distancia indicadas en la misión activa.",
    ],
  },
  {
    id: "tactical-order",
    name: "Botiquín / Orden táctica",
    apCost: 0,
    category: "especial",
    summary:
      "Acción de especialista sin coste de PA (como Botiquín del Médico o Orden táctica del Sargento).",
    restrictions: [
      "Una vez por activación y normalmente prohibida dentro de zona de control enemiga.",
    ],
  },
];

export interface QuickRuleBlock {
  heading?: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface QuickRuleSection {
  id: string;
  title: string;
  badge: string;
  blocks: QuickRuleBlock[];
}

export const QUICK_RULES_SHEET_URL = "";

export const QUICK_RULES_SECTIONS: QuickRuleSection[] = [
  {
    id: "setup",
    title: "Preparación",
    badge: "Inicio",
    blocks: [
      {
        paragraphs: [
          'Cada jugador reúne su comando en una zona de aniquilación estándar de 30" x 22" con escenografía, regla en pulgadas, dados D6 y marcadores.',
          'Se tira iniciativa inicial y el ganador elige zona de descenso (hasta 3" del borde asignado). Los jugadores alternan desplegando tercios del comando con orden inicial de Ocultarse.',
        ],
      },
    ],
  },
  {
    id: "strategy-phase",
    title: "Fase de Estrategia",
    badge: "Turno",
    blocks: [
      {
        paragraphs: [
          "1. Tirada de iniciativa: ambos tiran 1D6 (empate decide quien no tenía la iniciativa).",
          "2. Generación de PM y preparación de todos los agentes (ficha en cara Apostado).",
          "3. Alternancia de Gambitos Estratégicos y Ardides de Estrategia hasta que ambos jugadores pasen consecutivamente.",
        ],
      },
    ],
  },
  {
    id: "command-points",
    title: "PM (Puntos de Mando)",
    badge: "Recursos",
    blocks: [
      {
        paragraphs: [
          "Cada jugador comienza la batalla con 2 PM.",
          "En el Punto de Inflexión 1, ambos ganan +1 PM. Desde el Punto de Inflexión 2 en adelante, el jugador con iniciativa gana +1 PM y el otro jugador gana +2 PM.",
        ],
        bullets: [
          "Los ardides cuestan 1 PM y cada uno se usa una vez por punto de inflexión, salvo Repetición de mando.",
          "Repetición de mando (1 PM): permite repetir un dado de ataque o defensa tras lanzarlo.",
        ],
      },
    ],
  },
  {
    id: "firefight-phase",
    title: "Fase de Tiroteo",
    badge: "Activaciones",
    blocks: [
      {
        paragraphs: [
          "Empezando por quien tiene la iniciativa, los jugadores alternan activando un agente Apostado a la vez.",
          "Al activarse, el agente elige su orden (Trabarse u Ocultarse) y gasta sus PA (hasta su LPA) en acciones distintas salvo que una regla diga lo contrario. Al terminar, pasa a estado Usado.",
        ],
      },
    ],
  },
  {
    id: "orders",
    title: "Órdenes: Trabarse y Ocultarse",
    badge: "Órdenes",
    blocks: [
      {
        heading: "Trabarse",
        paragraphs: [
          "Permite ejecutar todas las acciones, incluidas Disparar, Cargar y Contraacciones.",
        ],
      },
      {
        heading: "Ocultarse",
        paragraphs: [
          "Mientras esté en cobertura, el agente no es blanco válido de disparo enemigo. No puede Disparar (salvo armas con Silenciosa) ni Cargar.",
        ],
      },
    ],
  },
  {
    id: "counteract",
    title: "Contraacción",
    badge: "Reacción",
    blocks: [
      {
        paragraphs: [
          "Si todos tus agentes están Usados pero tu oponente aún tiene agentes Apostados, cuando sea tu turno puedes hacer contraactuar a un agente Usado con orden de Trabarse.",
        ],
        bullets: [
          "Ejecuta gratis una única acción de 1 PA, que no puede ser Guardia.",
          'No puede moverse más de 2", ni recolocarse a más de 2" si se retira y se vuelve a colocar.',
          "Cada agente solo puede contraactuar una vez por punto de inflexión.",
        ],
      },
    ],
  },
  {
    id: "wounded",
    title: "Herido (<50% heridas)",
    badge: "Penalizador",
    blocks: [
      {
        paragraphs: [
          "Cuando a un agente le quedan menos de la mitad de sus heridas iniciales, queda Herido:",
        ],
        bullets: [
          'Su atributo Movimiento se reduce en 2".',
          "El atributo Impacto de todas sus armas (disparo y combate) empeora en 1 (ejemplo: 3+ pasa a 4+).",
        ],
      },
    ],
  },
  {
    id: "cover-obscured",
    title: "Cobertura y Oscurecido",
    badge: "Terreno",
    blocks: [
      {
        heading: "Cobertura",
        paragraphs: [
          'Un blanco está en cobertura si hay terreno intermedio dentro de su zona de control. A 2" o menos del atacante nunca lo está.',
          "Permite retener 1 dado de defensa automáticamente como éxito normal sin tirarlo (bloqueado por Saturación).",
        ],
      },
      {
        heading: "Oscurecido",
        paragraphs: [
          'Un blanco está oscurecido si la línea visual atraviesa terreno pesado situado a más de 1" tanto del atacante como del defensor.',
          "El atacante descarta un éxito y sus críticos cuentan como éxitos normales.",
          "El mismo elemento de terreno no puede dar cobertura y oscurecer a la vez: el defensor elige una de las dos para esa secuencia.",
        ],
      },
    ],
  },
];
