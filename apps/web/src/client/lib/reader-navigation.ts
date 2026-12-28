import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

/** Only accept the library route and its query string from navigation state. */
export function libraryReturnTo(value: unknown): string {
  return typeof value === 'string' && /^\/transcricoes(?:\?[^#]*)?$/.test(value)
    ? value
    : '/transcricoes';
}

export function useReaderState(): {
  libraryReturnTo?: unknown;
  capture?: { warnings?: unknown };
} | null {
  const location = useLocation();
  // Native hash links create a history entry without React Router state.
  // Keep the document's search origin and capture warnings across those jumps.
  const [entry, setEntry] = useState(location);
  useEffect(() => {
    if (!location.hash || location.state || location.pathname !== entry.pathname) {
      setEntry(location);
    }
  }, [entry.pathname, location]);
  if (location.state || !location.hash || entry.pathname !== location.pathname)
    return location.state;
  return entry.state;
}
