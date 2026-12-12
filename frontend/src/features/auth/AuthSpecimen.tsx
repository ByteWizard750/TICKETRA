export function AuthSpecimen() {
  return (
    <aside
      aria-hidden="true"
      className="hidden border border-ink bg-paper-deep/55 p-6 lg:block"
    >
      <div className="flex items-center justify-between border-b border-ink pb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-soft">
        <span>Issue No. 50 &middot; Season 2026</span>
        <span>Cultural Box Office</span>
      </div>

      {/* Retro CSS halftone & press-plate composition */}
      <div
        className="relative mt-5 aspect-[16/9] w-full overflow-hidden border border-ink bg-paper"
        style={{
          backgroundImage: [
            'radial-gradient(circle at 38% 42%, var(--color-vermilion) 2px, transparent 2.2px)',
            'radial-gradient(circle at 72% 64%, var(--color-ochre) 1.5px, transparent 1.7px)',
            'repeating-linear-gradient(35deg, transparent 0, transparent 12px, color-mix(in srgb, var(--color-ink) 6%, transparent) 12px, color-mix(in srgb, var(--color-ink) 6%, transparent) 13px)',
          ].join(', '),
          backgroundSize: '12px 12px, 18px 18px, auto',
        }}
      >
        <div className="absolute left-3 top-3 border border-ink bg-paper px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-ink">
          Prg. Press Plate 01
        </div>
        <div className="absolute bottom-3 right-3 border border-ink bg-ink px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-paper">
          Reserved Seating
        </div>
      </div>

      {/* Perforated vintage ticket specimen */}
      <div className="mt-5 grid grid-cols-[1fr_48px] border border-ink bg-paper">
        <div className="border-r border-dashed border-ink p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              Specimen &middot; Admit One
            </span>
            <span className="border border-vermilion-deep px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-vermilion-deep">
              Box Office
            </span>
          </div>
          <p className="mt-2 font-display text-2xl italic leading-tight text-ink">
            The Programme Ledger
          </p>
          <p className="mt-1 font-mono text-xs text-ink-soft">
            Concerts &middot; Theatre &middot; Conferences &middot; Sports
          </p>
        </div>
        <div
          className="flex items-center justify-center bg-paper-deep font-mono text-[10px] uppercase tracking-[0.18em] text-ink-soft"
          style={{ writingMode: 'vertical-rl' }}
        >
          PRG-2026
        </div>
      </div>

      <p className="mt-4 border-t border-ink/25 pt-3 font-mono text-[11px] leading-relaxed text-ink-soft">
        Instant seat allocation &middot; Historical price snapshots &middot; Idempotent reservations
      </p>
    </aside>
  );
}
