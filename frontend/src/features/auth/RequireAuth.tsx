import { Navigate, Outlet, useLocation } from 'react-router';
import { Button } from '../../components/Button';
import { ErrorPanel } from '../../components/ErrorPanel';
import { Skeleton } from '../../components/Skeleton';
import { errorCopy } from '../../lib/errorCopy';
import { useAuth } from './useAuth';

export function RequireAuth() {
  const { status, bootError, retryBoot } = useAuth();
  const location = useLocation();

  if (bootError) {
    const copy = errorCopy(bootError);
    return (
      <div className="mx-auto max-w-[440px] py-12">
        <ErrorPanel
          heading={copy.heading}
          message={copy.message}
          requestId={copy.requestId}
          action={
            <Button variant="outline" onClick={retryBoot}>
              Retry
            </Button>
          }
        />
      </div>
    );
  }

  if (status === 'loading') {
    return (
      <div className="py-12">
        <Skeleton rows={4} label="Checking your session" />
      </div>
    );
  }

  if (status === 'signedOut') {
    const returnTo = `${location.pathname}${location.search}`;
    const target =
      returnTo && returnTo !== '/'
        ? `/login?returnTo=${encodeURIComponent(returnTo)}`
        : '/login';
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
