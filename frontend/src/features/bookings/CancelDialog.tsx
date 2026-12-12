import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { ErrorPanel } from '../../components/ErrorPanel';
import type { BookingResponse } from '../../lib/api/types';
import { errorCopy } from '../../lib/errorCopy';

export interface CancelDialogProps {
  booking: BookingResponse | null;
  open: boolean;
  pending: boolean;
  error: unknown;
  onClose: () => void;
  onConfirm: (bookingId: string) => void;
}

export function CancelDialog({
  booking,
  open,
  pending,
  error,
  onClose,
  onConfirm,
}: CancelDialogProps) {
  if (!booking) {
    return null;
  }

  const ticketWord = booking.tickets === 1 ? 'ticket' : 'tickets';
  const title = `Cancel ${booking.tickets} ${ticketWord} for ${booking.event.name}?`;
  const serverCopy = error ? errorCopy(error) : null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      titleId={`cancel-dialog-${booking.id}`}
      title={title}
    >
      <p className="text-[15px] text-ink-soft">
        The seats return to sale. This can&apos;t be undone.
      </p>

      {serverCopy ? (
        <div className="mt-4">
          <ErrorPanel
            heading={serverCopy.heading}
            message={serverCopy.message}
            requestId={serverCopy.requestId}
          />
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
        <Button variant="outline" disabled={pending} onClick={onClose}>
          Keep booking
        </Button>
        <Button
          variant="danger"
          disabled={pending}
          onClick={() => onConfirm(booking.id)}
        >
          {pending ? 'Cancelling…' : 'Cancel booking'}
        </Button>
      </div>
    </Dialog>
  );
}
