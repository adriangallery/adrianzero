/**
 * Hook for filtering events based on weeks or year selection
 */

import { useMemo } from 'react';
import { useLostStore } from '../store/lostStore';
import { useLostData } from './useLostData';
import type { Event } from '../types/lost.types';

export function useEventFiltering() {
  const { selectedWeeks, selectedYear } = useLostStore();
  const { weeks, years, isLoading } = useLostData();

  const events = useMemo(() => {
    if (isLoading || weeks.length === 0) return [];

    // Year view: all events of the selected year (or every year), oldest first
    if (selectedYear) {
      return weeks
        .filter((w) => selectedYear === 'all' || w.year === selectedYear)
        .flatMap((w) => w.events);
    }

    // Week view: events from the most recent N weeks, newest first
    const recent = [...weeks].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, selectedWeeks);
    return recent.flatMap((w): Event[] => w.events);
  }, [weeks, selectedWeeks, selectedYear, isLoading]);

  return { events, years, isLoading };
}
