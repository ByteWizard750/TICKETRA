import { useState } from 'react';
import { AdmitStub } from '../../components/AdmitStub';
import { Button } from '../../components/Button';
import { ErrorPanel } from '../../components/ErrorPanel';
import { QuantityStepper } from '../../components/QuantityStepper';
import type { EventResponse } from '../../lib/api/types';
import { eventStatus, isBookDisabled } from '../../lib/derive';
import { errorCopy } from '../../lib/errorCopy';
import { formatInr, formatPaise, totalPaise } from '../../lib/format/money';
import { useBookingMutation } from './useBookingMutation';

export interface ReservePanelProps {
  event: EventResponse;
  now: Date;
}

export function ReservePanel({ event, now }: ReservePanelProps) {
  const [quantity, setQuantity] = useState(1);

  const maxSelectable = Math.max(1, event.seatsAvailable);
  const effectiveQuantity = Math.max(1, Math.min(maxSelectable, quantity));

  const {
    reserve,
    resetBookingState,
    isPending,
    error,
    validationError,
    confirmedBooking,
  } = useBookingMutation({
    eventId: event.id,
    onClampQuantity: (available) => setQuantity(Math.max(1, available)),
  });

  const status = eventStatus(event, now);
  const disabled = isBookDisabled(event, now) || isPending;
  const liveTotal = formatPaise(totalPaise(event.ticketPrice, effectiveQuantity));
  const serverCopy = error ? errorCopy(error) : null;

  function handleBookMore() {
    resetBookingState();
    setQuantity(1);
  }

  if (confirmedBooking) {
    return (
      <aside aria-label="Booking confirmation" className="border-t-4 border-ink pt-5">
        <p role="status" className="sr-only">
          Booking confirmed
        </p>
        <AdmitStub booking={confirmedBooking} />
        <div className="mt-4">
          <Button variant="text" onClick={handleBookMore}>
            Book more tickets
          </Button>
        </div>
      </aside>
    );
  }

  return (
    <aside aria-label="Reserve tickets" className="border-t-4 border-ink pt-5">
      <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
        Reserve &middot; {status}
      </p>
      <h2 className="mt-1 font-display text-2xl font-normal text-ink">
        How many tickets?
      </h2>

      <div className="mt-4">
        <QuantityStepper
          value={effectiveQuantity}
          max={event.seatsAvailable}
          disabled={isBookDisabled(event, now) || isPending}
          onChange={setQuantity}
        />
      </div>

      <div className="mt-5 flex items-baseline justify-between gap-3 border-b border-dotted border-ink/40 pb-2 font-mono text-sm font-tabular">
        <span className="text-ink-soft">
          {effectiveQuantity} &times; {formatInr(event.ticketPrice)}
        </span>
        <span className="font-medium text-ink">{liveTotal}</span>
      </div>

      {validationError ? (
        <p role="alert" className="mt-3 font-sans text-xs font-semibold text-danger">
          {validationError}
        </p>
      ) : null}

      {serverCopy ? (
        <div className="mt-4">
          <ErrorPanel
            heading={serverCopy.heading}
            message={serverCopy.message}
            requestId={serverCopy.requestId}
          />
        </div>
      ) : null}

      <div className="mt-5">
        <Button
          variant="primary"
          disabled={disabled}
          onClick={() => reserve(effectiveQuantity)}
          className="w-full"
        >
          {isPending
            ? 'Reserving…'
            : isBookDisabled(event, now)
              ? status === 'SOLD OUT'
                ? 'Sold out'
                : 'Event has started'
              : `Reserve ${effectiveQuantity} ${effectiveQuantity === 1 ? 'ticket' : 'tickets'}`}
        </Button>
      </div>
    </aside>
  );
}
