import { useNavigate } from 'react-router';
import { Button } from '../../components/Button';
import { CategoryPlate } from '../../components/CategoryPlate';
import { StatusWord } from '../../components/StatusWord';
import type { EventResponse } from '../../lib/api/types';
import { eventStatus } from '../../lib/derive';
import { formatEventDate, formatEventTime } from '../../lib/format/datetime';
import { formatInr } from '../../lib/format/money';
import { CATEGORY_LABELS } from './eventFilters';

export interface LeadStoryProps {
  event: EventResponse;
  now: Date;
}

export function LeadStory({ event, now }: LeadStoryProps) {
  const navigate = useNavigate();
  const status = eventStatus(event, now);

  return (
    <section
      aria-label="Lead event"
      className="border-b-2 border-ink py-8 md:py-10"
    >
      <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-[1.35fr_1fr] md:gap-12">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
            Lead &middot; {CATEGORY_LABELS[event.category]} &middot; {event.code}
          </p>

          <h2 className="mt-2 font-display text-[clamp(2.5rem,5.5vw,4.25rem)] font-normal leading-[0.96] tracking-[-0.02em] text-ink text-balance">
            {event.name}
          </h2>

          <p className="mt-3 text-[16px] text-ink-soft">
            {formatEventDate(event.dateTime)}, {formatEventTime(event.dateTime)}, at{' '}
            <span className="font-medium text-ink">{event.venue}</span>
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <span className="font-mono text-base font-medium text-ink font-tabular">
              {formatInr(event.ticketPrice)}
            </span>
            <StatusWord status={status} />
            <span className="font-mono text-xs text-ink-soft font-tabular">
              {event.seatsAvailable} of {event.totalSeats} remain
            </span>
          </div>

          <div className="mt-6">
            <Button variant="primary" onClick={() => navigate(`/events/${event.id}`)}>
              Reserve tickets &rarr;
            </Button>
          </div>
        </div>

        <CategoryPlate
          code={event.code}
          category={event.category}
          seatsAvailable={event.seatsAvailable}
          totalSeats={event.totalSeats}
          dateTime={event.dateTime}
        />
      </div>
    </section>
  );
}
