import { Button } from './Button';

export interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (nextPage: number) => void;
  disabled?: boolean;
  itemLabel?: [string, string];
}

export function Pagination({
  page,
  totalPages,
  total,
  onPageChange,
  disabled = false,
  itemLabel = ['event', 'events'],
}: PaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const countLabel = `${total} ${total === 1 ? itemLabel[0] : itemLabel[1]}`;
  const isFirstPage = page <= 1;
  const isLastPage = page >= safeTotalPages;
  const prevInactive = disabled || isFirstPage;
  const nextInactive = disabled || isLastPage;

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-5"
    >
      <p className="font-mono text-xs uppercase tracking-[0.08em] text-ink-soft font-tabular">
        Page {page} of {safeTotalPages} &middot; {countLabel}
      </p>

      {safeTotalPages > 1 ? (
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            aria-disabled={prevInactive}
            onClick={() => {
              if (!prevInactive) onPageChange(page - 1);
            }}
            className={
              prevInactive
                ? 'border-muted bg-paper text-ink-soft hover:bg-paper cursor-default'
                : undefined
            }
          >
            &larr; Previous
          </Button>
          <Button
            variant="outline"
            aria-disabled={nextInactive}
            onClick={() => {
              if (!nextInactive) onPageChange(page + 1);
            }}
            className={
              nextInactive
                ? 'border-muted bg-paper text-ink-soft hover:bg-paper cursor-default'
                : undefined
            }
          >
            Next &rarr;
          </Button>
        </div>
      ) : null}
    </nav>
  );
}
