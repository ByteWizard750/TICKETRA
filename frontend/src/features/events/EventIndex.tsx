import type { EventResponse } from '../../lib/api/types';
import { formatEventDate } from '../../lib/format/datetime';
import { EventRow } from './EventRow';

export interface EventIndexProps {
  items: EventResponse[];
  now: Date;
}

function localDateKey(iso: string): string {
  const d = new Date(iso);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function EventIndex({ items, now }: EventIndexProps) {
  const groups: Array<{ key: string; label: string; events: EventResponse[] }> = [];

  for (const item of items) {
    const key = localDateKey(item.dateTime);
    const existing = groups[groups.length - 1];
    if (existing && existing.key === key) {
      existing.events.push(item);
    } else {
      groups.push({
        key,
        label: formatEventDate(item.dateTime),
        events: [item],
      });
    }
  }

  return (
    <div className="mt-6 space-y-8">
      {groups.map((group) => (
        <section key={group.key} aria-label={group.label}>
          <h3 className="bg-ink px-3 py-1.5 font-mono text-xs uppercase tracking-[0.12em] text-paper">
            {group.label}
          </h3>
          <div>
            {group.events.map((event) => (
              <EventRow key={event.id} event={event} now={now} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
