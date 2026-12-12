import { Link } from 'react-router';
import { ErrorPanel } from '../components/ErrorPanel';
import { PageHeading } from '../components/PageHeading';
import { AuthProvider } from '../features/auth/AuthProvider';
import { RootLayout } from './RootLayout';

export function AuthShell() {
  return (
    <AuthProvider>
      <RootLayout />
    </AuthProvider>
  );
}

export function PlaceholderPage({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <section className="py-12">
      <PageHeading title={title} standfirst={subtitle} size="page" />
    </section>
  );
}

export function RouteErrorFallback() {
  return (
    <main className="mx-auto max-w-[520px] px-4 py-16">
      <ErrorPanel
        heading="Something went wrong"
        message="This page encountered an unexpected error."
        action={
          <Link
            to="/"
            className="inline-block border-b border-ink pb-0.5 text-sm font-medium text-ink hover:text-vermilion-deep"
          >
            &larr; Return to the programme
          </Link>
        }
      />
    </main>
  );
}
