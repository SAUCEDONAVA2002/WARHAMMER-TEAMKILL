const KEY = "kt_favorite_factions";
export function loadFavorites(): string[] {
  try { const v = JSON.parse(window.localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string") : []; } catch { return []; }
}
export function toggleFavorite(id: string, current: string[]): string[] {
  const next = current.includes(id) ? current.filter((f) => f !== id) : [...current, id];
  try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* sin almacenamiento */ }
  return next;
}
export const favoritesFirst = <T extends { id: string }>(items: T[], favorites: string[]): T[] =>
  [...items].sort((a, b) => Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)));
