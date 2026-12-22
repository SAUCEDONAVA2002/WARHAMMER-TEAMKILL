import { useEffect, useState } from "react";
import { Shield } from "lucide-react";
import type { FactionData, PlayerRecord } from "../../types/game";

interface PlayerMarkProps {
  player: PlayerRecord;
  faction?: FactionData;
  className?: string;
}

export function PlayerMark({ player, faction, className = "h-10 w-9" }: PlayerMarkProps) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [player.avatarUrl]);
  const photo = player.avatarUrl?.trim() ?? "";
  const hasPhoto = photo !== "" && !photo.startsWith("data:image/svg+xml") && !failed;

  return (
    <span
      aria-hidden="true"
      className={`hud-cut-sm flex shrink-0 items-center justify-center bg-[var(--surface-2)] text-[var(--text)] ${className}`}
      style={{ backgroundImage: `linear-gradient(0deg, ${player.colorHex}, transparent 85%)` }}
    >
      {hasPhoto ? (
        <img src={photo} alt="" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      ) : faction?.iconSvg ? (
        <span
          className="flex h-full w-full items-center justify-center p-1.5 [&>svg]:h-full [&>svg]:w-full"
          dangerouslySetInnerHTML={{ __html: faction.iconSvg }}
        />
      ) : (
        <Shield className="h-5 w-5" />
      )}
    </span>
  );
}
