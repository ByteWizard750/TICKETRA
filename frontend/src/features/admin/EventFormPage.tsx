import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { Button } from '../../components/Button';
import { ErrorPanel } from '../../components/ErrorPanel';
import { PageHeading } from '../../components/PageHeading';
import { Skeleton } from '../../components/Skeleton';
import { ApiError } from '../../lib/api/errors';
import { getEvent } from '../../lib/api/events';
import { queryKeys } from '../../lib/api/queryKeys';
import { errorCopy } from '../../lib/errorCopy';
import { EventForm } from './EventForm';

export function EventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);

  const query = useQuery({
    queryKey: queryKeys.events.detail(id ?? ''),
    queryFn: ({ signal }) => getEvent(id ?? '', signal),
    enabled: isEdit,
  });

  if (!isEdit) {
    return <EventForm />;
  }

  if (query.isLoading) {
    return (
      <div className="mx-auto max-w-[640px] py-10">
        <Skeleton rows={6} label="Loading event" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    const isMissing =
      query.error instanceof ApiError &&
      (query.error.status === 404 || query.error.code === 'EVENT_NOT_FOUND');

    if (isMissing) {
      return (
        <section className="mx-auto max-w-[520px] py-12">
          <PageHeading
            kicker="Not found"
            title="This event is no longer listed."
            standfirst="It may have been deleted from the programme."
            size="page"
          />
          <div className="mt-6">
            <Link
              to="/admin"
              className="inline-block border-b border-ink pb-0.5 text-sm font-medium text-ink hover:border-vermilion-deep hover:text-vermilion-deep"
            >
              &larr; Back to events
            </Link>
          </div>
        </section>
      );
    }

    const copy = errorCopy(query.error);
    return (
      <div className="mx-auto max-w-[520px] py-12">
        <ErrorPanel
          heading={copy.heading}
          message={copy.message}
          requestId={copy.requestId}
          action={
            <Button variant="outline" onClick={() => void query.refetch()}>
              Retry
            </Button>
          }
        />
      </div>
    );
  }

  return <EventForm key={query.data.id} initialEvent={query.data} />;
}
