import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/Button';
import { StatusWord } from '../../components/StatusWord';
import type { EventResponse } from '../../lib/api/types';
import { eventStatus, isBookDisabled } from '../../lib/derive';
import { formatEventTime } from '../../lib/format/datetime';
import { formatInr } from '../../lib/format/money';
import { BookDialog } from '../bookings/BookDialog';
import { CATEGORY_LABELS } from './eventFilters';

export interface EventRowProps {
  event: EventResponse;
  now: Date;
}

export function EventRow({ event, now }: EventRowProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const status = eventStatus(event, now);
  const disabled = isBookDisabled(event, now);

  return (
    <>
      <article className="grid grid-cols-1 items-center gap-3 border-b border-ink/20 py-4 md:grid-cols-[96px_minmax(0,1.6fr)_minmax(0,1fr)_120px_100px_110px] md:gap-4">
        <div className="font-mono text-xs text-ink-soft font-tabular">
          {formatEventTime(event.dateTime)}
        </div>

        <div className="min-w-0">
          <Link
            to={`/events/${event.id}`}
            className="font-display text-xl font-normal leading-snug text-ink underline-offset-4 hover:text-vermilion-deep hover:underline"
          >
            {event.name}
          </Link>
          <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
            {event.code}
          </p>
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm text-ink">{event.venue}</p>
          <p className="text-xs text-ink-soft">{CATEGORY_LABELS[event.category]}</p>
        </div>

        <div className="font-mono text-sm font-medium text-ink font-tabular">
          {formatInr(event.ticketPrice)}
        </div>

        <div>
          <StatusWord status={status} />
        </div>

        <div className="md:justify-self-end">
          <Button
            variant="outline"
            disabled={disabled}
            onClick={() => setDialogOpen(true)}
            className="w-full md:w-auto"
          >
            Book
          </Button>
        </div>
      </article>

      <BookDialog
        event={event}
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
      />
    </>
  );
}
