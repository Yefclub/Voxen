import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { Sun, Moon } from '@/components/ui/icons';
import { useTheme } from '../../lib/theme-provider';
import { useI18n } from '../../lib/i18n';
import { Folio } from './folio';
import { Logo } from '../ui/logo';

/** Shared public entrance. The story describes capabilities, never private documents. */
export function AuthFrame({
  children,
  story = true,
}: {
  children: ReactNode;
  story?: boolean;
}): React.ReactElement {
  const { t } = useI18n();
  const { theme, toggleAppearance } = useTheme();
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-app-bg)] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:px-10 lg:px-14">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Logo size={36} withWordmark={false} />
          <span aria-hidden="true" className="font-display text-2xl font-semibold tracking-tight">
            Voxen
          </span>
        </div>
        <button
          type="button"
          aria-label={t(theme === 'light' ? 'theme.switchToDark' : 'theme.switchToLight')}
          onClick={() => void toggleAppearance()}
          className="flex h-11 w-11 items-center justify-center rounded-lg text-[var(--color-app-subtle)] hover:bg-[var(--color-app-surface)]"
        >
          {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
        </button>
      </header>
      <main
        className={cn(
          'mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 py-10 lg:py-16',
          story && 'lg:grid-cols-[1.12fr_1fr] lg:gap-16 xl:gap-24',
        )}
      >
        <div
          className={cn(
            'order-1 mx-auto w-full min-w-0 space-y-7',
            story ? 'max-w-[27rem] lg:order-2' : 'max-w-2xl',
          )}
        >
          {children}
        </div>
        {story && (
          <aside className="order-2 hidden min-w-0 rounded-2xl bg-[var(--color-app-surface)] px-8 py-14 text-center lg:order-1 lg:block xl:px-12 xl:py-20">
            <Folio />
            <h2 className="mx-auto max-w-[20ch] font-display text-[clamp(2rem,3vw,3rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-balance">
              {t('design.storyTitle')}
            </h2>
            <p className="mx-auto mt-5 max-w-sm text-base leading-relaxed text-balance text-[var(--color-app-subtle)]">
              {t('design.storyDescription')}
            </p>
          </aside>
        )}
      </main>
      <footer className="mx-auto w-full max-w-6xl text-sm text-[var(--color-app-muted)]">
        {t('design.footer')}
      </footer>
    </div>
  );
}

export function AuthFieldLabel({
  htmlFor,
  children,
}: {
  htmlFor: string;
  children: ReactNode;
}): React.ReactElement {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-sm font-medium text-[var(--color-app-fg)]">
      {children}
    </label>
  );
}

export function AuthInputFrame({ children }: { children: ReactNode }): React.ReactElement {
  return (
    <div className="rounded-lg border border-[var(--color-app-border-strong)] bg-[var(--color-app-bg-elevated)] transition-colors focus-within:border-[var(--color-accent-primary)] focus-within:ring-2 focus-within:ring-[var(--color-accent-primary-soft)]">
      {children}
    </div>
  );
}
