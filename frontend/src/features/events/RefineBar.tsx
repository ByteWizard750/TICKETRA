import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import type { EventCategory } from '../../lib/api/types';
import { validateFilterRanges } from '../../lib/validation';
import {
  CATEGORY_OPTIONS,
  EMPTY_FILTERS,
  formatFilterSummary,
  hasActiveFilters,
  type FilterValues,
} from './eventFilters';

export interface RefineBarProps {
  filters: FilterValues;
  onApply: (next: FilterValues) => void;
  onClear: () => void;
}

export function RefineBar({ filters, onApply, onClear }: RefineBarProps) {
  const [draft, setDraft] = useState<FilterValues>(filters);
  const [validationError, setValidationError] = useState<string | null>(null);

  function applyFilters(candidate: FilterValues) {
    const err = validateFilterRanges({
      minPrice: candidate.minPrice,
      maxPrice: candidate.maxPrice,
      dateFrom: candidate.dateFrom,
      dateTo: candidate.dateTo,
    });
    if (err) {
      setValidationError(err);
      return;
    }
    setValidationError(null);
    onApply(candidate);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    applyFilters(draft);
  }

  function handleCategoryClick(category: EventCategory | '') {
    const next = { ...draft, category };
    setDraft(next);
    applyFilters(next);
  }

  function handleClear() {
    setDraft(EMPTY_FILTERS);
    setValidationError(null);
    onClear();
  }

  const active = hasActiveFilters(filters);
  const summary = active ? formatFilterSummary(filters) : '';

  return (
    <section aria-label="Search and refine events" className="border-b border-ink/25 py-6">
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Field
            id="filter-name"
            label="Event name"
            placeholder="Event name"
            value={draft.name}
            onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
          />
          <Field
            id="filter-venue"
            label="Venue"
            placeholder="Any venue"
            value={draft.venue}
            onChange={(e) => setDraft((d) => ({ ...d, venue: e.target.value }))}
          />
          <Field
            id="filter-from"
            label="From"
            type="date"
            value={draft.dateFrom}
            onChange={(e) => setDraft((d) => ({ ...d, dateFrom: e.target.value }))}
          />
          <Field
            id="filter-to"
            label="To"
            type="date"
            value={draft.dateTo}
            onChange={(e) => setDraft((d) => ({ ...d, dateTo: e.target.value }))}
          />
          <Field
            id="filter-min-price"
            label="Min price"
            type="number"
            min="0"
            step="1"
            placeholder="₹"
            value={draft.minPrice}
            onChange={(e) => setDraft((d) => ({ ...d, minPrice: e.target.value }))}
          />
          <Field
            id="filter-max-price"
            label="Max price"
            type="number"
            min="0"
            step="1"
            placeholder="₹"
            value={draft.maxPrice}
            onChange={(e) => setDraft((d) => ({ ...d, maxPrice: e.target.value }))}
          />
        </div>

        {validationError ? (
          <p role="alert" className="font-sans text-xs font-semibold text-danger">
            {validationError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-4" role="group" aria-label="Category">
            {CATEGORY_OPTIONS.map((opt) => {
              const selected = draft.category === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleCategoryClick(opt.value)}
                  className={`min-h-[44px] border-b-2 pb-1 font-sans text-sm transition-colors ${
                    selected
                      ? 'border-ink font-semibold text-ink'
                      : 'border-transparent text-ink-soft hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            {active ? (
              <Button variant="text" onClick={handleClear}>
                Clear
              </Button>
            ) : null}
            <Button type="submit" variant="outline">
              Apply filters
            </Button>
          </div>
        </div>

        {summary ? (
          <p className="font-sans text-xs text-ink-soft">{summary}</p>
        ) : null}
      </form>
    </section>
  );
}
