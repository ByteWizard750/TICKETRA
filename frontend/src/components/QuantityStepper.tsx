export interface QuantityStepperProps {
  value: number;
  max: number;
  disabled?: boolean;
  onChange: (next: number) => void;
}

export function QuantityStepper({
  value,
  max,
  disabled = false,
  onChange,
}: QuantityStepperProps) {
  const safeMax = Math.max(1, max);
  const clamped = Math.max(1, Math.min(safeMax, value));

  function update(next: number) {
    if (!Number.isFinite(next)) {
      onChange(1);
      return;
    }
    const whole = Math.floor(next);
    onChange(Math.max(1, Math.min(safeMax, whole)));
  }

  return (
    <div className="inline-flex items-stretch border border-ink bg-paper">
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={disabled || clamped <= 1}
        onClick={() => update(clamped - 1)}
        className="flex min-h-[44px] min-w-[44px] items-center justify-center border-r border-ink font-mono text-base text-ink hover:bg-paper-deep disabled:cursor-not-allowed disabled:text-muted"
      >
        &minus;
      </button>

      <input
        type="number"
        aria-label="Tickets"
        min={1}
        max={safeMax}
        disabled={disabled}
        value={clamped}
        onChange={(e) => {
          const parsed = Number(e.target.value);
          if (e.target.value !== '' && Number.isFinite(parsed)) {
            update(parsed);
          }
        }}
        onBlur={(e) => update(Number(e.target.value))}
        className="min-h-[44px] w-16 bg-paper text-center font-mono text-base font-medium text-ink font-tabular focus:outline-none"
      />

      <button
        type="button"
        aria-label="Increase quantity"
        disabled={disabled || clamped >= safeMax}
        onClick={() => update(clamped + 1)}
        className="flex min-h-[44px] min-w-[44px] items-center justify-center border-l border-ink font-mono text-base text-ink hover:bg-paper-deep disabled:cursor-not-allowed disabled:text-muted"
      >
        +
      </button>
    </div>
  );
}
