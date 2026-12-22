import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { IconButton } from "../hud";
import { Figure } from "./Figure";
import { useSwipe } from "./motion";

interface LightboxProps {
  images: string[];
  index: number;
  name: string;
  emblem: string;
  onIndex: (index: number) => void;
  onClose: () => void;
}

function Lightbox({ images, index, name, emblem, onIndex, onClose }: LightboxProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [direction, setDirection] = useState<-1 | 0 | 1>(0);
  const total = images.length;
  const go = (step: -1 | 1) => {
    setDirection(step);
    onIndex((index + step + total) % total);
  };
  const swipe = useSwipe(go, total > 1);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    return () => node.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={`Miniaturas de ${name}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (total > 1 && event.key === "ArrowLeft") go(-1);
        if (total > 1 && event.key === "ArrowRight") go(1);
      }}
      className="lib-dialog"
    >
      <header className="flex items-center justify-between gap-2 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <p aria-live="polite" className="font-sheet text-xl font-bold tabular-nums">
          {index + 1}
          <span className="text-[var(--dim)]"> / {total}</span>
        </p>
        <IconButton label="Cerrar imagen ampliada" onClick={onClose}>
          <X aria-hidden="true" className="h-5 w-5" />
        </IconButton>
      </header>
      <div className="min-h-0 flex-1 overflow-clip px-3">
        <div {...swipe} className="lib-swipe h-full">
          <div
            key={images[index]}
            className={`relative h-full ${direction === 1 ? "lib-from-right" : direction === -1 ? "lib-from-left" : "lib-up"}`}
          >
            <Figure src={images[index] ?? null} alt={`Miniatura ${index + 1} de ${name}`} eager emblem={emblem} />
          </div>
        </div>
      </div>
      {total > 1 ? (
        <div className="flex justify-center gap-3 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <IconButton label="Miniatura anterior" onClick={() => go(-1)} className="!h-12 !w-20">
            <ChevronLeft aria-hidden="true" className="h-6 w-6" />
          </IconButton>
          <IconButton label="Miniatura siguiente" onClick={() => go(1)} className="!h-12 !w-20">
            <ChevronRight aria-hidden="true" className="h-6 w-6" />
          </IconButton>
        </div>
      ) : null}
    </dialog>
  );
}

export function Gallery({ images, name, emblem }: { images: string[]; name: string; emblem: string }) {
  const [open, setOpen] = useState<number | null>(null);

  if (images.length === 0) {
    return (
      <p className="hud-panel p-5 text-center text-sm text-[var(--dim)]">
        Esta facción no tiene recortes de miniaturas. Sus fichas siguen en la pestaña Agentes.
      </p>
    );
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-2.5 @min-[36rem]:grid-cols-3 @min-[52rem]:grid-cols-4">
        {images.map((src, index) => (
          <li key={src} className="fx-rise min-w-0" style={{ "--i": index } as CSSProperties}>
            <div className="lib-card hud-cut relative bg-[var(--surface)]">
              <div className="relative aspect-[3/4]">
                <Figure src={src} emblem={emblem} />
              </div>
              <p className="font-sheet border-t-2 border-[var(--border)] px-3 py-1.5 text-sm font-bold uppercase text-[var(--dim)]">
                Miniatura {index + 1}
              </p>
              <button type="button" className="lib-hit" aria-label={`Ampliar miniatura ${index + 1}`} onClick={() => setOpen(index)} />
            </div>
          </li>
        ))}
      </ul>
      {open !== null ? (
        <Lightbox images={images} index={open} name={name} emblem={emblem} onIndex={setOpen} onClose={() => setOpen(null)} />
      ) : null}
    </>
  );
}
