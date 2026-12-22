import {
  CORE_ACTIONS,
  QUICK_RULES_SECTIONS,
  WEAPON_RULE_GLOSSARY,
  type QuickRuleBlock,
  type WeaponRuleGlossaryItem,
} from "../../data/glossary";

export type TopicId = "turno" | "ordenes" | "acciones" | "armas" | "estado";

export const TOPICS: { id: TopicId; chip: string; title: string; hint: string }[] = [
  { id: "turno", chip: "Turno", title: "Turno y partida", hint: "Preparación, fases y PM" },
  { id: "ordenes", chip: "Órdenes", title: "Órdenes y reacción", hint: "En guardia, Oculto y contraacción" },
  { id: "acciones", chip: "Acciones", title: "Acciones básicas", hint: "Reposicionar, Disparar, Combatir" },
  { id: "armas", chip: "Armas", title: "Reglas de armas", hint: "Letal, Penetración, Ráfaga" },
  { id: "estado", chip: "Terreno", title: "Heridos y terreno", hint: "Herido, cobertura y oscurecido" },
];

export const ORDER_ROWS = [
  { aspect: "Blanco de disparo", engage: "Sí (si es visible)", conceal: "No en cobertura" },
  { aspect: "Disparar", engage: "Permitido", conceal: "Solo Silenciosa" },
  { aspect: "Cargar", engage: "Permitido", conceal: "Prohibido" },
  { aspect: "Contraacción", engage: 'Sí (1 PA, máx 2")', conceal: "No puede reaccionar" },
] as const;

export const CP_ROWS = [
  { phase: "Inicio de batalla", amount: "2 PM cada jugador" },
  { phase: "PI 1 (Estrategia)", amount: "+1 PM ambos jugadores" },
  { phase: "PI 2 a 4 (Estrategia)", amount: "+1 PM iniciativa / +2 PM rival" },
  { phase: "Coste estándar", amount: "1 PM por ardid o Repetición de mando" },
] as const;

export type RuleBody =
  | { kind: "blocks"; blocks: QuickRuleBlock[] }
  | { kind: "action"; summary: string; restrictions: string[] }
  | { kind: "weapon"; text: string }
  | { kind: "orders" }
  | { kind: "cp" };

export interface RuleEntry {
  id: string;
  topic: TopicId;
  title: string;
  /** Línea visible con la fila cerrada. */
  summary?: string;
  tag?: string;
  body: RuleBody;
  /** Texto del cuerpo, para buscar y mostrar el fragmento coincidente. */
  lines: string[];
}

const SECTION_TOPIC: Record<string, TopicId> = {
  orders: "ordenes",
  counteract: "ordenes",
  wounded: "estado",
  "cover-obscured": "estado",
};

const sectionEntries: RuleEntry[] = QUICK_RULES_SECTIONS.map((section) => ({
  id: `seccion-${section.id}`,
  topic: SECTION_TOPIC[section.id] ?? "turno",
  title: section.title,
  tag: section.badge,
  body: { kind: "blocks", blocks: section.blocks },
  lines: section.blocks.flatMap((block) => [
    ...(block.heading ? [block.heading] : []),
    ...block.paragraphs,
    ...(block.bullets ?? []),
  ]),
}));

const orderTable: RuleEntry = {
  id: "tabla-ordenes",
  topic: "ordenes",
  title: "En guardia contra Oculto",
  summary: "Trabarse y Ocultarse comparadas de un vistazo",
  tag: "Tabla",
  body: { kind: "orders" },
  lines: ORDER_ROWS.map((row) => `${row.aspect}: En guardia ${row.engage}. Oculto ${row.conceal}.`),
};

const cpTable: RuleEntry = {
  id: "tabla-pm",
  topic: "turno",
  title: "Reparto de Puntos de Mando (PM)",
  summary: "Cuántos PM se reciben y cuándo",
  tag: "Tabla",
  body: { kind: "cp" },
  lines: CP_ROWS.map((row) => `${row.phase}: ${row.amount}`),
};

const actionEntries: RuleEntry[] = CORE_ACTIONS.map((action) => ({
  id: `accion-${action.id}`,
  topic: "acciones",
  title: action.name,
  tag: `${action.apCost} PA`,
  body: { kind: "action", summary: action.summary, restrictions: action.restrictions },
  lines: [action.summary, ...action.restrictions],
}));

export function weaponEntry(rule: WeaponRuleGlossaryItem): RuleEntry {
  return {
    id: `arma-${rule.key}`,
    topic: "armas",
    title: rule.patternHint,
    summary: rule.shortSummary,
    body: { kind: "weapon", text: rule.officialRule },
    lines: [rule.officialRule],
  };
}

export const RULE_ENTRIES: RuleEntry[] = [
  ...sectionEntries,
  cpTable,
  orderTable,
  ...actionEntries,
  ...Object.values(WEAPON_RULE_GLOSSARY).map(weaponEntry),
];

export function searchableText(entry: RuleEntry): string {
  return [entry.title, entry.summary ?? "", entry.tag ?? "", ...entry.lines].join(" ");
}
