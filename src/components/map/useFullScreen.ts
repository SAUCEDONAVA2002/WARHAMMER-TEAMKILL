import { useCallback, useEffect, useState, type RefObject } from "react";

const HISTORY_KEY = "ktPlan";
const hasEntry = (): boolean => Boolean((window.history.state as Record<string, unknown> | null)?.[HISTORY_KEY]);

/**
 * Pantalla completa del navegador donde existe; en el iPhone, una capa por encima de todo con el
 * mismo aspecto. Suma una entrada al historial para que atrás salga de aquí y no de la partida.
 */
export function useFullScreen(target: RefObject<HTMLElement | null>) {
  const [isFull, setIsFull] = useState(false);

  const enter = useCallback(async () => {
    const element = target.current;
    if (!element) return;
    setIsFull(true);
    window.history.pushState({ ...window.history.state, [HISTORY_KEY]: true }, "");
    const layer = () => {
      element.popover = "manual";
      element.showPopover();
    };
    if (!document.fullscreenEnabled) return layer();
    // El navegador puede negarla aunque la anuncie, por ejemplo dentro de otra página.
    await element.requestFullscreen().catch(layer);
  }, [target]);

  const leave = useCallback(() => {
    const element = target.current;
    if (document.fullscreenElement === element && element) void document.exitFullscreen();
    if (element?.popover) {
      element.hidePopover();
      element.popover = null;
    }
    setIsFull(false);
  }, [target]);

  const exit = useCallback(() => {
    if (hasEntry()) window.history.back();
    else leave();
  }, [leave]);

  useEffect(() => {
    if (!isFull) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // Sin esto, Escape cierra también la hoja donde vive el plano.
      event.preventDefault();
      event.stopPropagation();
      exit();
    };
    const onChange = () => {
      if (!document.fullscreenElement) exit();
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("popstate", leave);
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("popstate", leave);
      document.removeEventListener("fullscreenchange", onChange);
    };
  }, [exit, isFull, leave]);

  useEffect(
    () => () => {
      if (hasEntry()) window.history.back();
    },
    [],
  );

  return { isFull, enter: () => void enter(), exit };
}
