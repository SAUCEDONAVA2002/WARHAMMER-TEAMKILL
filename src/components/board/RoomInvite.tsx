import { useEffect, useState } from "react";
import { Check, Copy, QrCode, Share2 } from "lucide-react";
import QRCode from "qrcode";
import { BottomSheet, HudButton, IconButton } from "../hud";

function shareUrlFor(code: string): string {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("room", code);
  return url.toString();
}

export function RoomInvite({ code, onError }: { code: string; onError: (message: string) => void }) {
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const url = shareUrlFor(code);

  useEffect(() => {
    if (!qrOpen) return;
    let active = true;
    QRCode.toDataURL(url, { width: 480, margin: 2, color: { dark: "#070606", light: "#fffaf2" } }).then(
      (data) => active && setQr(data),
      () => active && onError("No se pudo dibujar el QR. Comparte el código."),
    );
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qrOpen, url]);

  const copy = async (what: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(what === "code" ? code : url);
      setCopied(what);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      onError(`El teléfono no dejó copiar. El código es ${code}.`);
    }
  };

  const share = async () => {
    if (!navigator.share) return copy("link");
    try {
      await navigator.share({ title: "Partida de Kill Team", text: `Únete con el código ${code}`, url });
    } catch (err: unknown) {
      if (!(err instanceof DOMException && err.name === "AbortError")) await copy("link");
    }
  };

  return (
    <>
      <div className="hud-cut flex items-center gap-1.5 bg-[var(--surface)] py-2 pl-4 pr-2">
        <p className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold leading-tight text-[var(--dim)]">
            {copied === "code" ? "Código copiado" : copied === "link" ? "Enlace copiado" : "Código de la sala"}
          </span>
          <span className="font-sheet block whitespace-nowrap text-[clamp(22px,7.4vw,32px)] font-bold leading-none tracking-wide">
            {code}
          </span>
        </p>
        <IconButton label="Copiar el código" onClick={() => void copy("code")}>
          {copied === "code" ? (
            <Check aria-hidden="true" className="animate-check-pop h-5 w-5 text-[var(--life)]" strokeWidth={3} />
          ) : (
            <Copy aria-hidden="true" className="h-5 w-5" />
          )}
        </IconButton>
        <IconButton label="Compartir el enlace" onClick={() => void share()}>
          <Share2 aria-hidden="true" className="h-5 w-5" />
        </IconButton>
        <IconButton label="Mostrar el QR" onClick={() => setQrOpen(true)}>
          <QrCode aria-hidden="true" className="h-5 w-5" />
        </IconButton>
      </div>
      <BottomSheet open={qrOpen} onClose={() => setQrOpen(false)} title={`Entrar en ${code}`}>
        <div className="flex flex-col items-center gap-3 pb-3">
          <div className="fx-pop flex aspect-square w-full max-w-[300px] items-center justify-center bg-[var(--surface-2)]">
            {qr ? (
              <img src={qr} alt={`Código QR de la sala ${code}`} width={300} height={300} className="h-full w-full" />
            ) : (
              <span role="status" className="text-[var(--dim)]">Dibujando el QR</span>
            )}
          </div>
          <p className="max-w-xs text-center text-base leading-snug text-[var(--dim)]">
            Escanéalo con la cámara del otro teléfono para unirse o mirar la partida.
          </p>
          <HudButton onClick={() => void copy("link")} icon={<Copy aria-hidden="true" className="h-5 w-5" />}>
            {copied === "link" ? "Enlace copiado" : "Copiar el enlace"}
          </HudButton>
        </div>
      </BottomSheet>
    </>
  );
}
