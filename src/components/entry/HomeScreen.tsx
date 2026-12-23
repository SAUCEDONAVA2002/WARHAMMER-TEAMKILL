import { useState } from "react";
import { BookOpen, Dices, History, Plus, QrCode, UserRound, type LucideIcon } from "lucide-react";
import { AccountSheet } from "./AccountSheet";
import type { FactionData } from "../../types/game";
import { HudButton } from "../hud";
import { leadPortrait } from "./entryData";
import { FactionEmblem, Portrait } from "./pieces";

interface HomeScreenProps {
  factions: FactionData[];
  lastFactionId: string;
  rulesVersionLabel?: string;
  onCreate: () => void;
  onJoin: () => void;
  onOpenLibrary?: () => void;
  onOpenHistory?: () => void;
  onPreviewDice?: () => void;
}

function pickRival(factions: FactionData[], ownId: string): FactionData | undefined {
  const rivals = factions.filter((f) => f.id !== ownId);
  return rivals[Math.floor(Math.random() * rivals.length)];
}

export function HomeScreen({
  factions,
  lastFactionId,
  rulesVersionLabel,
  onCreate,
  onJoin,
  onOpenLibrary,
  onOpenHistory,
  onPreviewDice,
}: HomeScreenProps) {
  const own = factions.find((f) => f.id === lastFactionId) ?? factions[0];
  const [rival] = useState(() => pickRival(factions, own?.id ?? ""));
  const [accountOpen, setAccountOpen] = useState(false);

  const shortcuts: Array<{ label: string; icon: LucideIcon; run?: () => void }> = [
    { label: "Biblioteca", icon: BookOpen, run: onOpenLibrary },
    { label: "Historial", icon: History, run: onOpenHistory },
    { label: "Probar dados", icon: Dices, run: onPreviewDice },
    { label: "Perfil", icon: UserRound, run: () => setAccountOpen(true) },
  ];

  return (
    <main className="en-screen h-[100dvh] landscape:max-lg:flex-row!">
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <div aria-hidden="true" className="absolute inset-0">
          <div
            className="en-cover-half en-cover-a en-lit"
            style={{ ["--team" as string]: "var(--accent)" }}
          >
            <Portrait
              eager
              blend
              src={leadPortrait(own)}
              faction={own}
              className="absolute! bottom-[39%] left-[1%] right-[46%] top-[max(4%,env(safe-area-inset-top))]"
            />
          </div>
          <div className="en-cover-half en-cover-b bg-[var(--surface)]">
            <Portrait
              eager
              blend
              src={leadPortrait(rival)}
              faction={rival}
              className="absolute! bottom-[23%] left-[60%] right-[1%] top-[24%]"
            />
          </div>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <line x1="74" y1="0" x2="40" y2="100" stroke="var(--amber)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[var(--bg)] via-[rgb(10_7_5/0.72)] to-transparent" />
        </div>

        <div className="absolute inset-x-0 bottom-0 px-5 pb-4">
          <div className="mx-auto max-w-3xl">
            <h1
              className="en-slam origin-left text-[clamp(3.25rem,19vw,7rem)] font-black uppercase leading-[0.82] tracking-tight [@media(max-height:500px)]:text-[4rem]"
              style={{ ["--at" as string]: "260ms" }}
            >
              Team Kill
            </h1>
            <p className="fx-rise mt-3 max-w-[34ch] text-[15px] leading-snug text-[var(--text)]" style={{ ["--i" as string]: 8 }}>
              Fichas, daño y marcador de Kill Team en vivo entre los teléfonos de la mesa.
            </p>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex flex-col justify-center gap-2.5 bg-[var(--bg)] px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 landscape:max-lg:w-[340px] landscape:max-lg:shrink-0">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2.5 sm:flex-row sm:landscape:max-lg:flex-col">
          <HudButton tone="primary" size="lg" className="en-cta w-full" onClick={onCreate} icon={<Plus aria-hidden="true" className="h-6 w-6" strokeWidth={3} />}>
            Crear sala
          </HudButton>
          <HudButton size="lg" className="w-full" onClick={onJoin} icon={<QrCode aria-hidden="true" className="h-5 w-5" />}>
            Unirme con código
          </HudButton>
        </div>
        <nav aria-label="Consulta" className="mx-auto grid w-full max-w-3xl grid-cols-4 gap-1">
          {shortcuts.map(({ label, icon: Icon, run }) =>
            run ? (
              <button
                key={label}
                type="button"
                onClick={run}
                className="hud-press flex min-h-[52px] flex-col items-center justify-center gap-1 text-sm font-semibold text-[var(--dim)] hover:text-[var(--text)]"
              >
                <Icon aria-hidden="true" className="h-5 w-5 text-[var(--accent-text)]" />
                {label}
              </button>
            ) : null,
          )}
        </nav>
        {rulesVersionLabel ? (
          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-[var(--dim)] [@media(max-height:600px)]:hidden">
            <FactionEmblem faction={own} className="h-4 w-4" />
            Reglas {rulesVersionLabel}
          </p>
        ) : null}
      </div>
          <AccountSheet open={accountOpen} onClose={() => setAccountOpen(false)} factions={factions} />
    </main>
  );
}
