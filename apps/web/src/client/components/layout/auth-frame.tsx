import type { ReactNode } from 'react';
import { Sun, Moon } from '@/components/ui/icons';
import { useTheme } from '../../lib/theme-provider';
import { useI18n } from '../../lib/i18n';
import { AlpineScene } from './alpine-scene';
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
  const brand = (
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
  );
  if (!story) {
    return (
      <div className="flex min-h-dvh flex-col bg-[var(--color-app-bg)] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:px-10 lg:px-14">
        {brand}
        <main className="mx-auto grid w-full max-w-6xl flex-1 items-center py-10 lg:py-16">
          <div className="mx-auto w-full min-w-0 max-w-2xl space-y-7">{children}</div>
        </main>
        <footer className="mx-auto w-full max-w-6xl text-sm text-[var(--color-app-muted)]">
          {t('design.footer')}
        </footer>
      </div>
    );
  }
  return (
    <div className="mx-auto grid min-h-dvh max-w-[1720px] grid-cols-1 content-start gap-5 bg-[var(--color-app-bg)] p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] min-[960px]:grid-cols-[1.1fr_1fr] min-[960px]:content-normal min-[960px]:gap-0 min-[960px]:p-4">
      <main className="mx-auto w-full min-w-0 max-w-[28rem] self-center px-3 min-[960px]:order-last min-[960px]:py-8 min-[960px]:px-6">
        {brand}
        <div className="mt-6 space-y-6 min-[960px]:mt-12 min-[960px]:space-y-7">{children}</div>
      </main>
      <AlpineScene />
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
    <div className="rounded-xl border border-[var(--color-app-border-strong)] shadow-[var(--app-control-depth)] bg-[var(--color-app-bg-elevated)] transition-colors focus-within:border-[var(--color-accent-primary)] focus-within:ring-2 focus-within:ring-[var(--color-accent-primary-soft)]">
      {children}
    </div>
  );
}
