/**
 * Hook for loading LOST timeline data.
 *
 * Static weeks live in the JSON files (hand-written up to 13-dic-2026). Newer
 * weeks come live from /api/timeline: zerobot copies Adrián's posts in the
 * $ZERO Discord (#sunday-recaps, #announcements) and turns them into weeks.
 * Same origin (nginx of adrianzero.com → zerobot), so no CORS and no
 * zerothetoken.com. If the API fails, the static weeks still show.
 */

import { useState, useEffect } from 'react';
import type { LostData, Week } from '../types/lost.types';

export type YearWeek = Week & { year: string };

const LIVE_URL = '/api/timeline';

// Static weeks keep the year of their file (lost-data-2025.json holds weeks
// dated 2024 but has always been shown as «2025»); live weeks use their date.
function withYear(weeks: Week[], year?: string): YearWeek[] {
  return weeks.map((w) => ({ ...w, year: year ?? w.date.slice(0, 4) }));
}

export function useLostData() {
  const [staticWeeks, setStaticWeeks] = useState<YearWeek[]>([]);
  const [liveWeeks, setLiveWeeks] = useState<YearWeek[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    Promise.all([import('../data/lost-data-2025.json'), import('../data/lost-data-2026.json')])
      .then(([data25, data26]) => {
        if (cancelled) return;
        const d25 = (data25.default || data25) as LostData;
        const d26 = (data26.default || data26) as LostData;
        setStaticWeeks([...withYear(d25.weeks, '2025'), ...withYear(d26.weeks, '2026')]);
      })
      .catch((error) => console.error('Error loading LOST data:', error))
      .finally(() => !cancelled && setIsLoading(false));

    fetch(LIVE_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { weeks?: Week[] } | null) => {
        if (!cancelled && Array.isArray(body?.weeks)) setLiveWeeks(withYear(body.weeks));
      })
      .catch(() => {
        /* live timeline is optional */
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Live weeks only extend the timeline: anything on or before the last
  // hand-written week is already covered by the JSON files.
  const lastStatic = staticWeeks.reduce((m, w) => (w.date > m ? w.date : m), '');
  const weeks = [...staticWeeks, ...liveWeeks.filter((w) => w.date > lastStatic)].sort((a, b) =>
    a.date < b.date ? -1 : 1,
  );
  const years = [...new Set(weeks.map((w) => w.year))].sort();

  return { weeks, years, isLoading };
}
