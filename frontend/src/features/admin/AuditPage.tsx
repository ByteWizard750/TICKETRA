import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { Button } from '../../components/Button';
import { ErrorPanel } from '../../components/ErrorPanel';
import { Field } from '../../components/Field';
import { PageHeading } from '../../components/PageHeading';
import { Pagination } from '../../components/Pagination';
import { Skeleton } from '../../components/Skeleton';
import { getAuditLogs } from '../../lib/api/audit';
import { queryKeys } from '../../lib/api/queryKeys';
import type { AuditAction, AuditLogResponse } from '../../lib/api/types';
import { errorCopy } from '../../lib/errorCopy';
import { formatEventTime, formatShortDate } from '../../lib/format/datetime';
import { readPageFromSearchParams } from '../events/eventFilters';

const AUDIT_ACTIONS: AuditAction[] = [
  'EVENT_CREATED',
  'EVENT_UPDATED',
  'EVENT_SEATS_ADDED',
  'EVENT_DELETED',
  'BOOKING_CREATED',
  'BOOKING_CANCELLED',
];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function changedKeys(
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null,
): string[] {
  if (!before || !after) {
    return [];
  }
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const changed: string[] = [];
  for (const key of keys) {
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
      changed.push(key);
    }
  }
  return changed;
}

function AuditLogRow({ entry }: { entry: AuditLogResponse }) {
  const diffKeys = changedKeys(entry.beforeState, entry.afterState);

  return (
    <article className="border-b border-ink/20 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <span className="border border-ink bg-paper-deep px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink">
            {entry.action}
          </span>
          <span className="font-mono text-xs text-ink-soft">
            {entry.entityType} &middot; {entry.entityId}
          </span>
        </div>

        <time
          dateTime={entry.createdAt}
          className="font-mono text-xs text-ink-soft font-tabular"
        >
          {formatShortDate(entry.createdAt)}, {formatEventTime(entry.createdAt)}
        </time>
      </div>

      <p className="mt-2 font-mono text-xs text-ink-soft">
        Actor: {entry.actorRole ?? 'SYSTEM'}
        {entry.actorId ? ` · ${entry.actorId}` : ''}
      </p>

      {diffKeys.length > 0 ? (
        <p className="mt-1.5 text-sm text-ink">
          Changed: {diffKeys.join(', ')}
        </p>
      ) : null}

      <details className="mt-2">
        <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.08em] text-ink-soft hover:text-ink">
          Raw JSON
        </summary>
        <pre className="mt-2 overflow-x-auto border border-ink/25 bg-paper-deep/60 p-3 font-mono text-xs text-ink">
          {JSON.stringify(
            {
              beforeState: entry.beforeState,
              afterState: entry.afterState,
              metadata: entry.metadata,
            },
            null,
            2,
          )}
        </pre>
      </details>
    </article>
  );
}

export function AuditPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = readPageFromSearchParams(searchParams);
  const action = searchParams.get('action') ?? '';
  const entityType = searchParams.get('entityType') ?? '';
  const entityId = searchParams.get('entityId') ?? '';
  const actorId = searchParams.get('actorId') ?? '';

  const [draftAction, setDraftAction] = useState(action);
  const [draftEntityType, setDraftEntityType] = useState(entityType);
  const [draftEntityId, setDraftEntityId] = useState(entityId);
  const [draftActorId, setDraftActorId] = useState(actorId);
  const [validationError, setValidationError] = useState<string | null>(null);

  const apiParams = {
    ...(action ? { action } : {}),
    ...(entityType ? { entityType } : {}),
    ...(entityId ? { entityId } : {}),
    ...(actorId ? { actorId } : {}),
    page,
    limit: 20,
  };

  const query = useQuery({
    queryKey: queryKeys.audit.list(apiParams),
    queryFn: ({ signal }) => getAuditLogs(apiParams, signal),
    placeholderData: keepPreviousData,
  });

  function applySearch(nextPage: number, overrides?: { action?: string; entityType?: string; entityId?: string; actorId?: string }) {
    const a = (overrides?.action ?? draftAction).trim();
    const et = (overrides?.entityType ?? draftEntityType).trim();
    const eid = (overrides?.entityId ?? draftEntityId).trim();
    const aid = (overrides?.actorId ?? draftActorId).trim();

    if (eid && !UUID_REGEX.test(eid)) {
      setValidationError('Enter a valid UUID for Entity ID.');
      return;
    }
    if (aid && !UUID_REGEX.test(aid)) {
      setValidationError('Enter a valid UUID for Actor ID.');
      return;
    }

    setValidationError(null);
    const next = new URLSearchParams();
    if (a) next.set('action', a);
    if (et) next.set('entityType', et);
    if (eid) next.set('entityId', eid);
    if (aid) next.set('actorId', aid);
    if (nextPage > 1) next.set('page', String(nextPage));
    setSearchParams(next);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    applySearch(1);
  }

  function handleClear() {
    setDraftAction('');
    setDraftEntityType('');
    setDraftEntityId('');
    setDraftActorId('');
    setValidationError(null);
    setSearchParams(new URLSearchParams());
  }

  const hasFilters = Boolean(action || entityType || entityId || actorId);
  const items = query.data?.items ?? [];
  const meta = query.data?.meta;

  return (
    <section className="pt-8">
      <PageHeading
        kicker="Operations Desk"
        title="Audit Log"
        standfirst="Immutable record of event and booking mutations."
        size="page"
      />

      <form
        noValidate
        onSubmit={handleSubmit}
        className="mt-6 space-y-4 border-y border-ink/25 py-4"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label
              htmlFor="audit-action"
              className="block font-sans text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft"
            >
              Action
            </label>
            <select
              id="audit-action"
              value={draftAction}
              onChange={(e) => setDraftAction(e.target.value)}
              className="min-h-[44px] w-full border border-muted bg-paper px-3 py-2 font-sans text-base text-ink"
            >
              <option value="">All actions</option>
              {AUDIT_ACTIONS.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="audit-entity-type"
              className="block font-sans text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft"
            >
              Entity type
            </label>
            <select
              id="audit-entity-type"
              value={draftEntityType}
              onChange={(e) => setDraftEntityType(e.target.value)}
              className="min-h-[44px] w-full border border-muted bg-paper px-3 py-2 font-sans text-base text-ink"
            >
              <option value="">All entities</option>
              <option value="EVENT">EVENT</option>
              <option value="BOOKING">BOOKING</option>
            </select>
          </div>

          <Field
            id="audit-entity-id"
            label="Entity ID"
            placeholder="UUID"
            value={draftEntityId}
            onChange={(e) => setDraftEntityId(e.target.value)}
          />

          <Field
            id="audit-actor-id"
            label="Actor ID"
            placeholder="UUID"
            value={draftActorId}
            onChange={(e) => setDraftActorId(e.target.value)}
          />
        </div>

        {validationError ? (
          <p role="alert" className="font-sans text-xs font-semibold text-danger">
            {validationError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-3">
          {hasFilters ? (
            <Button variant="text" onClick={handleClear}>
              Clear
            </Button>
          ) : null}
          <Button type="submit" variant="outline">
            Apply
          </Button>
        </div>
      </form>

      {query.isLoading && !query.data ? (
        <div className="py-8">
          <Skeleton rows={6} label="Loading audit log" />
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
            No audit records match these filters.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-4">
            {items.map((entry) => (
              <AuditLogRow key={entry.id} entry={entry} />
            ))}
          </div>
          {meta ? (
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              total={meta.total}
              itemLabel={['record', 'records']}
              disabled={query.isPlaceholderData}
              onPageChange={(nextPage) =>
                applySearch(nextPage, { action, entityType, entityId, actorId })
              }
            />
          ) : null}
        </>
      )}
    </section>
  );
}
