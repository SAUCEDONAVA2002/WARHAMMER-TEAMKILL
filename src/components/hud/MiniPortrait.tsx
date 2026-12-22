import { useState, type CSSProperties, type ReactNode } from "react";
import { PORTRAIT_FRAMES } from "../../data/portraitFrames";

interface MiniPortraitProps {
  src: string | null | undefined;
  alt?: string;
  eager?: boolean;
  /** Se muestra si no hay foto o si falla la carga. */
  fallback?: ReactNode;
  /** El tamaño lo pone quien lo usa: el marco nunca crece con la foto. */
  className?: string;
  imgClassName?: string;
}

/** Miniatura completa y centrada por su cuerpo, no por los bordes de la foto. */
export function MiniPortrait({
  src,
  alt = "",
  eager = false,
  fallback = null,
  className = "",
  imgClassName = "",
}: MiniPortraitProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const url = src?.trim() ?? "";
  if (!url || failedSrc === url) {
    return <span className={`mini-portrait mini-portrait-empty ${className}`}>{fallback}</span>;
  }

  const frame = PORTRAIT_FRAMES[url];
  let style: CSSProperties | undefined;
  if (frame) {
    const [width, height, left, top, right, bottom] = frame;
    style = {
      "--mp-ratio": width / height,
      "--mp-w": right - left,
      "--mp-h": bottom - top,
      "--mp-x": (left + right) / 2,
      "--mp-y": bottom,
    } as CSSProperties;
  }

  return (
    <span className={`mini-portrait ${className}`}>
      <img
        key={url}
        src={url}
        alt={alt}
        draggable={false}
        decoding="async"
        loading={eager ? "eager" : "lazy"}
        onError={() => setFailedSrc(url)}
        data-framed={frame ? "" : undefined}
        style={style}
        className={imgClassName}
      />
    </span>
  );
}
