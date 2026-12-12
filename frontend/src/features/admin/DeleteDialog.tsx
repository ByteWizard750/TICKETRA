import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { ErrorPanel } from '../../components/ErrorPanel';
import { ApiError } from '../../lib/api/errors';
import { deleteEvent } from '../../lib/api/events';
import { queryKeys } from '../../lib/api/queryKeys';
import type { EventResponse } from '../../lib/api/types';
import { errorCopy } from '../../lib/errorCopy';

export interface DeleteDialogProps {
  event: EventResponse | null;
  open: boolean;
  onClose: () => void;
}

export function DeleteDialog({ event, open, onClose }: DeleteDialogProps) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (id: string) => deleteEvent(id),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.events.detail(res.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.audit.all });
      onClose();
    },
    onError: (err) => {
      if (
        err instanceof ApiError &&
        (err.status === 404 || err.code === 'EVENT_NOT_FOUND')
      ) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
      }
    },
  });

  if (!event) {
    return null;
  }

  function handleClose() {
    if (mutation.isPending) return;
    mutation.reset();
    onClose();
  }

  const serverCopy = mutation.error ? errorCopy(mutation.error) : null;

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      titleId={`delete-dialog-${event.id}`}
      title={`Delete ${event.name}?`}
      mobileSheet
    >
      <p className="font-mono text-xs uppercase tracking-[0.08em] text-muted">
        {event.code} &middot; {event.venue}
      </p>
      <p className="mt-3 text-[15px] text-ink-soft">
        This removes the event from public listings. This can&apos;t be undone.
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
        <Button variant="outline" disabled={mutation.isPending} onClick={handleClose}>
          Keep event
        </Button>
        <Button
          variant="danger"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate(event.id)}
        >
          {mutation.isPending ? 'Deleting…' : 'Delete event'}
        </Button>
      </div>
    </Dialog>
  );
}
