import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/Button';
import { ErrorPanel } from '../../components/ErrorPanel';
import { PageHeading } from '../../components/PageHeading';
import { Skeleton } from '../../components/Skeleton';
import type { BookingResponse } from '../../lib/api/types';
import { bookingTab, type BookingTab } from '../../lib/derive';
import { errorCopy } from '../../lib/errorCopy';
import { BookingRow } from './BookingRow';
import { CancelDialog } from './CancelDialog';
import { useCancelBooking, useMyBookings } from './bookingHooks';

type FilterTab = 'all' | BookingTab;

const TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past' },
  { id: 'cancelled', label: 'Cancelled' },
];

export function MyBookingsPage() {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [cancelTarget, setCancelTarget] = useState<BookingResponse | null>(null);

  const query = useMyBookings();
  const cancelMutation = useCancelBooking();

  const bookings = query.data ?? [];
  const now = new Date();

  const counts: Record<FilterTab, number> = {
    all: bookings.length,
    upcoming: 0,
    past: 0,
    cancelled: 0,
  };

  for (const booking of bookings) {
    counts[bookingTab(booking, now)] += 1;
  }

  const visibleBookings =
    activeTab === 'all'
      ? bookings
      : bookings.filter((booking) => bookingTab(booking, now) === activeTab);

  function handleOpenCancel(booking: BookingResponse) {
    cancelMutation.reset();
    setCancelTarget(booking);
  }

  function handleCloseCancel() {
    if (cancelMutation.isPending) return;
    cancelMutation.reset();
    setCancelTarget(null);
  }

  function handleConfirmCancel(bookingId: string) {
    cancelMutation.mutate(bookingId, {
      onSuccess: () => {
        setCancelTarget(null);
      },
    });
  }

  return (
    <section className="py-8 md:py-10">
      <PageHeading title="My Bookings" size="xl" />

      <div className="mt-6 border-t-2 border-ink pt-3">
        <div className="flex flex-wrap items-center gap-6 border-b border-ink/25" role="tablist" aria-label="Filter bookings">
          {TABS.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] border-b-2 pb-2 font-sans text-sm transition-colors ${
                  selected
                    ? 'border-ink font-semibold text-ink'
                    : 'border-transparent text-ink-soft hover:text-ink'
                }`}
              >
                {tab.label} ({counts[tab.id]})
              </button>
            );
          })}
        </div>
      </div>

      {query.isLoading ? (
        <div className="py-8">
          <Skeleton rows={5} label="Loading your bookings" />
        </div>
      ) : query.isError ? (
        <div className="py-8">
          {(() => {
            const copy = errorCopy(query.error);
            return (
              <ErrorPanel
                heading={copy.heading}
                message={copy.message}
                requestId={copy.requestId}
                action={
                  <Button variant="outline" onClick={() => void query.refetch()}>
                    Retry
                  </Button>
                }
              />
            );
          })()}
        </div>
      ) : bookings.length === 0 ? (
        <div className="border-b border-ink/20 py-14 text-center">
          <p className="font-display text-2xl text-ink">
            You haven&apos;t booked any tickets yet.
          </p>
          <p className="mt-2 text-sm text-ink-soft">
            Browse the programme to reserve seats for an upcoming event.
          </p>
          <div className="mt-5">
            <Link
              to="/"
              className="inline-block border-b border-ink pb-0.5 text-sm font-medium text-ink hover:border-vermilion-deep hover:text-vermilion-deep"
            >
              Browse programme &rarr;
            </Link>
          </div>
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className="border-b border-ink/20 py-12 text-center">
          <p className="font-display text-xl text-ink">
            No {activeTab} bookings.
          </p>
        </div>
      ) : (
        <div>
          {visibleBookings.map((booking) => (
            <BookingRow
              key={booking.id}
              booking={booking}
              onRequestCancel={handleOpenCancel}
            />
          ))}
        </div>
      )}

      <CancelDialog
        booking={cancelTarget}
        open={cancelTarget !== null}
        pending={cancelMutation.isPending}
        error={cancelMutation.error}
        onClose={handleCloseCancel}
        onConfirm={handleConfirmCancel}
      />
    </section>
  );
}
