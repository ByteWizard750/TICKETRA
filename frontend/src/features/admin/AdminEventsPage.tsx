import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { Button } from '../../components/Button';
import { ErrorPanel } from '../../components/ErrorPanel';
import { Field } from '../../components/Field';
import { PageHeading } from '../../components/PageHeading';
import { Pagination } from '../../components/Pagination';
import { Skeleton } from '../../components/Skeleton';
import { listEvents, searchEvents } from '../../lib/api/events';
import { queryKeys } from '../../lib/api/queryKeys';
import type { EventCategory, EventResponse } from '../../lib/api/types';
import { errorCopy } from '../../lib/errorCopy';
import { CATEGORY_OPTIONS, readPageFromSearchParams } from '../events/eventFilters';
import { AddSeatsDialog } from './AddSeatsDialog';
import { AdminEventLedger } from './AdminEventLedger';
import { DeleteDialog } from './DeleteDialog';

const VALID_CATEGORIES = new Set<string>(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER']);

export function AdminEventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = readPageFromSearchParams(searchParams);
  const nameFilter = searchParams.get('name') ?? '';
  const rawCat = (searchParams.get('category') ?? '').trim().toUpperCase();
  const categoryFilter = VALID_CATEGORIES.has(rawCat) ? (rawCat as EventCategory) : '';

  const [draftName, setDraftName] = useState(nameFilter);
  const [syncedNameFilter, setSyncedNameFilter] = useState(nameFilter);
  if (syncedNameFilter !== nameFilter) {
    setSyncedNameFilter(nameFilter);
    setDraftName(nameFilter);
  }
  const [addSeatsTarget, setAddSeatsTarget] = useState<EventResponse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventResponse | null>(null);

  const hasFilters = Boolean(nameFilter.trim() || categoryFilter);
  const queryParams = {
    ...(nameFilter.trim() ? { name: nameFilter.trim() } : {}),
    ...(categoryFilter ? { category: categoryFilter } : {}),
    page,
    limit: 12,
  };

  const query = useQuery({
    queryKey: queryKeys.events.list(queryParams),
    queryFn: ({ signal }) =>
      hasFilters
        ? searchEvents(queryParams, signal)
        : listEvents({ page, limit: 12 }, signal),
    placeholderData: keepPreviousData,
  });

  function updateParams(nextName: string, nextCat: EventCategory | '', nextPage: number) {
    const next = new URLSearchParams();
    if (nextName.trim()) next.set('name', nextName.trim());
    if (nextCat) next.set('category', nextCat);
    if (nextPage > 1) next.set('page', String(nextPage));
    setSearchParams(next);
  }

  function handleFilterSubmit(e: FormEvent) {
    e.preventDefault();
    updateParams(draftName, categoryFilter, 1);
  }

  function handleClear() {
    setDraftName('');
    setSearchParams(new URLSearchParams());
  }

  const now = new Date();
  const items = query.data?.items ?? [];
  const meta = query.data?.meta;

  return (
    <section className="pt-8">
      <PageHeading
        kicker="Operations Desk"
        title="Events"
        standfirst="Showing upcoming non-deleted events. Past and deleted events remain traceable in the Audit Log."
        size="page"
      />

      <form
        noValidate
        onSubmit={handleFilterSubmit}
        className="mt-6 flex flex-wrap items-end justify-between gap-4 border-y border-ink/25 py-4"
      >
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-64">
            <Field
              id="admin-filter-name"
              label="Search events"
              placeholder="Event name"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
            />
          </div>
          <Button type="submit" variant="outline">
            Filter
          </Button>
          {hasFilters ? (
            <Button variant="text" onClick={handleClear}>
              Clear
            </Button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3" role="group" aria-label="Filter by category">
          {CATEGORY_OPTIONS.map((opt) => {
            const selected = categoryFilter === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                aria-pressed={selected}
                onClick={() => updateParams(draftName, opt.value, 1)}
                className={`min-h-[44px] border-b-2 px-1 font-sans text-sm transition-colors ${
                  selected
                    ? 'border-ink font-semibold text-ink'
                    : 'border-transparent text-ink-soft hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </form>

      {query.isLoading && !query.data ? (
        <div className="py-8">
          <Skeleton rows={6} label="Loading admin events" />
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
            {hasFilters
              ? 'No upcoming events match these filters.'
              : 'No upcoming events are listed.'}
          </p>
          {hasFilters ? (
            <div className="mt-4">
              <Button variant="outline" onClick={handleClear}>
                Clear
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <>
          <AdminEventLedger
            items={items}
            now={now}
            onAddSeats={(ev) => setAddSeatsTarget(ev)}
            onDelete={(ev) => setDeleteTarget(ev)}
          />
          {meta ? (
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              disabled={query.isPlaceholderData}
              onPageChange={(nextPage) => updateParams(nameFilter, categoryFilter, nextPage)}
            />
          ) : null}
        </>
      )}

      <AddSeatsDialog
        key={addSeatsTarget?.id ?? 'none'}
        event={addSeatsTarget}
        open={addSeatsTarget !== null}
        onClose={() => setAddSeatsTarget(null)}
      />

      <DeleteDialog
        key={deleteTarget?.id ?? 'none-del'}
        event={deleteTarget}
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
      />
    </section>
  );
}
