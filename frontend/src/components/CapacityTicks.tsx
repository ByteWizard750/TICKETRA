export interface CapacityTicksProps {
  seatsAvailable: number;
  totalSeats: number;
}

const TOTAL_TICKS = 20;

export function CapacityTicks({ seatsAvailable, totalSeats }: CapacityTicksProps) {
  const ratio = totalSeats > 0 ? Math.max(0, Math.min(1, seatsAvailable / totalSeats)) : 0;
  const filledTicks = seatsAvailable > 0 ? Math.max(1, Math.round(ratio * TOTAL_TICKS)) : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {Array.from({ length: TOTAL_TICKS }, (_, idx) => (
          <span
            key={idx}
            className={`inline-block h-4 w-[2px] ${
              idx < filledTicks ? 'bg-ink' : 'bg-tick-faint'
            }`}
          />
        ))}
      </div>
      <p className="font-mono text-xs text-ink-soft font-tabular">
        {seatsAvailable} of {totalSeats} remain
      </p>
    </div>
  );
}
