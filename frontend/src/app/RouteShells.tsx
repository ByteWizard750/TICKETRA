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
