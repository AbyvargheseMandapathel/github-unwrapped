'use client';
import { useEffect } from 'react';

/** Removes query parameters from the address bar (e.g. the buyer's email Dodo adds on return). */
export default function CleanUrl() {
  useEffect(() => {
    if (location.search) history.replaceState(null, '', location.pathname + location.hash);
  }, []);
  return null;
}
