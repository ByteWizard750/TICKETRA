import { Link } from 'react-router';
import { Button } from '../../components/Button';
import { CategoryPlate } from '../../components/CategoryPlate';
import type { BookingResponse } from '../../lib/api/types';
import { bookingRef, cancelReason } from '../../lib/derive';
import { formatInr } from '../../lib/format/money';

export interface BookingRowProps {
  booking: BookingResponse;
  onRequestCancel: (booking: BookingResponse) => void;
}

function splitDayMonth(iso: string): { day: string; month: string } {
  const date = new Date(iso);
  const day = new Intl.DateTimeFormat('en-IN', { day: '2-digit' }).format(date);
  const month = new Intl.DateTimeFormat('en-IN', { month: 'short' })
    .format(date)
    .toUpperCase();
  return { day, month };
}

export function BookingRow({ booking, onRequestCancel }: BookingRowProps) {
  const { day, month } = splitDayMonth(booking.event.dateTime);
  const isCancelled = booking.status === 'CANCELLED';
  const isDeletedEvent = booking.event.deletedAt !== null;
  const reason = cancelReason(booking);
  const refCode = bookingRef(booking.id);

  return (
    <article className="grid grid-cols-1 items-center gap-4 border-b border-ink/25 py-5 md:grid-cols-[72px_64px_minmax(0,1.5fr)_140px_190px_150px] md:gap-5">
      <div className="hidden md:block">
        <CategoryPlate
          code={booking.event.code}
          category={booking.event.category}
          compact
          className="!aspect-[4/3] w-[72px]"
        />
      </div>

      <div className="border-r border-ink/25 pr-3 font-tabular">
        <p className="font-display text-2xl leading-none text-ink">{day}</p>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
          {month}
        </p>
      </div>

      <div className="min-w-0">
        {isDeletedEvent ? (
          <p className="font-display text-xl font-normal leading-snug text-ink-soft">
            {booking.event.name}
          </p>
        ) : (
          <Link
            to={`/events/${booking.eventId}`}
            className="font-display text-xl font-normal leading-snug text-ink underline-offset-4 hover:text-vermilion-deep hover:underline"
          >
            {booking.event.name}
          </Link>
        )}

        <p className="mt-1 text-xs text-ink-soft">
          {booking.event.venue}
          {' · '}
          {isCancelled ? (reason ?? 'Cancelled') : 'Priced at time of booking'}
          {isDeletedEvent ? ' · Event no longer listed' : ''}
        </p>
        <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
          Ref {refCode}
        </p>
      </div>

      <div className="font-mono text-sm text-ink-soft font-tabular">
        {booking.tickets} &times; {formatInr(booking.ticketPrice)}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span
          className={`font-mono text-sm font-medium font-tabular ${
            isCancelled ? 'text-muted line-through' : 'text-ink'
          }`}
        >
          {formatInr(booking.totalPrice)}
        </span>
        <span
          className={`font-mono text-[11px] uppercase tracking-[0.1em] ${
            isCancelled ? 'text-muted' : 'text-forest'
          }`}
        >
          {booking.status}
        </span>
      </div>

      <div className="md:justify-self-end">
        {booking.canCancel ? (
          <Button
            variant="text"
            onClick={() => onRequestCancel(booking)}
            className="text-danger hover:text-vermilion-deep"
          >
            Cancel booking
          </Button>
        ) : (
          <span className="text-xs text-ink-soft">
            {reason ?? 'Cancellation unavailable'}
          </span>
        )}
      </div>
    </article>
  );
}
