import type { EventCategory } from '../lib/api/types';
import { plateParams } from '../lib/plate';

const CATEGORY_COLORS: Record<EventCategory, string> = {
  CONCERT: 'var(--color-vermilion)',
  CONFERENCE: 'var(--color-ink)',
  SPORTS: 'var(--color-forest)',
  THEATRE: 'var(--color-ochre)',
  OTHER: 'var(--color-muted)',
};

export interface CategoryPlateProps {
  code: string;
  category: EventCategory;
  className?: string;
}

export function CategoryPlate({ code, category, className = '' }: CategoryPlateProps) {
  const { pitch, angle, cx, cy } = plateParams(code);
  const accent = CATEGORY_COLORS[category];

  return (
    <div
      aria-hidden="true"
      className={`relative aspect-[16/10] w-full overflow-hidden border border-ink bg-paper-deep ${className}`.trim()}
      style={{
        backgroundImage: [
          `radial-gradient(circle at ${cx}% ${cy}%, ${accent} 1.6px, transparent 1.7px)`,
          `repeating-linear-gradient(${angle}deg, transparent 0, transparent ${pitch}px, color-mix(in srgb, ${accent} 10%, transparent) ${pitch}px, color-mix(in srgb, ${accent} 10%, transparent) ${pitch + 1}px)`,
        ].join(', '),
        backgroundSize: `${pitch}px ${pitch}px, auto`,
      }}
    >
      <div className="absolute bottom-2 right-2 border border-ink bg-paper px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink">
        {code}
      </div>
    </div>
  );
}
