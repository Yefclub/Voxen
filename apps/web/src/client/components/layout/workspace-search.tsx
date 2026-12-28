import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Search } from '@/components/ui/icons';
import { api } from '../../lib/api';
import { useI18n } from '../../lib/i18n';
import { normalizeLibraryRequestQuery } from '../../lib/library-query-state';
import { resolveTranscriptPreviewSrc } from '../../lib/preview-src';
import { sourceHostname } from '../../lib/source-url';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Skeleton } from '../ui/skeleton';
import { TextInput } from '../ui/text-input';

const copy = {
  'pt-BR': {
    title: 'Buscar na biblioteca',
    trigger: 'Buscar',
    recent: 'Adicionados recentemente',
    results: 'Resultados',
    all: 'Ver todos os resultados',
    library: 'Abrir biblioteca',
    hint: 'Use as setas para navegar e Enter para abrir.',
  },
  en: {
    title: 'Search library',
    trigger: 'Search',
    recent: 'Recently added',
    results: 'Results',
    all: 'View all results',
    library: 'Open library',
    hint: 'Use the arrow keys to navigate and Enter to open.',
  },
};

interface SearchDocument {
  id: string;
  title: string;
  channel: string | null;
  url: string;
  thumbnailUrl: string | null;
}

export function WorkspaceSearch({ collapsed }: { collapsed: boolean }): React.ReactElement {
  const { locale } = useI18n();
  const labels = copy[locale];
  const { pathname } = useLocation();
  const inLibrary = pathname === '/transcricoes';
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // LibrarySearch owns this shortcut when its full search field is available.
    if (inLibrary || open) return;
    const shortcut = (event: globalThis.KeyboardEvent): void => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        event.altKey ||
        event.shiftKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== 'k' ||
        (event.target instanceof Element &&
          event.target.closest(
            'input, textarea, select, [contenteditable], [role="textbox"], [role="menu"], [role="dialog"], [role="alertdialog"]',
          )) ||
        document.querySelector(
          '[aria-modal="true"], dialog[open], [role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]',
        )
      )
        return;
      event.preventDefault();
      setOpen(true);
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, [inLibrary, open]);

  const button = (
    <button
      type="button"
      className="desktop-nav-item desktop-search-trigger h-11 w-full"
      aria-label={labels.title}
      aria-keyshortcuts="Control+k Meta+k"
      title={collapsed ? labels.title : undefined}
      onClick={
        inLibrary
          ? () => {
              const field = document.querySelector<HTMLInputElement>('main input[type="search"]');
              field?.focus();
              field?.select();
            }
          : undefined
      }
    >
      <span className="desktop-nav-icon" aria-hidden="true">
        <Search isAnimated={false} className="h-[18px] w-[18px]" />
      </span>
      <span className="desktop-nav-text" aria-hidden={collapsed || undefined}>
        {labels.trigger}
      </span>
      {!collapsed && (
        <kbd className="desktop-key" aria-hidden="true">
          {/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}
        </kbd>
      )}
    </button>
  );

  if (inLibrary) return button;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{button}</DialogTrigger>
      {open && <SearchPanel onClose={() => setOpen(false)} />}
    </Dialog>
  );
}

function SearchPanel({ onClose }: { onClose: () => void }): React.ReactElement {
  const { locale, t } = useI18n();
  const labels = copy[locale];
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState('');
  const query = normalizeLibraryRequestQuery(value);
  const library = query ? `/transcricoes?${new URLSearchParams({ q: query })}` : '/transcricoes';

  function navigateResults(event: KeyboardEvent<HTMLDivElement>): void {
    if (
      !['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key) ||
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;
    const field = input.current;
    if (event.target !== field && !(event.target instanceof HTMLAnchorElement)) return;
    const links = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>('a[href]'));
    if (event.key === 'Enter') {
      if (event.target === field) {
        event.preventDefault();
        links[0]?.click();
      }
      return;
    }
    event.preventDefault();
    const index = event.target instanceof HTMLAnchorElement ? links.indexOf(event.target) : -1;
    const next =
      event.key === 'ArrowDown' ? index + 1 : index === -1 ? links.length - 1 : index - 1;
    (links[next] ?? field)?.focus();
  }

  function closeOnNavigation(event: MouseEvent<HTMLAnchorElement>): void {
    if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey)
      onClose();
  }

  return (
    <DialogContent
      className="gap-0 border border-[var(--color-app-border)] md:top-[min(15dvh,9rem)] md:max-h-[80dvh] md:max-w-xl md:-translate-y-0 md:rounded-2xl md:p-3"
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        input.current?.focus();
      }}
      onKeyDown={navigateResults}
    >
      <DialogTitle className="sr-only">{labels.title}</DialogTitle>
      <DialogDescription className="sr-only">{labels.hint}</DialogDescription>
      <div className="mr-14 shrink-0">
        <TextInput
          ref={input}
          type="search"
          label={labels.title}
          isLabelHidden
          startIcon={<Search isAnimated={false} className="h-[18px] w-[18px]" />}
          value={value}
          onChange={setValue}
          placeholder={t('library.searchPlaceholder')}
          maxLength={240}
          autoComplete="off"
          hasSpellCheck={false}
          enterKeyHint="search"
          hasClear
        />
      </div>
      <div className="mt-3 min-h-0 overflow-y-auto overscroll-contain">
        <SearchResults
          key={query}
          query={query}
          library={library}
          onNavigate={closeOnNavigation}
          onRetry={() => input.current?.focus()}
        />
      </div>
      <div className="mt-2 shrink-0 border-t border-[var(--color-app-border)] pt-2">
        <Link
          to={library}
          onClick={closeOnNavigation}
          className="flex min-h-11 items-center justify-between rounded-lg px-3 text-sm font-medium text-[var(--color-accent-primary)] hover:bg-[var(--color-accent-primary-soft)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--theme-focus)]"
        >
          {query ? labels.all : labels.library}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </DialogContent>
  );
}

function SearchResults({
  query,
  library,
  onNavigate,
  onRetry,
}: {
  query: string;
  library: string;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>) => void;
  onRetry: () => void;
}): React.ReactElement {
  const { locale, t } = useI18n();
  const labels = copy[locale];
  const [attempt, setAttempt] = useState(0);
  const [results, setResults] = useState<SearchDocument[] | 'error' | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(
      () => {
        const params = new URLSearchParams({ limit: '5' });
        if (query) params.set('q', query);
        void api<{ transcripts: SearchDocument[] }>(`/api/transcripts?${params}`, { signal })
          .then(({ transcripts }) => {
            if (!signal.aborted) setResults(Array.isArray(transcripts) ? transcripts : 'error');
          })
          .catch(() => {
            if (!signal.aborted) setResults('error');
          });
      },
      query && !attempt ? 200 : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [attempt, query]);

  if (results === 'error')
    return (
      <div
        role="alert"
        className="grid min-h-36 place-content-center justify-items-center gap-3 text-sm"
      >
        {t('common.fetchErrorTitle')}
        <Button
          variant="secondary"
          onClick={() => {
            onRetry();
            setResults(null);
            setAttempt((n) => n + 1);
          }}
        >
          {t('common.fetchErrorRetry')}
        </Button>
      </div>
    );

  if (!results)
    return (
      <div role="status" className="space-y-3 px-3 py-4">
        <span className="sr-only">{t('common.loading')}</span>
        {[1, 2, 3].map((item) => (
          <div key={item} className="flex items-center gap-3">
            <Skeleton className="h-10 w-16" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    );

  if (!results.length)
    return (
      <div role="status" className="grid min-h-36 place-content-center gap-1 text-center text-sm">
        <p className="font-medium">{t(query ? 'library.noResults' : 'library.empty')}</p>
        <p className="text-[var(--color-app-muted)]">
          {t(query ? 'library.tryOtherKeywords' : 'library.emptyDescription')}
        </p>
      </div>
    );

  return (
    <>
      <p role="status" className="px-3 py-2 text-xs font-medium text-[var(--color-app-muted)]">
        {query ? labels.results : labels.recent}
        <span className="sr-only"> ({results.length})</span>
      </p>
      <ul>
        {results.map((doc) => (
          <li key={doc.id}>
            <Link
              to={`/transcricoes/${doc.id}`}
              state={{ libraryReturnTo: library }}
              onClick={onNavigate}
              className="flex min-h-14 items-center gap-3 rounded-xl px-3 py-2 hover:bg-[var(--color-app-surface-hover)] focus-visible:bg-[var(--color-accent-primary-soft)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--theme-focus)] motion-safe:transition-colors"
            >
              <img
                className="h-10 w-16 shrink-0 rounded-md bg-[var(--color-app-surface)] object-cover"
                alt=""
                src={resolveTranscriptPreviewSrc(doc.id, doc.thumbnailUrl)}
              />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-[var(--color-app-fg)]">
                  {doc.title}
                </span>
                <span className="block truncate text-xs text-[var(--color-app-muted)]">
                  {doc.channel || sourceHostname(doc.url)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
