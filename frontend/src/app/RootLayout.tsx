import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Masthead } from '../components/Masthead';
import { useAuth } from '../features/auth/useAuth';

function titleForPath(pathname: string): string {
  if (pathname === '/login') return 'Sign in — TICKETRA';
  if (pathname === '/register') return 'Create account — TICKETRA';
  if (pathname === '/bookings') return 'My Bookings — TICKETRA';
  if (pathname.startsWith('/admin')) return 'Admin — TICKETRA';
  if (pathname === '/' || pathname.startsWith('/events/')) return 'TICKETRA';
  return 'Not found — TICKETRA';
}

function getViewerTimeZone(): string {
  const parts = new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' }).formatToParts(
    new Date(),
  );
  return parts.find((part) => part.type === 'timeZoneName')?.value ?? 'local time';
}

export function RootLayout() {
  const { status, user, logout } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = titleForPath(pathname);
  }, [pathname]);

  const showAdminStrip = pathname.startsWith('/admin') && user?.role === 'ADMIN';
  const viewerZone = getViewerTimeZone();

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:border focus:border-ink focus:bg-paper focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink"
      >
        Skip to content
      </a>

      {showAdminStrip && (
        <div className="bg-ink text-paper">
          <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] sm:px-8">
            <span>Editorial desk</span>
            <span>Admin ledger</span>
          </div>
        </div>
      )}

      <Masthead
        showNav={status === 'signedIn'}
        userName={user?.name}
        isAdmin={user?.role === 'ADMIN'}
        onSignOut={() => logout()}
      />

      <main id="main" className="mx-auto w-full max-w-[1280px] flex-1 px-4 pb-16 sm:px-8">
        <Outlet />
      </main>

      {status === 'signedIn' ? (
        <footer className="mx-auto w-full max-w-[1280px] px-4 sm:px-8">
          <div className="border-t border-ink/25 py-5 font-mono text-xs text-ink-soft">
            Times shown in {viewerZone} &middot; Prices in INR
          </div>
        </footer>
      ) : null}
    </div>
  );
}
