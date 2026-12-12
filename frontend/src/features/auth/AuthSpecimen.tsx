export function AuthSpecimen() {
  return (
    <aside aria-hidden="true" className="hidden lg:flex lg:h-full lg:flex-col lg:justify-between">
      <div className="relative min-h-[380px] flex-1 overflow-hidden bg-paper-deep">
        <svg
          viewBox="0 0 600 420"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <defs>
            <pattern id="auth-halftone" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="1.4" fill="var(--color-ink)" opacity="0.14" />
            </pattern>
          </defs>

          <rect width="600" height="420" fill="url(#auth-halftone)" />

          {/* Misregistered ochre layer */}
          <g transform="translate(6, 4)" style={{ mixBlendMode: 'multiply' }}>
            <circle cx="380" cy="190" r="145" fill="var(--color-ochre)" opacity="0.72" />
            <path
              d="M 80 420 L 80 210 A 150 150 0 0 1 380 210 L 380 420 Z"
              fill="var(--color-ochre)"
              opacity="0.45"
            />
          </g>

          {/* Primary vermilion & forest geometric composition */}
          <g style={{ mixBlendMode: 'multiply' }}>
            <path
              d="M 74 420 L 74 206 A 150 150 0 0 1 374 206 L 374 420 Z"
              fill="var(--color-vermilion)"
              opacity="0.88"
            />
            <circle cx="420" cy="145" r="78" fill="none" stroke="var(--color-forest)" strokeWidth="14" />
            <circle cx="420" cy="145" r="42" fill="var(--color-forest)" opacity="0.85" />
            <polygon points="410,420 555,190 555,420" fill="var(--color-ink)" opacity="0.9" />
          </g>

          {/* Crisp ink geometric rules & acoustic arcs */}
          <g stroke="var(--color-ink)" fill="none">
            <line x1="0" y1="206" x2="600" y2="206" strokeWidth="1.5" opacity="0.55" />
            <line x1="224" y1="0" x2="224" y2="420" strokeWidth="1.5" opacity="0.35" />
            <circle cx="224" cy="206" r="190" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.45" />
            {/* Corner registration marks */}
            <path d="M 20 34 L 20 20 L 34 20 M 580 34 L 580 20 L 566 20 M 20 386 L 20 400 L 34 400 M 580 386 L 580 400 L 566 400" strokeWidth="1.5" opacity="0.7" />
          </g>
        </svg>
      </div>

      <div className="mt-5 space-y-1.5">
        <p className="font-sans text-base text-ink">
          Reserve seats. Cancel any time before the event starts.
        </p>
        <p className="font-mono text-xs uppercase tracking-[0.1em] text-ink-soft">
          Concerts &middot; Theatre &middot; Conferences &middot; Sports
        </p>
      </div>
    </aside>
  );
}
