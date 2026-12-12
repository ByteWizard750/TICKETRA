import { Route, Routes } from 'react-router';

export function App() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <header className="border-t-4 border-ink border-b border-ink py-5">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-display italic text-[1.875rem] leading-none tracking-tight text-ink">
              The Programme
            </span>
            <span className="font-mono text-xs uppercase tracking-[0.08em] text-ink-soft">
              TICKETRA · EDITION
            </span>
          </div>
        </header>

        <main id="main" className="py-12 lg:py-16">
          <Routes>
            <Route
              path="/"
              element={
                <section className="max-w-2xl border-t-4 border-ink pt-6">
                  <p className="font-mono text-xs uppercase tracking-[0.12em] text-ink-soft">
                    FOUNDATION · M6.0
                  </p>
                  <h1 className="mt-3 font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.95] tracking-[-0.02em] text-ink text-balance">
                    The Programme
                  </h1>
                  <p className="mt-4 font-display italic text-xl text-ink-soft text-pretty">
                    Typography, archival paper tokens, and API proxy infrastructure are ready.
                  </p>
                </section>
              }
            />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default App;
