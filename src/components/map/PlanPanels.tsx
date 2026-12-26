import { useId, type CSSProperties } from "react";
import {
  PIECES,
  countPieces,
  type BalanceMetric,
  type GeneratedMap,
  type MapBalance,
  type MapPiece,
  type PieceKind,
} from "../../lib/mapGenerator";
import { inches, pieceSize, terrainLabel, type Seat } from "./planText";

export function SeatLegend({ seats }: { seats: Seat[] }) {
  return (
    <ul className="map-seats" aria-label="Jugadores en el plano">
      {seats.map((seat) => (
        <li key={seat.index} style={{ "--pc": seat.color } as CSSProperties}>
          <span aria-hidden="true" className="map-seat-dot" />
          <span className="font-sheet font-bold text-[var(--dim)]">{seat.tag}</span>
          <span>{seat.name}</span>
        </li>
      ))}
    </ul>
  );
}

export function TitleBlock({ map }: { map: GeneratedMap }) {
  const cells = [
    { term: "Mapa", value: map.code },
    { term: "Mesa", value: map.players === 2 ? `${inches(22)} × ${inches(30)}` : `${inches(30)} × ${inches(44)}` },
    { term: "Escala", value: `1 cuadro = ${inches(1)}` },
    { term: map.scenario === "volkus" ? "Volkus" : "Terreno", value: `${map.pieces.length} piezas` },
  ];
  return (
    <div className="map-title-block">
      <dl>
        {cells.map(({ term, value }) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd className="font-sheet">{value}</dd>
          </div>
        ))}
      </dl>
      <ul aria-label="Simbología">
        <li>
          <Swatch kind="wall" /> Pesado: tapa la línea de tiro
        </li>
        {map.scenario === "volkus" ? (
          <>
            <li>
              <WallSwatch isLow /> Muro bajo o roto: se ve por encima
            </li>
            <li>
              <WallSwatch /> Ventana con barrotes: ves a través si estás a {inches(1)}
            </li>
          </>
        ) : null}
        <li>
          <Swatch kind="barricade" /> Ligero: da cobertura
        </li>
        <li>
          <Swatch kind="ruin" /> Piso o techo elevado (Vantage)
        </li>
        <li>
          <svg aria-hidden="true" viewBox="0 0 28 20" className="map-swatch">
            <circle cx="14" cy="10" r="9" className="plan-control" />
            <circle cx="14" cy="10" r="4.5" className="plan-token" />
          </svg>
          Objetivo y su área de control, {inches(1)} alrededor
        </li>
      </ul>
    </div>
  );
}

function WallSwatch({ isLow = false }: { isLow?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 28 20" className="map-swatch">
      <g className="plan-piece" data-weight="heavy">
        <path className="plan-body" data-low={isLow || undefined} d="M1 7h26v6h-26z" />
        {isLow ? null : <path className="plan-bars" d="M5 10h18" />}
      </g>
    </svg>
  );
}

function Swatch({ kind }: { kind: PieceKind }) {
  const id = useId().replace(/:/g, "");
  const spec = PIECES[kind];
  const unit = 26 / Math.max(6, spec.width);
  const w = spec.width * unit;
  const h = Math.max(4, Math.min(18, spec.depth * unit));
  const x = (28 - w) / 2;
  const y = (20 - h) / 2;
  const body =
    spec.shape === "corner"
      ? `M${x} ${y}h${w}v3h${3 - w}v${h - 3}h-3z`
      : spec.shape === "room"
        ? `M${x} ${y}h${w}v${h}h${-w}zM${x + 3} ${y + 3}v${h - 6}h${w - 6}v${6 - h}z`
        : `M${x} ${y}h${w}v${h}h${-w}z`;
  return (
    <svg aria-hidden="true" viewBox="0 0 28 20" className="map-swatch">
      <defs>
        <pattern id={id} width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 0H4M0 0V4" className="plan-hatch-vantage" />
        </pattern>
      </defs>
      <g className="plan-piece" data-weight={spec.weight} data-still>
        {spec.shape !== "block" && spec.vantage ? <path fill={`url(#${id})`} d={`M${x + 3} ${y + 3}h${w - 5}v${h - 5}h${5 - w}z`} /> : null}
        <path className="plan-body" d={body} />
        {spec.shape === "block" && spec.vantage ? <path className="plan-roof" fill={`url(#${id})`} d={body} /> : null}
      </g>
    </svg>
  );
}

const PERFECT_SPREAD = 0.005;

interface MetricRow {
  metric: BalanceMetric;
  label: string;
  format: (value: number) => string;
  isVolkusOnly?: true;
}

const oneDecimal = (value: number) => `${value.toFixed(1)}"`;
const percent = (value: number) => `${Math.round(value * 100)} %`;

const METRICS: MetricRow[] = [
  { metric: "nearestObjective", label: "Camino a tu objetivo más cercano", format: oneDecimal },
  { metric: "centerObjective", label: "Camino al objetivo del centro", format: oneDecimal },
  { metric: "rivalGap", label: "Camino a la zona rival más cercana", format: oneDecimal },
  { metric: "vantageWalk", label: "Camino a la plataforma elevada más cercana", format: oneDecimal },
  { metric: "coverPieces", label: `Piezas de terreno a ${inches(6)} de tu zona`, format: String },
  { metric: "coverInches", label: "Contorno para cubrirte en esas piezas", format: oneDecimal },
  { metric: "exposure", label: "Líneas de tiro rivales que entran a tu zona", format: percent },
  { metric: "objectiveView", label: "Líneas de tiro de tu zona a los objetivos", format: percent },
  { metric: "watchedZone", label: "Líneas desde los pisos elevados a tu zona", format: percent, isVolkusOnly: true },
  { metric: "strongholdWalk", label: "Camino al interior de los Stronghold, por la puerta", format: oneDecimal, isVolkusOnly: true },
  { metric: "territory", label: "Terreno al que llegas antes que nadie", format: (v) => `${Math.round(v)} in²` },
];

const LONGEST_COLUMN_WORD = 10;

/** Con tres o cuatro columnas los nombres dejan sin sitio a las medidas; la clave ya está en la leyenda. */
const usesTags = (seats: Seat[]): boolean =>
  seats.length > 2 || seats.some(({ name }) => name.split(/\s+/).some((word) => word.length > LONGEST_COLUMN_WORD));

interface BalancePanelProps {
  balance: MapBalance;
  /** De 0 a 1, según `GeneratedMap`. */
  openLineShare: number;
  seats: Seat[];
  isVolkus: boolean;
}

export function BalancePanel({ balance, openLineShare, seats, isVolkus }: BalancePanelProps) {
  const isEven = balance.worstSpread <= PERFECT_SPREAD;
  return (
    <section aria-labelledby="map-balance" className="map-block">
      <h3 id="map-balance">Equilibrio</h3>
      <p className={isEven ? "text-[var(--life)]" : "text-[var(--amber)]"}>
        {isEven
          ? `Los ${seats.length} jugadores tienen las mismas medidas.`
          : `La mayor diferencia entre jugadores es de ${percent(balance.worstSpread)}.`}
      </p>
      <p>
        {openLineShare === 0
          ? "Al empezar, nadie tiene línea de tiro de una zona a otra."
          : `Al empezar quedan abiertas ${openLineShare < 0.01 ? "menos de 1 %" : percent(openLineShare)} de las líneas de tiro entre zonas.`}
      </p>
      {isVolkus ? (
        <p className="map-fine">
          Las piezas de Volkus no son iguales entre sí, así que el mapa no es simétrico. La altura de muros y pisos es
          de medidas de la comunidad.
        </p>
      ) : null}
      <table className="map-balance" style={{ "--columns": seats.length } as CSSProperties}>
        <thead>
          <tr>
            <th scope="col" className="sr-only">
              Medida
            </th>
            {seats.map((seat) => (
              <th key={seat.index} scope="col" style={{ "--pc": seat.color } as CSSProperties}>
                {usesTags(seats) ? <abbr title={seat.name}>{seat.tag}</abbr> : seat.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {METRICS.filter((row) => isVolkus || !row.isVolkusOnly).map(({ metric, label, format }) => (
            <tr key={metric}>
              <th scope="row">{label}</th>
              {balance.players.map((player) => (
                <td key={player.player} className="font-sheet">
                  {format(player[metric])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="map-fine">
        Cada zona se mide por separado sobre el plano terminado, caminando alrededor del terreno. El paso más angosto
        mide {inches(balance.narrowestPassage)}.
      </p>
    </section>
  );
}

function volkusBoxes({ players, variant }: GeneratedMap): string {
  if (players === 4 || variant === "rectangle") return "Dos cajas de Killzone: Volkus, una por tablero.";
  const box = "Una caja de Killzone: Volkus. Nombres y letras son los de los mapas oficiales.";
  return players === 3 ? `${box} El Light Rubble I se queda fuera.` : box;
}

interface PieceListProps {
  map: GeneratedMap;
  selectedId: string | null;
  onPick: (piece: MapPiece) => void;
}

export function PieceList({ map, selectedId, onPick }: PieceListProps) {
  return (
    <section aria-labelledby="map-pieces" className="map-block">
      <h3 id="map-pieces">Piezas que necesitas</h3>
      {map.scenario === "volkus" ? <p className="map-fine">{volkusBoxes(map)}</p> : null}
      <ul className="map-pieces">
        {countPieces(map).map(({ spec, count }) => (
          <li key={spec.kind}>
            <Swatch kind={spec.kind} />
            <div className="min-w-0 flex-1">
              <p className="font-sheet text-xl font-bold leading-tight">
                {count} {count === 1 ? spec.name : spec.plural}
              </p>
              <p>
                {pieceSize({ kind: spec.kind })}. {terrainLabel(spec.kind)}.
              </p>
              <p className="map-fine">Si no la tienes: {spec.substitute}.</p>
              <div role="group" aria-label={`Ver medidas de ${spec.plural}`} className="map-piece-ids">
                {map.pieces
                  .filter((piece) => piece.kind === spec.kind)
                  .map((piece) => (
                    <button
                      key={piece.id}
                      type="button"
                      aria-pressed={piece.id === selectedId}
                      aria-label={`Ver medidas de ${piece.id}`}
                      onClick={() => onPick(piece)}
                      className="font-sheet"
                    >
                      {piece.id}
                    </button>
                  ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
