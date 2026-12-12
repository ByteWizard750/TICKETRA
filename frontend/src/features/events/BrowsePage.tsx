import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { Button } from '../../components/Button';
import { ErrorPanel } from '../../components/ErrorPanel';
import { PageHeading } from '../../components/PageHeading';
import { Pagination } from '../../components/Pagination';
import { Skeleton } from '../../components/Skeleton';
import { listEvents, searchEvents } from '../../lib/api/events';
import { queryKeys } from '../../lib/api/queryKeys';
import { leadEvent } from '../../lib/derive';
import { errorCopy } from '../../lib/errorCopy';
import { formatDatelineDate } from '../../lib/format/datetime';
import { EventIndex } from './EventIndex';
import { LeadStory } from './LeadStory';
import { RefineBar } from './RefineBar';
import {
  buildSearchParams,
  EMPTY_FILTERS,
  hasActiveFilters,
  readFiltersFromSearchParams,
  readPageFromSearchParams,
  toUrlSearchParams,
  type FilterValues,
} from './eventFilters';

export function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readFiltersFromSearchParams(searchParams);
  const page = readPageFromSearchParams(searchParams);
  const activeFilters = hasActiveFilters(filters);
  const apiParams = buildSearchParams(filters, page, 12);

  const query = useQuery({
    queryKey: queryKeys.events.list(activeFilters ? apiParams : { page, limit: 12 }),
    queryFn: ({ signal }) =>
      activeFilters
        ? searchEvents(apiParams, signal)
        : listEvents({ page, limit: 12 }, signal),
    placeholderData: keepPreviousData,
  });

  const now = new Date();
  const items = query.data?.items ?? [];
  const meta = query.data?.meta;
  const featured = page === 1 && !activeFilters ? leadEvent(items, now) : null;
  const indexItems = featured ? items.filter((item) => item.id !== featured.id) : items;

  function handleApply(nextFilters: FilterValues) {
    setSearchParams(toUrlSearchParams(nextFilters, 1));
  }

  function handleClear() {
    setSearchParams(toUrlSearchParams(EMPTY_FILTERS, 1));
  }

  function handlePageChange(nextPage: number) {
    setSearchParams(toUrlSearchParams(filters, nextPage));
  }

  return (
    <div className="pb-8">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink/25 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft">
        <span>{formatDatelineDate(now)}</span>
        <span>
          {meta
            ? `${meta.total} ${meta.total === 1 ? 'event' : 'events'}${query.isPlaceholderData ? ' · Updating…' : ''}`
            : 'The Programme'}
        </span>
      </div>

      {!featured && (
        <div className="pt-8">
          <PageHeading
            kicker="Upcoming Programme"
            title="What’s on"
            size="page"
          />
        </div>
      )}

      {featured ? <LeadStory event={featured} now={now} /> : null}

      <RefineBar
        key={JSON.stringify(filters)}
        filters={filters}
        onApply={handleApply}
        onClear={handleClear}
      />

      {query.isLoading && !query.data ? (
        <div className="py-8">
          <Skeleton rows={6} label="Loading programme" />
        </div>
      ) : query.isError && !query.data ? (
        <div className="py-8">
          {(() => {
            const copy = errorCopy(query.error);
            return (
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
            );
          })()}
        </div>
      ) : items.length === 0 ? (
        <div className="border-b border-ink/20 py-14 text-center">
          <p className="font-display text-2xl text-ink">
            {activeFilters
              ? 'No events match these filters.'
              : 'No upcoming events are listed yet.'}
          </p>
          {activeFilters ? (
            <div className="mt-4">
              <Button variant="outline" onClick={handleClear}>
                Clear filters
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <>
          {indexItems.length > 0 ? <EventIndex items={indexItems} now={now} /> : null}
          {meta ? (
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              disabled={query.isPlaceholderData}
              onPageChange={handlePageChange}
            />
          ) : null}
        </>
      )}
    </div>
  );
}
