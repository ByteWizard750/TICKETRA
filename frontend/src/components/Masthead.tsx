import { useState } from 'react';
import { Link, NavLink } from 'react-router';
import { SectionsMenu } from './SectionsMenu';

export interface MastheadProps {
  showNav: boolean;
  userName?: string;
  isAdmin?: boolean;
  onSignOut?: () => void;
}

function navLinkClass({ isActive }: { isActive: boolean }): string {
  return `min-h-[44px] inline-flex items-center font-sans text-sm font-semibold transition-colors ${
    isActive
      ? 'text-ink underline decoration-2 decoration-vermilion-deep underline-offset-8'
      : 'text-ink-soft hover:text-ink'
  }`;
}

export function Masthead({
  showNav,
  userName,
  isAdmin = false,
  onSignOut,
}: MastheadProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="border-t-4 border-b border-ink py-4">
      <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-8">
        <Link
          to={showNav ? '/' : '/login'}
          className="font-display italic text-[1.875rem] leading-none tracking-tight text-ink"
        >
          TICKETRA
        </Link>

        {showNav ? (
          <>
            <nav aria-label="Sections" className="hidden items-center gap-6 sm:flex">
              <NavLink to="/" end className={navLinkClass}>
                Browse
              </NavLink>
              <NavLink to="/bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
              {isAdmin ? (
                <NavLink to="/admin" className={navLinkClass}>
                  Admin
                </NavLink>
              ) : null}
            </nav>

            <div className="hidden items-center gap-4 sm:flex">
              {userName ? (
                <span className="font-mono text-xs uppercase tracking-[0.08em] text-ink-soft">
                  {userName}
                </span>
              ) : null}
              <button
                type="button"
                onClick={onSignOut}
                className="min-h-[44px] font-sans text-xs font-semibold uppercase tracking-[0.08em] underline underline-offset-4 hover:text-vermilion-deep"
              >
                Sign out
              </button>
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="min-h-[44px] border border-ink px-3 font-mono text-xs uppercase tracking-[0.12em] sm:hidden"
            >
              Sections
            </button>

            <SectionsMenu
              open={menuOpen}
              onClose={() => setMenuOpen(false)}
              isAdmin={isAdmin}
              userName={userName}
              onSignOut={() => onSignOut?.()}
            />
          </>
        ) : null}
      </div>
    </header>
  );
}
