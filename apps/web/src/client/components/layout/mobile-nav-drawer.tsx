import { useContext, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  LayoutGroup,
  animate,
  motion,
  useReducedMotion,
  useMotionValueEvent,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { X } from '@/components/ui/icons';
import type { MeUser } from '../../lib/types';
import { useI18n } from '../../lib/i18n';
import { ExitRecoveryContext, type CloseForRecovery } from '../../lib/use-sign-out';
import {
  drawerPanelOpacity,
  drawerPanelShadow,
  drawerPanelVisibility,
} from '../../lib/use-edge-swipe';
import { useIconCueTrigger } from '../../lib/icon-cue';
import { SidebarModeBody, SidebarSignOut, SidebarChangelogButton } from './sidebar';
import { SidebarReleaseUpdateButton } from './sidebar-release-update';

/** Só a abertura pontua os ícones — constante para manter a identidade estável. */
const isOpen = (open: boolean): boolean => open;

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * Navegação mobile persistente: fica preparada fora da tela e acompanha o
 * MotionValue alimentado pelo gesto global, evitando montar a árvore inteira
 * somente depois que o usuário termina o swipe.
 */
export function MobileNavDrawer({
  user,
  open,
  progress,
  onClose,
  onPresenceChange,
}: {
  user: MeUser;
  open: boolean;
  progress: MotionValue<number>;
  onClose: () => void;
  onPresenceChange: (present: boolean) => void;
}): React.ReactElement {
  const { t } = useI18n();
  const location = useLocation();
  const panelRef = useRef<HTMLElement>(null);
  const restoreFocus = useRef<(() => void) | null>(null);
  const menu = useContext(ExitRecoveryContext);
  const wasOpenRef = useRef(false);
  const presentRef = useRef(progress.get() > 0.001);
  const [present, setPresent] = useState(presentRef.current);
  const reduceMotion = useReducedMotion();
  const panelX = useTransform(progress, (value) => `${(value - 1) * 100}%`);
  const backdropOpacity = useTransform(progress, [0, 1], [0, 0.68]);
  const panelOpacity = useTransform(progress, drawerPanelOpacity);
  const panelShadow = useTransform(progress, drawerPanelShadow);
  const panelVisibility = useTransform(progress, drawerPanelVisibility);

  // Semântica e hit-testing acompanham a presença visual real do painel. Isso
  // evita anunciar um diálogo ainda fora da tela e evita liberar a página por
  // baixo enquanto a animação de fechamento continua visível.
  useMotionValueEvent(progress, 'change', (value) => {
    const next = Number.isFinite(value) && value > 0.001;
    if (next === presentRef.current) return;
    presentRef.current = next;
    setPresent(next);
    onPresenceChange(next);
  });

  // Mesma deixa de ícones da sidebar desktop, pelo mesmo motivo: abrir a
  // navegação pontua os ícones. Aqui vem de um contador porque o corpo do
  // drawer nunca desmonta — fica pronto fora da tela para o gesto de swipe —,
  // então não existe "montou" para pendurar a deixa. Só a abertura pontua:
  // fechando, o painel está saindo de cena e varrer ícones seria desperdício.
  const navCueSignal = useIconCueTrigger(open, isOpen);

  useEffect(() => {
    const controls = animate(progress, open ? 1 : 0, {
      duration: reduceMotion ? 0 : 0.22,
      ease: [0.16, 1, 0.3, 1],
    });
    return () => controls.stop();
  }, [open, progress, reduceMotion]);

  const pathRef = useRef(location.pathname);
  useEffect(() => {
    if (pathRef.current === location.pathname) return;
    pathRef.current = location.pathname;
    onClose();
  }, [location.pathname, onClose]);

  useEffect(() => {
    if (present && !wasOpenRef.current) {
      const previous =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      restoreFocus.current = () => previous?.focus();
      requestAnimationFrame(() => panelRef.current?.focus());
    }
    if (!present && wasOpenRef.current) {
      restoreFocus.current?.();
      restoreFocus.current = null;
    }
    wasOpenRef.current = present;
  }, [present]);

  useEffect(() => {
    if (!present || !menu) return;
    const close: CloseForRecovery = (focus) => {
      restoreFocus.current = focus;
      onClose();
    };
    menu.current = close;
    return () => {
      if (menu.current === close) menu.current = null;
    };
  }, [menu, onClose, present]);

  useEffect(() => {
    if (!present) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) => !element.hidden && element.getAttribute('aria-hidden') !== 'true',
      );
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === panel)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, present]);

  return (
    <>
      <motion.div
        className={[
          'fixed inset-0 z-50 bg-black md:hidden',
          present ? 'pointer-events-auto' : 'pointer-events-none',
        ].join(' ')}
        style={{ opacity: backdropOpacity }}
        onClick={onClose}
        aria-hidden
      />
      <motion.aside
        ref={panelRef}
        tabIndex={-1}
        role={present ? 'dialog' : undefined}
        aria-modal={present ? 'true' : undefined}
        aria-label={t('shell.menu')}
        aria-hidden={!present}
        inert={present ? undefined : true}
        className={[
          'fixed inset-y-0 left-0 z-50 flex w-[88vw] max-w-[22rem] flex-col overflow-hidden',
          'border-r border-[var(--color-app-border)] bg-[var(--color-app-bg-elevated)]',
          'focus:outline-none will-change-transform md:hidden',
          present ? 'pointer-events-auto' : 'pointer-events-none',
        ].join(' ')}
        style={{
          x: panelX,
          opacity: panelOpacity,
          boxShadow: panelShadow,
          visibility: panelVisibility,
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        <div className="flex h-16 shrink-0 items-center border-b border-[var(--color-app-border)] px-4">
          <div className="relative h-9 w-9 shrink-0">
            <img
              src="/voxen-256.png"
              alt="Voxen"
              width={36}
              height={36}
              draggable={false}
              className="pointer-events-none select-none rounded-lg"
            />
          </div>
          <div className="ml-3 flex min-w-0 flex-col leading-none">
            <span className="font-display text-2xl font-semibold tracking-tight">Voxen</span>
            <span className="sr-only">{t('shell.knowledgeBase')}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto flex h-11 w-11 items-center justify-center rounded-xl text-[var(--color-app-muted)] transition-colors hover:bg-[var(--color-app-surface)] hover:text-[var(--color-app-fg)]"
            aria-label={t('shell.closeMenu')}
            title={t('shell.closeMenu')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <LayoutGroup id="mobile-nav">
          <SidebarModeBody
            user={user}
            cueSignal={navCueSignal}
            onNavigate={present ? onClose : undefined}
          />
        </LayoutGroup>
        <SidebarReleaseUpdateButton />
        <SidebarChangelogButton />
        <SidebarSignOut />
      </motion.aside>
    </>
  );
}
