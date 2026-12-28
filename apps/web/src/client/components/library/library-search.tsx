import { useEffect, useRef } from 'react';
import { Search } from '@/components/ui/icons';
import { useI18n } from '../../lib/i18n';
import { TextInput } from '../ui/text-input';

interface LibrarySearchProps {
  value: string;
  changing: boolean;
  onChange: (value: string) => void;
  onClear: () => void;
}

export function LibrarySearch({
  value,
  changing,
  onChange,
  onClear,
}: LibrarySearchProps): React.ReactElement {
  const { t } = useI18n();
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent): void => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.shiftKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== 'k' ||
        (event.target instanceof Element &&
          event.target.closest('[role="dialog"], [role="alertdialog"], [role="menu"]')) ||
        field.current?.closest('[inert]')
      )
        return;
      event.preventDefault();
      field.current?.focus();
      field.current?.select();
    };
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);
  return (
    <section aria-label={t('library.searchTitle')} className="relative">
      <TextInput
        ref={field}
        aria-keyshortcuts="Control+k Meta+k"
        type="search"
        label={t('library.searchTitle')}
        isLabelHidden
        startIcon={<Search className="h-4 w-4" />}
        value={value}
        onChange={(next) => (next === '' ? onClear() : onChange(next))}
        placeholder={t('library.searchPlaceholder')}
        maxLength={240}
        autoComplete="off"
        hasSpellCheck={false}
        enterKeyHint="search"
        hasClear
        isLoading={changing}
        controlClassName="library-search-control"
      />
    </section>
  );
}
