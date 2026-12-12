import type { SearchEventsParams } from '../../lib/api/events';
import type { EventCategory } from '../../lib/api/types';
import { endOfLocalDayIso, startOfLocalDayIso } from '../../lib/format/datetime';

export interface FilterValues {
  name: string;
  venue: string;
  category: EventCategory | '';
  dateFrom: string;
  dateTo: string;
  minPrice: string;
  maxPrice: string;
}

export const EMPTY_FILTERS: FilterValues = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPrice: '',
  maxPrice: '',
};

export const CATEGORY_OPTIONS: Array<{ label: string; value: EventCategory | '' }> = [
  { label: 'All', value: '' },
  { label: 'Concert', value: 'CONCERT' },
  { label: 'Conference', value: 'CONFERENCE' },
  { label: 'Sports', value: 'SPORTS' },
  { label: 'Theatre', value: 'THEATRE' },
  { label: 'Other', value: 'OTHER' },
];

export const CATEGORY_LABELS: Record<EventCategory, string> = {
  CONCERT: 'Concert',
  CONFERENCE: 'Conference',
  SPORTS: 'Sports',
  THEATRE: 'Theatre',
  OTHER: 'Other',
};

const VALID_CATEGORIES = new Set<string>(['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER']);

export function readFiltersFromSearchParams(params: URLSearchParams): FilterValues {
  const rawCat = (params.get('category') ?? '').trim().toUpperCase();
  const category = VALID_CATEGORIES.has(rawCat) ? (rawCat as EventCategory) : '';

  return {
    name: params.get('name') ?? '',
    venue: params.get('venue') ?? '',
    category,
    dateFrom: params.get('dateFrom') ?? '',
    dateTo: params.get('dateTo') ?? '',
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
  };
}

export function readPageFromSearchParams(params: URLSearchParams): number {
  const raw = Number(params.get('page'));
  if (!Number.isInteger(raw) || raw < 1) {
    return 1;
  }
  return raw;
}

export function hasActiveFilters(filters: FilterValues): boolean {
  return Boolean(
    filters.name.trim() ||
      filters.venue.trim() ||
      filters.category ||
      filters.dateFrom ||
      filters.dateTo ||
      filters.minPrice.trim() ||
      filters.maxPrice.trim(),
  );
}

export function buildSearchParams(
  filters: FilterValues,
  page: number,
  limit = 12,
): SearchEventsParams {
  const query: SearchEventsParams = { page, limit };

  const name = filters.name.trim();
  const venue = filters.venue.trim();
  if (name) query.name = name;
  if (venue) query.venue = venue;
  if (filters.category) query.category = filters.category;
  if (filters.dateFrom) query.dateFrom = startOfLocalDayIso(filters.dateFrom);
  if (filters.dateTo) query.dateTo = endOfLocalDayIso(filters.dateTo);

  const minTrimmed = filters.minPrice.trim();
  if (minTrimmed !== '') {
    const min = Number(minTrimmed);
    if (Number.isFinite(min)) query.minPrice = min;
  }

  const maxTrimmed = filters.maxPrice.trim();
  if (maxTrimmed !== '') {
    const max = Number(maxTrimmed);
    if (Number.isFinite(max)) query.maxPrice = max;
  }

  return query;
}

export function toUrlSearchParams(filters: FilterValues, page: number): URLSearchParams {
  const next = new URLSearchParams();
  if (filters.name.trim()) next.set('name', filters.name.trim());
  if (filters.venue.trim()) next.set('venue', filters.venue.trim());
  if (filters.category) next.set('category', filters.category);
  if (filters.dateFrom) next.set('dateFrom', filters.dateFrom);
  if (filters.dateTo) next.set('dateTo', filters.dateTo);
  if (filters.minPrice.trim()) next.set('minPrice', filters.minPrice.trim());
  if (filters.maxPrice.trim()) next.set('maxPrice', filters.maxPrice.trim());
  if (page > 1) next.set('page', String(page));
  return next;
}

export function formatFilterSummary(filters: FilterValues): string {
  const parts: string[] = [];
  if (filters.category) {
    parts.push(CATEGORY_LABELS[filters.category]);
  }
  if (filters.name.trim()) {
    parts.push(`matching "${filters.name.trim()}"`);
  }
  if (filters.venue.trim()) {
    parts.push(`at ${filters.venue.trim()}`);
  }
  if (filters.dateFrom && filters.dateTo) {
    parts.push(`${filters.dateFrom} to ${filters.dateTo}`);
  } else if (filters.dateFrom) {
    parts.push(`from ${filters.dateFrom}`);
  } else if (filters.dateTo) {
    parts.push(`until ${filters.dateTo}`);
  }
  if (filters.minPrice.trim() && filters.maxPrice.trim()) {
    parts.push(`₹${filters.minPrice.trim()}–₹${filters.maxPrice.trim()}`);
  } else if (filters.minPrice.trim()) {
    parts.push(`from ₹${filters.minPrice.trim()}`);
  } else if (filters.maxPrice.trim()) {
    parts.push(`under ₹${filters.maxPrice.trim()}`);
  }
  return parts.length > 0 ? `Showing ${parts.join(', ')}` : '';
}
