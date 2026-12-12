import { Link, NavLink, Outlet } from 'react-router';

export function AdminLayout() {
  return (
    <div className="py-6 md:py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink pb-3">
        <nav aria-label="Admin sections" className="flex items-center gap-6">
          <NavLink
            to="/admin"
            end
            className={({ isActive }) =>
              `min-h-[44px] inline-flex items-center border-b-2 font-sans text-sm transition-colors ${
                isActive
                  ? 'border-vermilion-deep font-semibold text-ink'
                  : 'border-transparent text-ink-soft hover:text-ink'
              }`
            }
          >
            Events
          </NavLink>
          <NavLink
            to="/admin/audit"
            className={({ isActive }) =>
              `min-h-[44px] inline-flex items-center border-b-2 font-sans text-sm transition-colors ${
                isActive
                  ? 'border-vermilion-deep font-semibold text-ink'
                  : 'border-transparent text-ink-soft hover:text-ink'
              }`
            }
          >
            Audit Log
          </NavLink>
        </nav>

        <Link
          to="/admin/events/new"
          className="inline-flex min-h-[44px] items-center bg-ink px-4 py-2 font-sans text-sm font-semibold text-paper transition-colors hover:bg-vermilion-deep"
        >
          + New event
        </Link>
      </div>

      <Outlet />
    </div>
  );
}
