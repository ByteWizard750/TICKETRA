import type { EventCategory } from '../lib/api/types';
import { plateParams } from '../lib/plate';

export interface CategoryPlateProps {
  code: string;
  category: EventCategory;
  seatsAvailable?: number;
  totalSeats?: number;
  className?: string;
}

const ACCENT_MAP: Record<EventCategory, { primary: string; secondary: string }> = {
  CONCERT: { primary: 'var(--color-vermilion)', secondary: 'var(--color-ochre)' },
  CONFERENCE: { primary: 'var(--color-forest)', secondary: 'var(--color-ochre)' },
  SPORTS: { primary: 'var(--color-ink)', secondary: 'var(--color-ochre)' },
  THEATRE: { primary: 'var(--color-danger)', secondary: 'var(--color-ochre)' },
  OTHER: { primary: 'var(--color-ink-soft)', secondary: 'var(--color-vermilion)' },
};

export function CategoryPlate({
  code,
  category,
  seatsAvailable,
  totalSeats,
  className = '',
}: CategoryPlateProps) {
  const { pitch, angle, cx, cy } = plateParams(code);
  const { primary, secondary } = ACCENT_MAP[category];
  const fill =
    totalSeats !== undefined && seatsAvailable !== undefined
      ? totalSeats <= 0
        ? 1
        : Math.max(0, Math.min(1, 1 - seatsAvailable / totalSeats))
      : 0.45;
  const strokeWeight = 1.6 + fill * 2.2;
  const uid = code.replace(/[^a-zA-Z0-9_-]/g, '');

  return (
    <div
      aria-hidden="true"
      className={`relative aspect-[16/10] w-full overflow-hidden border border-ink bg-paper-deep ${className}`.trim()}
    >
      <svg
        viewBox="0 0 320 200"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <defs>
          <pattern
            id={`grain-${uid}`}
            width={pitch}
            height={pitch}
            patternUnits="userSpaceOnUse"
            patternTransform={`rotate(${angle})`}
          >
            <circle cx={pitch / 2} cy={pitch / 2} r={1 + fill * 0.9} fill="var(--color-ink)" opacity="0.14" />
          </pattern>
        </defs>

        <rect width="320" height="200" fill={`url(#grain-${uid})`} />

        {category === 'CONCERT' && (
          <g style={{ mixBlendMode: 'multiply' }}>
            {/* Misregistered ochre acoustic rings */}
            <g transform="translate(4, 3)" stroke={secondary} fill="none" strokeWidth={strokeWeight * 1.15}>
              <circle cx={cx * 3.2} cy={cy * 2} r="28" />
              <circle cx={cx * 3.2} cy={cy * 2} r="54" />
              <circle cx={cx * 3.2} cy={cy * 2} r="80" />
              <circle cx={cx * 3.2} cy={cy * 2} r="108" />
              <polygon points="0,200 130,0 190,0 45,200" fill={secondary} opacity="0.35" stroke="none" />
            </g>
            {/* Primary vermilion rings + Bauhaus acoustic wedge */}
            <g stroke={primary} fill="none" strokeWidth={strokeWeight}>
              <circle cx={cx * 3.2} cy={cy * 2} r="14" fill={primary} />
              <circle cx={cx * 3.2} cy={cy * 2} r="28" />
              <circle cx={cx * 3.2} cy={cy * 2} r="54" />
              <circle cx={cx * 3.2} cy={cy * 2} r="80" />
              <circle cx={cx * 3.2} cy={cy * 2} r="108" />
              <line x1="0" y1={cy * 2} x2="320" y2={cy * 2} stroke="var(--color-ink)" strokeWidth="1" opacity="0.4" />
            </g>
          </g>
        )}

        {category === 'THEATRE' && (
          <g style={{ mixBlendMode: 'multiply' }}>
            {/* Spotlight wedge in ochre */}
            <polygon
              points={`${cx * 3.2},0 ${cx * 3.2 - 90},200 ${cx * 3.2 + 90},200`}
              fill={secondary}
              opacity={0.45 + fill * 0.25}
            />
            {/* Stage proscenium arch & curtain stripes */}
            <path
              d="M 24 200 L 24 64 A 136 136 0 0 1 296 64 L 296 200"
              fill="none"
              stroke={primary}
              strokeWidth={strokeWeight * 2.4}
            />
            <rect x="0" y="0" width="46" height="200" fill={primary} opacity="0.82" />
            <rect x="274" y="0" width="46" height="200" fill={primary} opacity="0.82" />
            <circle cx={cx * 3.2 + 4} cy="134" r="34" fill={primary} opacity="0.88" />
          </g>
        )}

        {category === 'CONFERENCE' && (
          <g style={{ mixBlendMode: 'multiply' }}>
            {/* Stepped amphitheatre bars */}
            <g transform="translate(3, 2)" fill={secondary} opacity="0.7">
              <rect x="24" y="34" width="120" height="16" />
              <rect x="24" y="64" width="180" height="22" />
              <rect x="24" y="102" width="240" height="28" />
              <rect x="24" y="146" width="272" height="18" />
            </g>
            <g fill={primary}>
              <rect x="24" y="34" width="120" height="16" />
              <rect x="24" y="64" width="180" height="22" />
              <rect x="24" y="102" width="240" height="28" />
              <rect x="24" y="146" width="272" height="18" />
            </g>
            <circle cx="268" cy="54" r="24" fill={secondary} opacity="0.85" />
          </g>
        )}

        {category === 'SPORTS' && (
          <g style={{ mixBlendMode: 'multiply' }}>
            <g transform={`rotate(${angle - 35} 160 100)`}>
              <line x1="-40" y1="70" x2="360" y2="70" stroke={secondary} strokeWidth="14" opacity="0.65" />
              <line x1="-40" y1="100" x2="360" y2="100" stroke={primary} strokeWidth="6" />
              <line x1="-40" y1="130" x2="360" y2="130" stroke={secondary} strokeWidth="14" opacity="0.65" />
            </g>
            <circle cx="163" cy="102" r="46" fill="none" stroke={secondary} strokeWidth={strokeWeight * 2} />
            <circle cx="160" cy="100" r="46" fill="none" stroke={primary} strokeWidth={strokeWeight * 1.6} />
            <circle cx="160" cy="100" r="8" fill={primary} />
          </g>
        )}

        {category === 'OTHER' && (
          <g style={{ mixBlendMode: 'multiply' }}>
            <polygon points="160,22 260,176 60,176" fill={secondary} opacity="0.75" transform="translate(4,3)" />
            <circle cx={cx * 2.8} cy={cy * 1.8} r="52" fill={primary} opacity="0.82" />
            <rect x="176" y="42" width="88" height="88" fill="none" stroke="var(--color-ink)" strokeWidth={strokeWeight * 1.5} />
          </g>
        )}

        {/* Print crop marks */}
        <path d="M 10 18 L 10 10 L 18 10 M 310 18 L 310 10 L 302 10 M 10 182 L 10 190 L 18 190" fill="none" stroke="var(--color-ink)" strokeWidth="1" opacity="0.5" />
      </svg>

      <div className="absolute bottom-2 right-2 border border-ink bg-paper px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-ink">
        {code}
      </div>
    </div>
  );
}
