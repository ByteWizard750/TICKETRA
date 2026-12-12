import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { Button } from '../../components/Button';
import { CapacityTicks } from '../../components/CapacityTicks';
import { CategoryPlate } from '../../components/CategoryPlate';
import { ErrorPanel } from '../../components/ErrorPanel';
import { PageHeading } from '../../components/PageHeading';
import { Skeleton } from '../../components/Skeleton';
import { StatusWord } from '../../components/StatusWord';
import { ApiError } from '../../lib/api/errors';
import { getEvent } from '../../lib/api/events';
import { queryKeys } from '../../lib/api/queryKeys';
import { eventStatus } from '../../lib/derive';
import { errorCopy } from '../../lib/errorCopy';
import { formatEventDate, formatEventTime } from '../../lib/format/datetime';
import { formatInr } from '../../lib/format/money';
import { ReservePanel } from '../bookings/ReservePanel';
import { CATEGORY_LABELS } from './eventFilters';

export function EventDetailPage() {
  const { id = '' } = useParams();

  const query = useQuery({
    queryKey: queryKeys.events.detail(id),
    queryFn: ({ signal }) => getEvent(id, signal),
    enabled: Boolean(id),
  });

  if (query.isLoading) {
    return (
      <div className="py-10">
        <Skeleton rows={6} label="Loading event details" />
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
            standfirst="It may have been removed from the programme."
            size="page"
          />
          <div className="mt-6">
            <Link
              to="/"
              className="inline-block border-b border-ink pb-0.5 text-sm font-medium text-ink hover:border-vermilion-deep hover:text-vermilion-deep"
            >
              &larr; All events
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

  const event = query.data;
  const now = new Date();
  const status = eventStatus(event, now);

  return (
    <article className="py-8 md:py-10">
      <Link
        to="/"
        className="inline-block border-b border-ink pb-0.5 text-sm font-medium text-ink hover:border-vermilion-deep hover:text-vermilion-deep"
      >
        &larr; All events
      </Link>

      <div className="mt-6">
        <PageHeading
          kicker={`${CATEGORY_LABELS[event.category]} · ${event.code}`}
          title={event.name}
          standfirst={`${formatEventDate(event.dateTime)}, ${formatEventTime(event.dateTime)}, at ${event.venue}`}
          size="xl"
        />
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-12">
        <div className="space-y-8">
          <dl className="border-t border-ink">
            <div className="grid grid-cols-[120px_1fr] gap-4 border-b border-ink/25 py-3.5">
              <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                Date
              </dt>
              <dd className="text-[15px] text-ink">{formatEventDate(event.dateTime)}</dd>
            </div>
            <div className="grid grid-cols-[120px_1fr] gap-4 border-b border-ink/25 py-3.5">
              <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                Time
              </dt>
              <dd className="font-mono text-[15px] text-ink font-tabular">
                {formatEventTime(event.dateTime)}
              </dd>
            </div>
            <div className="grid grid-cols-[120px_1fr] gap-4 border-b border-ink/25 py-3.5">
              <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                Venue
              </dt>
              <dd className="text-[15px] text-ink">{event.venue}</dd>
            </div>
            <div className="grid grid-cols-[120px_1fr] gap-4 border-b border-ink/25 py-3.5">
              <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                Category
              </dt>
              <dd className="text-[15px] text-ink">{CATEGORY_LABELS[event.category]}</dd>
            </div>
            <div className="grid grid-cols-[120px_1fr] gap-4 border-b border-ink/25 py-3.5">
              <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                Price
              </dt>
              <dd className="font-mono text-[15px] text-ink font-tabular">
                {formatInr(event.ticketPrice)} per ticket
              </dd>
            </div>
            <div className="grid grid-cols-[120px_1fr] gap-4 border-b border-ink/25 py-3.5">
              <dt className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                Availability
              </dt>
              <dd className="space-y-2">
                <StatusWord status={status} />
                <CapacityTicks
                  seatsAvailable={event.seatsAvailable}
                  totalSeats={event.totalSeats}
                />
              </dd>
            </div>
          </dl>

          <CategoryPlate
            code={event.code}
            category={event.category}
            seatsAvailable={event.seatsAvailable}
            totalSeats={event.totalSeats}
            dateTime={event.dateTime}
          />
        </div>

        <ReservePanel event={event} now={now} />
      </div>
    </article>
  );
}
