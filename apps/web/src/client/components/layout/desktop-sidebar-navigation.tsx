import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ChevronDown,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Sparkles,
} from '@/components/ui/icons';
import { Button } from '../ui/button';
import { IconButton } from '../ui/icon-button';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';
import { Logo } from '../ui/logo';
import type { MeUser } from '../../lib/types';
import { useI18n } from '../../lib/i18n';
import { NAV, type NavItem, isNavItemActive } from './sidebar-nav';
import { WorkspaceSearch } from './workspace-search';
import { RecentDocuments } from './recent-documents';
import { WorkspaceLink } from './workspace-link';
import { AccountMenu } from './account-menu';
import { AppearanceMenu } from './appearance-menu';
import { SidebarReleaseUpdateButton } from './sidebar-release-update';
import { SidebarHeader, SidebarContent, SidebarFooter } from '../ui/sidebar';

export function DesktopSidebarNavigation({
  user,
  collapsed,
  onToggle,
}: {
  user: MeUser;
  collapsed: boolean;
  onToggle: () => void;
}): React.ReactElement {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const items = NAV.filter(
    (item) => item.to !== '/capturar' && (!item.adminOnly || user.role === 'ADMIN'),
  );
  const primary = items.filter((item) => item.scope === 'workspace');
  const settings = items.filter((item) => item.scope !== 'workspace');
  const inSettings = settings.some((item) => isNavItemActive(pathname, item.to));
  const [disclosure, setDisclosure] = useState<{ path: string; open: boolean }>();
  const expanded = disclosure?.path === pathname ? disclosure.open : inSettings;
  return (
    <div className="desktop-navigation">
      <SidebarHeader className="desktop-nav-header">
        <div className="desktop-brand-row">
          <WorkspaceLink
            href="/transcricoes"
            className="desktop-brand-link"
            tabIndex={collapsed ? -1 : undefined}
            aria-hidden={collapsed || undefined}
          >
            <span aria-hidden="true">
              <Logo size={36} withWordmark={false} />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-[26px] leading-tight font-semibold tracking-[-0.04em]">
                Voxen
              </span>
              <span className="sr-only">{t('shell.knowledgeBase')}</span>
            </span>
          </WorkspaceLink>
          <IconButton
            id={collapsed ? 'desktop-sidebar-open' : 'desktop-sidebar-close'}
            data-sidebar-toggle={collapsed ? '' : undefined}
            label={t(collapsed ? 'shell.expandSidebar' : 'shell.collapse')}
            aria-expanded={!collapsed}
            aria-controls="desktop-sidebar-navigation"
            tooltipSide="right"
            onClick={onToggle}
            className="h-11 w-11 shrink-0 rounded-lg"
          >
            {collapsed ? (
              <PanelLeftOpen isAnimated={false} className="h-[18px] w-[18px]" />
            ) : (
              <PanelLeftClose isAnimated={false} className="h-[18px] w-[18px]" />
            )}
          </IconButton>
        </div>
        <Button
          variant={pathname === '/capturar' ? 'secondary' : 'primary'}
          asChild
          className="desktop-new-capture h-11 min-h-11 justify-start gap-0 rounded-[10px] p-0"
        >
          <WorkspaceLink
            href="/capturar"
            aria-current={pathname === '/capturar' ? 'page' : undefined}
            aria-label={t('capture.new')}
            title={collapsed ? t('capture.new') : undefined}
          >
            <span className="desktop-nav-icon" aria-hidden="true">
              <Plus isAnimated={false} className="h-[18px] w-[18px]" />
            </span>
            <span className="desktop-nav-text" aria-hidden={collapsed || undefined}>
              {t('capture.new')}
            </span>
          </WorkspaceLink>
        </Button>
        <WorkspaceSearch key={pathname} collapsed={collapsed} />
      </SidebarHeader>
      <SidebarContent
        id="desktop-sidebar-navigation"
        aria-label={t('shell.knowledgeBase')}
        className="desktop-nav-content"
      >
        <Destinations items={primary} collapsed={collapsed} />
        {!collapsed && <RecentDocuments />}
        <section className="desktop-settings">
          {!collapsed && (
            <button
              type="button"
              className="desktop-nav-item w-full text-left"
              aria-expanded={expanded}
              aria-controls="desktop-settings-list"
              onClick={(event) => {
                const section = event.currentTarget.parentElement;
                setDisclosure({ path: pathname, open: !expanded });
                if (!expanded)
                  requestAnimationFrame(() => section?.scrollIntoView({ block: 'nearest' }));
              }}
            >
              <span className="desktop-nav-icon" aria-hidden="true">
                <Settings isAnimated={false} className="size-[18px]" />
              </span>
              <span className="desktop-nav-text">{t('shell.settings')}</span>
              <ChevronDown
                isAnimated={false}
                className={`mr-3 size-3.5 motion-safe:transition-transform ${expanded ? '' : '-rotate-90'}`}
              />
            </button>
          )}
          <div id="desktop-settings-list" hidden={!collapsed && !expanded}>
            {(collapsed || expanded) && <Destinations items={settings} collapsed={collapsed} />}
          </div>
        </section>
      </SidebarContent>
      <SidebarFooter className="desktop-nav-footer">
        <div
          className="desktop-release-region"
          aria-hidden={collapsed || undefined}
          inert={collapsed ? true : undefined}
        >
          <div>
            <SidebarReleaseUpdateButton />
          </div>
        </div>
        <WorkspaceLink
          href="/novidades"
          className="desktop-nav-item"
          aria-current={pathname === '/novidades' ? 'page' : undefined}
          aria-label={t('shell.nav.changelog')}
          title={collapsed ? t('shell.nav.changelog') : undefined}
        >
          <span className="desktop-nav-icon" aria-hidden="true">
            <Sparkles isAnimated={false} className="h-[18px] w-[18px]" />
          </span>
          <span className="desktop-nav-text" aria-hidden={collapsed || undefined}>
            {t('shell.nav.changelog')}
          </span>
        </WorkspaceLink>
        <div className="desktop-appearance-row">
          <span
            className={
              collapsed
                ? 'desktop-nav-text'
                : 'desktop-nav-text pl-3 text-[13px] text-[var(--color-app-muted)]'
            }
            aria-hidden={collapsed || undefined}
          >
            {t('theme.appearance')}
          </span>
          <AppearanceMenu compact={collapsed} />
        </div>
        <div className="desktop-account-row">
          <AccountMenu user={user} sidebar compact={collapsed} />
        </div>
      </SidebarFooter>
    </div>
  );
}

function Destinations({
  items,
  collapsed,
}: {
  items: NavItem[];
  collapsed: boolean;
}): React.ReactElement {
  const { t } = useI18n();
  const { pathname } = useLocation();
  return (
    <ul className="desktop-destinations">
      {items.map(({ to, labelKey, Icon }) => (
        <li key={to}>
          <Tooltip>
            <TooltipTrigger asChild>
              <WorkspaceLink
                href={to}
                className="desktop-nav-item"
                aria-current={isNavItemActive(pathname, to) ? 'page' : undefined}
                aria-label={t(labelKey)}
              >
                <span className="desktop-nav-icon" aria-hidden="true">
                  <Icon isAnimated={false} className="h-[18px] w-[18px]" />
                </span>
                <span className="desktop-nav-text truncate" aria-hidden={collapsed || undefined}>
                  {t(labelKey)}
                </span>
              </WorkspaceLink>
            </TooltipTrigger>
            {collapsed && <TooltipContent side="right">{t(labelKey)}</TooltipContent>}
          </Tooltip>
        </li>
      ))}
    </ul>
  );
}
