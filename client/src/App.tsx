import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { api, type ApiResponse } from "./api";

import sargentoImg from "./assets/sargento-vigia.jpg";
import egidaImg from "./assets/egida.jpg";
import bombarderoImg from "./assets/bombardero.jpg";
import disruptorImg from "./assets/disruptor.jpg";
import tiradorImg from "./assets/tirador.jpg";
import reglasImg from "./assets/reglas-breves.jpg";

type GameState = ApiResponse<typeof api, "getState">;
type AgentId = "sargento-vigia" | "egida" | "bombardero" | "disruptor" | "tirador";

interface Weapon {
  kind: "disparo" | "combate";
  name: string;
  attacks: number;
  hit: string;
  damage: string;
  rules: string;
}

interface Rule {
  title: string;
  body: string;
  bullets?: string[];
  after?: string;
}

interface Agent {
  id: AgentId;
  role: string;
  defaultName: string;
  image: string;
  imageAlt: string;
  // Proporción del recorte de la miniatura: el recuadro la sigue para que el
  // personaje lo llene completo, de la cabeza a la peana, sin bandas negras.
  imageAspect: string;
  lpa: number;
  mov: string;
  salv: string;
  heridas: number;
  base: number;
  weapons: Weapon[];
  rules: Rule[];
  keywords: string;
}

// Datos transcritos de las hojas de personaje del PDF.
const AGENTS: Agent[] = [
  {
    id: "sargento-vigia",
    role: "Sargento Vigía",
    defaultName: "Kael Vorian",
    image: sargentoImg,
    imageAspect: "224 / 236",
    imageAlt: "Miniatura del Sargento Vigía con pistola de plasma y arma de energía",
    lpa: 3,
    mov: '6"',
    salv: "3+",
    heridas: 15,
    base: 32,
    weapons: [
      { kind: "disparo", name: "Pistola de plasma (normal)", attacks: 4, hit: "3+", damage: "3/5", rules: 'Alcance 8", Penetración 1' },
      { kind: "disparo", name: "Pistola de plasma (sobrecarga)", attacks: 4, hit: "3+", damage: "4/5", rules: 'Alcance 8", Letal 5+, Penetración 1, Sobrecalentamiento' },
      { kind: "combate", name: "Arma de energía", attacks: 5, hit: "3+", damage: "4/6", rules: "Letal 5+" },
    ],
    rules: [
      { title: "Armería adaptable", body: "Puedes elegir una opción de equipo adicional." },
      {
        title: "Mando estratégico",
        body: "Puedes hacer cada una de las siguientes cosas una vez por batalla si este agente se encuentra en la zona de aniquilación:",
        bullets: [
          "Usar un ardid de estrategia VIGÍAS DE LA MUERTE por 0 PM.",
          "Usar un ardid de tiroteo VIGÍAS DE LA MUERTE por 0 PM.",
        ],
      },
    ],
    keywords: "VIGÍAS DE LA MUERTE, IMPERIUM, ADEPTUS ASTARTES, LÍDER, SARGENTO VIGÍA",
  },
  {
    id: "egida",
    role: "Veterano Égida",
    defaultName: "Bram Corvath",
    image: egidaImg,
    imageAspect: "224 / 232",
    imageAlt: "Miniatura del Veterano Égida con maza de energía y escudo de tormenta",
    lpa: 3,
    mov: '6"',
    salv: "2+",
    heridas: 15,
    base: 32,
    weapons: [
      { kind: "disparo", name: "Pistola bólter", attacks: 4, hit: "3+", damage: "3/4", rules: 'Alcance 8"' },
      { kind: "combate", name: "Maza de energía y escudo de tormenta", attacks: 5, hit: "3+", damage: "4/6", rules: "Choque, Escudo*" },
    ],
    rules: [
      {
        title: "*Escudo",
        body: "Cuando este agente combate o contraataca con esta arma, cada uno de tus bloqueos puede asignarse para bloquear dos éxitos sin resolver (en lugar de uno).",
      },
      {
        title: "Escudo de tormenta",
        body: "Siempre que un agente dispare contra este agente, empeora en 1 el x de la regla de armas Penetración (si procede). Eso significa que Penetración 1 se ignora.",
      },
    ],
    keywords: "VIGÍAS DE LA MUERTE, IMPERIUM, ADEPTUS ASTARTES, ÉGIDA",
  },
  {
    id: "bombardero",
    role: "Veterano Bombardero",
    defaultName: "Orin Halbrecht",
    image: bombarderoImg,
    imageAspect: "172 / 231",
    imageAlt: "Miniatura del Veterano Bombardero en servoarmadura Gravis con cañón frag",
    lpa: 3,
    mov: '5"',
    salv: "3+",
    heridas: 18,
    base: 40,
    weapons: [
      { kind: "disparo", name: "Cañón frag (proyectil)", attacks: 4, hit: "3+", damage: "5/7", rules: "Penetración 1, Desgarradora" },
      { kind: "disparo", name: "Cañón frag (metralla)", attacks: 5, hit: "3+", damage: "4/5", rules: 'Ráfaga 2"' },
      { kind: "disparo", name: "Pistola bólter", attacks: 4, hit: "3+", damage: "3/4", rules: 'Alcance 8"' },
      { kind: "combate", name: "Puños", attacks: 4, hit: "3+", damage: "3/4", rules: "-" },
    ],
    rules: [],
    keywords: "VIGÍAS DE LA MUERTE, IMPERIUM, ADEPTUS ASTARTES, GRAVIS, BOMBARDERO",
  },
  {
    id: "disruptor",
    role: "Veterano Disruptor",
    defaultName: "Silas Vex",
    image: disruptorImg,
    imageAspect: "140 / 240",
    imageAlt: "Miniatura del Veterano Disruptor con carabina bólter de tirador",
    lpa: 3,
    mov: '7"',
    salv: "3+",
    heridas: 13,
    base: 32,
    weapons: [
      { kind: "disparo", name: "Carabina bólter de tirador", attacks: 4, hit: "3+", damage: "3/4", rules: "Letal 5+" },
      { kind: "combate", name: "Puños", attacks: 4, hit: "3+", damage: "3/4", rules: "-" },
    ],
    rules: [
      {
        title: "Omniinterferidor avanzado",
        body: 'GAMBITO ESTRATÉGICO. Elige un agente enemigo visible para este agente o a 6" o menos de él, y a continuación tira 1D6. En la fase de tiroteo del punto de inflexión, dicho agente enemigo no puede ser activado ni realizar acciones hasta que se dé una de las siguientes circunstancias:',
        bullets: [
          "Tu oponente ha completado la activación de un número de agentes enemigos igual al resultado del 1D6.",
          "Es el último agente enemigo en ser activado.",
        ],
      },
      {
        title: "Triangulación Auspex",
        body: "El ardid de tiroteo Lecturas de Auspex avanzadas te costará 0 PM cuando se den las dos siguientes circunstancias:",
        bullets: [
          "Este agente no está en la zona de control de agentes enemigos.",
          "El blanco de esa acción de Disparar (el blanco principal, en caso de que proceda) es visible para este agente.",
        ],
        after:
          "Ten en cuenta que no es necesario que sea este agente quien realice la acción de Disparar, y que cualquier acción de Disparar subsiguiente durante esa activación/reacción debe cumplir los mismos requisitos (o ese ardid no tiene efecto en las acciones de Disparar subsiguientes).",
      },
    ],
    keywords: "VIGÍAS DE LA MUERTE, IMPERIUM, ADEPTUS ASTARTES, DISRUPTOR",
  },
  {
    id: "tirador",
    role: "Veterano Tirador",
    defaultName: "Ezra Malach",
    image: tiradorImg,
    imageAspect: "136 / 244",
    imageAlt: "Miniatura del Veterano Tirador con incinerador de plasma pesado",
    lpa: 3,
    mov: '6"',
    salv: "3+",
    heridas: 15,
    base: 32,
    weapons: [
      { kind: "disparo", name: "Incinerador de plasma pesado (normal)", attacks: 5, hit: "3+", damage: "4/6", rules: "Penetración 1" },
      { kind: "disparo", name: "Incinerador de plasma pesado (sobrecarga)", attacks: 5, hit: "3+", damage: "5/6", rules: "Letal 5+, Penetración 1, Sobrecalentamiento" },
      { kind: "disparo", name: "Pistola bólter", attacks: 4, hit: "3+", damage: "3/4", rules: 'Alcance 8"' },
      { kind: "combate", name: "Puños", attacks: 4, hit: "3+", damage: "3/4", rules: "-" },
    ],
    rules: [],
    keywords: "VIGÍAS DE LA MUERTE, IMPERIUM, ADEPTUS ASTARTES, TIRADOR",
  },
];

const HERIDAS: Record<AgentId, number> = Object.fromEntries(
  AGENTS.map((a) => [a.id, a.heridas]),
) as Record<AgentId, number>;

type Op =
  | { kind: "vp"; delta: number }
  | { kind: "setVp"; value: number }
  | { kind: "damage"; agentId: AgentId; delta: number }
  | { kind: "setDamage"; agentId: AgentId; value: number }
  | { kind: "name"; agentId: AgentId; name: string }
  | { kind: "activated"; agentId: AgentId }
  | { kind: "reaction"; agentId: AgentId }
  | { kind: "nextRound" }
  | { kind: "reset" };

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

// Regla de herido grave: con la mitad o menos de HERIDAS, el Movimiento
// baja 2" y el Impacto de las armas empeora en 1 (3+ pasa a 4+).
const movInches = (mov: string) => Number.parseInt(mov, 10) || 0;
const worsenHit = (hit: string) => {
  const value = Number.parseInt(hit, 10);
  return Number.isNaN(value) ? hit : `${Math.min(6, value + 1)}+`;
};

// Glosario breve de reglas de armas, en lenguaje simple. Se arma desde las
// reglas que trae la hoja de cada personaje: solo salen las suyas, sin
// repetir las que no tenga ni duplicar una que aparezca en varias armas.
interface GlossaryEntry {
  term: string;
  meaning: string;
}

function weaponGlossary(agent: Agent): GlossaryEntry[] {
  const entries = new Map<string, GlossaryEntry>();
  const add = (key: string, term: string, meaning: string) => {
    if (!entries.has(key)) entries.set(key, { term, meaning });
  };
  for (const weapon of agent.weapons) {
    for (const raw of weapon.rules.split(",")) {
      const rule = raw.trim();
      if (!rule || rule === "-") continue;
      let match: RegExpMatchArray | null;
      if ((match = rule.match(/^Alcance\s+(\d+")$/)) && match[1]) {
        add(rule, rule, `Solo puede disparar a un blanco a ${match[1]} o menos.`);
      } else if ((match = rule.match(/^Penetración\s+(\d+)$/)) && match[1]) {
        const dice = Number(match[1]);
        add(
          rule,
          rule,
          `El defensor tira ${dice} ${dice === 1 ? "dado" : "dados"} de defensa menos.`,
        );
      } else if ((match = rule.match(/^Letal\s+(\d+\+)$/)) && match[1]) {
        add(rule, rule, `Los éxitos de ${match[1]} son críticos.`);
      } else if (rule === "Sobrecalentamiento") {
        add(
          rule,
          rule,
          "Si sale un 1 al impactar, el tirador sufre daño igual al daño normal del arma.",
        );
      } else if (rule === "Choque") {
        add(rule, rule, "Cada crítico en combate descarta un éxito normal del oponente.");
      } else if (rule === "Escudo*") {
        add("Escudo", "Escudo", "Cada bloqueo bloquea dos éxitos en combate.");
      } else if (rule === "Desgarradora") {
        add(rule, rule, "Si hay un crítico, un éxito normal se convierte en crítico.");
      } else if ((match = rule.match(/^Ráfaga\s+(\d+")$/)) && match[1]) {
        add(rule, rule, `También impacta a agentes a ${match[1]} o menos del blanco.`);
      }
    }
  }
  return [...entries.values()];
}

function applyOp(state: GameState, op: Op): GameState {
  switch (op.kind) {
    case "vp":
      return { ...state, victoryPoints: clamp(state.victoryPoints + op.delta, 0, 99) };
    case "setVp":
      return { ...state, victoryPoints: clamp(op.value, 0, 99) };
    case "setDamage":
      return {
        ...state,
        damage: {
          ...state.damage,
          [op.agentId]: clamp(op.value, 0, HERIDAS[op.agentId]),
        },
      };
    case "damage": {
      const current = state.damage[op.agentId] ?? 0;
      return {
        ...state,
        damage: {
          ...state.damage,
          [op.agentId]: clamp(current + op.delta, 0, HERIDAS[op.agentId]),
        },
      };
    }
    case "name":
      return { ...state, names: { ...state.names, [op.agentId]: op.name } };
    case "activated":
      return {
        ...state,
        activated: { ...state.activated, [op.agentId]: !state.activated[op.agentId] },
      };
    case "reaction":
      return {
        ...state,
        reactions: { ...state.reactions, [op.agentId]: !state.reactions[op.agentId] },
      };
    case "nextRound":
      // Solo al presionar «Terminar ronda»: nunca automático al marcar el último.
      return { ...state, activated: {}, reactions: {}, round: state.round + 1 };
    case "reset":
      return {
        ...state,
        victoryPoints: 0,
        damage: {},
        activated: {},
        reactions: {},
        round: 1,
      };
  }
}

/* Iconos de la hoja, recreados en SVG: triángulo LPA, flecha MOV,
   escudo SALV, gota HERIDAS, balas disparo, espada combate. */
function StatIcon({ kind }: { kind: "lpa" | "mov" | "salv" | "heridas" }) {
  const paths: Record<typeof kind, string> = {
    lpa: "M12 3 L22 20 L2 20 Z",
    mov: "M3 9 L13 9 L13 4 L22 12 L13 20 L13 15 L3 15 Z",
    salv: "M12 2 L21 5 V12 C21 17 17 20.5 12 22 C7 20.5 3 17 3 12 V5 Z",
    heridas: "M12 2 C12 2 5 10.5 5 15 A7 7 0 0 0 19 15 C19 10.5 12 2 12 2 Z",
  };
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true">
      <path d={paths[kind]} fill="currentColor" />
    </svg>
  );
}

function WeaponIcon({ kind }: { kind: Weapon["kind"] }) {
  if (kind === "disparo") {
    return (
      <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]" aria-label="Arma de disparo" role="img">
        <path
          d="M5 3 L7 3 L7.6 7 L6.4 7 Z M6.4 8.5 L7.6 8.5 L7.6 20 L6.4 20 Z M11 3 L13 3 L13.6 7 L12.4 7 Z M12.4 8.5 L13.6 8.5 L13.6 20 L12.4 20 Z M17 3 L19 3 L19.6 7 L18.4 7 Z M18.4 8.5 L19.6 8.5 L19.6 20 L18.4 20 Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-text)]" aria-label="Arma de combate" role="img">
      <path
        d="M3 11.2 L14.5 9.6 L21 4 L20.2 8.6 L15 12.4 L15.6 15 L13.4 15.6 L12.6 12.8 L5 13.6 L4.4 16 L2.4 15.4 L3 12.8 Z"
        fill="currentColor"
      />
    </svg>
  );
}

/* Iconos de acción del daño, para que se entienda sin leer el signo:
   explosión con gota de sangre = recibió daño; cruz médica = curar;
   estrella = sumar punto de victoria. */
function DamageIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
      <path
        d="M12 1 L14.6 6.1 L20.2 3.4 L18.6 9 L23 11.2 L18.1 13.6 L21.2 19.2 L15.6 17.6 L13.1 23 L10.4 18.1 L4.9 21.2 L6.4 15.6 L1 14 L5.4 10.4 L2.4 4.9 L8 7 Z"
        fill="currentColor"
      />
      <path
        d="M12 8.4 C12 8.4 9.1 11.7 9.1 14 A2.9 2.9 0 0 0 14.9 14 C14.9 11.7 12 8.4 12 8.4 Z"
        fill="var(--danger)"
      />
    </svg>
  );
}

function HealIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2" />
      <path
        d="M10 5.5 H14 V10 H18.5 V14 H14 V18.5 H10 V14 H5.5 V10 H10 Z"
        fill="currentColor"
      />
    </svg>
  );
}

function StarIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
      <path
        d="M12 2 L14.9 8.3 L21.8 9.1 L16.7 13.8 L18.1 20.6 L12 17.2 L5.9 20.6 L7.3 13.8 L2.2 9.1 L9.1 8.3 Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Captura numérica con teclado telefónico: type="tel" + inputMode numeric
 * hace que Android/iOS abran el teclado de llamada. Convive con los botones.
 */
function NumericInput({
  value,
  max,
  ariaLabel,
  onCommit,
  className,
}: {
  value: number;
  max: number;
  ariaLabel: string;
  onCommit: (value: number) => void;
  className: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      type="tel"
      inputMode="numeric"
      pattern="[0-9]*"
      autoComplete="off"
      aria-label={ariaLabel}
      value={draft ?? String(value)}
      onFocus={(event) => {
        setDraft(String(value));
        event.target.select();
      }}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, "").slice(0, 2);
        setDraft(digits);
        if (digits !== "") {
          onCommit(clamp(Number(digits), 0, max));
        }
      }}
      onBlur={() => {
        if (draft === "") onCommit(0);
        setDraft(null);
      }}
      className={`bg-transparent text-center tabular-nums outline-none ${className}`}
    />
  );
}

/* Reglas breves de Kill Team (hoja de 1 página subida por Emil):
   imagen completa con zoom + texto transcrito en secciones desplegables. */
interface RuleBlock {
  heading?: string;
  paragraphs: string[];
}

const RULE_SECTIONS: { title: string; blocks: RuleBlock[] }[] = [
  {
    title: "Preparación",
    blocks: [
      {
        paragraphs: [
          'Cada jugador elige un comando y reúne sus miniaturas Citadel (agentes) para esos comandos, junto con sus reglas online gratuitas, una zona de aniquilación (tablero de juego de 30" x 22" si no se especifica lo contrario), terreno, una regla en pulgadas, 10 dados de seis caras (D6), fichas y marcadores.',
          'Despliega la zona de aniquilación y determina al azar qué jugador tiene la iniciativa. El jugador que tiene la iniciativa elige una zona de descenso del mapa de la misión. Si no estás jugando una misión, el jugador que tiene la iniciativa elige un borde de la zona de aniquilación como suyo; el borde opuesto es el de su oponente. La zona de descenso de cada jugador es el área circundante a 3" o menos del borde de su zona de aniquilación.',
          "Comenzando por el jugador que tiene la iniciativa, los jugadores se alternan para desplegar un tercio (redondeando al alza) de su comando. Cuando un jugador despliega un agente, lo debe hacer completamente en su zona de descenso y le debe dar una orden de ocultarse (coloca a su lado la ficha correspondiente).",
        ],
      },
      {
        heading: "Orden de trabarse",
        paragraphs: ["Un agente con una orden de trabarse puede realizar acciones normalmente y reaccionar."],
      },
      {
        heading: "Orden de ocultarse",
        paragraphs: [
          "Un agente con una orden de ocultarse no es un blanco válido mientras esté cubierto, y no puede realizar acciones de Disparar o Cargar.",
        ],
      },
    ],
  },
  {
    title: "Empezar la batalla",
    blocks: [
      {
        paragraphs: [
          "Una batalla incluye cuatro puntos de inflexión (si no se especifica lo contrario), cada uno de los cuales incluye una fase de estrategia y una fase de tiroteo.",
        ],
      },
      {
        heading: "Fase de estrategia",
        paragraphs: [
          "Cada jugador tira 1D6: quien saque el resultado más alto decide quién tiene la iniciativa; si hay empate, decide el jugador que no tiene la iniciativa en ese momento. Los jugadores comienzan la batalla con 2PM cada uno para ardides. En la primera fase de estrategia, cada uno gana 1PM. En cada fase de estrategia después de la primera, el jugador con la iniciativa gana 1PM, mientras que el jugador que no la tiene gana 2PM. Los ardides cuestan 1PM cada uno.",
          "Cada jugador prepara todos los agentes amigos (cara de apostado de ficha de orden hacia arriba). Empezando por el jugador que tiene la iniciativa, los jugadores se alternan usando un GAMBITO ESTRATÉGICO o pasando, hasta que ambos jugadores pasan sucesivamente. Cada ardid estratégico es también un GAMBITO ESTRATÉGICO. Cada jugador no puede usar cada GAMBITO ESTRATÉGICO más de una vez por punto de inflexión.",
        ],
      },
      {
        heading: "Fase de tiroteo",
        paragraphs: [
          "Los jugadores se alternan activando agentes amigos apostados, empezando por el jugador que tiene la iniciativa. Cada vez que se activa un agente, primero se elige su orden (trabarse u ocultarse). A continuación, realiza acciones, y se le llama agente activo mientras las realiza. Cada acción cuesta PA, y no puedes gastar más PA durante la activación de un agente que su LPA. Si no se especifica lo contrario, un agente no puede realizar la misma acción más de una vez durante su activación. Cuando el agente ha terminado de realizar acciones, se considera usado (cara de usado de ficha de orden hacia arriba). Cuando todos los agentes están usados, el punto de inflexión finaliza.",
          "Los jugadores pueden gastar sus PM en ardides de tiroteo en esta fase, incluyendo el ardid de tiroteo Repetición de mando (ver abajo). Los ardides cuestan 1PM cada uno y, salvo la Repetición de mando, cada jugador solo puede usar cada uno de ellos una vez por punto de inflexión.",
        ],
      },
      {
        heading: "Repetición de mando",
        paragraphs: [
          "Usa este ardid de tiroteo después de tirar tus dados de ataque o de defensa. Puedes repetir uno de esos dados.",
        ],
      },
    ],
  },
  {
    title: "Agentes heridos",
    blocks: [
      {
        paragraphs: [
          'Cuando a un agente le queda la mitad o menos de sus HERIDAS, está herido grave: resta 2" a su atributo Movimiento y empeora en 1 el atributo Impacto de sus armas. En cada tarjeta, el MOV. y el Impacto ya se muestran ajustados automáticamente según el daño registrado, y vuelven a la normalidad si se cura por encima de la mitad.',
        ],
      },
    ],
  },
  {
    title: "Reaccionar",
    blocks: [
      {
        paragraphs: [
          '¿Se han activado todos tus agentes? Si todos tus agentes están usados pero los de tu oponente no, cuando te tocase activar un agente apostado, un agente amigo usado con una orden de trabarse puede reaccionar y realizar gratis una acción de 1PA. Cada agente solo puede reaccionar una vez por punto de inflexión, y no puede mover más de 2" al hacerlo. En cada tarjeta, marca el check «Reacción» cuando ya haya reaccionado; se limpia al terminar la ronda con el botón «Terminar ronda».',
        ],
      },
    ],
  },
];

const RULE_ACTIONS: { name: string; pa: string; lines: { marker: "play" | "diamond"; text: string }[] }[] = [
  {
    name: "Reposicionar",
    pa: "1PA",
    lines: [
      { marker: "play", text: "Mueve el agente a un punto en que pueda colocarse y que no esté más allá del valor de su atributo Movimiento. No puede mover por la zona de control de agentes enemigos." },
      { marker: "diamond", text: "Un agente no puede realizar esta acción si está en la zona de control de un enemigo, o durante la misma activación que ha realizado la acción de Cargar o Retroceder." },
    ],
  },
  {
    name: "Correr",
    pa: "1PA",
    lines: [
      { marker: "play", text: 'Se mueve igual que en Reposicionarse, pero el agente no puede mover más de 3" ni trepar.' },
      { marker: "diamond", text: "Un agente no puede realizar esta acción si está en la zona de control de un agente enemigo, o durante la misma activación que ha realizado la acción de Cargar." },
    ],
  },
  {
    name: "Retroceder",
    pa: "2PA",
    lines: [
      { marker: "play", text: "Se mueve igual que en Reposicionarse, pero el agente puede mover a través de la zona de control de agentes enemigos, aunque no puede terminar ahí el movimiento." },
      { marker: "diamond", text: "Un agente no puede realizar esta acción a menos que haya un agente enemigo en su zona de control. No puede realizar esta acción durante la misma activación en la que ha realizado la acción de Reposicionarse o Cargar." },
    ],
  },
  {
    name: "Cargar",
    pa: "1PA",
    lines: [
      { marker: "play", text: 'Se mueve igual que en Reposicionarse, pero el agente puede mover 2" adicionales. Puede mover por la zona de control de un agente enemigo y debe terminar el movimiento ahí. Si entra en la zona de control de un agente enemigo en la que no hay ningún otro agente amigo, no puede abandonar la zona de control de ese agente.' },
      { marker: "diamond", text: "Un agente no puede realizar esta acción mientras tenga una orden de ocultarse, ni si ya se encuentra en la zona de control de un agente enemigo, o durante la misma activación en la que haya realizado la acción de Reposicionarse, Correr o Retroceder." },
    ],
  },
  {
    name: "Disparar",
    pa: "1PA",
    lines: [
      { marker: "play", text: "Dispara con el agente como se explica en la siguiente página." },
      { marker: "diamond", text: "Un agente no puede realizar esta acción si está en la zona de control de un agente enemigo, o si tiene una orden de ocultarse." },
    ],
  },
  {
    name: "Combatir",
    pa: "1PA",
    lines: [
      { marker: "play", text: "Combate con el agente como se explica en la siguiente página." },
      { marker: "diamond", text: "Un agente no puede realizar esta acción a menos que haya un agente enemigo en su zona de control." },
    ],
  },
];

function RulesSection() {
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoom, setZoom] = useState(1);

  return (
    <section id="reglas" aria-label="Reglas breves de Kill Team" className="mt-8 scroll-mt-4">
      <h2 className="font-sheet border-b-2 border-[var(--accent-text)] pb-1 text-3xl font-bold uppercase">
        Reglas breves
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
        Kill Team es un juego de miniaturas de combate táctico ambientado en el sombrío y oscuro
        futuro del 41.er Milenio. Dos comandos rivales de agentes de élite luchan y completan
        objetivos para lograr la victoria. Las reglas aquí presentadas se han simplificado frente
        a las que se encuentran en el Libro Básico. Están pensadas para una partida introductoria,
        rápida y fácil.
      </p>

      <button
        type="button"
        aria-label="Ampliar la hoja de Reglas breves"
        onClick={() => {
          setZoom(1);
          setZoomOpen(true);
        }}
        className="mt-3 block w-full border border-[var(--border)] bg-white p-0"
      >
        <img
          src={reglasImg}
          alt="Hoja completa de Reglas breves de Kill Team"
          className="block w-full"
        />
        <span className="block bg-[var(--surface)] px-3 py-2 text-center text-sm font-bold text-[var(--accent-text)]">
          Toca la hoja para ampliarla
        </span>
      </button>

      <div className="mt-4 space-y-2">
        {RULE_SECTIONS.map((section) => (
          <details key={section.title} className="border border-[var(--border)] bg-[var(--surface)]">
            <summary className="font-sheet cursor-pointer px-3 py-3 text-xl font-bold uppercase">
              {section.title}
            </summary>
            <div className="space-y-3 px-3 pb-3 text-sm leading-relaxed">
              {section.blocks.map((block, i) => (
                <div key={i} className="space-y-2">
                  {block.heading && (
                    <h3 className="font-sheet text-lg font-bold uppercase text-[var(--accent-text)]">
                      {block.heading}
                    </h3>
                  )}
                  {block.paragraphs.map((paragraph) => (
                    <p key={paragraph.slice(0, 32)}>{paragraph}</p>
                  ))}
                </div>
              ))}
            </div>
          </details>
        ))}

        <details open className="border border-[var(--border)] bg-[var(--surface)]">
          <summary className="font-sheet cursor-pointer px-3 py-3 text-xl font-bold uppercase">
            Acciones
          </summary>
          <div className="space-y-2 px-3 pb-3">
            {RULE_ACTIONS.map((action) => (
              <article key={action.name} className="border border-[var(--accent-text)]">
                <header className="font-sheet flex items-center justify-between bg-[var(--accent)] px-3 py-1.5 text-lg font-bold uppercase text-[var(--on-accent)]">
                  <span>{action.name}</span>
                  <span>{action.pa}</span>
                </header>
                <div className="space-y-1.5 px-3 py-2 text-sm leading-relaxed">
                  {action.lines.map((line) => (
                    <p key={line.text.slice(0, 32)} className="flex gap-2">
                      <span
                        aria-hidden="true"
                        className={line.marker === "play" ? "text-[var(--life)]" : "text-[var(--danger-text)]"}
                      >
                        {line.marker === "play" ? "▶" : "◆"}
                      </span>
                      <span>{line.text}</span>
                    </p>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </details>
      </div>

      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hoja de Reglas breves ampliada"
          className="fixed inset-0 z-50 flex flex-col bg-black/95"
        >
          <div className="flex items-center gap-2 px-3 pb-2 pt-safe">
            <span className="font-sheet min-w-0 flex-1 truncate text-lg font-bold uppercase text-white">
              Reglas breves
            </span>
            <button
              type="button"
              aria-label="Alejar la hoja de reglas"
              disabled={zoom <= 1}
              onClick={() => setZoom((z) => Math.max(1, Math.round((z - 0.5) * 10) / 10))}
              className="h-11 w-11 shrink-0 border border-white/40 text-2xl font-bold text-white disabled:opacity-30"
            >
              −
            </button>
            <button
              type="button"
              aria-label="Acercar la hoja de reglas"
              disabled={zoom >= 3}
              onClick={() => setZoom((z) => Math.min(3, Math.round((z + 0.5) * 10) / 10))}
              className="h-11 w-11 shrink-0 border border-white/40 text-2xl font-bold text-white disabled:opacity-30"
            >
              +
            </button>
            <button
              type="button"
              aria-label="Cerrar la hoja de reglas"
              onClick={() => setZoomOpen(false)}
              className="h-11 shrink-0 bg-[var(--accent)] px-4 font-bold text-white"
            >
              Cerrar
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-auto pb-safe">
            <button
              type="button"
              aria-label="Tocar la hoja para acercar o alejar"
              onClick={() => setZoom((z) => (z > 1 ? 1 : 2.2))}
              className="block p-0"
              style={{ width: `${zoom * 100}%` }}
            >
              <img
                src={reglasImg}
                alt="Hoja completa de Reglas breves de Kill Team ampliada"
                className="block w-full bg-white"
              />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/* Efectos de batalla transitorios (solo CSS, <1s): se disparan al cruzar
   un umbral o al cambiar el daño y se borran solos con un timeout. */
type BattleFxKind = "hurt" | "down" | "damage" | "heal" | "recover";
interface BattleFx {
  id: number;
  agentId: AgentId;
  kind: BattleFxKind;
  amount?: number;
  label?: string;
}

export function App() {
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [roundNotice, setRoundNotice] = useState("");
  const [battleFx, setBattleFx] = useState<BattleFx[]>([]);
  const fxId = useRef(0);
  // Último check marcado, para que solo ese haga «pop».
  const [lastCheck, setLastCheck] = useState("");
  // Pop del contador de VP (nonce para reiniciar la animación al tocar +/-)
  // y brillo cuando el número sube escribiéndolo (sin remontar el input).
  const [vpNonce, setVpNonce] = useState(0);
  const [vpPop, setVpPop] = useState(false);
  const [vpDelta, setVpDelta] = useState(0);
  const [vpGlow, setVpGlow] = useState(false);
  // Barrido de fin de ronda con el nuevo punto de inflexión.
  const [roundSweep, setRoundSweep] = useState<number | null>(null);

  function pushFx(fx: Omit<BattleFx, "id">, durationMs: number) {
    fxId.current += 1;
    const id = fxId.current;
    setBattleFx((current) => [...current, { ...fx, id }]);
    window.setTimeout(() => {
      setBattleFx((current) => current.filter((item) => item.id !== id));
    }, durationMs);
  }

  const stateQuery = useQuery({
    queryKey: ["game-state"],
    queryFn: () => api.getState({}),
  });

  const update = useMutation({
    mutationFn: async (op: Op): Promise<GameState> => {
      switch (op.kind) {
        case "vp":
          return api.adjustVictoryPoints({ delta: op.delta });
        case "setVp":
          return api.setVictoryPoints({ value: op.value });
        case "damage":
          return api.adjustDamage({ agentId: op.agentId, delta: op.delta });
        case "setDamage":
          return api.setDamage({ agentId: op.agentId, value: op.value });
        case "name":
          return api.setName({ agentId: op.agentId, name: op.name });
        case "activated":
          return api.toggleActivated({ agentId: op.agentId });
        case "reaction":
          return api.toggleReaction({ agentId: op.agentId });
        case "nextRound":
          return api.nextRound({});
        case "reset":
          return api.resetMatch({});
      }
    },
    onMutate: async (op) => {
      await queryClient.cancelQueries({ queryKey: ["game-state"] });
      const previous = queryClient.getQueryData<GameState>(["game-state"]);
      if (previous) {
        queryClient.setQueryData<GameState>(["game-state"], applyOp(previous, op));
      }
      return { previous };
    },
    onError: (_error, _op, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["game-state"], context.previous);
      }
      setNotice("No se pudo guardar. Revisa tu conexión e inténtalo otra vez.");
    },
    onSuccess: () => setNotice(""),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["game-state"] }),
  });

  const state = stateQuery.data;

  const standing = state
    ? AGENTS.filter((a) => (state.damage[a.id] ?? 0) < a.heridas).length
    : AGENTS.length;
  const incapacitated = state
    ? AGENTS.filter((a) => (state.damage[a.id] ?? 0) >= a.heridas).length
    : 0;
  const playedCount = state
    ? AGENTS.filter((a) => state.activated[a.id]).length
    : 0;
  const reactionCount = state
    ? AGENTS.filter((a) => state.reactions[a.id]).length
    : 0;
  // La ronda no termina sola: cuando todos los que están en pie ya jugaron
  // aparece el botón «Terminar ronda» y solo al presionarlo se limpia todo
  // (así da tiempo de marcar las reacciones).
  const allStandingPlayed = Boolean(
    state &&
      standing > 0 &&
      AGENTS.filter((a) => (state.damage[a.id] ?? 0) < a.heridas).every(
        (a) => state.activated[a.id],
      ),
  );

  function togglePlayed(agent: Agent) {
    setRoundNotice("");
    if (state && !state.activated[agent.id]) setLastCheck(`played-${agent.id}`);
    update.mutate({ kind: "activated", agentId: agent.id });
  }

  function toggleReaction(agent: Agent) {
    if (state && !state.reactions[agent.id]) setLastCheck(`reaction-${agent.id}`);
    update.mutate({ kind: "reaction", agentId: agent.id });
  }

  function endRound() {
    if (!state) return;
    setRoundNotice(
      `Empieza el punto de inflexión ${state.round + 1}: se limpiaron «Ya jugué» y «Reacción».`,
    );
    setRoundSweep(state.round + 1);
    window.setTimeout(() => setRoundSweep(null), 1050);
    update.mutate({ kind: "nextRound" });
  }

  // Cambia el daño y dispara la animación de batalla que toque: número
  // flotante al dañar/curar, sacudida + «¡HERIDO!» al entrar en herido
  // grave, caída + sello «ELIMINADO» al incapacitarse, destello verde al
  // curarse o levantarse.
  function changeDamageTo(agent: Agent, rawValue: number) {
    if (!state) return;
    const prev = clamp(state.damage[agent.id] ?? 0, 0, agent.heridas);
    const next = clamp(rawValue, 0, agent.heridas);
    if (next !== prev) {
      const delta = next - prev;
      const statusOf = (damage: number) => {
        const remaining = agent.heridas - damage;
        if (remaining <= 0) return "down" as const;
        return remaining * 2 <= agent.heridas ? ("gravely" as const) : ("ok" as const);
      };
      const before = statusOf(prev);
      const after = statusOf(next);
      if (delta > 0) {
        pushFx({ agentId: agent.id, kind: "damage", amount: delta }, 850);
      } else {
        pushFx({ agentId: agent.id, kind: "heal", amount: -delta }, 850);
      }
      if (after === "down" && before !== "down") {
        pushFx({ agentId: agent.id, kind: "down" }, 1200);
      } else if (after === "gravely" && before === "ok") {
        pushFx({ agentId: agent.id, kind: "hurt", label: "¡Herido!" }, 950);
      } else if (before === "down" && after !== "down") {
        pushFx({ agentId: agent.id, kind: "recover", label: "¡De pie!" }, 950);
      } else if (before === "gravely" && after === "ok") {
        pushFx({ agentId: agent.id, kind: "recover", label: "¡Recuperado!" }, 950);
      }
    }
    update.mutate({ kind: "setDamage", agentId: agent.id, value: next });
  }

  function changeDamageBy(agent: Agent, delta: number) {
    if (!state) return;
    changeDamageTo(agent, (state.damage[agent.id] ?? 0) + delta);
  }

  function changeVpBy(delta: number) {
    setVpDelta(delta);
    setVpPop(true);
    setVpNonce((nonce) => nonce + 1);
    update.mutate({ kind: "vp", delta });
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main
        className={`mx-auto w-full max-w-6xl px-3 pt-3 sm:px-5 ${allStandingPlayed ? "pb-36" : "pb-10"}`}
      >
        {/* Marcador de puntos de victoria */}
        <section
          aria-label="Puntos de victoria"
          className="animate-card-in clip-corner border border-[var(--border)] bg-[var(--surface)] px-4 py-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="font-sheet text-sm font-bold uppercase tracking-[0.18em] text-[var(--dim)]">
                Puntos de victoria
              </h1>
              <p className="font-sheet mt-1 text-xl font-bold uppercase leading-tight text-[var(--accent-text)]" role="status">
                Punto de inflexión {state?.round ?? 1}
              </p>
            </div>
            <p className="text-sm text-[var(--dim)]" role="status">
              En pie: <span className="font-bold text-[var(--text)]">{standing}/5</span>
              {" · "}
              Ya jugaron: <span className="font-bold text-[var(--text)]">{playedCount}/5</span>
              {" · "}
              Reacción: <span className="font-bold text-[var(--text)]">{reactionCount}/5</span>
              {incapacitated > 0 && (
                <>
                  {" · "}
                  <span className="font-bold text-[var(--danger-text)]">
                    {incapacitated} incapacitado{incapacitated > 1 ? "s" : ""}
                  </span>
                </>
              )}
            </p>
          </div>
          <div className="mt-2 flex items-stretch justify-center gap-3">
            <button
              type="button"
              aria-label="Restar un punto de victoria"
              disabled={!state || state.victoryPoints <= 0}
              onClick={() => changeVpBy(-1)}
              className="flex w-20 shrink-0 flex-col items-center justify-center gap-0.5 border border-[var(--border)] bg-[var(--surface-2)] py-2 text-[var(--text)] transition-transform active:scale-95 active:bg-[var(--border)] disabled:opacity-30 sm:w-24"
            >
              <span className="font-sheet text-3xl font-bold leading-none">−1</span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--dim)]">
                Quitar
              </span>
            </button>
            <div
              key={vpNonce}
              onAnimationEnd={() => {
                setVpPop(false);
                setVpGlow(false);
              }}
              className={`relative flex min-w-28 items-center justify-center ${
                vpPop || vpGlow ? "animate-vp-pop" : ""
              }`}
            >
              {state ? (
                <NumericInput
                  value={state.victoryPoints}
                  max={99}
                  ariaLabel="Puntos de victoria, toca para escribir el número"
                  onCommit={(value) => {
                    if (value > state.victoryPoints) {
                      setVpGlow(true);
                      window.setTimeout(() => setVpGlow(false), 550);
                    }
                    update.mutate({ kind: "setVp", value });
                  }}
                  className="font-sheet h-full w-28 border-b-2 border-dashed border-[var(--border)] text-7xl font-bold leading-none text-[var(--accent-text)] focus:border-[var(--accent-text)] sm:text-8xl"
                />
              ) : (
                <span className="font-sheet text-7xl font-bold leading-none text-[var(--accent-text)]">–</span>
              )}
              {vpNonce > 0 && vpDelta !== 0 && (
                <span
                  aria-hidden="true"
                  className={`font-sheet animate-float-damage pointer-events-none absolute -top-3 right-0 text-2xl font-bold ${
                    vpDelta > 0 ? "text-[var(--accent-text)]" : "text-[var(--dim)]"
                  }`}
                >
                  {vpDelta > 0 ? `+${vpDelta}` : vpDelta}
                </span>
              )}
            </div>
            <button
              type="button"
              aria-label="Sumar un punto de victoria"
              disabled={!state}
              onClick={() => changeVpBy(1)}
              className="flex w-20 shrink-0 flex-col items-center justify-center gap-0.5 bg-[var(--accent)] py-2 text-[var(--on-accent)] transition-transform active:scale-95 active:brightness-125 disabled:opacity-30 sm:w-24"
            >
              <span className="flex items-center gap-1">
                <StarIcon className="h-6 w-6" />
                <span className="font-sheet text-3xl font-bold leading-none">+1</span>
              </span>
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Punto
              </span>
            </button>
          </div>
          <p className="mt-2 text-center text-xs text-[var(--dim)]">
            Toca un número para escribirlo con el teclado numérico.{" "}
            <a href="#reglas" className="font-bold text-[var(--accent-text)] underline">
              Ir a las Reglas breves
            </a>
          </p>
        </section>

        {notice && (
          <p role="alert" className="mt-3 border border-[var(--danger-text)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--danger-text)]">
            {notice}
          </p>
        )}

        {roundNotice && (
          <p role="status" className="mt-3 border border-[var(--life)] bg-[var(--surface)] px-3 py-2 text-sm font-bold text-[var(--life)]">
            {roundNotice}
          </p>
        )}

        {stateQuery.isPending && (
          <p className="py-16 text-center text-[var(--dim)]">Cargando la partida…</p>
        )}
        {stateQuery.error && (
          <div className="py-16 text-center">
            <p className="text-[var(--danger-text)]">No se pudo cargar la partida.</p>
            <button
              type="button"
              onClick={() => stateQuery.refetch()}
              className="mt-4 border border-[var(--accent-text)] px-5 py-2 font-bold text-[var(--accent-text)]"
            >
              Reintentar
            </button>
          </div>
        )}

        {state && (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {AGENTS.map((agent, agentIndex) => {
              const name = state.names[agent.id] ?? agent.defaultName;
              const damage = clamp(state.damage[agent.id] ?? 0, 0, agent.heridas);
              const remaining = agent.heridas - damage;
              const down = remaining <= 0;
              const gravely = !down && remaining * 2 <= agent.heridas;
              const barColor = down
                ? "var(--danger)"
                : remaining * 4 <= agent.heridas
                  ? "var(--danger)"
                  : gravely
                    ? "var(--amber)"
                    : "var(--life)";
              const played = Boolean(state.activated[agent.id]);
              const reacted = Boolean(state.reactions[agent.id]);
              const movBase = movInches(agent.mov);
              const movEffective = gravely ? Math.max(0, movBase - 2) : movBase;
              const glossary = weaponGlossary(agent);
              // Al jugar se oscurece el resto de la tarjeta (stats, daño,
              // armas, textos); el retrato de la figura nunca se oscurece,
              // se ve claro y completo, también cuando está herido.
              const dimClass =
                played && gravely
                  ? "opacity-55 saturate-[0.7] transition-opacity duration-300"
                  : played
                    ? "opacity-45 saturate-[0.3] transition-opacity duration-300"
                    : "transition-opacity duration-300";
              const agentFx = battleFx.filter((fx) => fx.agentId === agent.id);
              const hurtFx = agentFx.find((fx) => fx.kind === "hurt");
              const downFx = agentFx.some((fx) => fx.kind === "down");
              const recoverFx = agentFx.find((fx) => fx.kind === "recover");
              const healFx = agentFx.some(
                (fx) => fx.kind === "heal" || fx.kind === "recover",
              );
              const floatFx = agentFx.filter(
                (fx) => fx.kind === "damage" || fx.kind === "heal",
              );

              return (
                <article
                  key={agent.id}
                  aria-label={`${name}, ${agent.role}`}
                  className={`clip-corner relative min-w-0 bg-[var(--surface)] ${
                    downFx
                      ? "animate-battle-shake-strong"
                      : hurtFx
                        ? "animate-battle-shake"
                        : "animate-card-in"
                  } ${
                    down || gravely
                      ? "border-2 border-[var(--danger-text)] shadow-[inset_0_0_32px_rgba(185,44,50,0.45)]"
                      : "border border-[var(--border)]"
                  }`}
                  style={{
                    animationDelay: hurtFx || downFx ? undefined : `${agentIndex * 70}ms`,
                    ...(gravely || down
                      ? {
                          backgroundImage:
                            "linear-gradient(rgba(185,44,50,0.18), rgba(185,44,50,0.08))",
                        }
                      : {}),
                  }}
                >
                  {(hurtFx || downFx) && (
                    <span
                      aria-hidden="true"
                      className="animate-flash-red pointer-events-none absolute inset-0 z-20 bg-[var(--danger)]"
                    />
                  )}
                  {healFx && !hurtFx && !downFx && (
                    <span
                      aria-hidden="true"
                      className="animate-flash-green pointer-events-none absolute inset-0 z-20 bg-[var(--life)]"
                    />
                  )}
                  {/* Cabecera naranja como la hoja */}
                  <header className="bg-[var(--accent)] px-3 py-2 text-[var(--on-accent)]">
                    <h2 className="font-sheet break-words text-2xl font-bold uppercase leading-tight">
                      {name}
                    </h2>
                    <p className="font-sheet text-sm font-bold uppercase tracking-wider text-white">
                      {agent.role} · de los Vigías de la Muerte
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        aria-pressed={played}
                        aria-label={
                          played
                            ? `Desmarcar a ${name}, todavía no ha jugado`
                            : `Marcar a ${name} como ya jugado`
                        }
                        onClick={() => togglePlayed(agent)}
                        className={`flex min-h-14 items-center justify-center gap-2 px-2 py-2 text-base font-bold transition-transform active:scale-95 ${
                          played ? "bg-white text-[var(--accent)]" : "bg-black/25 text-white"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`flex h-9 w-9 shrink-0 items-center justify-center border-[3px] text-2xl font-bold leading-none ${
                            played && lastCheck === `played-${agent.id}`
                              ? "animate-check-pop"
                              : ""
                          } ${
                            played
                              ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                              : "border-white bg-transparent text-transparent"
                          }`}
                        >
                          ✓
                        </span>
                        Ya jugué
                      </button>
                      <button
                        type="button"
                        aria-pressed={reacted}
                        aria-label={
                          reacted
                            ? `Desmarcar la reacción de ${name}, todavía no ha reaccionado`
                            : `Marcar a ${name} como ya reaccionó`
                        }
                        onClick={() => toggleReaction(agent)}
                        className={`flex min-h-14 items-center justify-center gap-2 px-2 py-2 text-base font-bold transition-transform active:scale-95 ${
                          reacted ? "bg-[var(--amber)] text-black" : "bg-black/25 text-white"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`flex h-9 w-9 shrink-0 items-center justify-center border-[3px] text-2xl font-bold leading-none ${
                            reacted && lastCheck === `reaction-${agent.id}`
                              ? "animate-check-pop"
                              : ""
                          } ${
                            reacted
                              ? "border-black bg-black text-[var(--amber)]"
                              : "border-white bg-transparent text-transparent"
                          }`}
                        >
                          ✓
                        </span>
                        Reacción
                      </button>
                    </div>
                  </header>

                  <div>
                  {/* Personaje llenando su recuadro + stats */}
                  <div className="grid grid-cols-[44%_1fr] items-start sm:grid-cols-[220px_1fr]">
                    <div
                      className="relative overflow-hidden bg-black"
                      style={{ aspectRatio: agent.imageAspect }}
                    >
                      <img
                        src={agent.image}
                        alt={agent.imageAlt}
                        className={`absolute inset-0 h-full w-full object-cover transition-[filter,transform,opacity] duration-700 ${
                          down
                            ? "translate-y-1 rotate-[-1.5deg] scale-[1.05] opacity-70 grayscale contrast-[1.05]"
                            : ""
                        }`}
                      />
                      {(gravely || down) && (
                        // Herido: el rojo va en el marco y el fondo de la
                        // tarjeta; sobre el retrato solo una viñeta leve en
                        // los bordes para que la figura se vea clara. Al
                        // quedar eliminado sí cae a gris (pedido expreso).
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background: down
                              ? "radial-gradient(ellipse at center, rgba(185,44,50,0.08) 55%, rgba(120,10,16,0.42) 100%)"
                              : "radial-gradient(ellipse at center, transparent 68%, rgba(185,44,50,0.3) 100%)",
                          }}
                        />
                      )}
                      {down && (
                        <span
                          aria-hidden="true"
                          className={`font-sheet pointer-events-none absolute inset-0 z-10 flex items-center justify-center ${
                            downFx ? "animate-stamp-slam" : "stamp-down"
                          }`}
                        >
                          <span className="border-4 border-[var(--danger-text)] bg-black/55 px-2 py-0.5 text-[clamp(15px,4.5vw,26px)] font-bold uppercase tracking-wider text-[var(--danger-text)]">
                            Eliminado
                          </span>
                        </span>
                      )}
                      {(hurtFx || recoverFx) && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center"
                        >
                          <span
                            className={`font-sheet animate-battle-label border-[3px] px-2 py-0.5 text-[clamp(18px,5.5vw,30px)] font-bold uppercase tracking-wider ${
                              hurtFx
                                ? "border-[var(--danger-text)] bg-[rgba(120,10,16,0.72)] text-white"
                                : "border-[var(--life)] bg-[rgba(20,60,20,0.72)] text-white"
                            }`}
                          >
                            {hurtFx?.label ?? recoverFx?.label}
                          </span>
                        </span>
                      )}
                    </div>
                    <div className={`min-w-0 px-3 py-3 ${dimClass}`}>
                      <dl className="grid grid-cols-2 gap-1.5 text-center">
                        {(
                          [
                            ["lpa", "LPA", String(agent.lpa), false],
                            ["mov", "MOV.", `${movEffective}"`, gravely],
                            ["salv", "SALV.", agent.salv, false],
                            ["heridas", "HERIDAS", String(agent.heridas), false],
                          ] as const
                        ).map(([icon, label, value, reduced]) => (
                          <div
                            key={label}
                            className={`px-1 py-2 ${
                              reduced
                                ? "border border-[var(--amber)] bg-[var(--surface-2)]"
                                : "bg-[var(--surface-2)]"
                            }`}
                          >
                            <dt className="font-sheet flex items-center justify-center gap-1 text-[11px] font-bold uppercase tracking-wide text-[var(--dim)]">
                              <StatIcon kind={icon} />
                              <span>{label}</span>
                            </dt>
                            <dd
                              className={`font-sheet text-2xl font-bold tabular-nums leading-tight ${
                                reduced ? "text-[var(--amber)]" : ""
                              }`}
                            >
                              {value}
                              {reduced && (
                                <span className="ml-1 align-middle text-sm font-bold text-[var(--dim)] line-through">
                                  {agent.mov}
                                </span>
                              )}
                            </dd>
                          </div>
                        ))}
                      </dl>
                      {gravely && (
                        <p
                          role="status"
                          className="mt-1.5 border border-[var(--danger-text)] bg-[rgba(185,44,50,0.18)] px-2 py-1.5 text-[13px] font-bold leading-snug text-[var(--amber)]"
                        >
                          Herido: MOV −2&quot;, Impacto −1. MOV. {agent.mov} → {movEffective}
                          &quot; y el Impacto de sus armas empeora en 1 (ya ajustado en la
                          tabla).
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Daño recibido, a todo el ancho */}
                  <div className={`relative px-3 pb-3 pt-1 ${dimClass}`}>
                      {floatFx.map((fx) => (
                        <span
                          key={fx.id}
                          aria-hidden="true"
                          className={`font-sheet animate-float-damage pointer-events-none absolute right-4 top-5 z-10 text-3xl font-bold ${
                            fx.kind === "damage"
                              ? "text-[var(--danger-text)]"
                              : "text-[var(--life)]"
                          }`}
                          style={{ textShadow: "0 2px 6px rgba(0,0,0,0.9)" }}
                        >
                          {fx.kind === "damage" ? `−${fx.amount}` : `+${fx.amount}`}
                        </span>
                      ))}
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-[var(--dim)]">
                            Daño recibido
                          </span>
                          <span
                            role="status"
                            className={`text-xs font-bold uppercase tracking-wider ${
                              down
                                ? "animate-pulse-danger text-[var(--danger-text)]"
                                : gravely
                                  ? "animate-pulse-danger text-[var(--amber)]"
                                  : "text-[var(--dim)]"
                            }`}
                          >
                            {down
                              ? "Incapacitado"
                              : gravely
                                ? `Herido grave · quedan ${remaining}`
                                : `Quedan ${remaining} heridas`}
                          </span>
                        </div>
                        {/* Barra de heridas tocable: cada segmento es una
                            herida; los rojos de la izquierda son el daño ya
                            recibido y los de la derecha las que le quedan.
                            Tocar un segmento marca el daño hasta ahí; tocar
                            el último segmento rojo lo desmarca. */}
                        <div
                          className="mt-1 flex gap-[2px]"
                          role="group"
                          aria-label={`Heridas de ${name}: ${damage} de daño recibido, quedan ${remaining} de ${agent.heridas}. Toca un segmento para fijar el daño.`}
                        >
                          {Array.from({ length: agent.heridas }, (_, i) => {
                            const marked = i < damage;
                            const target = i + 1 === damage ? i : i + 1;
                            return (
                              <button
                                key={i}
                                type="button"
                                aria-pressed={marked}
                                aria-label={`Fijar el daño de ${name} en ${target} de ${agent.heridas}`}
                                onClick={() => changeDamageTo(agent, target)}
                                className="flex h-10 min-w-0 flex-1 items-center p-0 transition-transform active:scale-90"
                              >
                                <span
                                  aria-hidden="true"
                                  className="block h-4 w-full transition-[background-color] duration-300"
                                  style={{
                                    background: marked ? "var(--danger)" : barColor,
                                    opacity: marked ? 1 : down ? 0.35 : 0.85,
                                    boxShadow: marked
                                      ? "inset 0 0 0 1px rgba(0,0,0,0.45)"
                                      : undefined,
                                  }}
                                />
                              </button>
                            );
                          })}
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider">
                          <span className="text-[var(--danger-text)]">
                            Rojo = daño recibido
                          </span>
                          <span className="text-[var(--dim)]">
                            Toca la barra para fijarlo
                          </span>
                        </div>
                        <div className="mt-2 flex items-stretch gap-2">
                          <button
                            type="button"
                            aria-label={`Curar 1 de daño a ${name}`}
                            disabled={damage <= 0}
                            onClick={() => changeDamageBy(agent, -1)}
                            className="flex h-16 flex-1 items-center justify-center gap-2 bg-[var(--heal)] px-2 text-white transition-transform active:scale-95 active:brightness-125 disabled:opacity-30"
                          >
                            <HealIcon />
                            <span className="text-left leading-tight">
                              <span className="font-sheet block text-xl font-bold uppercase">
                                Curar
                              </span>
                              <span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">
                                Quita 1
                              </span>
                            </span>
                          </button>
                          <div className="flex w-24 shrink-0 items-center justify-center">
                            <NumericInput
                              value={damage}
                              max={agent.heridas}
                              ariaLabel={`Daño recibido por ${name}, toca para escribir el número`}
                              onCommit={(value) => changeDamageTo(agent, value)}
                              className={`font-sheet h-16 w-12 border-b-2 border-dashed border-[var(--border)] text-4xl font-bold leading-none focus:border-[var(--danger-text)] ${
                                down ? "text-[var(--danger-text)]" : gravely ? "text-[var(--amber)]" : "text-[var(--text)]"
                              }`}
                            />
                            <span className="font-sheet text-lg font-bold text-[var(--dim)]">
                              /{agent.heridas}
                            </span>
                          </div>
                          <button
                            type="button"
                            aria-label={`Hacer 1 de daño a ${name}`}
                            disabled={down}
                            onClick={() => changeDamageBy(agent, 1)}
                            className="flex h-16 flex-[1.15] items-center justify-center gap-2 bg-[var(--danger)] px-2 text-white shadow-[inset_0_0_18px_rgba(0,0,0,0.35)] transition-transform active:scale-95 active:brightness-125 disabled:opacity-30"
                          >
                            <DamageIcon />
                            <span className="text-left leading-tight">
                              <span className="font-sheet block text-xl font-bold uppercase">
                                Daño
                              </span>
                              <span className="block text-[11px] font-bold uppercase tracking-wider opacity-90">
                                Recibe 1
                              </span>
                            </span>
                          </button>
                        </div>
                      </div>
                  </div>

                  {/* Tabla de armas */}
                  <div className={`px-3 pb-1 pt-2 ${dimClass}`}>
                    <table className="w-full table-fixed border-collapse text-[13px] leading-snug">
                      <thead>
                        <tr className="border-b-2 border-[var(--accent-text)] text-left text-[11px] uppercase tracking-wide text-[var(--dim)]">
                          <th scope="col" className="w-[30%] py-1 pr-2 font-bold">Nombre</th>
                          <th scope="col" className="w-9 py-1 text-center font-bold">Ataq.</th>
                          <th scope="col" className="w-14 py-1 text-center font-bold">Imp.</th>
                          <th scope="col" className="w-10 py-1 text-center font-bold">Daño</th>
                          <th scope="col" className="py-1 pl-2 font-bold">Reglas de armas</th>
                        </tr>
                      </thead>
                      <tbody>
                        {agent.weapons.map((weapon, i) => (
                          <tr key={weapon.name} className={i % 2 === 1 ? "bg-[var(--surface-2)]" : ""}>
                            <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                              <span className="flex items-start gap-1.5">
                                <WeaponIcon kind={weapon.kind} />
                                <span>{weapon.name}</span>
                              </span>
                            </th>
                            <td className="py-1.5 text-center tabular-nums">{weapon.attacks}</td>
                            <td
                              className={`whitespace-nowrap py-1.5 text-center tabular-nums ${
                                gravely ? "font-bold text-[var(--amber)]" : ""
                              }`}
                              title={
                                gravely
                                  ? `Impacto empeorado en 1 por herido (antes ${weapon.hit})`
                                  : undefined
                              }
                            >
                              {gravely ? (
                                <>
                                  <span className="font-normal text-[var(--dim)] line-through">
                                    {weapon.hit}
                                  </span>{" "}
                                  → {worsenHit(weapon.hit)}
                                </>
                              ) : (
                                weapon.hit
                              )}
                            </td>
                            <td className="py-1.5 text-center font-bold tabular-nums">{weapon.damage}</td>
                            <td className="py-1.5 pl-2 text-[var(--dim)]">{weapon.rules}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Glosario desplegable y comprimible: cerrado por
                      defecto para que la tarjeta se vea compacta; tocar el
                      encabezado abre/cierra las reglas de armas de este
                      personaje, solo las que trae su hoja */}
                  {glossary.length > 0 && (
                    <details
                      aria-label={`Qué significan las reglas de armas de ${name}`}
                      className={`group mx-3 mt-1 border-t border-dashed border-[var(--border)] ${dimClass}`}
                    >
                      <summary className="flex cursor-pointer list-none items-center gap-2 py-2 [&::-webkit-details-marker]:hidden">
                        <span className="font-sheet flex-1 text-sm font-bold uppercase tracking-wider text-[var(--accent-text)]">
                          Qué significan sus reglas de armas
                        </span>
                        <span className="text-xs font-semibold text-[var(--dim)] group-open:hidden">
                          Ver
                        </span>
                        <span className="hidden text-xs font-semibold text-[var(--dim)] group-open:inline">
                          Ocultar
                        </span>
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          className="h-5 w-5 shrink-0 text-[var(--accent-text)] transition-transform duration-200 group-open:rotate-180"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </summary>
                      <dl className="space-y-1 pb-2 text-[13px] leading-snug">
                        {glossary.map((entry) => (
                          <div key={entry.term} className="flex flex-wrap gap-x-2">
                            <dt className="shrink-0 font-bold">{entry.term}:</dt>
                            <dd className="min-w-0 flex-1 text-[var(--dim)]">{entry.meaning}</dd>
                          </div>
                        ))}
                      </dl>
                    </details>
                  )}

                  {/* Reglas especiales */}
                  {agent.rules.length > 0 && (
                    <div className={`space-y-2 px-3 py-2 text-sm leading-relaxed ${dimClass}`}>
                      {agent.rules.map((rule) => (
                        <div key={rule.title}>
                          <p>
                            <strong className="text-[var(--accent-text)]">{rule.title}:</strong> {rule.body}
                          </p>
                          {rule.bullets && (
                            <ul className="mt-1 space-y-0.5 pl-4">
                              {rule.bullets.map((bullet) => (
                                <li key={bullet} className="list-none">
                                  <span className="mr-1.5 font-bold text-[var(--accent-text)]">•</span>
                                  {bullet}
                                </li>
                              ))}
                            </ul>
                          )}
                          {rule.after && <p className="mt-1">{rule.after}</p>}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Claves + peana */}
                  <footer className={`mt-1 flex items-center justify-between gap-3 bg-black px-3 py-2 ${dimClass}`}>
                    <p className="font-sheet text-[13px] font-bold uppercase tracking-wide text-[var(--text)]">
                      {agent.keywords}
                    </p>
                    <span
                      aria-label={`Peana de ${agent.base} milímetros`}
                      className="font-sheet flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[var(--dim)] text-sm font-bold tabular-nums"
                    >
                      {agent.base}
                    </span>
                  </footer>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <RulesSection />

        {/* Reiniciar partida */}
        {state && (
          <section aria-label="Reiniciar partida" className="mt-6 border-t border-[var(--border)] pt-4">
            {confirmReset ? (
              <div className="flex flex-wrap items-center gap-2">
                <p className="w-full text-sm text-[var(--dim)] sm:w-auto">
                  ¿Reiniciar? Los puntos de victoria y el daño vuelven a cero. Los nombres se quedan.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    update.mutate({ kind: "reset" });
                    setConfirmReset(false);
                  }}
                  className="bg-[var(--danger)] px-5 py-2 font-bold text-white"
                >
                  Sí, reiniciar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="border border-[var(--border)] px-5 py-2 font-bold"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="border border-[var(--danger-text)] px-5 py-2 font-bold text-[var(--danger-text)]"
              >
                Reiniciar partida
              </button>
            )}
          </section>
        )}
      </main>

      {/* Barrido breve al terminar la ronda */}
      {roundSweep !== null && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 flex items-center overflow-hidden"
        >
          <div className="animate-round-sweep w-full border-y-4 border-[var(--accent-text)] bg-[rgba(7,6,6,0.92)] px-4 py-5 text-center">
            <p className="font-sheet text-4xl font-bold uppercase leading-tight text-[var(--accent-text)] sm:text-5xl">
              Punto de inflexión {roundSweep}
            </p>
          </div>
        </div>
      )}

      {/* Fin de ronda manual: aparece cuando todos los que están en pie ya
          jugaron; nada se limpia hasta presionarlo. */}
      {state && allStandingPlayed && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-[var(--life)] bg-[var(--bg)] px-3 pt-2 pb-safe">
          <div className="mx-auto w-full max-w-6xl pb-3">
            <button
              type="button"
              aria-label={`Terminar ronda y pasar al punto de inflexión ${state.round + 1}`}
              onClick={endRound}
              className="font-sheet animate-card-in w-full bg-[var(--life)] px-4 py-3 text-xl font-bold uppercase leading-tight text-black transition-transform active:scale-[0.98] active:brightness-110"
            >
              Terminar ronda · Siguiente punto de inflexión {state.round + 1}
            </button>
            <p className="mt-1.5 text-center text-xs text-[var(--dim)]">
              Todos los que están en pie ya jugaron. Marca las reacciones que falten y, al
              presionar, se limpian «Ya jugué» y «Reacción».
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
