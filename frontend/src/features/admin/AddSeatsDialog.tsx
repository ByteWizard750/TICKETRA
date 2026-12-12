import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { ErrorPanel } from '../../components/ErrorPanel';
import { Field } from '../../components/Field';
import { addSeats } from '../../lib/api/events';
import { queryKeys } from '../../lib/api/queryKeys';
import type { EventResponse } from '../../lib/api/types';
import { errorCopy } from '../../lib/errorCopy';
import { validateSeatsAdd } from '../../lib/validation';

export interface AddSeatsDialogProps {
  event: EventResponse | null;
  open: boolean;
  onClose: () => void;
}

export function AddSeatsDialog({ event, open, onClose }: AddSeatsDialogProps) {
  const queryClient = useQueryClient();
  const [seatsInput, setSeatsInput] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: ({ id, seats }: { id: string; seats: number }) => addSeats(id, seats),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.events.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.audit.all });
      setSeatsInput('');
      setValidationError(null);
      onClose();
    },
  });

  if (!event) {
    return null;
  }

  const parsedSeats = Number(seatsInput);
  const isValidPreview =
    seatsInput.trim() !== '' && validateSeatsAdd(parsedSeats) === null;
  const nextAvailable = isValidPreview
    ? event.seatsAvailable + parsedSeats
    : event.seatsAvailable;
  const nextTotal = isValidPreview ? event.totalSeats + parsedSeats : event.totalSeats;

  function handleClose() {
    if (mutation.isPending) return;
    setSeatsInput('');
    setValidationError(null);
    mutation.reset();
    onClose();
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!event || mutation.isPending) return;

    const num = Number(seatsInput);
    const err =
      seatsInput.trim() === ''
        ? 'Seats to add must be a whole number from 1 to 1,000,000.'
        : validateSeatsAdd(num);

    if (err) {
      setValidationError(err);
      return;
    }

    setValidationError(null);
    mutation.mutate({ id: event.id, seats: num });
  }

  const serverCopy = mutation.error ? errorCopy(mutation.error) : null;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      titleId={`add-seats-dialog-${event.id}`}
      title={`Add seats · ${event.name}`}
      mobileSheet
    >
      <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted">
        {event.code}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-4 border-y border-ink/20 py-3 font-mono text-xs font-tabular">
        <div>
          <p className="text-[10px] uppercase text-muted">Current</p>
          <p className="mt-1 text-sm text-ink">
            {event.seatsAvailable} / {event.totalSeats}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-muted">After adding</p>
          <p className="mt-1 text-sm font-medium text-forest">
            {nextAvailable} / {nextTotal}
          </p>
        </div>
      </div>

      <form noValidate onSubmit={handleSubmit} className="mt-5 space-y-4">
        {serverCopy ? (
          <ErrorPanel
            heading={serverCopy.heading}
            message={serverCopy.message}
            requestId={serverCopy.requestId}
          />
        ) : null}

        <Field
          id="add-seats-input"
          label="Seats to add"
          type="number"
          min="1"
          max="1000000"
          step="1"
          placeholder="50"
          value={seatsInput}
          onChange={(e) => {
            setSeatsInput(e.target.value);
            if (validationError) setValidationError(null);
          }}
          error={validationError}
        />

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Button variant="outline" disabled={mutation.isPending} onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={mutation.isPending}>
            {mutation.isPending ? 'Adding…' : 'Confirm add seats'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
