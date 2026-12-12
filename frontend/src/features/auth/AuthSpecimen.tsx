export function AuthSpecimen() {
  return (
    <aside aria-hidden="true" className="hidden lg:flex lg:h-full lg:flex-col lg:justify-between">
      <div
        className="min-h-[340px] flex-1 bg-paper-deep"
        style={{
          backgroundImage: [
            'radial-gradient(circle at 38% 42%, var(--color-vermilion) 2.2px, transparent 2.4px)',
            'radial-gradient(circle at 72% 64%, var(--color-ochre) 1.6px, transparent 1.8px)',
            'repeating-linear-gradient(35deg, transparent 0, transparent 12px, color-mix(in srgb, var(--color-ink) 7%, transparent) 12px, color-mix(in srgb, var(--color-ink) 7%, transparent) 13px)',
          ].join(', '),
          backgroundSize: '12px 12px, 18px 18px, auto',
        }}
      />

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
