/** Motivos por los que la base no deja entrar a jugar. En los dos casos se puede entrar a mirar. */
const JOIN_ERRORS = {
  SALA_LLENA: "La sala ya tiene a todos sus jugadores. Puedes entrar a mirar.",
  PARTIDA_EMPEZADA: "La partida ya empezó y no admite más jugadores. Puedes entrar a mirar.",
} as const;

export type JoinErrorCode = keyof typeof JOIN_ERRORS;

export function joinErrorOf(message: string): { code: JoinErrorCode; message: string } | null {
  const code = (Object.keys(JOIN_ERRORS) as JoinErrorCode[]).find((key) => message.includes(key));
  return code ? { code, message: JOIN_ERRORS[code] } : null;
}
