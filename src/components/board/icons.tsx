import type { WeaponProfile } from "../../types/game";

const STAT_PATHS = {
  lpa: "M12 3 L22 20 L2 20 Z",
  mov: "M3 9 L13 9 L13 4 L22 12 L13 20 L13 15 L3 15 Z",
  salv: "M12 2 L21 5 V12 C21 17 17 20.5 12 22 C7 20.5 3 17 3 12 V5 Z",
  heridas: "M12 2 C12 2 5 10.5 5 15 A7 7 0 0 0 19 15 C19 10.5 12 2 12 2 Z",
} as const;

export type StatKind = keyof typeof STAT_PATHS;

export function StatIcon({ kind, className = "h-4 w-4" }: { kind: StatKind; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 text-[var(--accent-text)] ${className}`}
      aria-hidden="true"
    >
      <path d={STAT_PATHS[kind]} fill="currentColor" />
    </svg>
  );
}

export function WeaponIcon({
  kind,
  className = "h-6 w-6",
}: {
  kind: WeaponProfile["kind"];
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="square"
    >
      {kind === "ranged" ? (
        <>
          <circle cx="12" cy="12" r="6.5" />
          <path d="M12 2V7.5M12 16.5V22M2 12H7.5M16.5 12H22" />
        </>
      ) : (
        <path d="M4 20L8 16M6 14L10 18M8.5 15.5L20 4M20 4V8L10.5 17.5M20 4H16L6.5 13.5" />
      )}
    </svg>
  );
}

const PIPS: Record<number, ReadonlyArray<readonly [number, number]>> = {
  1: [[12, 12]],
  2: [[7.5, 7.5], [16.5, 16.5]],
  3: [[7, 7], [12, 12], [17, 17]],
  4: [[7.5, 7.5], [16.5, 7.5], [7.5, 16.5], [16.5, 16.5]],
  5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]],
  6: [[7.5, 6.5], [7.5, 12], [7.5, 17.5], [16.5, 6.5], [16.5, 12], [16.5, 17.5]],
};

export function DieIcon({ value = 5, className = "h-8 w-8" }: { value?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden="true">
      <path
        d="M4.5 2H22V19.5L19.5 22H2V4.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {(PIPS[value] ?? []).map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.9" fill="currentColor" />
      ))}
    </svg>
  );
}
