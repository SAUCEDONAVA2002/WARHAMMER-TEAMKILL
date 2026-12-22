import { useLayoutEffect, useRef } from "react";

interface FitTextProps {
  text: string;
  max: number;
  min?: number;
  lines?: number;
  className?: string;
}

/** Baja el cuerpo hasta que el nombre entra completo, sin partir palabras ni puntos suspensivos. */
export function FitText({ text, max, min = 12, lines = 2, className = "" }: FitTextProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    let lastWidth = -1;

    const fit = () => {
      lastWidth = node.clientWidth;
      node.style.overflowWrap = "normal";
      for (let size = max; size >= min; size -= 0.5) {
        node.style.fontSize = `${size}px`;
        const fitsHeight = node.scrollHeight <= Math.ceil(size * 1.05 * lines) + 2;
        if (node.scrollWidth <= node.clientWidth && fitsHeight) return;
      }
      if (node.scrollWidth > node.clientWidth) node.style.overflowWrap = "anywhere";
    };

    fit();
    const observer = new ResizeObserver(() => {
      if (node.clientWidth !== lastWidth) fit();
    });
    observer.observe(node);
    let active = true;
    void document.fonts.ready.then(() => {
      if (active) fit();
    });
    return () => {
      active = false;
      observer.disconnect();
    };
  }, [text, max, min, lines]);

  return (
    <span ref={ref} className={`block w-full min-w-0 ${className}`} style={{ fontSize: max, lineHeight: 1.05 }}>
      {text}
    </span>
  );
}
