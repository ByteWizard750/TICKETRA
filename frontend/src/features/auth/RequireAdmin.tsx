import { Link, Outlet } from 'react-router';
import { PageHeading } from '../../components/PageHeading';
import { useAuth } from './useAuth';

export function RequireAdmin() {
  const { user } = useAuth();

  if (user?.role !== 'ADMIN') {
    return (
      <section className="mx-auto max-w-[520px] py-12">
        <PageHeading
          kicker="Restricted desk"
          title="You don't have access to that page."
          standfirst="This section is reserved for programme administrators."
          size="page"
        />
        <div className="mt-6">
          <Link
            to="/"
            className="inline-block border-b border-ink pb-0.5 text-[14px] font-medium text-ink transition-colors hover:border-vermilion-deep hover:text-vermilion-deep"
          >
            &larr; Return to the programme
          </Link>
        </div>
      </section>
    );
  }

  return <Outlet />;
}
