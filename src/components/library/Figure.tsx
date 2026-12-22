import { useState } from "react";
import { Shield } from "lucide-react";
import { MiniPortrait } from "../hud/MiniPortrait";

export function FactionEmblem({ svg, className = "h-6 w-6" }: { svg?: string; className?: string }) {
  if (!svg) return <Shield aria-hidden="true" className={`shrink-0 ${className}`} />;
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 [&>svg]:h-full [&>svg]:w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

interface FigureProps {
  src: string | null;
  alt?: string;
  eager?: boolean;
  emblem?: string;
}

function FigureFrame({ src, alt = "", eager, emblem }: FigureProps) {
  const [loading, setLoading] = useState(Boolean(src));

  return (
    <span
      className={`lib-figure ${loading ? "lib-figure-loading" : ""}`}
      onLoadCapture={() => setLoading(false)}
      onErrorCapture={() => setLoading(false)}
    >
      <MiniPortrait
        src={src}
        alt={alt}
        eager={eager}
        className="h-full w-full"
        fallback={
          <span
            role="img"
            aria-label={alt ? `${alt}: sin imagen` : "Sin imagen"}
            className="flex h-full w-full items-center justify-center text-[var(--accent-text)] opacity-70"
          >
            <FactionEmblem svg={emblem} className="h-2/5 w-2/5" />
          </span>
        }
      />
    </span>
  );
}

/** Miniatura completa que llena su contenedor (relative y con tamaño propio). */
export function Figure(props: FigureProps) {
  return <FigureFrame key={props.src ?? "none"} {...props} />;
}
