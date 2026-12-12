import { Link } from 'react-router';
import { PageHeading } from './PageHeading';

export function NotFound() {
  return (
    <section className="max-w-xl border-t-4 border-ink pt-6">
      <PageHeading title="Not in the programme" kicker="404" />
      <p className="mt-4 font-sans text-base text-ink-soft">
        This page isn&apos;t in the programme.
      </p>
      <div className="mt-6">
        <Link
          to="/"
          className="inline-flex min-h-[44px] items-center font-sans text-sm font-semibold underline underline-offset-4 hover:text-vermilion-deep"
        >
          Return to Browse
        </Link>
      </div>
    </section>
  );
}
