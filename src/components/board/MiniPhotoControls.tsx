import { useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import { MINI_PHOTO_SIZE_PX, miniPhoto, removeMiniPhoto, saveMiniPhoto } from "../../lib/miniPhotos";
import { compressAvatar } from "../entry/entryData";
import { HudButton } from "../hud";

export function MiniPhotoControls({ factionId, templateId }: { factionId: string; templateId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hasPhoto = miniPhoto(factionId, templateId) !== null;

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const photo = await compressAvatar(file, MINI_PHOTO_SIZE_PX);
      try {
        saveMiniPhoto(factionId, templateId, photo);
      } catch {
        setError("No se guardó la foto: el almacenamiento del teléfono está lleno o bloqueado. Quita otra foto e inténtalo de nuevo.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "No se pudo preparar la foto.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <label className="hud-cut-sm hud-press font-sheet flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 bg-[var(--surface-2)] px-4 text-lg font-bold uppercase focus-within:outline-3 focus-within:-outline-offset-4 focus-within:outline-[var(--text)]">
          <Camera aria-hidden="true" className="h-5 w-5 text-[var(--accent-text)]" />
          {busy ? "Preparando foto" : "Subir foto de mi miniatura"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={busy}
            onChange={(event) => {
              void pickFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
        {hasPhoto ? (
          <HudButton
            tone="danger"
            aria-label="Quitar mi foto y volver a la oficial"
            icon={<Trash2 aria-hidden="true" className="h-4 w-4" />}
            onClick={() => {
              setError(null);
              removeMiniPhoto(factionId, templateId);
            }}
          >
            Quitar
          </HudButton>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="text-sm font-semibold text-[var(--danger-text)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
