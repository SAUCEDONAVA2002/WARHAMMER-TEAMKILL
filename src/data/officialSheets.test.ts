import assert from "node:assert/strict";
import { test } from "node:test";
import { actionsOf } from "../lib/operativeActions";
import { FACTION_MAP } from "./factions";
import { FACTION_LOADOUTS } from "./loadouts";

interface Sheet {
  rules: string[];
  strategy: string[];
  firefight: string[];
  /** Habilidades de cada agente y su coste en PA; null si es pasiva. */
  operatives: Record<string, Record<string, number | null>>;
}

/** Entradas de la lista de reglas que no son reglas de facción de la ficha. */
const NOT_RULES = ["Equipo de facción"];

/** Nombres copiados de las fichas oficiales (rama docs/reglas-oficiales, docs/reglas/equipos). */
const SHEETS: Record<string, Sheet> = {
  "battleclade": {
    rules: ["Red Noosférica"],
    strategy: ["Deber de Recuperación", "Encantamiento del Alma de Hierro", "Posesión Noosférica", "Adquisición Prioritaria"],
    firefight: ["Acceso Remoto", "Súplica Autoférrica", "Exorcismo de Sistema", "Sustitución Servil"],
    operatives: {
      "bc-technoarcheologist": { "Buscador de Arcanos Divinos": null, "Omniescáner": 1 },
      "bc-underseer": { "Acumulador Datacoronal": 1, "Anulación de Red": 1 },
      "bc-autoproxy": { "Ojo Aquiliano": null, "Mirada del Omnissiah": 1 },
      "bc-breacher": { "Brecha": 1 },
      "bc-technomedic": { "Matriz de Mecanosutura": null, "Reparación Expeditiva": 1 },
      "bc-combat-servitor": {},
      "bc-gun-servitor": {},
    },
  },
  "blades-of-khaine": {
    rules: ["Técnicas de Aspecto", "La Aflicción (Banshee)", "Grito que Roba (Banshee)", "Alarido que Mata (Banshee)", "Lluvia de Lágrimas (Banshee)", "Acrobacia (Banshee)", "Vigilancia del Vengador", "Inquebrantable, Inamovible (Vengador)", "Huracán Cortante (Vengador)", "Muerte de Mil Filos (Vengador)", "Furia de la Llama Moribunda (Vengador)", "Golpear y Desvanecerse (Escorpión)", "Ojo del Escorpión", "Acecho Paciente, Golpe Súbito (Escorpión)", "Golpes Despiadados (Escorpión)", "Uno con la Penumbra (Escorpión)"],
    strategy: ["Prevenidos", "Danza de la Muerte", "Aplomo Implacable", "Venganza de Khaine"],
    firefight: ["Viento de Filos", "Lluvia de Estrellas", "Luz Menguante", "Desdén"],
    operatives: {
      "bok-dire-avenger-exarch": { "Exarca": null, "Tácticas Defensivas": null, "Escudo Destellante": null },
      "bok-dire-avenger-warrior": { "Tácticas Defensivas": null },
      "bok-banshee-exarch": { "Exarca": null, "Máscara Banshee": null },
      "bok-banshee-warrior": { "Máscara Banshee": null },
      "bok-scorpion-exarch": { "Exarca": null, "Mandiblásters": null },
      "bok-scorpion-warrior": { "Mandiblásters": null },
    },
  },
  "brood-brothers": {
    rules: ["Fuego Cruzado"],
    strategy: ["Omnipresentes", "Alzamiento", "Atrincherados", "Devoción al Culto"],
    firefight: ["Coordinación Despiadada", "Lealtad Incondicional", "Idolatría", "Insidiosos"],
    operatives: {
      "bb-commander": { "Coordinar": null },
      "bb-patriarch": { "Depredador Alfa": null, "Monstruo": null, "A las Sombras": 1, "Control Mental": 2 },
      "bb-primus": { "Puño del Patriarca": null, "Cerebro": null, "Conspirar": 1 },
      "bb-magus": { "Líder Espiritual": null, "Sobrecarga Telepática": 1, "Asalto Mental": 1 },
      "bb-gunner": {},
      "bb-sapper": { "Desafío Final": null, "Granadero": null, "Explosivos": 1 },
      "bb-sniper": { "Posición Oculta": null },
      "bb-knife-fighter": { "Asesino": null, "Contraataque": null },
      "brood-brothers-agitator": { "Devoto": null, "Emisor Psiren": null },
      "brood-brothers-iconward": { "Icono del Culto": null, "Devoción a la Mente de Progenie": null },
      "brood-brothers-medic": { "¡Médico!": null, "Botiquín": 1 },
      "brood-brothers-trooper": { "Activación en Grupo": null },
      "brood-brothers-veteran": { "Resistente": null, "Guardaespaldas": null },
      "brood-brothers-vox-operator": { "Señal": 1, "Interferir": 1 },
      "brood-brothers-psychic-familiar": { "Pequeño": null, "Activación en Grupo": null, "Escurridizo": null },
    },
  },
  "canoptek-circle": {
    rules: ["Matriz de nodos obelisco"],
    strategy: ["Hiperescudo", "Repulsión criptogravítica", "Amplificación transdinámica", "Drenaje de almas"],
    firefight: ["Destello de escudo", "Respuesta nodal", "Animar nodos obelisco", "Siervo sacrificial"],
    operatives: {
      "canoptek-geomancer": { "Control de nodos": null, "Perturbación geomántica": 1, "Control canóptico": 1, "Brecha molecular": 1 },
      "canoptek-tomb-crawler": { "Destierro dimensional": null, "Centinela armado": null, "Firme": null },
      "canoptek-accelerator": { "Sobrecarga": 1, "Sobrecarga craneal": 1 },
      "canoptek-reanimator": { "Reanimar": null, "Haz de nanoescarabajos": 1 },
      "canoptek-warrior": { "Defensa agresiva": null, "Constructo prescindible": null, "Correteo incesante": null },
    },
  },
  "celestian-insidiants": {
    rules: ["Inspiración", "Martirio", "Bendiciones", "Armas de las cazadoras de brujas", "Antipsíquico"],
    strategy: ["Sospechar y eliminar", "Sufrimiento y sacrificio", "Determinación iracunda", "Resiliencia sagrada"],
    firefight: ["Gloria a las mártires", "Persecución inquebrantable", "Fe y furia", "Odio ferviente"],
    operatives: {
      "celestian-superior": { "Ejemplo sagrado": null, "Mentora espiritual": 1 },
      "celestian-reliquarius": { "Portaestandarte del simulacro": null, "Devoción": null },
      "celestian-censor": { "Portaestandarte": null, "Campo nulo": null, "Ritual anulador": 1 },
      "celestian-abjuror": { "Escudo": null, "Defensora sagrada": null },
      "celestian-denuncia": { "Exorcista acusadora": null, "Proclama sus hazañas": 1 },
      "celestian-insidiants-cremator": { "Pira inspiradora": null, "Torrente 0": null },
      "celestian-insidiants-mortisanctus": { "Ultimátum fanático": null, "Guardia de filo": null },
      "celestian-insidiants-warrior": { "Golpes inspirados": null },
    },
  },
  "chaos-cult": {
    rules: ["Mutación", "Dones Malditos", "Alas Deformes (don)", "Veloz (don)", "Quitinoso (don)", "Cornudo (don)", "Fibroso (don)", "Espinoso (don)"],
    strategy: ["Éxtasis en el Dolor", "Embate Ferviente", "Criaturas de Pesadilla", "Aura Nauseabunda"],
    firefight: ["Seguidor Fiel", "Mutación Aberrante", "Muerte Frenética", "Desatar al Demonio"],
    operatives: {
      "chaos-cult-demagogue": { "Incitar a la Matanza": 1, "Incitar a la Prisa": 1 },
      "chaos-cult-iconarch": { "Portaestandarte": null, "Icono Ruinoso": 1 },
      "chaos-cult-devotee": { "Activación en Grupo": null },
      "chaos-cult-blessed-blade": { "Abatirlos": null, "Unidos en Propósito": null },
      "chaos-cult-mindwitch": { "Diluvio Atroz": 1, "Vórtice Maléfico": 1 },
      "chaos-cult-mutant": { "Mutante Maldito": null, "Regeneración Antinatural": null },
      "chaos-cult-torment": { "Tormento Maldito": null, "Bruto": null, "Regeneración Antinatural": null },
    },
  },
  "exodite-dragon-masters": {
    rules: ["Tácticas de caballería dracónica", "Agilidad del corcel", "Velocidad mercurial"],
    strategy: ["Precisión veloz como el viento", "Furia dracónica", "Flujo sinuoso", "Arrollarlos"],
    firefight: ["Maestría de jinete", "Espíritu superviviente", "Salto", "Hambre feral"],
    operatives: {
      "clanblade": { "Escudo de escamas": null, "Reflejo concentrado": null, "Punta de lanza del clan": null, "Cosecha del canto lunar": null, "Nimbo espectral": null, "Guardia de filo": null },
      "stonesinger": { "Canto de renovación": 1, "Lamentos del mundo": 1, "Gracia del viento": 1, "Purificación de la luna pálida": 1, "Ira de la tierra": null, "Sembrar las semillas": null },
      "leystalker": { "Apuntado": null, "Escamaoscura implacable": null, "Fantasma esquivo": null, "Disparo predestinado": null, "Verdugo nómada": null, "Centinela del nexo": null, "Manto del ocaso": null },
      "drakolithe": { "Evasión preternatural": null, "Bestia": null },
    },
  },
  "goremongers": {
    rules: ["Tanques de Sangre", "Runas de Khorne", "Sanguavitae"],
    strategy: ["Tenacidad Sangrienta", "Caza de Sangre", "Violencia Potenciada", "Resistencia Aumentada"],
    firefight: ["Final Destructivo", "Lacerar la Carne", "Agresión Desatada", "Sed de Sangre"],
    operatives: {
      "goremonger-blood-herald": { "Favor de Khorne": null, "Apoteosis Inminente": null },
      "goremonger-bloodtaker": { "Ritual": null, "Ritual de Transfusión": 1 },
      "goremonger-impaler": { "Arrastre": null, "Combustible de Sangre": 1 },
      "goremonger-inciter": { "Incitar la Caza": null, "Correr y Rociar": 1 },
      "goremonger-skullclaimer": { "Bruto": null, "Reclamar Cráneo": null },
      "goremonger-stalker": { "Picos de Escalada": null, "Acechador de Azoteas": null },
      "goremonger-aspirant": { "Sed de Sangre Obsesiva": null },
    },
  },
  "hernkyn-yaegirs": {
    rules: ["Ingeniosos", "Exploradores Intrépidos"],
    strategy: ["Enfrentamiento Oculto", "Maestría con la Hoja", "Supervivientes Duros", "En Posición"],
    firefight: ["Robusto", "Lazos que Unen", "Ningún Kin Atrás", "Defensa Firme"],
    operatives: {
      "yaegir-theyn": { "Aventurero Veterano": null, "Convicción Absoluta": null },
      "yaegir-bladekyn": { "Acechador": null, "Dureza Irreprimible": null },
      "yaegir-bombast": { "Negociación a Revólver": null, "Asesino Descarado": null },
      "yaegir-ironbraek": { "Campo de Minas": null, "Minas HY-Pex": null },
      "yaegir-gunner": { "Bípode": null },
      "yaegir-riflekyn": { "Posición Oculta": null, "Capa Weavewërke": null },
      "yaegir-tracker": { "Visor Panespectral": null, "Rastreador": null },
      "yaegir-warrior": { "Intrépido": null },
    },
  },
  "inquisitorial-agents": {
    rules: ["Requisa Inquisitorial", "Tomos Inquisitoriales"],
    strategy: ["Denunciar", "Escrutinio Intenso", "Presa", "Jurisdicción Irrefutable"],
    firefight: ["Autoridad Absoluta", "Persecución Implacable", "La Voluntad del Emperador", "Presencia Intimidante"],
    operatives: {
      "inquisitorial-interrogator": { "Tomos Inquisitoriales": null },
      "inquisitorial-tome-skull": { "Tomo Consagrado": null, "Máquina": null, "Prescindible": null, "Activación en Grupo": null },
      "inquisitorial-questkeeper": { "Propósito Irreprimible": null, "Fanático": null },
      "inquisitorial-death-world-veteran": { "Cazador": null, "Curtido": null },
      "inquisitorial-hexorcist": { "Hexorcizar": null, "Castigar": 1 },
      "inquisitorial-penal-legionnaire": { "Máscara Química": null, "Cruel": null },
      "inquisitorial-pistolier": { "Pistolero": null, "Andanada de Pistolas": 1 },
      "inquisitorial-gun-servitor": { "Lobotomizado": null },
      "inquisitorial-agents-autosavant": { "Escribano": null, "Informe Irrefutable": null, "Armado a la Ligera": null },
      "inquisitorial-agents-enlightener": { "Sin Escapatoria": null, "Extraer Información": null },
      "inquisitorial-agents-mystic": { "Portaestandarte": null, "Armado a la Ligera": null, "Escrutar": 1 },
      "inquisitorial-agents-prosecutor": { "Nulo psíquico": null },
      "inquisitorial-agents-witchseeker": { "Nulo psíquico": null },
      "inquisitorial-agents-vigilator": { "Nulo psíquico": null },
      "inquisitorial-agents-scion-medic": { "¡Médico!": null, "Botiquín": 1 },
      "inquisitorial-agents-scion-trooper": { "Equipo adaptable": null },
      "inquisitorial-agents-scion-gunner": {},
      "inquisitorial-agents-scion-vox": { "Señal": 1 },
    },
  },
  "legion-of-the-damned": {
    rules: ["Llegar en la hora de necesidad", "Que arda vuestro odio (Pyromortis)"],
    strategy: ["Bólteres de la condenación", "Malicia ardiente", "Aparecidos inmortales", "Fuerza sobrenatural"],
    firefight: ["Infundir terror", "Mártires eternos", "Formas espectrales", "La ira del Emperador"],
    operatives: {
      "legion-of-the-damned-sergeant": { "Asidero en la realidad": null, "Halo de hierro": null },
      "legion-of-the-damned-gunner": {},
      "legion-of-the-damned-ancient": { "Vexilla Mortis": null, "Portaicono": null },
      "legion-of-the-damned-incinerator": { "Vanguardia ardiente": null, "Torrente 0\"": null },
      "legion-of-the-damned-spectral-legionnaire": { "Venganza llameante": null },
    },
  },
  "mandrakes": {
    rules: ["En las Sombras", "Golpe al Alma", "Pasaje de Sombras", "Entidades Umbrías"],
    strategy: ["Horror Reptante", "Manto Crepuscular", "Filo en la Oscuridad", "Pesadilla Ineludible"],
    firefight: ["Escurrirse de la Vista", "Festín de Almas", "Ningún Lugar donde Esconderse", "Mordisco de la Sombra"],
    operatives: {
      "mandrakes-nightfiend": { "Susurros Desgarradores": null, "Oubliex": null },
      "mandrakes-abyssal": { "Fuego Funesto": null, "Envolver en Fuego Funesto": 1 },
      "mandrakes-chooser-of-the-flesh": { "Cosecha de Almas": null, "Coleccionista de Piezas": null },
      "mandrakes-dirgemaw": { "Foco Obsesivo": null, "Proyección Pareidólica": 1 },
      "mandrakes-shadeweaver": { "Portal de Sombras": null, "Tejer Oscuridad": 1 },
      "mandrakes-warrior": { "Guerrero Sombrío": null },
    },
  },
  "murderwing": {
    rules: ["Retrorreactor", "Acciones de BOOST", "Astartes"],
    strategy: ["Sacrificar al débil", "Pesadilla en las alturas", "Depredadores desde arriba", "Infundir miedo"],
    firefight: ["Descenso asesino", "Honor olvidado", "Narcisismo malicioso", "Alas de oscuridad"],
    operatives: {
      "murderwing-chaos-lord": { "Senda de la condenación": null },
      "murderwing-chaos-champion": { "Campeón del Caos": null, "Senda de la gloria": null },
      "murderwing-curseclaw": { "Ataque frenético": null, "Arrebatar": 1 },
      "murderwing-depredator": { "Desmembramiento horrible": null, "Tajo": 1 },
      "murderwing-huntmaster": { "Golpe desde arriba": 1, "Presa acorralada": null },
      "murderwing-raptor": { "Emoción del vuelo": null },
      "murderwing-shrieker": { "Alarido": 1, "Vocotransmisores modificados": null },
      "murderwing-skysear": {},
      "murderwing-warp-talon": { "Rasgar el velo": null },
    },
  },
  "nemesis-claw": {
    rules: ["Astartes", "Vestidos de Medianoche"],
    strategy: ["Venimos a por Vosotros", "La Caza Negra", "Vista de Presa", "Regreso a la Oscuridad"],
    firefight: ["Alarido Vox", "Muerte al Falso Emperador", "Propensión al Asesinato", "Luchador Sucio"],
    operatives: {
      "nemesis-claw-visionary": { "Presciencia": null, "Premonición": 1 },
      "nemesis-claw-fearmonger": { "Terroquímica": null, "Envenenar Objetivo": 1 },
      "nemesis-claw-ventrilokar": { "Portaestandarte": null, "Mímica Inquietante": 1 },
      "nemesis-claw-skinthief": { "Desollarlos Vivos": null, "Tirano de los Fosos de Desuello": null },
      "nemesis-claw-gunner": {},
      "nemesis-claw-heavy-gunner": {},
      "nemesis-claw-screecher": { "Chillón": null, "Apetito de Crueldad": null },
      "nemesis-claw-warrior": { "Atormentador Cruel": null },
    },
  },
  "nobz-mob": {
    rules: ["El más fuerte manda", "Grot de munición"],
    strategy: ["¡Dakka! ¡Dakka! ¡Dakka!", "¡Waaagh!", "¡A por ellos!", "Los orkos nunca pierden"],
    firefight: ["Con ganas de bronca", "Grot con suerte", "Zurra", "¡Allá vamos!"],
    operatives: {
      "nobz-mob-killa-boss": { "¡Dejad de hacer el tonto!": null, "Amenaza verde": null },
      "nobz-mob-boss-nob": { "Kustom": null },
      "nobz-mob-dakka-boss": { "Salva / Rociada": null },
      "nobz-mob-hacka-boss": { "Blindado": null, "Tajo": 1 },
      "nobz-mob-klaw-boss": { "Estrujar": null, "Agarrar": null, "Manos de garra": null },
      "nobz-mob-klobber-boss": { "Tipo duro": null, "Porrazo": 1 },
      "nobz-mob-skorcha-boss": { "Quemar / ¡Kabum!": null },
      "nobz-mob-bomb-grot": { "Palos explosivos": null, "¡Bum!": null },
      "nobz-mob-knife-grot": { "Escurridizo": null, "Luchador tramposo": null },
      "nobz-mob-gun-grot": { "¡Eh, eso es mío!": null, "¡Déjame probar esa!": null },
    },
  },
  "ratlings": {
    rules: ["Escabullirse", "Brecha (Tomb World)"],
    strategy: ["Escurridizo", "Asalto de Primera Línea", "Posiciones de Tirador", "Tiradores de Élite"],
    firefight: ["Ladronzuelo", "Disparar y Esconderse", "Instinto de Supervivencia", "Tiro Preciso"],
    operatives: {
      "fixer": { "Contactos del Munitorum": null, "Designar Objetivo": null },
      "battlemutt": { "Alerta Temprana": null, "Bestia": null },
      "bomber": { "Cable Trampa": null, "Mina": null },
      "bullgryn": { "Escudo": null, "Bruto": null, "Lento de Entendederas": null },
      "ogryn": { "Carga a la Bayoneta": null, "Bruto": null, "Lento de Entendederas": null },
      "ratlings-big-shot": {},
      "ratlings-hardbit": { "Cazador": null, "Al Acecho": null },
      "ratlings-raider": { "Tirachinas": 1, "Garfio": null },
      "ratlings-sneak": { "Óptica": 1, "Evadir": null },
      "ratlings-sniper": {},
      "ratlings-spotter": { "Avistar": 1 },
      "ratlings-stashmaster": { "Ligero de Manos": null, "Bien Surtido": null },
      "ratlings-vox-thief": { "Interceptar Comunicaciones": 1 },
    },
  },
  "raveners": {
    rules: ["Túnel", "Excavar", "Instinto Depredador", "Dominar (cambio ago-26)"],
    strategy: ["Muerte desde Abajo", "Acechadores del Túnel", "Emergencia Fulgurante", "Desaparecer Retorciéndose"],
    firefight: ["Evasión Reptante", "Frenesí de Muerte", "Horror Subterráneo", "Golpe Excavador"],
    operatives: {
      "ravener-prime": { "Cresta Neurodepredadora": null, "Enlace Sináptico": null },
      "tremorscythe": { "Emboscada Subterránea": null, "Cazador Hipersensorial": null },
      "venomspitter": { "Hinchar Saco Dorsal": 1 },
      "wrecker": { "Aplastar": null, "Caparazón Reforzado": null },
      "ravener-warrior": { "Conducta Instintiva": null },
      "raveners-felltalon": { "Veneno": null, "Embestida Tóxica": 1 },
    },
  },
  "sanctifiers": {
    rules: ["Llamarada", "Sermón del Ministorum"],
    strategy: ["El Emperador Protege", "Reyerta Ferviente", "Persecución Celosa", "Reunir al Rebaño"],
    firefight: ["Rosarius", "Erradicación Ardiente", "Redimido por el Fuego", "Devoción Inquebrantable"],
    operatives: {
      "confessor": { "Declamación Imperiosa": null, "Encabezar la Procesión": null },
      "cherub": { "Querubín": null, "Volar": null, "Incentivar": 1 },
      "death-cult-assassin": { "Postura de Hojas": null, "Asesina Entrenada": 1 },
      "drill-abbot": { "Disciplinario de la Schola Progenium": null, "Cráneo Nulo": null },
      "miraculist": { "Envuelta en Llamas": null, "Milagro": null },
      "missionary": { "Reliquia Sagrada": null, "Difundir la Palabra del Dios-Emperador": null },
      "persecutor": { "Castigo Despiadado": null, "Retribución Fanática": null },
      "salvationist": { "Campo de Conversión": null, "Botiquín": 1 },
      "sanctifiers-conflagrator": { "Torrente Gemelo": null, "Soporte de Santificación": null },
      "sanctifiers-preacher": { "Defender la Fe": null },
      "sanctifiers-reliquant": { "Icono del Culto": null, "Devoción al Culto Imperial": null },
    },
  },
  "scout-squad": {
    rules: ["Exploración Avanzada"],
    strategy: ["Combate de Guerrilla", "Emboscada", "Entrenamiento Adaptable", "Reubicación Sigilosa"],
    firefight: ["Entrenamiento Astartes", "Fisiología en Bruto", "Aspirante Envalentonado", "Posición Encubierta"],
    operatives: {
      "sergeant": { "Astartes": null, "Guía y Experiencia": null },
      "heavy-gunner": { "Bípode de arma pesada": null },
      "hunter": { "Lanzagarfios": null, "Asalto con Garfio": null },
      "sniper": { "Capa de Camuflaje": null, "Óptica": 1 },
      "tracker": { "Rastrear Enemigo": 1, "Escaneo Auspex": 1 },
      "warrior": { "Equipo Adaptable": null },
    },
  },
  "spectre-squad": {
    rules: ["Pericia de élite", "Capas de camuflaje"],
    strategy: ["Desaparecer", "Combate oculto", "Andanada emboscada", "Paciencia"],
    firefight: ["Esquivar", "Asesinos silenciosos", "Reflejos agudos", "Defensa preparada"],
    operatives: {
      "veteran-sergeant": { "Asignar misión": 0 },
      "gunner": {},
      "stub-gunner": { "Fuego de supresión": null },
      "sharpshooter": { "Posición oculta": null },
      "field-medicae": { "¡Médico!": null, "Botiquín": 0 },
      "grenadier": { "Granadero": null, "Mina melta": null, "Mina de proximidad": null },
      "heavy-gunner": { "Equipo de arma": null },
      "trooper": { "Sangre fría": null },
      "spectre-squad-vox-relay-beacon": { "Predespliegue": null, "Prescindible": null, "Señal": 1 },
      "spectre-squad-guide": { "Killzone preparado": null, "Terreno explorado": null },
      "spectre-squad-loader": { "Asistencia de arma": null, "Cargar arma": 1 },
      "spectre-squad-vox-operator": { "Señal": 1 },
    },
  },
  "tempestus-aquilons": {
    rules: ["Inserción por Descenso", "Graviparacaídas"],
    strategy: ["Ofensiva Súbita", "Mantener el Impulso", "Ojo en lo Alto", "Descender y Asegurar"],
    firefight: ["Descenso en Caliente", "Ajustar Coordenadas", "Ejemplares Tempestus", "Progena"],
    operatives: {
      "tempestor": { "Veterano Tempestus": null, "Mando": 1 },
      "grenadier": { "Granadero": null },
      "gunner-melta": {},
      "gunner-plasma": {},
      "precursor": { "Cuchillero Despiadado": null, "Dinámico": null },
      "tempestus-aquilons-gunfighter": { "Salva": null, "Duelo de Pistolas": null },
      "tempestus-aquilons-marksman": { "Posición Oculta": null, "Atalaya del Tirador": null },
      "tempestus-aquilons-servo-sentry": { "Máquina": null, "Torreta": null },
      "tempestus-aquilons-trooper": { "Inserción Rápida": null, "Aterrizaje Veloz": null },
    },
  },
  "vespid-stingwings": {
    rules: ["Carga de Neutrones", "Comunión", "Volar"],
    strategy: ["Exoesqueleto Endurecido", "Agilidad Aérea", "Depredadores Aéreos", "Aguijón"],
    firefight: ["Ocelos", "Vuelo Raudo", "Sobrecarga de Neutrones", "Veneno Feroz"],
    operatives: {
      "strain-leader": { "Yelmo de Comunión": null, "Comulgar": null },
      "swarmguard": { "Antorcha Celeste": null, "Asalto de Antorcha Celeste": 2 },
      "shadestrain": { "Equipo Fantasma": null, "Camuflado": null },
      "oversight-drone": { "Dron Evasivo": null, "Guía Aérea": 1 },
      "warrior": { "Instinto Guerrero": null },
      "vespid-stingwings-longsting": { "Fragmento de Neutrones": null },
      "vespid-stingwings-skyblast": { "Bombardeo de Neutrones": null },
    },
  },
  "wolf-scouts": {
    rules: ["Tormenta elemental", "Astartes cazadores"],
    strategy: ["Velado por la tormenta", "Mordisco de la tormenta", "Ira tempestuosa", "Luchadores salvajes"],
    firefight: ["Sentidos agudos", "Tocado por Lokyar", "Contraataque", "Fisiología transhumana"],
    operatives: {
      "wolf-scouts-lider-manada": { "Astucia lupina": null, "Veterano curtido": null },
      "wolf-scouts-lobo-fenrisiano": { "Depredador instintivo": null, "Abalanzarse": null },
      "wolf-scouts-portacolmillos": { "Cirugía espiritual": null, "Bálsamos curativos": 1 },
      "wolf-scouts-ojogelido": { "Ejecución velada": null, "Sentidos de cazador": 1 },
      "wolf-scouts-artillero": { "Furia de la tempestad": null },
      "wolf-scouts-maestro-trampas": { "Mina disruptora": null, "Mina de proximidad": null },
      "wolf-scouts-sacerdote-runico": { "Echar las runas": null, "Invocar la tormenta": 1 },
      "wolf-scouts-cazador": { "Temperamento feroz": null },
    },
  },
  "wrecka-krew": {
    rules: ["Hasta Arriba", "Arrase Destroza"],
    strategy: ["Destrucción", "Pasado de Vueltas", "¡Waaagh!", "Tipos Duros"],
    firefight: ["Pelea de Verdad", "¡Kabum!", "Solo un Rasguño", "Trabajo de Demolición"],
    operatives: {
      "wrecka-krew-demolisha": { "Detonar": null, "Temperamento Temerario": null },
      "wrecka-krew-luchador": { "Romper Cosas": 1 },
      "wrecka-krew-nob-jefe": { "Salva": null, "Jefe Destroza": null },
      "wrecka-krew-krusha": { "Machacar": null, "Acorazado": null },
      "wrecka-krew-artillero-kazatanques": { "Vena Kompetitiva": null },
      "wrecka-krew-kohetero-kazatanques": { "Pulsa": null, "Onda de Choque": null },
      "wrecka-krew-garrapato-bomba": { "Explosivo": null, "Tonto": null, "¡Bum!": null, "Prescindible": null },
    },
  },
  "xv26-stealth-battlesuits": {
    rules: ["Kauyon", "Campos de sigilo"],
    strategy: ["Cazadores pacientes", "Preparar emboscada", "Lazos de unidad", "Contramedidas holográficas"],
    firefight: ["Retrorreactores vectoriales", "Activar retrorreactor", "Velo fantasma", "Protocolos salvadores"],
    operatives: {
      "xv26-shasvre": { "Controlador de drones": null, "Por el Bien Supremo": null },
      "xv26-infiltrator": { "Protocolos encubiertos": null },
      "xv26-neutraliser": { "Sensores multiespectro": null, "Interferencia de sistemas": 1 },
      "xv26-designator": { "Marcador láser": null, "Marcador concentrado": 1 },
      "xv26-liberator": { "Granadero": null },
      "xv26-lodestar": { "Lanzador de electrochaff": null, "Baliza de guía": null },
      "xv26-stealth-battlesuits-gun-drone": { "Dron": null, "Lanzagranadas de fotones": 1 },
      "xv26-stealth-battlesuits-marker-drone": { "Dron": null, "Marcador láser": null },
    },
  },
};

test("reglas de facción y ardides coinciden con la ficha oficial", () => {
  for (const [factionId, sheet] of Object.entries(SHEETS)) {
    const { factionRules, ploys } = FACTION_MAP[factionId];
    assert.deepEqual(factionRules.map((rule) => rule.name).filter((name) => !NOT_RULES.includes(name)), sheet.rules, `${factionId} reglas`);
    for (const kind of ["strategy", "firefight"] as const) {
      const names = ploys.filter((ploy) => ploy.kind === kind).map((ploy) => ploy.name);
      assert.deepEqual(names, sheet[kind], `${factionId} ${kind}`);
    }
    assert.equal(new Set(ploys.map((ploy) => ploy.id)).size, ploys.length, `${factionId} ids`);
  }
});

test("cada agente trae las habilidades de su ficha y sus acciones con su coste", () => {
  for (const [factionId, sheet] of Object.entries(SHEETS)) {
    const { operatives } = FACTION_MAP[factionId];
    assert.deepEqual(operatives.map((op) => op.id).sort(), Object.keys(sheet.operatives).sort(), factionId);
    for (const template of operatives) {
      const expected = sheet.operatives[template.id];
      const where = `${factionId}/${template.id}`;
      assert.deepEqual(template.rules.map((rule) => rule.name), Object.keys(expected), where);
      const actions = actionsOf(factionId, template);
      for (const [name, apCost] of Object.entries(expected)) {
        if (apCost === null) continue;
        const found = actions.filter((action) => action.name === name);
        assert.deepEqual(found.map((action) => action.apCost), [apCost], `${where} ${name}`);
      }
    }
  }
});

/** Las 4 piezas de equipo de facción de cada equipo Classified, según el PDF oficial de GW. */
const EQUIPMENT: Record<string, string[]> = {
  "angels-of-death": ["Purity Seals", "Auspex", "Chapter Reliquaries", "Tilting Shields"],
  "battleclade": ["Electromantic Capacitors", "Concealed Apparatus", "Covert Guises", "Neurocyclic Reserve Cells"],
  "blades-of-khaine": ["Rune of Prophecy", "Wraithbone Talisman", "Rune of Shielding", "Rune of Foresight"],
  "brood-brothers": ["Covert Guises", "Cult Knives", "Cult Talisman", "Lookout"],
  "canoptek-circle": ["Nanoscarab Caskets", "Phase Shifter", "Matrix Manipulator", "Awakened Obelisk Nodes"],
  "celestian-insidiants": ["Saintly Relics", "Auto-Flagellator", "Psyk-Out Grenades", "Vocifera Mortis"],
  "chaos-cult": ["Baleful Script", "Covert Guises", "Unholy Talisman", "Vile Blessing"],
  "deathwatch": ["Sanctus-V Bioscryer Cuffs", "Ammunition Reserve", "Digital Weapons", "Scrutavore Servo-Thrall"],
  "exodite-dragon-masters": ["Dragonscale Mesh", "Clan Talismans", "Lileathan Crystal Matrices", "Spirit Stones"],
  "goremongers": ["Chaos Sigil", "Wrist Chains", "Gory Totem", "Bloody Cadaver"],
  "hernkyn-yaegirs": ["Stabilised Bolt Shells", "Firestorm Bolt Shells", "Plasma Knives", "KV-Ceramide Undersuit"],
  "inquisitorial-agents": ["Inquisitorial Rosette", "Combat Daggers", "Armoured Bodysuits", "Servo-Skull"],
  "legion-of-the-damned": ["Gheist Shells", "Imperial Tarot Scryer", "Ghostly Flames", "Seals of Execration"],
  "mandrakes": ["Chain Snare", "Shadow Glyph", "Soul Gem", "Bone Darts"],
  "murderwing": ["Clawed Armour", "Warp Fuel", "Bladefins", "Vox-casters"],
  "nemesis-claw": ["Chain Snare", "Grisly Trophy", "Flayed Skin", "Comms Jammers"],
  "nobz-mob": ["Bosspoles", "Skav Squig", "Mek Speshul", "'Eavy Armour"],
  "plague-marines": ["Plague Rounds", "Poison Vents", "Plague Bells", "Blight Grenades"],
  "ratlings": ["Stolen Goods", "Improvised Armour", "Purloined Rations", "Lucky Round"],
  "raveners": ["Chromatospore Camouflage", "Heightened Senses", "Acid Blood", "Metamorphic Flesh"],
  "sanctifiers": ["Sanctification Orbs", "Imperial Cult Symbols", "Purity Seals", "Ecclesiarchy Texts"],
  "scout-squad": ["Camo Cloak", "Targeting Oculars", "Combat Blades", "Tactical Vox-Link"],
  "spectre-squad": ["Starshell Flare", "Advanced Camouflage", "Sniper Overwatch", "Tvid-Feed Triangulation"],
  "tempestus-aquilons": ["Tempestus Daggers", "Combat Stimms", "Drop Augury", "Remote Overseer"],
  "vespid-stingwings": ["Neurostimulant", "Convergence Stimulant", "Accelerant Stimulant", "Aggression Stimulant"],
  "wolf-scouts": ["Wolfteeth Necklaces", "Talismanic Trophies", "Frost Weapons", "Runic Charms"],
  "wrecka-krew": ["Engine Oil", "Glyphs", "Drill Rokkits", "Extra Armour"],
  "xv26-stealth-battlesuits": ["Advanced Blacksun Filters", "Hardwired Target Locks", "XV26 Multitrackers", "Counter-Network Jammers"],
  "elucidian-starstriders": ["Armoured Undersuit", "Hot Shot Capacitor Packs", "Improved Coordinates Uplink", "Rapid Gunnery"],
  "gellerpox-infected": ["Mutoid Vermin", "Polluted Stockpile", "Mutated Symptoms", "Plague Bellows"],
  "blooded": ["Chaos Sigil", "Sinister Trophies", "Symbols of Bloody Worship", "Wicked Blades"],
  "exaction-squad": ["Reinforced Mirror-Visor", "Manacles", "Strobing Phosphor-Lumen", "Special Issue Shells"],
  "death-korps": ["Chronometer", "Comm-Beads", "Hand Axes", "Gas Bombardment"],
  "hunter-clade": ["Rad Bombardment", "Redundancy Systems", "Refractor Field", "Extremis Mind-Link"],
  "kommandos": ["Choppas", "Dynamite", "Harpoon", "Collapsible Stocks"],
  "legionaries": ["Warded Armour", "Tainted Rounds", "Chaos Talismans", "Malefic Blades"],
  "novitiates": ["Icon of Faith", "Sanctified Rounds", "Auto-Chastisers", "Holy Embrocations"],
  "pathfinders": ["Target Analysis Optic", "High-Intensity Markerlight", "Photon Grenade", "Orbital Survey Uplink"],
  "phobos-strike-team": ["Purity Seals", "Additional Utility Grenades", "Combat Blades", "Special Issue Ammunition"],
  "void-dancer-troupe": ["Wraithbone Talisman", "Shrieker Toxin Rounds", "Death Mask", "Understudy's Mask"],
  "warpcoven": ["Ensorcelled Rounds", "Daemonmaw Weapons", "Arcane Robes", "Sorcerous Scrolls"],
  "wyrmblade": ["Blasting Charges", "Cult Knives", "Explosive Traps", "Spotlights"],
  "farstalker-kinband": ["Piercing Shot", "Toxin Shot", "Meat", "Trophy"],
  "fellgor-ravagers": ["Brass Adornments", "Gore Marks", "Chaos Sigil", "War Paint"],
  "hand-of-the-archon": ["Chain Snare", "Wicked Blades", "Toxin Coating", "Refined Poison"],
  "hearthkyn-salvagers": ["Plasma Knives", "Climbing Rigs", "Excavation Tools", "Writ of Claim"],
  "hierotek-circle": ["Magnification Conduits", "Phase Shifter", "Tesseract Cube", "Tesla Weave"],
  "imperial-navy-breachers": ["Rebreathers", "System Override Device", "Slugs", "Combat Stimms"],
  "kasrkin": ["Foregrip", "Long-range Scope", "Relics of Cadia", "Combat Daggers"],
  "corsair-voidscarred": ["Diuturnal Mantles", "Mistfield", "Runes of Guidance", "Star Charts"],
};

test("cada equipo cotejado tiene sus 4 piezas de equipo de facción y no las repite como regla", () => {
  assert.deepEqual(Object.keys(FACTION_LOADOUTS).sort(), Object.keys(EQUIPMENT).sort());
  for (const [factionId, names] of Object.entries(EQUIPMENT)) {
    const { equipment } = FACTION_LOADOUTS[factionId];
    assert.deepEqual(equipment.map((item) => item.englishName), names, factionId);
    assert.ok(equipment.every((item) => item.name && item.text), factionId);
    assert.ok(!FACTION_MAP[factionId].factionRules.some((rule) => rule.name === "Equipo de facción"), factionId);
  }
  const ids = Object.values(FACTION_LOADOUTS).flatMap(({ equipment }) => equipment.map((item) => item.id));
  assert.equal(new Set(ids).size, ids.length);
});
