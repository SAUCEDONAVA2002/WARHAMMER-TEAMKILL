import { useSyncExternalStore } from "react";
import type { OperativeState } from "../types/game";

/** Fotos de las miniaturas propias: viven solo en este dispositivo, así que el rival sigue viendo la oficial. */
const PREFIX = "kt_mini_photo:";
export const MINI_PHOTO_SIZE_PX = 720;

let version = 0;
const listeners = new Set<() => void>();

const keyOf = (factionId: string, templateId: string) => `${PREFIX}${factionId}:${templateId}`;

function changed() {
  version += 1;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function miniPhoto(factionId: string, templateId: string): string | null {
  try {
    return window.localStorage.getItem(keyOf(factionId, templateId));
  } catch {
    return null;
  }
}

/** Lanza si el almacenamiento está lleno o bloqueado. */
export function saveMiniPhoto(factionId: string, templateId: string, photo: string): void {
  window.localStorage.setItem(keyOf(factionId, templateId), photo);
  changed();
}

export function removeMiniPhoto(factionId: string, templateId: string): void {
  window.localStorage.removeItem(keyOf(factionId, templateId));
  changed();
}

/** Cambia cada vez que se guarda o se quita una foto. */
export function useMiniPhotos(): number {
  return useSyncExternalStore(subscribe, () => version, () => 0);
}

export function withMiniPhotos(operatives: OperativeState[], playerId: string, factionId: string): OperativeState[] {
  return operatives.map((op) => {
    const photo = op.playerId === playerId ? miniPhoto(factionId, op.templateId) : null;
    return photo ? { ...op, portraitUrl: photo } : op;
  });
}
