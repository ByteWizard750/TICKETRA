import { Link } from 'react-router';
import { Button } from '../../components/Button';
import { StatusWord } from '../../components/StatusWord';
import type { EventResponse } from '../../lib/api/types';
import { eventStatus } from '../../lib/derive';
import { formatEventTime, formatShortDate } from '../../lib/format/datetime';
import { formatInr } from '../../lib/format/money';
import { CATEGORY_LABELS } from '../events/eventFilters';

export interface AdminEventLedgerProps {
  items: EventResponse[];
  now: Date;
  onAddSeats?: (event: EventResponse) => void;
  onDelete?: (event: EventResponse) => void;
}

export function AdminEventLedger({
  items,
  now,
  onAddSeats,
  onDelete,
}: AdminEventLedgerProps) {
  return (
    <div className="mt-6">
      {/* Desktop ruled ledger table */}
      <div className="hidden md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b-2 border-ink font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
              <th className="py-3 pr-4 font-normal">Code</th>
              <th className="py-3 pr-4 font-normal">Event</th>
              <th className="py-3 pr-4 font-normal">Date</th>
              <th className="py-3 pr-4 font-normal">Seats</th>
              <th className="py-3 pr-4 font-normal">Price</th>
              <th className="py-3 pr-4 font-normal">Status</th>
              <th className="py-3 text-right font-normal">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((event) => {
              const status = eventStatus(event, now);
              return (
                <tr key={event.id} className="border-b border-ink/20 align-middle">
                  <td className="py-4 pr-4 font-mono text-xs text-ink-soft">
                    {event.code}
                  </td>
                  <td className="py-4 pr-4">
                    <p className="font-display text-lg leading-snug text-ink">
                      {event.name}
                    </p>
                    <p className="text-xs text-ink-soft">
                      {event.venue} &middot; {CATEGORY_LABELS[event.category]}
                    </p>
                  </td>
                  <td className="py-4 pr-4 font-mono text-xs text-ink font-tabular">
                    <div>{formatShortDate(event.dateTime)}</div>
                    <div className="text-ink-soft">{formatEventTime(event.dateTime)}</div>
                  </td>
                  <td className="py-4 pr-4 font-mono text-xs text-ink font-tabular">
                    {event.seatsAvailable} / {event.totalSeats}
                  </td>
                  <td className="py-4 pr-4 font-mono text-sm text-ink font-tabular">
                    {formatInr(event.ticketPrice)}
                  </td>
                  <td className="py-4 pr-4">
                    <StatusWord status={status} />
                  </td>
                  <td className="py-4 text-right">
                    <div className="inline-flex items-center gap-3">
                      <Link
                        to={`/admin/events/${event.id}/edit`}
                        className="min-h-[44px] inline-flex items-center px-1 text-sm font-medium text-ink underline underline-offset-4 hover:text-vermilion-deep"
                      >
                        Edit
                      </Link>
                      <Button
                        variant="text"
                        onClick={() => onAddSeats?.(event)}
                      >
                        Add Seats
                      </Button>
                      <Link
                        to={`/admin/audit?entityType=EVENT&entityId=${event.id}`}
                        className="min-h-[44px] inline-flex items-center px-1 text-sm font-medium text-ink underline underline-offset-4 hover:text-vermilion-deep"
                      >
                        History
                      </Link>
                      <Button
                        variant="text"
                        onClick={() => onDelete?.(event)}
                        className="text-danger hover:text-vermilion-deep"
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile stacked entries */}
      <div className="space-y-4 md:hidden">
        {items.map((event) => {
          const status = eventStatus(event, now);
          return (
            <article
              key={event.id}
              className="border border-ink/30 border-t-2 border-t-ink bg-paper p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">
                    {event.code} &middot; {CATEGORY_LABELS[event.category]}
                  </p>
                  <h3 className="mt-1 font-display text-xl text-ink">{event.name}</h3>
                  <p className="text-xs text-ink-soft">{event.venue}</p>
                </div>
                <StatusWord status={status} />
              </div>

              <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-ink/20 pt-3 font-mono text-xs font-tabular">
                <div>
                  <dt className="text-[10px] uppercase text-muted">Date</dt>
                  <dd className="mt-0.5 text-ink">
                    {formatShortDate(event.dateTime)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase text-muted">Seats</dt>
                  <dd className="mt-0.5 text-ink">
                    {event.seatsAvailable} / {event.totalSeats}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase text-muted">Price</dt>
                  <dd className="mt-0.5 text-ink">{formatInr(event.ticketPrice)}</dd>
                </div>
              </dl>

              <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-ink/20 pt-2">
                <Link
                  to={`/admin/events/${event.id}/edit`}
                  className="min-h-[44px] inline-flex items-center text-sm font-medium text-ink underline underline-offset-4"
                >
                  Edit
                </Link>
                <Button variant="text" onClick={() => onAddSeats?.(event)}>
                  Add Seats
                </Button>
                <Link
                  to={`/admin/audit?entityType=EVENT&entityId=${event.id}`}
                  className="min-h-[44px] inline-flex items-center text-sm font-medium text-ink underline underline-offset-4"
                >
                  History
                </Link>
                <Button
                  variant="text"
                  onClick={() => onDelete?.(event)}
                  className="text-danger"
                >
                  Delete
                </Button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
