export interface FallRule {
  factionId: string;
  /** De quién es el agente que cae, visto por el jugador de esta facción. */
  fallen: "own" | "enemy";
  /** Agentes caídos a los que se aplica. */
  onlyFor?: readonly string[];
  /** Agente propio que debe seguir en pie para poder usarla. */
  needs?: string;
  text: string;
  /** Puntos de mando que se ofrecen con un botón. */
  commandPoints?: number;
}

export const FALL_RULES: readonly FallRule[] = [
  {
    factionId: "exodite-dragon-masters",
    fallen: "own",
    onlyFor: ["clanblade", "stonesinger", "leystalker"],
    text: "Ha caído un jinete: ganas 1 PM.",
    commandPoints: 1,
  },
  {
    factionId: "hearthkyn-salvagers",
    fallen: "own",
    text: "Quien lo abatió recibe una de tus fichas de Rencor para toda la batalla.",
  },
  {
    factionId: "hierotek-circle",
    fallen: "own",
    text: "Si es su primera caída, pon un marcador de Reanimación. Si vuelve, déjalo con 1 herida: el rival pierde la baja.",
  },
  {
    factionId: "fellgor-ravagers",
    fallen: "own",
    text: "Si no tenía ficha de Frenesí, la gana y sigue en juego. Para el rival ya cuenta como baja.",
  },
  {
    factionId: "void-dancer-troupe",
    fallen: "own",
    text: "Si llevas la Máscara de la Muerte y tenía un Galardón, suma 1 a la cuenta de Tragedia. Al llegar a 3 ganas 1 PM.",
  },
  {
    factionId: "celestian-insidiants",
    fallen: "own",
    text: "Si era Inspiradora, otra agente visible o a 6\" gana una Bendición.",
  },
  {
    factionId: "blooded",
    fallen: "own",
    text: "Si es tu primera caída de la ronda y había un enemigo a 6\", ganas una ficha de Sed de Sangre.",
  },
  {
    factionId: "blooded",
    fallen: "enemy",
    text: "Si es la primera caída enemiga de la ronda, ganas una ficha de Sed de Sangre.",
  },
  {
    factionId: "wrecka-krew",
    fallen: "own",
    onlyFor: ["wrecka-krew-garrapato-bomba"],
    text: "Si no usó sus explosivos, tira 1 o 2 D6: con algún 4+ explota antes de retirarlo.",
  },
  {
    factionId: "elucidian-starstriders",
    fallen: "enemy",
    needs: "elucia-vhane",
    text: "Si es la primera baja de Elucia Vhane, ganas 1 PM o un uso extra de Patente de Corso.",
    commandPoints: 1,
  },
  {
    factionId: "goremongers",
    fallen: "enemy",
    text: "Si cayó a 2\" de quien lo abatió, sube su Tanque de Sangre.",
  },
  {
    factionId: "goremongers",
    fallen: "enemy",
    needs: "goremonger-skullclaimer",
    text: "Si lo abatió el Reclamador de Cráneos con la gran hacha sierra, ganas 1 PM (una vez por ronda).",
    commandPoints: 1,
  },
  {
    factionId: "hand-of-the-archon",
    fallen: "enemy",
    text: "Quien lo abatió gana una ficha de Dolor.",
  },
  {
    factionId: "novitiates",
    fallen: "enemy",
    needs: "novitiates-superior",
    text: "Si lo abatió la Novicia Superior, ganas 1 punto de Fe, o 2 si tenía 12 heridas o más.",
  },
  {
    factionId: "mandrakes",
    fallen: "enemy",
    needs: "mandrakes-chooser-of-the-flesh",
    text: "Si lo abatió el Selector de la Carne con su espada, ganas 1 punto de Cosecha de Almas, o 2 si tenía LPA 3 o más.",
  },
  {
    factionId: "farstalker-kinband",
    fallen: "enemy",
    text: "Si era tu marca, puedes elegir otra para esta ronda.",
  },
  {
    factionId: "chaos-cult",
    fallen: "enemy",
    text: "Si lo abatió un Devoto en su alcance de control, puede Mutar (una vez por ronda).",
  },
  {
    factionId: "inquisitorial-agents",
    fallen: "enemy",
    needs: "inquisitorial-agents-enlightener",
    text: "Si cayó dentro de la zona de control del Iluminador, ganas 1 PM.",
    commandPoints: 1,
  },
  {
    factionId: "murderwing",
    fallen: "enemy",
    needs: "murderwing-chaos-champion",
    text: "Si lo abatió el Campeón del Caos y tenía tu ficha de Desafío, ganas 1 PM.",
    commandPoints: 1,
  },
  {
    factionId: "nobz-mob",
    fallen: "own",
    onlyFor: ["nobz-mob-bomb-grot"],
    text: "Si no usó la bolsa de bombas, tira 1 o 2 D6: con algún 4+ la dispara gratis antes de retirarlo.",
  },
  {
    factionId: "nobz-mob",
    fallen: "own",
    onlyFor: ["nobz-mob-skorcha-boss"],
    text: "Tira 1 o 2 D6: con algún 4+ dispara gratis el Depósito de combustible antes de retirarlo.",
  },
];
