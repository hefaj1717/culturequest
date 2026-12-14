import { useState } from 'react';

import { useDebouncedValue } from '@/lib/useDebouncedValue';

import { activeFilterCount, NO_FILTERS, toSearchParams, type EventFilters } from './logic';

export const SEARCH_DEBOUNCE_MS = 300;

/** Search text and filter chips of Odkrywaj, turned into server params (typing debounced). */
export function useDiscoverSearch(now: Date) {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<EventFilters>(NO_FILTERS);
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);

  return {
    query,
    setQuery,
    filters,
    setFilters,
    params: toSearchParams(filters, debouncedQuery, now),
    narrowed: activeFilterCount(filters) > 0 || query.trim() !== '',
    clear: () => {
      setFilters(NO_FILTERS);
      setQuery('');
    },
  };
}
