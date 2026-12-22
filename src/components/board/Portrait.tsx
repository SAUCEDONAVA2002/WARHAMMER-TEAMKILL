import { MiniPortrait } from "../hud/MiniPortrait";

interface PortraitProps {
  src: string | null;
  eager?: boolean;
  className?: string;
}

const SILHOUETTE = (
  <svg viewBox="0 0 64 80" aria-hidden="true" className="h-[76%] text-[var(--border)]" fill="currentColor">
    <path d="M32 6C24 6 19 11 19 18C19 23 22 27 26 29L16 34C12 36 10 40 10 46L12 68H24L26 52H38L40 68H52L54 46C54 40 52 36 48 34L38 29C42 27 45 23 45 18C45 11 40 6 32 6Z" />
  </svg>
);

export function Portrait({ src, eager, className = "" }: PortraitProps) {
  return <MiniPortrait src={src} eager={eager} fallback={SILHOUETTE} className={className} />;
}
