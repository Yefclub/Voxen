import { useCallback, useContext, useRef, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
  DialogClose,
} from '../ui/dialog';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Library,
  LogOut,
  Download,
  Network,
  FileText,
  MoreHorizontal,
  User as UserIcon,
} from '@/components/ui/icons';
import { cn } from '../../lib/utils';
import { useI18n, type I18nKey } from '../../lib/i18n';
import { ExitRecoveryContext, type CloseForRecovery, useSignOut } from '../../lib/use-sign-out';
import type { MeUser } from '../../lib/types';
import { isNavItemActive, NAV } from './sidebar-nav';
import { isBottomNavTab } from '../../lib/mobile-nav';

interface MobileNavItem {
  to: string;
  labelKey: I18nKey;
  Icon: typeof Download;
}

const ITEMS: MobileNavItem[] = [
  { to: '/transcricoes', labelKey: 'shell.nav.library', Icon: Library },
  { to: '/capturar', labelKey: 'shell.nav.capture', Icon: Download },
  { to: '/notas', labelKey: 'shell.nav.notes', Icon: FileText },
  { to: '/grafo', labelKey: 'shell.nav.graph', Icon: Network },
];

/**
 * Barra de navegação inferior do mobile (< md). Além dos itens de navegação,
 * hospeda o acesso ao perfil/usuário (movido do topbar no mobile): avatar +
 * menu com Perfil e Sair.
 */
export function MobileBottomNav({ user }: { user: MeUser }): React.ReactElement {
  const location = useLocation();
  const [profileOpen, setProfileOpen] = useState(false);
  const { t } = useI18n();
  const onSignOut = useSignOut();
  const menu = useContext(ExitRecoveryContext);
  const restoreFocus = useRef<(() => void) | null>(null);
  const closeForRecovery = useCallback<CloseForRecovery>((focus) => {
    restoreFocus.current = focus;
    setProfileOpen(false);
  }, []);

  // Destinations outside the bottom tabs live in the profile menu. The sidebar
  // NAV remains canonical and applies the same role gate here.
  const menuItems = NAV.filter(
    (n) => n.to !== '/conta' && !isBottomNavTab(n.to) && (!n.adminOnly || user.role === 'ADMIN'),
  );
  const menuGroups = [
    { scope: 'workspace', labelKey: 'shell.navGroup.workspace' },
    { scope: 'personal', labelKey: 'shell.navGroup.personal' },
    { scope: 'admin', labelKey: 'shell.navGroup.admin' },
  ] as const;

  return (
    <nav
      data-mobile-bottom-nav
      className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-[var(--color-app-border)] bg-[var(--color-app-bg-elevated)]"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0px)' }}
      aria-label={t('shell.menu')}
    >
      <div className="grid h-16 grid-cols-5 px-1">
        {ITEMS.map(({ to, labelKey, Icon }) => {
          const active = isNavItemActive(location.pathname, to);
          return (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={cn(
                'flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-colors',
                active
                  ? 'text-[var(--color-accent-primary)]'
                  : 'text-[var(--color-app-muted)] active:text-[var(--color-app-fg)]',
              )}
              aria-current={active ? 'page' : undefined}
            >
              <span
                className={cn(
                  'flex h-8 w-10 items-center justify-center rounded-full transition-colors',
                  active ? 'bg-[var(--color-accent-primary-soft)]' : 'bg-transparent',
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className="max-w-full truncate">{t(labelKey)}</span>
            </NavLink>
          );
        })}

        {/* Perfil/usuário — abre menu pra cima (Perfil / Sair). */}
        <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
          <DialogTrigger asChild>
            <button
              type="button"
              className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium text-[var(--color-app-muted)] transition-colors active:text-[var(--color-app-fg)]"
              aria-label={t('shell.moreLabel')}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex h-8 w-10 items-center justify-center rounded-full',
                  !ITEMS.some(({ to }) => isNavItemActive(location.pathname, to)) &&
                    'bg-[var(--color-accent-primary-soft)] text-[var(--color-accent-primary)]',
                )}
              >
                <MoreHorizontal className="h-[18px] w-[18px]" />
              </span>
              <span className="max-w-full truncate">{t('shell.more')}</span>
            </button>
          </DialogTrigger>
          <DialogContent
            className="gap-5"
            onOpenAutoFocus={() => {
              if (menu) menu.current = closeForRecovery;
            }}
            onCloseAutoFocus={(event) => {
              if (menu?.current === closeForRecovery) menu.current = null;
              if (restoreFocus.current) {
                event.preventDefault();
                restoreFocus.current();
                restoreFocus.current = null;
              }
            }}
          >
            <DialogTitle>{user.name}</DialogTitle>
            <DialogDescription>{user.email}</DialogDescription>
            <DialogClose asChild>
              <Link
                to="/conta"
                className="flex min-h-11 items-center gap-3 rounded-lg px-3 hover:bg-[var(--color-app-surface)]"
              >
                <UserIcon className="h-[18px] w-[18px]" />
                {t('common.profile')}
              </Link>
            </DialogClose>
            {/* Unique non-tab destinations, grouped by product domain. */}
            {menuGroups.map(({ scope, labelKey }) => {
              const groupItems = menuItems.filter((item) => item.scope === scope);
              if (groupItems.length === 0) return null;
              return (
                <div key={scope}>
                  <p className="px-3 py-2 text-xs font-medium text-[var(--color-app-muted)]">
                    {t(labelKey)}
                  </p>
                  {groupItems.map(({ to, labelKey: itemLabelKey, Icon }) => (
                    <DialogClose key={to} asChild>
                      <NavLink
                        to={to}
                        className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm hover:bg-[var(--color-app-surface)]"
                      >
                        <Icon className="h-3.5 w-3.5 text-[var(--color-app-muted)]" />
                        <span className="truncate">{t(itemLabelKey)}</span>
                      </NavLink>
                    </DialogClose>
                  ))}
                </div>
              );
            })}

            <button
              className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-[var(--color-app-danger)] hover:bg-[var(--color-app-surface)]"
              onClick={() => void onSignOut()}
            >
              <LogOut className="h-3.5 w-3.5" />
              {t('common.signOut')}
            </button>
          </DialogContent>
        </Dialog>
      </div>
    </nav>
  );
}
