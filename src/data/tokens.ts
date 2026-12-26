/** Fichas que las reglas ponen sobre un agente, cotejadas con el PDF de cada equipo. */

export interface TokenStats {
  apl?: number;
  /** Pulgadas de Movimiento, además de lo que quite estar herido. */
  mov?: number;
  /** Empeora 1 el Impacto; no se suma a estar herido. */
  worsened?: true;
  /** Resta 2" al Movimiento; no se suma a estar herido. */
  slowed?: true;
}

export interface TokenGain {
  /** Regla del arma que la pone. */
  rule?: RegExp;
  weapon?: RegExp;
  onlyFor?: readonly string[];
  /** Solo si quien la lleva era quien atacaba, no quien replicaba. */
  acting?: true;
  /** "crit": un crítico hizo daño. "retained": retuvo un crítico, haga daño o no. "alive": basta con que siga en pie. */
  on: "damage" | "crit" | "retained" | "alive";
}

export interface TokenDef {
  id: string;
  factionId: string;
  name: string;
  /** Qué hace mientras está puesta, en una línea. */
  text: string;
  /** Sobre quién va, visto por el dueño de la ficha. */
  on: "enemy" | "friend" | "any";
  /** Cuántas admite el mismo agente. Sin él, una. */
  max?: number;
  /** El dueño solo la tiene sobre un agente a la vez. */
  single?: true;
  /** Hasta cuándo dura; sin él, toda la batalla. "carrier": acaba la siguiente activación de quien la lleva. "source": empieza la de quien la puso. */
  ends?: "round" | "carrier" | "source";
  /** Agentes que la ponen, cuando dura hasta que se activen o caigan. */
  source?: readonly string[];
  stats?: TokenStats;
  /** Daño al activarse quien la lleva, por cada ficha. */
  hurt?: { by: 1 | "D3"; /** Equipo del dueño que lo sube a 1D3. */ d3Gear?: string };
  gain?: TokenGain;
  /** Quien la lleva también puede quitársela. */
  carrierRemoves?: true;
}

/** Fichas del reglamento: las pone cualquier equipo. */
export const ANY_OWNER = "*";

export const TOKENS: readonly TokenDef[] = [
  {
    id: "stunned",
    factionId: ANY_OWNER,
    name: "Aturdido",
    text: "Resta 1 a su LPA hasta el final de su próxima activación.",
    on: "any",
    ends: "carrier",
    stats: { apl: -1 },
    gain: { rule: /^aturdidor/i, on: "retained" },
    carrierRemoves: true,
  },
  {
    id: "pm-poison",
    factionId: "plague-marines",
    name: "Veneno",
    text: "Al activarse sufre 1 de daño, y las armas con Tóxica* le hacen 1 más.",
    on: "enemy",
    hurt: { by: 1, d3Gear: "pm-poison-vents" },
    gain: { rule: /^veneno/i, on: "damage" },
  },
];

export const TOKEN_BY_ID: ReadonlyMap<string, TokenDef> = new Map(TOKENS.map((def) => [def.id, def]));
