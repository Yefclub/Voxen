import {
  createContext,
  useContext,
  useId,
  useReducer,
  useState,
  type Dispatch,
  type ReactNode,
} from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown } from '@/components/ui/icons';
import { useI18n } from '../../lib/i18n';
import { resolveTranscriptPreviewSrc } from '../../lib/preview-src';
import { libraryReturnTo } from '../../lib/reader-navigation';

interface RecentDocument {
  id: string;
  title: string;
}

type Change = { id: string; title: string | null };

function updateDocuments(items: RecentDocument[], { id, title }: Change): RecentDocument[] {
  if (title === null) return items.filter((item) => item.id !== id);
  if (items[0]?.id === id && items[0].title === title) return items;
  return [{ id, title }, ...items.filter((item) => item.id !== id)].slice(0, 3);
}

const RecentContext = createContext<{
  items: RecentDocument[];
  update: Dispatch<Change>;
} | null>(null);

/** Mount inside the authenticated shell, keyed by user. No document metadata
 * survives a sign-out, account switch or reload. */
export function RecentDocumentsProvider({ children }: { children: ReactNode }): React.ReactElement {
  const [items, update] = useReducer(updateDocuments, []);
  return <RecentContext.Provider value={{ items, update }}>{children}</RecentContext.Provider>;
}

export function useUpdateRecentDocuments() {
  return useContext(RecentContext)?.update;
}

export function RecentDocuments({
  onNavigate,
}: {
  onNavigate?: () => void;
}): React.ReactElement | null {
  const recents = useContext(RecentContext);
  const { locale, t } = useI18n();
  const location = useLocation();
  const [expanded, setExpanded] = useState(true);
  const listId = useId();
  if (!recents?.items.length) return null;

  const label = locale === 'en' ? 'Recently opened' : 'Abertos recentemente';
  const origin =
    location.pathname === '/transcricoes'
      ? location.pathname + location.search
      : libraryReturnTo(location.state?.libraryReturnTo);
  return (
    <section className="mt-3 min-w-0" aria-label={label}>
      <h2>
        <button
          type="button"
          className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-left text-xs font-semibold text-[var(--color-app-subtle)] hover:bg-[var(--color-app-surface)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--theme-focus)]"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded(!expanded)}
        >
          {label}
          <ChevronDown
            isAnimated={false}
            aria-hidden
            className={`size-3.5 shrink-0 transition-transform duration-150 motion-reduce:transition-none ${expanded ? '' : '-rotate-90'}`}
          />
        </button>
      </h2>
      <ul id={listId} hidden={!expanded}>
        {recents.items.map(({ id, title }) => {
          const href = `/transcricoes/${encodeURIComponent(id)}`;
          const current = location.pathname === href;
          const name = title.trim() || t('notes.untitled');
          return (
            <li key={id}>
              <Link
                to={current ? location : href}
                state={current ? location.state : { libraryReturnTo: origin }}
                aria-current={current ? 'page' : undefined}
                title={name}
                onClick={onNavigate}
                className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-lg px-3 text-[13px] font-medium text-[var(--color-app-subtle)] transition-colors hover:bg-[var(--color-app-surface)] hover:text-[var(--color-app-fg)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--theme-focus)] aria-[current=page]:text-[var(--color-accent-primary)]"
              >
                <img
                  src={resolveTranscriptPreviewSrc(encodeURIComponent(id))}
                  width={30}
                  height={26}
                  alt=""
                  loading="lazy"
                  className="h-[26px] w-[30px] shrink-0 rounded-md bg-[var(--color-app-surface)] object-cover"
                />
                <span className="truncate">{name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
