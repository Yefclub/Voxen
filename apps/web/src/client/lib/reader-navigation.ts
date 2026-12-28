import { useLocation, type Location } from 'react-router-dom';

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
  return useLocation().state;
}

/** Section and passage jumps stay on the same document. A native hash change
 * loses the history index required to block Back while a note is saving. */
export function readerAnchor({ pathname, search, state }: Location, hash: string) {
  return {
    to: { pathname, search, hash },
    state,
    replace: true,
    preventScrollReset: true,
  };
}
