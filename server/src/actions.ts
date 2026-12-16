import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { eq } from "drizzle-orm";
import * as schema from "./schema";

// The five Deathwatch operatives with a datasheet, in sheet order.
const AGENT_IDS = [
  "sargento-vigia",
  "egida",
  "bombardero",
  "disruptor",
  "tirador",
] as const;
type AgentId = (typeof AGENT_IDS)[number];

const stateResponse = z.object({
  victoryPoints: z.number(),
  damage: z.record(z.string(), z.number()),
  names: z.record(z.string(), z.string()),
  activated: z.record(z.string(), z.boolean()),
  reactions: z.record(z.string(), z.boolean()),
  round: z.number(),
});
type GameState = z.infer<typeof stateResponse>;

function parseRecord<T>(raw: string, fallback: Record<string, T>): Record<string, T> {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, T>;
    }
  } catch {
    // Corrupt JSON falls back to empty; the next write repairs it.
  }
  return fallback;
}

async function loadState(ctx: Ctx): Promise<GameState> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.gameState)
    .where(eq(schema.gameState.id, 1))
    .limit(1);
  const row = rows[0];
  if (!row)
    return {
      victoryPoints: 0,
      damage: {},
      names: {},
      activated: {},
      reactions: {},
      round: 1,
    };
  return {
    victoryPoints: row.victoryPoints,
    damage: parseRecord<number>(row.damage, {}),
    names: parseRecord<string>(row.names, {}),
    activated: parseRecord<boolean>(row.activated, {}),
    reactions: parseRecord<boolean>(row.reactions, {}),
    round: row.round,
  };
}

async function saveState(ctx: Ctx, state: GameState): Promise<GameState> {
  const db = ctx.db<typeof schema>();
  const values = {
    id: 1,
    victoryPoints: state.victoryPoints,
    damage: JSON.stringify(state.damage),
    names: JSON.stringify(state.names),
    activated: JSON.stringify(state.activated),
    reactions: JSON.stringify(state.reactions),
    round: state.round,
    updatedAt: new Date(),
  };
  await db
    .insert(schema.gameState)
    .values(values)
    .onConflictDoUpdate({ target: schema.gameState.id, set: values });
  ctx.invalidateQueries();
  return state;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const Actions = {
  getState: defineAction({
    description:
      "Devuelve el estado de la partida: puntos de victoria, punto de inflexión actual, daño recibido, nombres, marcas de ya jugado y de reacción de cada uno de los 5 agentes.",
    request: z.object({}),
    response: stateResponse,
    async handler(ctx): Promise<GameState> {
      return loadState(ctx);
    },
  }),

  adjustVictoryPoints: defineAction({
    description: "Suma o resta puntos de victoria a la partida (delta +1 o -1).",
    request: z.object({ delta: z.number().int().min(-10).max(10) }),
    response: stateResponse,
    async handler(ctx, args): Promise<GameState> {
      const state = await loadState(ctx);
      state.victoryPoints = clamp(state.victoryPoints + args.delta, 0, 99);
      return saveState(ctx, state);
    },
  }),

  setVictoryPoints: defineAction({
    description: "Fija los puntos de victoria de la partida en un valor exacto.",
    request: z.object({ value: z.number().int().min(0).max(99) }),
    response: stateResponse,
    async handler(ctx, args): Promise<GameState> {
      const state = await loadState(ctx);
      state.victoryPoints = args.value;
      return saveState(ctx, state);
    },
  }),

  setDamage: defineAction({
    description:
      "Fija el daño recibido de un agente en un valor exacto (sargento-vigia, egida, bombardero, disruptor o tirador).",
    request: z.object({
      agentId: z.enum(AGENT_IDS),
      value: z.number().int().min(0).max(30),
    }),
    response: stateResponse,
    async handler(ctx, args): Promise<GameState> {
      const state = await loadState(ctx);
      state.damage[args.agentId] = args.value;
      return saveState(ctx, state);
    },
  }),

  adjustDamage: defineAction({
    description:
      "Suma o resta daño recibido a un agente (sargento-vigia, egida, bombardero, disruptor o tirador).",
    request: z.object({
      agentId: z.enum(AGENT_IDS),
      delta: z.number().int().min(-30).max(30),
    }),
    response: stateResponse,
    async handler(ctx, args): Promise<GameState> {
      const state = await loadState(ctx);
      const agentId: AgentId = args.agentId;
      const current = state.damage[agentId] ?? 0;
      state.damage[agentId] = clamp(current + args.delta, 0, 30);
      return saveState(ctx, state);
    },
  }),

  setName: defineAction({
    description: "Cambia el nombre propio de uno de los 5 marines del comando.",
    request: z.object({
      agentId: z.enum(AGENT_IDS),
      name: z.string().trim().min(1).max(40),
    }),
    response: stateResponse,
    async handler(ctx, args): Promise<GameState> {
      const state = await loadState(ctx);
      state.names[args.agentId] = args.name;
      return saveState(ctx, state);
    },
  }),

  toggleActivated: defineAction({
    description:
      "Marca o desmarca a un agente como ya jugado en este punto de inflexión; las marcas no se reinician solas, solo con la acción de terminar la ronda.",
    request: z.object({ agentId: z.enum(AGENT_IDS) }),
    response: stateResponse,
    async handler(ctx, args): Promise<GameState> {
      const state = await loadState(ctx);
      state.activated[args.agentId] = !state.activated[args.agentId];
      return saveState(ctx, state);
    },
  }),

  toggleReaction: defineAction({
    description:
      "Marca o desmarca a un agente como ya reaccionó en este punto de inflexión (una reacción por agente por punto de inflexión).",
    request: z.object({ agentId: z.enum(AGENT_IDS) }),
    response: stateResponse,
    async handler(ctx, args): Promise<GameState> {
      const state = await loadState(ctx);
      state.reactions[args.agentId] = !state.reactions[args.agentId];
      return saveState(ctx, state);
    },
  }),

  nextRound: defineAction({
    description:
      "Termina la ronda y pasa al siguiente punto de inflexión: limpia las marcas de ya jugado y de reacción de todos y sube el número de punto de inflexión. Solo ocurre cuando el jugador lo pide, nunca automático.",
    request: z.object({}),
    response: stateResponse,
    async handler(ctx): Promise<GameState> {
      const state = await loadState(ctx);
      state.activated = {};
      state.reactions = {};
      state.round += 1;
      return saveState(ctx, state);
    },
  }),

  resetMatch: defineAction({
    description:
      "Reinicia la partida: puntos de victoria y daño de todos los agentes a cero, conservando los nombres.",
    request: z.object({}),
    response: stateResponse,
    async handler(ctx): Promise<GameState> {
      const state = await loadState(ctx);
      state.victoryPoints = 0;
      state.damage = {};
      state.activated = {};
      state.reactions = {};
      state.round = 1;
      return saveState(ctx, state);
    },
  }),
} satisfies ActionsModule;
