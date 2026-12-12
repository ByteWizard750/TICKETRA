import { Link } from 'react-router';
import type { BookingResponse } from '../lib/api/types';
import { bookingRef } from '../lib/derive';
import { formatEventTime, formatShortDate } from '../lib/format/datetime';
import { formatInr } from '../lib/format/money';

export interface AdmitStubProps {
  booking: BookingResponse;
}

export function AdmitStub({ booking }: AdmitStubProps) {
  const refCode = bookingRef(booking.id);

  return (
    <article
      aria-label="Admission stub"
      className="mt-6 grid grid-cols-[1fr_56px] border border-ink bg-paper-deep/60 text-ink"
    >
      <div className="border-r border-dashed border-ink p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-ink-soft font-tabular">
            ADMIT {booking.tickets}
          </p>
          <span className="border border-vermilion-deep px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-vermilion-deep">
            {booking.status}
          </span>
        </div>

        <h3 className="mt-2 font-display text-2xl font-normal leading-tight text-ink">
          {booking.event.name}
        </h3>

        <p className="mt-1.5 text-sm text-ink-soft">
          {formatShortDate(booking.event.dateTime)}, {formatEventTime(booking.event.dateTime)}{' '}
          &middot; {booking.event.venue}
        </p>

        <p className="mt-3 font-mono text-xs text-ink font-tabular">
          Ref {refCode} &middot; Total {formatInr(booking.totalPrice)}
        </p>

        <div className="mt-4">
          <Link
            to="/bookings"
            className="inline-block border-b border-ink pb-0.5 text-sm font-medium text-ink transition-colors hover:border-vermilion-deep hover:text-vermilion-deep"
          >
            View in My Bookings &rarr;
          </Link>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="flex items-center justify-center bg-paper-deep font-mono text-[11px] uppercase tracking-[0.18em] text-ink-soft"
        style={{ writingMode: 'vertical-rl' }}
      >
        ADMIT {booking.tickets}
      </div>
    </article>
  );
}
