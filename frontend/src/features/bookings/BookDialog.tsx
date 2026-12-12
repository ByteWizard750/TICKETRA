import { useState } from 'react';
import { AdmitStub } from '../../components/AdmitStub';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { ErrorPanel } from '../../components/ErrorPanel';
import { QuantityStepper } from '../../components/QuantityStepper';
import type { EventResponse } from '../../lib/api/types';
import { isBookDisabled } from '../../lib/derive';
import { errorCopy } from '../../lib/errorCopy';
import { formatEventDate, formatEventTime } from '../../lib/format/datetime';
import { formatInr, formatPaise, totalPaise } from '../../lib/format/money';
import { useBookingMutation } from './useBookingMutation';

export interface BookDialogProps {
  event: EventResponse;
  open: boolean;
  onClose: () => void;
}

export function BookDialog({ event, open, onClose }: BookDialogProps) {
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

  const now = new Date();
  const disabled = isBookDisabled(event, now) || isPending;
  const liveTotal = formatPaise(totalPaise(event.ticketPrice, effectiveQuantity));
  const serverCopy = error ? errorCopy(error) : null;

  function handleClose() {
    resetBookingState();
    setQuantity(1);
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      titleId={`book-dialog-title-${event.id}`}
      title={event.name}
    >
      <p className="text-sm text-ink-soft">
        {formatEventDate(event.dateTime)}, {formatEventTime(event.dateTime)} &middot;{' '}
        {event.venue}
      </p>

      {confirmedBooking ? (
        <AdmitStub booking={confirmedBooking} />
      ) : (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">
                How many tickets?
              </p>
              <p className="mt-0.5 font-mono text-xs text-ink-soft font-tabular">
                {event.seatsAvailable} seats available
              </p>
            </div>
            <QuantityStepper
              value={effectiveQuantity}
              max={event.seatsAvailable}
              disabled={disabled}
              onChange={setQuantity}
            />
          </div>

          <div className="flex items-baseline justify-between border-b border-dotted border-ink/40 pb-2 font-mono text-sm font-tabular">
            <span className="text-ink-soft">
              {effectiveQuantity} &times; {formatInr(event.ticketPrice)}
            </span>
            <span className="font-medium text-ink">{liveTotal}</span>
          </div>

          {validationError ? (
            <p role="alert" className="font-sans text-xs font-semibold text-danger">
              {validationError}
            </p>
          ) : null}

          {serverCopy ? (
            <ErrorPanel
              heading={serverCopy.heading}
              message={serverCopy.message}
              requestId={serverCopy.requestId}
            />
          ) : null}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <Button variant="outline" disabled={isPending} onClick={handleClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={disabled}
              onClick={() => reserve(effectiveQuantity)}
            >
              {isPending
                ? 'Reserving…'
                : `Reserve ${effectiveQuantity} ${effectiveQuantity === 1 ? 'ticket' : 'tickets'}`}
            </Button>
          </div>
        </div>
      )}
    </Dialog>
  );
}
