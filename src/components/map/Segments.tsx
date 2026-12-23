interface SegmentsProps<T extends string | number> {
  legend: string;
  options: Array<{ value: T; label: string }>;
  /** Null mientras no se elige nada. */
  value: T | null;
  onChange: (value: T) => void;
  hideLegend?: boolean;
}

export function Segments<T extends string | number>({ legend, options, value, onChange, hideLegend }: SegmentsProps<T>) {
  return (
    <div role="group" aria-label={legend} className="map-segments">
      {hideLegend ? null : (
        <span aria-hidden="true" className="map-segments-legend">
          {legend}
        </span>
      )}
      <div>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => {
              if (option.value !== value) onChange(option.value);
            }}
            className="font-sheet"
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
