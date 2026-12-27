/**
 * Acciones únicas de cada agente según las reglas oficiales de su equipo (rama docs/reglas-oficiales, consultadas el
 * 23 de diciembre de 2026). Las que ya traen su coste en `rules` de la ficha no se repiten aquí.
 */
export interface SheetAction {
  id: string;
  name: string;
  apCost: number;
  /** Coste con orden Oculto, si es otro. */
  concealedApCost?: number;
  perActivation?: number;
  /** Solo si se eligió la mejora del mismo nombre: la ficha en partida la conserva como regla. */
  upgrade?: true;
  perRound?: number;
  perBattle?: number;
  fromRound?: number;
  /** Acciones que no caben en la misma activación. */
  notWith?: readonly string[];
  grenade?: import("./grenades").GrenadeKind;
}

type Extra = Omit<SheetAction, "id" | "name" | "apCost">;

const act = (name: string, apCost = 1, extra: Extra = {}): SheetAction => ({
  id: name,
  name,
  apCost,
  perActivation: 1,
  ...extra,
});

const ONCE_PER_ROUND: Extra = { perRound: 1 };
const MARKERLIGHT = act("Marcador láser");
const INTERSTITIAL_COMMAND = act("Mando intersticial");

/** Por equipo y ficha: hay fichas de equipos distintos con el mismo id. */
export const OPERATIVE_ACTIONS: Record<string, Record<string, readonly SheetAction[]>> = {
  "angels-of-death": { "aod-eliminator": [act("Ópticas")] },
  battleclade: {
    "bc-technoarcheologist": [act("Omniescáner")],
    "bc-underseer": [act("Acumulador Datacoronal"), act("Anulación de Red", 1, { perActivation: 2 })],
    "bc-autoproxy": [act("Mirada del Omnissiah")],
    "bc-breacher": [act("Brecha")],
    "bc-technomedic": [act("Reparación Expeditiva")],
  },
  blooded: {
    "bl-commsman": [act("Señal"), act("Actuación sacrílega")],
    "bl-corpseman": [act("Estimulantes")],
    "bl-enforcer": [act("Hacer cumplir")],
  },
  "brood-brothers": {
    "bb-sapper": [act("Explosivos", 1, { perBattle: 2, notWith: ["charge", "dash", "fall-back"] })],
    "bb-magus": [act("Sobrecarga Telepática"), act("Asalto Mental")],
    "bb-primus": [act("Conspirar", 1, ONCE_PER_ROUND)],
    "bb-patriarch": [act("A las Sombras"), act("Control Mental", 2)],
    "brood-brothers-vox-operator": [act("Interferir", 1, ONCE_PER_ROUND)],
  },
  "canoptek-circle": {
    "canoptek-geomancer": [act("Perturbación geomántica"), act("Control canóptico"), act("Brecha molecular")],
    "canoptek-accelerator": [act("Sobrecarga"), act("Sobrecarga craneal")],
    "canoptek-reanimator": [act("Haz de nanoescarabajos", 1, ONCE_PER_ROUND)],
  },
  "celestian-insidiants": {
    "celestian-superior": [act("Mentora espiritual", 1, ONCE_PER_ROUND)],
    "celestian-censor": [act("Ritual anulador", 1, ONCE_PER_ROUND)],
    "celestian-denuncia": [act("Proclama sus hazañas")],
  },
  "chaos-cult": {
    "chaos-cult-demagogue": [act("Incitar a la Matanza"), act("Incitar a la Prisa")],
    "chaos-cult-iconarch": [act("Icono Ruinoso")],
    "chaos-cult-mindwitch": [act("Diluvio Atroz"), act("Vórtice Maléfico")],
  },
  "corsair-voidscarred": {
    "corsair-soul-weaver": [act("Canal de almas"), act("Curación de almas")],
    "corsair-starstorm-duellist": [act("Ráfaga de pistolas")],
    "corsair-way-seeker": [act("Pliegue disforme"), act("Escudo protector")],
  },
  "death-korps": {
    "death-korps-medic": [act("Botiquín")],
    "death-korps-spotter": [act("Señalar")],
    "death-korps-vox-operator": [act("Señal")],
  },
  "elucidian-starstriders": {
    canid: [act("Recoger")],
    "death-cult-executioner": [act("Asesino entrenado")],
    "lectro-maester": [act("Calibrar voltagheist", 0)],
    "rejuvenat-adept": [act("Suero curativo")],
    voidmaster: [act("Fuego implacable", 1, { notWith: ["shoot"] })],
  },
  "exaction-squad": {
    "proctor-exactant": [act("Desplegar Nuncio-aquila", 0)],
    chirurgant: [act("Botiquín")],
    malocator: [act("Veriscant")],
    marksman: [act("Óptica")],
    leashmaster: [act("Mandato R-VR", 0)],
    "cyber-mastiff": [act("Apresar", 0)],
    revelatum: [act("Señalar")],
    "vox-signifier": [act("Señal")],
  },
  "exodite-dragon-masters": {
    stonesinger: [
      act("Canto de renovación", 1, ONCE_PER_ROUND),
      act("Lamentos del mundo", 1, { ...ONCE_PER_ROUND, upgrade: true }),
      act("Gracia del viento", 1, { ...ONCE_PER_ROUND, upgrade: true }),
      act("Purificación de la luna pálida", 1, { upgrade: true }),
    ],
  },
  "farstalker-kinband": {
    "bow-hunter": [act("Energizar")],
    hound: [act("Recolectar")],
    "long-sight": [act("Vista larga")],
    stalker: [act("Ataque furtivo", 2)],
    tracker: [act("Marcado para la caza"), act("Desde el ojo en lo alto")],
  },
  "fellgor-ravagers": {
    deathknell: [act("Tañido del gong")],
    fluxbray: [act("Ráfaga de cuchillas", 2)],
    gnarlscar: [act("Ataque implacable")],
    "herd-goad": [act("Azuzar la furia")],
    shaman: [act("Rejuvenecimiento apoplético"), act("Manto de oscuridad")],
    vandal: [act("Golpe barrido")],
  },
  goremongers: {
    "goremonger-bloodtaker": [act("Ritual de Transfusión")],
    "goremonger-impaler": [act("Combustible de Sangre")],
    "goremonger-inciter": [act("Correr y Rociar")],
  },
  "hand-of-the-archon": {
    "hota-disciple-of-yaelindra": [act("Granada de tormento")],
    "hota-elixicant": [act("Administrar droga")],
    "hota-skysplinter-assassin": [act("Marcar")],
  },
  "hearthkyn-salvagers": {
    "hearthkyn-dozr": [act("Golpe de nudillos")],
    "hearthkyn-field-medic": [act("Botiquín")],
    "hearthkyn-grenadier": [act("Granada utilitaria Vâyr-3")],
    "hearthkyn-kinlynk": [act("Señal"), act("Interferencia de sistemas")],
    "hearthkyn-lokatr": [act("Avistar"), act("Escaneo panespectral")],
    "hearthkyn-kognitaar": [act("Evaluación acelerada")],
  },
  "hierotek-circle": {
    "hierotek-chronomancer": [
      INTERSTITIAL_COMMAND,
      act("Astilla temporal", 1, { perRound: 1, fromRound: 2 }),
      act("Nanomina contratemporal"),
      act("Cronómetron"),
    ],
    "hierotek-psychomancer": [
      INTERSTITIAL_COMMAND,
      act("Heraldo de la desesperación"),
      act("Velo de pesadilla"),
      act("Visión de la locura"),
    ],
    "hierotek-technomancer": [
      INTERSTITIAL_COMMAND,
      act("Reparación canóptica", 1, ONCE_PER_ROUND),
      act("Aumentar arma"),
      act("Reforzar metal"),
    ],
    "hierotek-immortal-despotek": [INTERSTITIAL_COMMAND],
    "hierotek-plasmacyte-accelerator": [act("Acelerar")],
    "hierotek-plasmacyte-reanimator": [act("Reanimar")],
    "hierotek-deathmark": [act("Visión multidimensional")],
  },
  "hunter-clade": {
    "hunter-ranger-diktat": [act("Señal")],
    "hunter-vanguard-surveyor": [act("Marcar")],
    "hunter-ranger-surveyor": [act("Marcar")],
    "hunter-vanguard-diktat": [act("Señal")],
  },
  "imperial-navy-breachers": {
    "breachers-hatchcutter": [act("Soldar"), act("Punto de abordaje")],
    "breachers-void-jammer": [act("Pulso de interferencia")],
    "breachers-surveyor": [act("Guiar"), act("Control remoto")],
    "breachers-cat-unit": [act("Señalar")],
    "breachers-gheistskull": [act("Impulso", 1, { perBattle: 1, fromRound: 2 })],
  },
  "inquisitorial-agents": {
    "inquisitorial-hexorcist": [act("Castigar")],
    "inquisitorial-agents-scion-medic": [act("Botiquín")],
    "inquisitorial-agents-scion-vox": [act("Señal", 1, { perActivation: 2 })],
    "inquisitorial-pistolier": [act("Andanada de Pistolas", 1, { notWith: ["shoot"] })],
  },
  kommandos: {
    "kommandos-boss-nob": [act("¡Akabadlo!")],
    "kommandos-breacha-boy": [act("Brecha")],
    "kommandos-comms-boy": [act("Eskuchad")],
    "kommandos-dakka-boy": [act("Carrera dakka")],
    "kommandos-grot": [act("Gancho de escalada", 1, { notWith: ["charge", "fall-back"] })],
  },
  legionaries: { "legionaries-shrivetalon": [act("Marca macabra", 2, { perBattle: 1 })] },
  mandrakes: {
    "mandrakes-abyssal": [act("Envolver en Fuego Funesto")],
    "mandrakes-dirgemaw": [act("Proyección Pareidólica")],
    "mandrakes-shadeweaver": [act("Tejer Oscuridad")],
  },
  "nemesis-claw": {
    "nemesis-claw-visionary": [act("Premonición", 1, ONCE_PER_ROUND)],
    "nemesis-claw-fearmonger": [act("Envenenar Objetivo")],
    // Tres opciones, cada una una vez por batalla.
    "nemesis-claw-ventrilokar": [act("Mímica Inquietante", 1, { perBattle: 3 })],
  },
  novitiates: {
    "novitiates-dialogus": [act("Retórica enardecedora"), act("Altavoz automático", 0)],
    "novitiates-hospitaller": [act("Herramientas de cirujano")],
    "novitiates-exactor": [act("Azotar hasta el frenesí")],
    "novitiates-reliquarius": [act("Alzar el icono", 1, { perRound: 1 })],
  },
  pathfinders: {
    "pathfinders-shasui": [MARKERLIGHT],
    "pathfinders-comms-specialist": [MARKERLIGHT, act("Señal")],
    "pathfinders-drone-controller": [MARKERLIGHT, act("Pilotaje remoto", 1, { perActivation: undefined })],
    "pathfinders-marksman": [MARKERLIGHT],
    "pathfinders-weapons-expert": [MARKERLIGHT],
    "pathfinders-shasla": [MARKERLIGHT],
    "pathfinders-blooded": [MARKERLIGHT],
    "pathfinders-transpectral": [MARKERLIGHT, act("Interferencia de sistemas")],
    "pathfinders-assault-grenadier": [MARKERLIGHT],
    "pathfinders-medical-technician": [MARKERLIGHT, act("Botiquín")],
    "pathfinders-mb3-recon-drone": [MARKERLIGHT],
    "pathfinders-mv7-marker-drone": [MARKERLIGHT],
    "pathfinders-mv31-pulse-accelerator-drone": [act("Acelerador de pulsos")],
  },
  "phobos-strike-team": {
    "infiltrator-helix-adept": [act("Guantelete Helix")],
    "infiltrator-voxbreaker": [act("Escaneo de auspex")],
  },
  "plague-marines": {
    fighter: [act("Mayal")],
    "malignant-plaguecaster": [act("Miasma venenoso"), act("Vitalidad putrescente", 1, ONCE_PER_ROUND)],
  },
  ratlings: {
    "ratlings-raider": [act("Tirachinas", 1, { notWith: ["reposition", "charge", "fall-back", "shoot"] })],
  },
  raveners: { venomspitter: [act("Hinchar Saco Dorsal")] },
  sanctifiers: {
    cherub: [act("Incentivar")],
    "death-cult-assassin": [act("Asesina Entrenada")],
    salvationist: [act("Botiquín")],
  },
  "scout-squad": {
    sniper: [act("Óptica")],
    tracker: [act("Rastrear Enemigo"), act("Escaneo Auspex")],
  },
  "spectre-squad": {
    "veteran-sergeant": [act("Asignar misión", 0)],
    "field-medicae": [act("Botiquín", 0)],
    "spectre-squad-loader": [act("Cargar arma", 1, { notWith: ["charge", "dash", "shoot"] })],
  },
  "tempestus-aquilons": { tempestor: [act("Mando")] },
  "vespid-stingwings": {
    swarmguard: [act("Asalto de Antorcha Celeste", 2)],
    "oversight-drone": [act("Guía Aérea")],
  },
  "void-dancer-troupe": {
    shadowseer: [act("Niebla de sueños", 1, ONCE_PER_ROUND), act("Espejo de mentes")],
  },
  warpcoven: {
    "warpcoven-hechicero": [
      act("Destino: Protegido por el hado"),
      act("Destino: Asolar el destino"),
    ],
    "warpcoven-hechicero-tempyrion": [
      act("Tempyrion: Ritual de reconstitución", 1, ONCE_PER_ROUND),
      act("Tempyrion: Flujo temporal"),
    ],
    "warpcoven-hechicero-fuego": [act("Fuego Disforme: Inflamar")],
    "warpcoven-tzaangor-cornista": [act("Cuerno de guerra", 0)],
  },
  "wolf-scouts": {
    "wolf-scouts-portacolmillos": [act("Bálsamos curativos", 1, ONCE_PER_ROUND)],
    "wolf-scouts-ojogelido": [act("Sentidos de cazador")],
    "wolf-scouts-sacerdote-runico": [act("Invocar la tormenta")],
  },
  "wrecka-krew": { "wrecka-krew-luchador": [act("Romper Cosas")] },
  wyrmblade: {
    "wyrmblade-sanctus-francotirador": [act("Vulnerabilidad del objetivo"), act("Visión de almas del familiar")],
    "wyrmblade-sanctus-garra": [act("Visión de almas del familiar"), act("Asesinar", 2)],
  },
  "xv26-stealth-battlesuits": {
    "xv26-designator": [act("Marcador concentrado")],
    "xv26-neutraliser": [act("Interferencia de sistemas", 1, { concealedApCost: 2 })],
  },
};

/** Los jinetes exoditas se activan dos veces por ronda, y la app solo lleva una. */
export const ACTIVATES_TWICE: Record<string, readonly string[]> = {
  "exodite-dragon-masters": ["clanblade", "stonesinger", "leystalker"],
};
