import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button } from '../../components/Button';
import { ErrorPanel } from '../../components/ErrorPanel';
import { Field } from '../../components/Field';
import { PageHeading } from '../../components/PageHeading';
import { ApiError } from '../../lib/api/errors';
import { createEvent, updateEvent } from '../../lib/api/events';
import { queryKeys } from '../../lib/api/queryKeys';
import type { EventCategory, EventResponse } from '../../lib/api/types';
import { errorCopy } from '../../lib/errorCopy';
import {
  buildCreatePayload,
  buildUpdatePayload,
  draftFromEvent,
  EMPTY_EVENT_DRAFT,
  validateEventDraft,
  type EventFormDraft,
} from './eventFormUtils';

const CATEGORY_SELECT_OPTIONS: Array<{ value: EventCategory; label: string }> = [
  { value: 'CONCERT', label: 'Concert' },
  { value: 'CONFERENCE', label: 'Conference' },
  { value: 'SPORTS', label: 'Sports' },
  { value: 'THEATRE', label: 'Theatre' },
  { value: 'OTHER', label: 'Other' },
];

export interface EventFormProps {
  initialEvent?: EventResponse;
}

export function EventForm({ initialEvent }: EventFormProps) {
  const isEdit = Boolean(initialEvent);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [draft, setDraft] = useState<EventFormDraft>(() =>
    initialEvent ? draftFromEvent(initialEvent) : EMPTY_EVENT_DRAFT,
  );
  const [submitAttempted, setSubmitAttempted] = useState(false);

  const createMutation = useMutation({
    mutationFn: () => createEvent(buildCreatePayload(draft)),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(created.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.audit.all });
      navigate('/admin', { replace: true });
    },
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!initialEvent) {
        throw new Error('Missing initial event');
      }
      return updateEvent(initialEvent.id, buildUpdatePayload(draft, initialEvent));
    },
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(updated.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.audit.all });
      navigate('/admin', { replace: true });
    },
  });

  const activeMutation = isEdit ? updateMutation : createMutation;
  const validationErrors = submitAttempted
    ? validateEventDraft(draft, isEdit ? 'edit' : 'create')
    : {};

  const isCodeConflict =
    activeMutation.error instanceof ApiError &&
    activeMutation.error.code === 'EVENT_CODE_EXISTS';

  const codeError =
    validationErrors.code ??
    (isCodeConflict ? 'Another event already uses this code.' : null);

  const serverCopy =
    activeMutation.error && !isCodeConflict ? errorCopy(activeMutation.error) : null;

  const updateDiff = initialEvent ? buildUpdatePayload(draft, initialEvent) : null;
  const hasChanges = updateDiff ? Object.keys(updateDiff).length > 0 : true;
  const normalizedCodePreview = draft.code.trim().toUpperCase() || '—';

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitAttempted(true);

    const errors = validateEventDraft(draft, isEdit ? 'edit' : 'create');
    if (Object.keys(errors).length > 0) {
      return;
    }

    if (isEdit) {
      if (!hasChanges) return;
      updateMutation.mutate();
    } else {
      createMutation.mutate();
    }
  }

  return (
    <section className="mx-auto max-w-[640px] py-8">
      <Link
        to="/admin"
        className="inline-block border-b border-ink pb-0.5 text-sm font-medium text-ink hover:border-vermilion-deep hover:text-vermilion-deep"
      >
        &larr; Back to events
      </Link>

      <div className="mt-5">
        <PageHeading
          kicker={isEdit ? `Editing · ${initialEvent?.code}` : 'Operations Desk · Publish'}
          title={isEdit ? 'Edit event' : 'New event'}
          size="page"
        />
      </div>

      <div className="my-6 border-t border-ink/25" />

      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        {serverCopy ? (
          <ErrorPanel
            heading={serverCopy.heading}
            message={serverCopy.message}
            requestId={serverCopy.requestId}
          />
        ) : null}

        <Field
          id="event-code"
          label="Event code"
          placeholder="EVT-0042"
          hint={`Normalized uppercase code: ${normalizedCodePreview}`}
          value={draft.code}
          onChange={(e) => {
            setDraft((d) => ({ ...d, code: e.target.value }));
            if (isCodeConflict) activeMutation.reset();
          }}
          error={codeError}
        />

        <Field
          id="event-name"
          label="Event name"
          placeholder="Midnight Ragas"
          value={draft.name}
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
          error={validationErrors.name}
        />

        <Field
          id="event-venue"
          label="Venue"
          placeholder="Riverside Hall"
          value={draft.venue}
          onChange={(e) => setDraft((d) => ({ ...d, venue: e.target.value }))}
          error={validationErrors.venue}
        />

        <div className="space-y-1.5">
          <label
            htmlFor="event-category"
            className="block font-sans text-xs font-semibold uppercase tracking-[0.12em] text-ink-soft"
          >
            Category
          </label>
          <select
            id="event-category"
            value={draft.category}
            onChange={(e) =>
              setDraft((d) => ({ ...d, category: e.target.value as EventCategory }))
            }
            className="min-h-[44px] w-full border border-muted bg-paper px-3 py-2 font-sans text-base text-ink"
          >
            {CATEGORY_SELECT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <Field
          id="event-datetime"
          label="Date & time"
          type="datetime-local"
          value={draft.dateTime}
          onChange={(e) => setDraft((d) => ({ ...d, dateTime: e.target.value }))}
          error={validationErrors.dateTime}
        />

        <Field
          id="event-price"
          label="Ticket price (INR)"
          type="number"
          min="0"
          step="0.01"
          placeholder="1200"
          value={draft.ticketPrice}
          onChange={(e) => setDraft((d) => ({ ...d, ticketPrice: e.target.value }))}
          error={validationErrors.ticketPrice}
        />

        {isEdit && initialEvent ? (
          <div className="border border-ink/25 bg-paper-deep/50 px-4 py-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
              Capacity (read-only)
            </p>
            <p className="mt-1 font-mono text-sm text-ink font-tabular">
              {initialEvent.seatsAvailable} of {initialEvent.totalSeats} seats available
            </p>
            <p className="mt-1 text-xs text-ink-soft">
              Use Add Seats on the Events ledger to increase capacity.
            </p>
          </div>
        ) : (
          <Field
            id="event-seats"
            label="Seats available"
            type="number"
            min="0"
            step="1"
            placeholder="500"
            value={draft.seatsAvailable}
            onChange={(e) => setDraft((d) => ({ ...d, seatsAvailable: e.target.value }))}
            error={validationErrors.seatsAvailable}
          />
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-ink/25 pt-5">
          <Link
            to="/admin"
            className="min-h-[44px] inline-flex items-center border border-ink bg-paper px-5 py-2.5 font-sans text-sm font-semibold text-ink hover:bg-paper-deep"
          >
            Cancel
          </Link>
          <Button
            type="submit"
            variant="primary"
            disabled={activeMutation.isPending || (isEdit && !hasChanges)}
          >
            {activeMutation.isPending
              ? 'Saving…'
              : isEdit
                ? 'Save changes'
                : 'Create event'}
          </Button>
        </div>
      </form>
    </section>
  );
}
