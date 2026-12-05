'use client';
import { useEffect, useState } from 'react';

/* Story sponsors: the 8 paid slide slots, fetched once per page load. */
let slotsPromise = null;
export function useStorySponsors() {
  const [list, setList] = useState(null);
  useEffect(() => {
    slotsPromise ??= fetch('/api/sponsor/slots').then((r) => r.json()).catch(() => null);
    slotsPromise.then((d) => d && setList(d.slots.map((x) => (x.status === 'sold' ? x.sponsor : null))));
  }, []);
  return list;
}
