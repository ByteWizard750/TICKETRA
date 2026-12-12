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

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-ink pt-5"
    >
      <p className="font-mono text-xs uppercase tracking-[0.08em] text-ink-soft font-tabular">
        Page {page} of {safeTotalPages} &middot; {countLabel}
      </p>

      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          &larr; Previous
        </Button>
        <Button
          variant="outline"
          disabled={disabled || page >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next &rarr;
        </Button>
      </div>
    </nav>
  );
}
