import { useId } from 'react';
import type { EventCategory } from '../lib/api/types';
import { plateParams } from '../lib/plate';

export interface CategoryPlateProps {
  code: string;
  category: EventCategory;
  seatsAvailable?: number;
  totalSeats?: number;
  dateTime?: string;
  compact?: boolean;
  className?: string;
}

const CATEGORY_HEADINGS: Record<EventCategory, string> = {
  CONCERT: 'CONCERT PLAYBILL',
  THEATRE: 'THEATRE PROGRAMME',
  CONFERENCE: 'SYMPOSIUM EDITION',
  SPORTS: 'STADIUM FIXTURE',
  OTHER: 'CULTURAL EDITION',
};

function formatPlateDate(iso?: string): { day: string; month: string } | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const day = new Intl.DateTimeFormat('en-IN', { day: '2-digit' }).format(d);
  const month = new Intl.DateTimeFormat('en-IN', { month: 'short' })
    .format(d)
    .toUpperCase();
  return { day, month };
}

export function CategoryPlate({
  code,
  category,
  seatsAvailable,
  totalSeats,
  dateTime,
  compact = false,
  className = '',
}: CategoryPlateProps) {
  const { pitch, angle, cx, cy } = plateParams(code);
  const fill =
    totalSeats !== undefined && seatsAvailable !== undefined
      ? totalSeats <= 0
        ? 1
        : Math.max(0, Math.min(1, 1 - seatsAvailable / totalSeats))
      : 0.35;

  const reactId = useId();
  const uid = `${code.replace(/[^a-zA-Z0-9_-]/g, '')}-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const dateParts = formatPlateDate(dateTime);
  const shiftX = ((cx - 50) / 50) * 10;
  const shiftY = ((cy - 50) / 50) * 6;

  return (
    <div
      aria-hidden="true"
      className={`relative aspect-[16/10] w-full overflow-hidden border border-ink bg-paper text-ink ${className}`.trim()}
    >
      {/* Top letterpress edition strip */}
      {!compact ? (
        <div className="relative z-10 flex items-center justify-between border-b border-ink bg-paper-deep/85 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-ink">
          <span>{CATEGORY_HEADINGS[category]}</span>
          <span>{code}</span>
        </div>
      ) : null}

      {/* Category-specific pen-and-ink + woodblock SVG illustration */}
      <svg
        viewBox={compact ? '12 8 226 174' : '0 0 360 190'}
        preserveAspectRatio="xMidYMid slice"
        className={compact ? 'h-full w-full' : 'h-[calc(100%-28px)] w-full'}
      >
        <defs>
          <pattern
            id={`plate-hatch-${uid}`}
            width={Math.max(6, Math.round(pitch / 2))}
            height={Math.max(6, Math.round(pitch / 2))}
            patternUnits="userSpaceOnUse"
            patternTransform={`rotate(${angle})`}
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="12"
              stroke="var(--color-ink)"
              strokeWidth="0.55"
              opacity={0.12 + fill * 0.12}
            />
          </pattern>
        </defs>

        <rect width="360" height="190" fill={`url(#plate-hatch-${uid})`} />

        {/* Subtle inner letterpress rule */}
        <rect
          x="8"
          y="8"
          width="344"
          height="174"
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="0.7"
          opacity="0.55"
        />

        {category === 'CONCERT' && (
          <g>
            {/* Woodblock ochre acoustic burst */}
            <circle
              cx={126 + shiftX}
              cy={96 + shiftY}
              r="68"
              fill="var(--color-ochre)"
              opacity="0.22"
            />
            {/* Radiating acoustic shell lines */}
            <g stroke="var(--color-ink)" fill="none" strokeWidth="0.8" opacity="0.5">
              <path d={`M 36 168 A 104 104 0 0 1 216 168`} />
              <path d={`M 56 168 A 84 84 0 0 1 196 168`} />
              <path d={`M 76 168 A 64 64 0 0 1 176 168`} />
            </g>
            {/* Pen-and-ink Acoustic String Instrument (Cello / Sitar silhouette) */}
            <g transform={`translate(${108 + shiftX * 0.5}, ${18})`} stroke="var(--color-ink)">
              {/* Tuning scroll & neck */}
              <rect x="14" y="8" width="8" height="44" fill="var(--color-paper-deep)" strokeWidth="1.2" />
              <circle cx="18" cy="7" r="5" fill="var(--color-ink)" />
              <line x1="9" y1="14" x2="27" y2="14" strokeWidth="1.1" />
              <line x1="9" y1="22" x2="27" y2="22" strokeWidth="1.1" />
              {/* Resonant body */}
              <path
                d="M 18 52 C -4 52 -10 78 4 92 C -14 108 -12 146 18 146 C 48 146 50 108 32 92 C 46 78 40 52 18 52 Z"
                fill="var(--color-vermilion)"
                fillOpacity="0.86"
                strokeWidth="1.4"
              />
              {/* F-holes & strings */}
              <path d="M 8 88 Q 5 104 10 118" fill="none" strokeWidth="1.1" />
              <path d="M 28 88 Q 31 104 26 118" fill="none" strokeWidth="1.1" />
              <line x1="16" y1="12" x2="16" y2="138" stroke="var(--color-paper)" strokeWidth="0.7" />
              <line x1="20" y1="12" x2="20" y2="138" stroke="var(--color-paper)" strokeWidth="0.7" />
              <rect x="11" y="106" width="14" height="3" fill="var(--color-ink)" />
            </g>
            {/* Letterpress woodblock rules on right */}
            <g fill="var(--color-ink)">
              <rect x="218" y="24" width="118" height="4" />
              <rect x="218" y="34" width="118" height="1.5" />
              <rect x="218" y="152" width="118" height="1.5" />
              <rect x="218" y="158" width="118" height="4" />
            </g>
          </g>
        )}

        {category === 'THEATRE' && (
          <g>
            {/* Spotlight beam in ochre */}
            <polygon
              points={`${130 + shiftX},14 ${68 + shiftX},174 ${194 + shiftX},174`}
              fill="var(--color-ochre)"
              opacity="0.28"
            />
            {/* Proscenium arch & tiered balcony */}
            <path
              d="M 32 174 L 32 76 A 98 98 0 0 1 228 76 L 228 174"
              fill="none"
              stroke="var(--color-ink)"
              strokeWidth="1.6"
            />
            <path
              d="M 42 174 L 42 78 A 88 88 0 0 1 218 78 L 218 174"
              fill="var(--color-paper)"
              stroke="var(--color-ink)"
              strokeWidth="1"
            />
            {/* Draped crimson curtains */}
            <path
              d="M 42 78 A 88 88 0 0 1 116 14 Q 88 94 74 174 L 42 174 Z"
              fill="var(--color-danger)"
              opacity="0.88"
              stroke="var(--color-ink)"
              strokeWidth="1.1"
            />
            <path
              d="M 218 78 A 88 88 0 0 0 144 14 Q 172 94 186 174 L 218 174 Z"
              fill="var(--color-danger)"
              opacity="0.88"
              stroke="var(--color-ink)"
              strokeWidth="1.1"
            />
            {/* Stage apron & footlight shells */}
            <rect x="28" y="160" width="204" height="14" fill="var(--color-paper-deep)" stroke="var(--color-ink)" strokeWidth="1.1" />
            {[74, 104, 156, 186].map((fx) => (
              <circle key={fx} cx={fx} cy="160" r="3" fill="var(--color-ochre)" stroke="var(--color-ink)" strokeWidth="0.8" />
            ))}
            {/* Ornate right woodblock rule column */}
            <rect x="242" y="20" width="96" height="3" fill="var(--color-danger)" />
            <rect x="242" y="162" width="96" height="3" fill="var(--color-ink)" />
          </g>
        )}

        {category === 'CONFERENCE' && (
          <g>
            {/* Classical Architectural Hall Colonnade */}
            <polygon points="24,52 132,18 240,52" fill="var(--color-paper-deep)" stroke="var(--color-ink)" strokeWidth="1.3" />
            <rect x="28" y="52" width="208" height="10" fill="var(--color-forest)" stroke="var(--color-ink)" strokeWidth="1.1" />
            {[44, 82, 120, 158, 196].map((cxPos) => (
              <g key={cxPos} stroke="var(--color-ink)">
                <rect x={cxPos} y="62" width="16" height="92" fill="var(--color-paper)" strokeWidth="1.1" />
                <line x1={cxPos + 5} y1="66" x2={cxPos + 5} y2="150" strokeWidth="0.6" opacity="0.6" />
                <line x1={cxPos + 11} y1="66" x2={cxPos + 11} y2="150" strokeWidth="0.6" opacity="0.6" />
              </g>
            ))}
            {/* Stepped plinth */}
            <rect x="22" y="154" width="220" height="8" fill="var(--color-forest)" stroke="var(--color-ink)" strokeWidth="1.1" />
            <rect x="16" y="162" width="232" height="10" fill="var(--color-paper-deep)" stroke="var(--color-ink)" strokeWidth="1.1" />
            {/* Precision ochre architectural compass circle */}
            <circle cx={292} cy={62 + shiftY * 0.4} r="32" fill="var(--color-ochre)" opacity="0.25" stroke="var(--color-ink)" strokeWidth="0.8" strokeDasharray="3 3" />
          </g>
        )}

        {category === 'SPORTS' && (
          <g>
            {/* Vintage Stadium Bowl & Floodlight Towers */}
            <path
              d="M 24 156 Q 130 98 236 156"
              fill="var(--color-forest)"
              opacity="0.22"
              stroke="var(--color-ink)"
              strokeWidth="1.4"
            />
            <path
              d="M 38 140 Q 130 90 222 140"
              fill="none"
              stroke="var(--color-ink)"
              strokeWidth="1.1"
            />
            <path
              d="M 54 124 Q 130 82 206 124"
              fill="none"
              stroke="var(--color-ink)"
              strokeWidth="0.8"
              strokeDasharray="4 3"
            />
            {/* Twin floodlight masts */}
            {[52, 208].map((tx) => (
              <g key={tx} stroke="var(--color-ink)">
                <line x1={tx} y1="34" x2={tx} y2="146" strokeWidth="1.4" />
                <rect x={tx - 12} y="24" width="24" height="12" fill="var(--color-ochre)" strokeWidth="1.1" />
                <line x1={tx - 6} y1="24" x2={tx - 6} y2="36" strokeWidth="0.7" />
                <line x1={tx + 6} y1="24" x2={tx + 6} y2="36" strokeWidth="0.7" />
              </g>
            ))}
            {/* Scoreboard frame on right */}
            <rect x="242" y="24" width="96" height="44" fill="var(--color-ink)" />
            <text
              x="290"
              y="52"
              textAnchor="middle"
              fill="var(--color-ochre)"
              fontSize="16"
              fontFamily="DM Mono, monospace"
              letterSpacing="2"
            >
              MATCH
            </text>
            <rect x="24" y="156" width="312" height="16" fill="var(--color-ink)" />
          </g>
        )}

        {category === 'OTHER' && (
          <g>
            {/* Experimental Cultural Broadside: Rising sun + horizon engraving */}
            <circle cx={126 + shiftX} cy="112" r="54" fill="var(--color-vermilion)" opacity="0.84" stroke="var(--color-ink)" strokeWidth="1.2" />
            <rect x="24" y="112" width="204" height="60" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="1.2" />
            {[124, 134, 144, 154, 164].map((ry, idx) => (
              <line
                key={ry}
                x1="32"
                y1={ry}
                x2={220 - idx * 14}
                y2={ry}
                stroke="var(--color-ink)"
                strokeWidth={1.6 - idx * 0.2}
              />
            ))}
            <line x1="126" y1="20" x2="126" y2="172" stroke="var(--color-ink)" strokeWidth="0.9" strokeDasharray="3 4" />
          </g>
        )}

        {/* Oversized Letterpress Date Block (when dateTime is passed) */}
        {compact ? null : dateParts ? (
          <g transform="translate(290, 118)">
            <text
              x="0"
              y="0"
              textAnchor="middle"
              fill="var(--color-ink)"
              fontSize="44"
              fontFamily="Fraunces Variable, Georgia, serif"
              fontWeight="600"
            >
              {dateParts.day}
            </text>
            <text
              x="0"
              y="22"
              textAnchor="middle"
              fill="var(--color-ink-soft)"
              fontSize="12"
              fontFamily="DM Mono, monospace"
              letterSpacing="2"
            >
              {dateParts.month}
            </text>
          </g>
        ) : (
          <g transform="translate(290, 120)">
            <text
              x="0"
              y="0"
              textAnchor="middle"
              fill="var(--color-ink)"
              fontSize="13"
              fontFamily="DM Mono, monospace"
              letterSpacing="2"
            >
              {category}
            </text>
          </g>
        )}

        {/* Corner print crop marks */}
        <g stroke="var(--color-ink)" strokeWidth="1" fill="none" opacity="0.7">
          <path d="M 14 22 L 14 14 L 22 14" />
          <path d="M 346 22 L 346 14 L 338 14" />
          <path d="M 14 168 L 14 176 L 22 176" />
          <path d="M 346 168 L 346 176 L 338 176" />
        </g>
      </svg>
    </div>
  );
}
