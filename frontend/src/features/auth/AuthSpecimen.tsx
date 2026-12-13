export function AuthSpecimen() {
  return (
    <aside aria-hidden="true" className="lg:h-full">
      {/* Mobile & tablet compact architectural engraving crest */}
      <div className="mt-2 border-t border-ink/25 pt-6 lg:hidden">
        <div className="border border-ink bg-paper-deep/55 p-2">
          <svg viewBox="0 0 360 96" className="block h-auto w-full" role="presentation">
            <defs>
              <pattern id="crest-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <line x1="0" y1="0" x2="0" y2="6" stroke="var(--color-ink)" strokeWidth="0.6" opacity="0.16" />
              </pattern>
            </defs>
            <rect x="4" y="4" width="352" height="88" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="1" />
            <rect x="9" y="9" width="342" height="78" fill="none" stroke="var(--color-ink)" strokeWidth="0.5" opacity="0.6" />

            {/* Subtle ochre lantern halo */}
            <ellipse cx="180" cy="48" rx="64" ry="30" fill="var(--color-ochre)" opacity="0.14" />

            {/* Flanking ornamental rules */}
            <g stroke="var(--color-ink)" strokeWidth="0.8" opacity="0.7">
              <line x1="22" y1="48" x2="108" y2="48" />
              <line x1="34" y1="53" x2="108" y2="53" strokeWidth="0.5" />
              <line x1="252" y1="48" x2="338" y2="48" />
              <line x1="252" y1="53" x2="326" y2="53" strokeWidth="0.5" />
            </g>

            {/* Compact pediment & proscenium arch */}
            <g stroke="var(--color-ink)" fill="var(--color-paper)">
              <polygon points="116,32 180,14 244,32" fill="url(#crest-hatch)" strokeWidth="1.1" />
              <rect x="122" y="32" width="116" height="8" fill="var(--color-paper-deep)" strokeWidth="0.9" />
              <circle cx="180" cy="36" r="3.5" fill="var(--color-vermilion)" strokeWidth="0.8" />
              <rect x="126" y="40" width="12" height="38" strokeWidth="0.9" />
              <rect x="222" y="40" width="12" height="38" strokeWidth="0.9" />
              <path d="M 142 78 L 142 56 A 38 22 0 0 1 218 56 L 218 78 Z" fill="var(--color-paper-deep)" strokeWidth="1" />
              <path d="M 148 78 L 148 58 A 32 18 0 0 1 212 58 L 212 78 Z" fill="var(--color-paper)" strokeWidth="0.8" />
              <line x1="112" y1="78" x2="248" y2="78" strokeWidth="1.2" />
            </g>
          </svg>
        </div>
        <div className="mt-3 space-y-1">
          <p className="font-sans text-sm text-ink">
            Reserve seats. Cancel any time before the event starts.
          </p>
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-ink-soft">
            Concerts &middot; Theatre &middot; Conferences &middot; Sports
          </p>
        </div>
      </div>

      {/* Desktop full-height architectural theatre box-office engraving */}
      <div className="hidden lg:flex lg:h-full lg:flex-col lg:justify-between">
        <div className="relative flex-1 overflow-hidden border border-ink bg-paper-deep/65 p-3">
        <svg
          viewBox="0 0 560 420"
          className="h-full w-full"
          role="presentation"
        >
          <defs>
            {/* Fine architectural engraving hatch */}
            <pattern id="eng-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="6" stroke="var(--color-ink)" strokeWidth="0.6" opacity="0.18" />
            </pattern>
            <pattern id="eng-horiz" width="8" height="4" patternUnits="userSpaceOnUse">
              <line x1="0" y1="2" x2="8" y2="2" stroke="var(--color-ink)" strokeWidth="0.6" opacity="0.22" />
            </pattern>
          </defs>

          {/* Warm paper inner field & double ornamental frame */}
          <rect x="6" y="6" width="548" height="408" fill="var(--color-paper)" stroke="var(--color-ink)" strokeWidth="1.2" />
          <rect x="14" y="14" width="532" height="392" fill="none" stroke="var(--color-ink)" strokeWidth="0.6" opacity="0.65" />

          {/* Corner engraving crop & registration marks */}
          <g stroke="var(--color-ink)" strokeWidth="1" fill="none" opacity="0.75">
            <path d="M 22 32 L 22 22 L 32 22" />
            <path d="M 538 32 L 538 22 L 528 22" />
            <path d="M 22 388 L 22 398 L 32 398" />
            <path d="M 538 388 L 538 398 L 528 398" />
          </g>

          {/* Subtle ochre lantern aura behind proscenium arch */}
          <ellipse cx="280" cy="186" rx="142" ry="120" fill="var(--color-ochre)" opacity="0.14" />

          {/* Classical Entablature & Stepped Pediment */}
          <g stroke="var(--color-ink)" fill="var(--color-paper)">
            <polygon points="58,92 280,30 502,92" fill="url(#eng-horiz)" strokeWidth="1.4" />
            <polygon points="86,86 280,42 474,86" fill="var(--color-paper)" strokeWidth="1" />
            {/* Pediment sunburst engraving lines */}
            <g strokeWidth="0.7" opacity="0.55">
              <line x1="280" y1="48" x2="280" y2="86" />
              <line x1="280" y1="48" x2="245" y2="86" />
              <line x1="280" y1="48" x2="315" y2="86" />
              <line x1="280" y1="48" x2="205" y2="86" />
              <line x1="280" y1="48" x2="355" y2="86" />
              <line x1="280" y1="48" x2="165" y2="86" />
              <line x1="280" y1="48" x2="395" y2="86" />
            </g>
            {/* Architrave frieze */}
            <rect x="66" y="92" width="428" height="22" fill="var(--color-paper-deep)" strokeWidth="1.3" />
            <line x1="66" y1="98" x2="494" y2="98" strokeWidth="0.7" />
            <line x1="66" y1="108" x2="494" y2="108" strokeWidth="0.7" />
            {/* Central vermilion keystone medallion */}
            <circle cx="280" cy="103" r="7" fill="var(--color-vermilion)" stroke="var(--color-ink)" strokeWidth="1" />
          </g>

          {/* Left & Right Fluted Architectural Pilasters */}
          {[82, 444].map((x) => (
            <g key={x} stroke="var(--color-ink)" fill="var(--color-paper)">
              {/* Capital */}
              <rect x={x - 6} y="114" width="46" height="10" strokeWidth="1.2" />
              <rect x={x - 2} y="124" width="38" height="6" fill="var(--color-paper-deep)" strokeWidth="1" />
              {/* Shaft */}
              <rect x={x} y="130" width="34" height="232" strokeWidth="1.2" />
              {/* Vertical fluting lines */}
              <line x1={x + 8} y1="134" x2={x + 8} y2="358" strokeWidth="0.7" opacity="0.65" />
              <line x1={x + 17} y1="134" x2={x + 17} y2="358" strokeWidth="0.7" opacity="0.65" />
              <line x1={x + 26} y1="134" x2={x + 26} y2="358" strokeWidth="0.7" opacity="0.65" />
              {/* Plinth base */}
              <rect x={x - 4} y="362" width="42" height="14" fill="var(--color-paper-deep)" strokeWidth="1.2" />
            </g>
          ))}

          {/* Grand Proscenium Archway & Coffered Intrados */}
          <path
            d="M 134 362 L 134 218 A 146 146 0 0 1 426 218 L 426 362 Z"
            fill="url(#eng-hatch)"
            stroke="var(--color-ink)"
            strokeWidth="1.6"
          />
          <path
            d="M 148 362 L 148 220 A 132 132 0 0 1 412 220 L 412 362 Z"
            fill="var(--color-paper)"
            stroke="var(--color-ink)"
            strokeWidth="1.2"
          />

          {/* Draped Vermilion Stage Curtains (swags + vertical folds) */}
          <g stroke="var(--color-ink)" strokeWidth="1">
            {/* Left curtain */}
            <path
              d="M 148 220 A 132 132 0 0 1 255 92 L 245 148 Q 204 212 184 362 L 148 362 Z"
              fill="var(--color-vermilion)"
              opacity="0.88"
            />
            <path d="M 164 212 Q 162 290 158 362" fill="none" strokeWidth="0.7" opacity="0.65" />
            <path d="M 180 185 Q 174 270 170 362" fill="none" strokeWidth="0.7" opacity="0.65" />

            {/* Right curtain */}
            <path
              d="M 412 220 A 132 132 0 0 0 305 92 L 315 148 Q 356 212 376 362 L 412 362 Z"
              fill="var(--color-vermilion)"
              opacity="0.88"
            />
            <path d="M 396 212 Q 398 290 402 362" fill="none" strokeWidth="0.7" opacity="0.65" />
            <path d="M 380 185 Q 386 270 390 362" fill="none" strokeWidth="0.7" opacity="0.65" />
          </g>

          {/* Hanging Box-Office Lantern */}
          <g stroke="var(--color-ink)" strokeWidth="1">
            <line x1="280" y1="114" x2="280" y2="152" strokeWidth="1.1" />
            <polygon points="270,152 290,152 295,172 265,172" fill="var(--color-ochre)" opacity="0.88" />
            <line x1="274" y1="152" x2="272" y2="172" strokeWidth="0.7" />
            <line x1="286" y1="152" x2="288" y2="172" strokeWidth="0.7" />
            <polygon points="265,172 295,172 280,180" fill="var(--color-ink)" />
          </g>

          {/* Historic Box-Office Ticket Booth & Arched Grille Window */}
          <g stroke="var(--color-ink)">
            <rect x="218" y="228" width="124" height="134" fill="var(--color-paper-deep)" strokeWidth="1.2" />
            {/* Arched brass grille window */}
            <path
              d="M 236 300 L 236 266 A 44 44 0 0 1 324 266 L 324 300 Z"
              fill="var(--color-paper)"
              strokeWidth="1.2"
            />
            {/* Grille bars */}
            <g strokeWidth="0.7" opacity="0.7">
              <line x1="252" y1="234" x2="252" y2="300" />
              <line x1="266" y1="224" x2="266" y2="300" />
              <line x1="280" y1="222" x2="280" y2="300" />
              <line x1="294" y1="224" x2="294" y2="300" />
              <line x1="308" y1="234" x2="308" y2="300" />
              {/* Ticket pass-through arch */}
              <path d="M 268 300 L 268 286 A 12 12 0 0 1 292 286 L 292 300" fill="var(--color-ink)" opacity="0.85" />
            </g>
            {/* Marble counter ledge */}
            <rect x="210" y="300" width="140" height="8" fill="var(--color-paper)" strokeWidth="1.2" />
            {/* Lower panelled woodwork */}
            <rect x="228" y="316" width="44" height="36" fill="var(--color-paper)" strokeWidth="0.9" />
            <rect x="288" y="316" width="44" height="36" fill="var(--color-paper)" strokeWidth="0.9" />
          </g>

          {/* Stage Floor Perspective Lines & Footlights */}
          <g stroke="var(--color-ink)">
            <line x1="48" y1="376" x2="512" y2="376" strokeWidth="1.4" />
            <line x1="32" y1="386" x2="528" y2="386" strokeWidth="1" />
            {/* Footlight shells */}
            {[172, 214, 346, 388].map((fx) => (
              <path
                key={fx}
                d={`M ${fx - 6} 376 A 6 6 0 0 1 ${fx + 6} 376 Z`}
                fill="var(--color-ochre)"
                strokeWidth="0.9"
              />
            ))}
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
      </div>
    </aside>
  );
}
