import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Masthead } from '../components/Masthead';
import { useAuth } from '../features/auth/useAuth';

function titleForPath(pathname: string): string {
  if (pathname === '/login') return 'Sign in — The Programme';
  if (pathname === '/register') return 'Create account — The Programme';
  if (pathname === '/bookings') return 'My Bookings — The Programme';
  if (pathname.startsWith('/admin')) return 'Admin — The Programme';
  if (pathname === '/' || pathname.startsWith('/events/')) return 'The Programme';
  return 'Not found — The Programme';
}

export function RootLayout() {
  const { status, user, logout } = useAuth();
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = titleForPath(pathname);
  }, [pathname]);

  const showAdminStrip = pathname.startsWith('/admin') && user?.role === 'ADMIN';

  return (
    <div className="min-h-screen bg-paper text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:border focus:border-ink focus:bg-paper focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink"
      >
        Skip to content
      </a>

      {showAdminStrip && (
        <div className="bg-ink text-paper">
          <div className="mx-auto flex max-w-[1120px] items-center justify-between px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] sm:px-6">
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

      <main id="main" className="mx-auto w-full max-w-[1120px] px-4 pb-16 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
