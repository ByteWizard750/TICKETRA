import { Route, Routes } from 'react-router';

export function App() {
  return (
    <main className="min-h-screen bg-stone-50 text-stone-900 p-8">
      <Routes>
        <Route
          path="/"
          element={
            <section className="max-w-2xl mx-auto">
              <h1 className="text-3xl font-semibold tracking-tight">TICKETRA</h1>
              <p className="mt-2 text-stone-600">
                Foundation ready. User-facing and admin interfaces will be implemented in M6 and M7.
              </p>
            </section>
          }
        />
      </Routes>
    </main>
  );
}

export default App;
