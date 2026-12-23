import type { OperativeTemplate } from "../types/game";

/** El comando y el número de foto salen de la ruta del retrato, que es única por operativo. */
function portraitKey(portraitUrl: string): { command: string; photo: string } | null {
  const match = /^\/(?:operatives\/([^/]+)|(deathwatch))\/([^/.]+)\.\w+$/.exec(portraitUrl);
  return match ? { command: match[1] ?? match[2], photo: match[3] } : null;
}

/** Operativos sin foto que sí tienen miniatura: el comando no se puede deducir de la ruta del retrato. */
const WITHOUT_PORTRAIT: Record<string, { command: string; photo: string }> = {
  bombardier: { command: "plague-marines", photo: "bombardier" },
  warrior: { command: "plague-marines", photo: "warrior" },
};

export function miniatureKey(operative: OperativeTemplate): { command: string; photo: string } | null {
  return portraitKey(operative.portraitUrl) ?? WITHOUT_PORTRAIT[operative.id] ?? null;
}

export const hasMiniature = (operative: OperativeTemplate): boolean => miniatureKey(operative) !== null;
