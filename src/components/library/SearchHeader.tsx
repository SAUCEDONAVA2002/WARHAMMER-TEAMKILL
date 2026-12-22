import { useRef, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Search, X } from "lucide-react";
import { IconButton } from "../hud";

interface SearchHeaderProps {
  open: boolean;
  query: string;
  onOpen: () => void;
  onClose: () => void;
  onQuery: (value: string) => void;
  label: string;
  placeholder: string;
  children: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
}

/** Título con la búsqueda plegada en una lupa; al tocarla el campo ocupa la fila y toma el foco. */
export function SearchHeader({
  open,
  query,
  onOpen,
  onClose,
  onQuery,
  label,
  placeholder,
  children,
  leading,
  trailing,
}: SearchHeaderProps) {
  const input = useRef<HTMLInputElement>(null);
  const row = useRef<HTMLDivElement>(null);

  // El foco se mueve dentro del mismo toque: si no, el móvil no abre el teclado.
  const show = () => {
    flushSync(onOpen);
    input.current?.focus();
  };
  const hide = () => {
    flushSync(onClose);
    row.current?.querySelector<HTMLButtonElement>("[aria-expanded]")?.focus({ preventScroll: true });
  };

  return (
    <div ref={row} className="flex min-h-11 items-center gap-2">
      {leading}
      <div className="min-w-0 flex-1">
        {open ? (
          <div className="lib-search-field relative">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--accent-text)]" />
            <input
              ref={input}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              aria-label={label}
              placeholder={placeholder}
              value={query}
              onChange={(event) => onQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
                if (event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  hide();
                }
              }}
              className="w-full min-w-0 border border-[var(--accent)] bg-[var(--surface)] py-2 pl-9 pr-3 text-base text-[var(--text)] placeholder:text-[var(--dim)]"
            />
          </div>
        ) : (
          children
        )}
      </div>
      <IconButton
        label={open ? "Cerrar búsqueda" : label}
        aria-expanded={open}
        onClick={open ? hide : show}
        className={open ? "" : "text-[var(--accent-text)]"}
      >
        {open ? <X aria-hidden="true" className="h-5 w-5" /> : <Search aria-hidden="true" className="h-5 w-5" />}
      </IconButton>
      {open ? null : trailing}
    </div>
  );
}
