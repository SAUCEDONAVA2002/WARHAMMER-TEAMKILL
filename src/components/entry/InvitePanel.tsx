import { useEffect, useRef, useState } from "react";
import { Check, Copy, Link2, QrCode, Share2 } from "lucide-react";
import { BottomSheet, HudButton } from "../hud";
import { buildShareUrl, copyText, ROOM_CODE_LENGTH } from "./entryData";
import { CodeCells, WaitingDots } from "./pieces";

const COPIED_MS = 1800;

/** Compartir nativo del teléfono; si no existe o falla, copia el enlace. */
export function useInvite(code: string) {
  const [copied, setCopied] = useState<"code" | "link" | "failed" | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (kind: "code" | "link") => {
    const ok = await copyText(kind === "code" ? code : buildShareUrl(code));
    setCopied(ok ? kind : "failed");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), COPIED_MS);
  };

  const share = async () => {
    if (typeof navigator.share !== "function") {
      await copy("link");
      return;
    }
    try {
      await navigator.share({
        title: `Sala ${code}`,
        text: `Únete a mi partida de Kill Team con el código ${code}`,
        url: buildShareUrl(code),
      });
    } catch (err: unknown) {
      // Cerrar la hoja de compartir no es un fallo.
      if (err instanceof DOMException && err.name === "AbortError") return;
      await copy("link");
    }
  };

  return { copied, copy, share };
}

export type Invite = ReturnType<typeof useInvite>;

function QrImage({ code }: { code: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    void import("qrcode")
      .then((module) =>
        module.default.toDataURL(buildShareUrl(code), {
          width: 560,
          margin: 2,
          color: { dark: "#070606", light: "#fffaf2" },
        }),
      )
      .then((url) => {
        if (active) setSrc(url);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [code]);

  if (failed) {
    return <p className="py-8 text-center text-[15px]">No se pudo dibujar el QR. Comparte el código o el enlace.</p>;
  }
  return (
    <div className="mx-auto flex aspect-square w-full max-w-[min(300px,44dvh)] items-center justify-center bg-[#fffaf2]">
      {src ? (
        <img src={src} alt={`Código QR de la sala ${code}`} width={300} height={300} className="fx-fade h-full w-full" />
      ) : (
        <span className="text-[#070606]"><WaitingDots /></span>
      )}
    </div>
  );
}

export function InvitePanel({ code, invite }: { code: string; invite: Invite }) {
  const [qrOpen, setQrOpen] = useState(false);
  const { copied, copy, share } = invite;
  return (
    <section aria-label="Invitar a la sala" className="flex flex-col gap-2">
      <p className="sr-only">Código de la sala: {code.split("").join(" ")}</p>
      <CodeCells code={code} length={Math.max(ROOM_CODE_LENGTH, code.length)} />
      <div className="grid grid-cols-3 gap-1.5">
        <HudButton className="px-2!" icon={copied === "code" ? <Check aria-hidden="true" className="fx-pop h-4 w-4 max-[359px]:hidden text-[var(--life)]" strokeWidth={3} /> : <Copy aria-hidden="true" className="h-4 w-4 max-[359px]:hidden" />} onClick={() => void copy("code")}>
          {copied === "code" ? "Copiado" : "Copiar"}
        </HudButton>
        <HudButton className="px-2!" icon={<Share2 aria-hidden="true" className="h-4 w-4 max-[359px]:hidden" />} onClick={() => void share()}>
          Compartir
        </HudButton>
        <HudButton className="px-2!" icon={<QrCode aria-hidden="true" className="h-4 w-4 max-[359px]:hidden" />} onClick={() => setQrOpen(true)}>
          Ver QR
        </HudButton>
      </div>
      <p role="status" className={copied === "link" || copied === "failed" ? "fx-rise text-center text-sm font-semibold" : "sr-only"}>
        {copied === "link" ? "Enlace de invitación copiado." : null}
        {copied === "code" ? "Código copiado." : null}
        {copied === "failed" ? `No se pudo copiar. Dicta el código ${code}.` : null}
      </p>

      <BottomSheet open={qrOpen} onClose={() => setQrOpen(false)} title="Escanea para entrar">
        <QrImage code={code} />
        <div className="mx-auto mt-4 max-w-[300px]">
          <CodeCells code={code} length={Math.max(ROOM_CODE_LENGTH, code.length)} />
        </div>
        <HudButton
          className="mt-4 w-full"
          icon={copied === "link" ? <Check aria-hidden="true" className="fx-pop h-4 w-4 text-[var(--life)]" strokeWidth={3} /> : <Link2 aria-hidden="true" className="h-4 w-4" />}
          onClick={() => void copy("link")}
        >
          {copied === "link" ? "Enlace copiado" : "Copiar enlace"}
        </HudButton>
      </BottomSheet>
    </section>
  );
}
