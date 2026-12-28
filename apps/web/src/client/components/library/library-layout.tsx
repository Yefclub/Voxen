import { useState } from 'react';
import { useI18n } from '../../lib/i18n';

const KEY = 'voxen:library-layout';
export type LibraryLayout = 'list' | 'grid';

export function useLibraryLayout(): [LibraryLayout, (next: LibraryLayout) => void] {
  const [layout, setLayout] = useState<LibraryLayout>(() => {
    try {
      return localStorage.getItem(KEY) === 'grid' ? 'grid' : 'list';
    } catch {
      return 'list';
    }
  });
  return [
    layout,
    (next) => {
      setLayout(next);
      try {
        localStorage.setItem(KEY, next);
      } catch {
        /* Keep the current view in memory. */
      }
    },
  ];
}

export function LibraryLayoutControl({
  layout,
  onChange,
}: {
  layout: LibraryLayout;
  onChange: (next: LibraryLayout) => void;
}): React.ReactElement {
  const { t } = useI18n();
  return (
    <div
      role="group"
      aria-label={t('library.layout')}
      className="ml-auto inline-flex rounded-lg bg-[var(--color-app-surface)] p-0.5"
    >
      {(['list', 'grid'] as const).map((id) => {
        const label = t(id === 'list' ? 'library.listView' : 'library.gridView');
        return (
          <button
            key={id}
            type="button"
            aria-pressed={id === layout}
            aria-label={label}
            title={label}
            onClick={() => onChange(id)}
            className="grid h-10 w-11 place-items-center rounded-md text-[var(--color-app-muted)] transition-colors hover:text-[var(--color-app-fg)] aria-pressed:bg-[var(--color-app-bg-elevated)] aria-pressed:text-[var(--color-accent-primary)] aria-pressed:ring-1 aria-pressed:ring-[var(--color-app-border)] motion-reduce:transition-none"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {id === 'list' ? (
                <path d="M3 4h1m3 0h10M3 10h1m3 0h10M3 16h1m3 0h10" />
              ) : (
                <path d="M2 2h6v6H2zM12 2h6v6h-6zM2 12h6v6H2zM12 12h6v6h-6z" />
              )}
            </svg>
          </button>
        );
      })}
    </div>
  );
}
