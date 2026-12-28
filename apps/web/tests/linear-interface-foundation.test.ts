import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  ANIMATED_ICON_FALLBACKS,
  ANIMATED_ICON_FRAME_CLASS,
  PAGE_SHELL_WIDTHS,
  resetAnimationStyles,
  safelyRunAnimation,
  shouldAnimateDecoration,
} from '../src/client/lib/interface-foundation';

const WEB_ROOT = fileURLToPath(new URL('..', import.meta.url));

function read(relativePath: string): string {
  return readFileSync(new URL(`../${relativePath}`, import.meta.url), 'utf8');
}

describe('Voxen visual foundation', () => {
  test('faz bootstrap no tema principal sem flash do tema legado', () => {
    const html = read('index.html');
    const theme = read('src/client/lib/theme.ts');
    const vite = read('vite.config.ts');

    expect(html).toContain('data-theme="dark"');
    expect(html).toContain('document.documentElement.dataset.theme = t');
    expect(html).toContain('content="#101116"');
    expect(theme).toContain("export const DEFAULT_THEME = 'dark'");
    expect(vite).toContain("theme_color: '#101116'");
    expect(vite).toContain("background_color: '#101116'");
  });

  test('centraliza ícones animados, dimensões e movimento reduzido sem Lucide direto', async () => {
    const icons = read('src/client/components/ui/icons.ts');
    const packageJson = JSON.parse(read('package.json')) as {
      dependencies?: Record<string, string>;
    };
    const glob = new Bun.Glob('**/*.{ts,tsx}');
    const directImports: string[] = [];

    for await (const relativePath of glob.scan({
      cwd: `${WEB_ROOT}/src/client`,
      onlyFiles: true,
    })) {
      if (read(`src/client/${relativePath}`).includes('lucide-react')) {
        directImports.push(relativePath);
      }
    }

    expect(directImports).toEqual([]);
    expect(packageJson.dependencies?.['lucide-react']).toBeUndefined();
    expect(icons).toContain("from '@animateicons/react/lucide'");
    expect(icons).toContain('const reduceMotion = useReducedMotion()');
    expect(icons).toContain('shouldAnimateDecoration(reduceMotion, isAnimated)');
    expect(shouldAnimateDecoration(false)).toBe(true);
    expect(shouldAnimateDecoration(true)).toBe(false);
    expect(shouldAnimateDecoration(false, false)).toBe(false);
    expect(ANIMATED_ICON_FRAME_CLASS).toContain('[&_svg]:h-full [&_svg]:w-full');
    expect(ANIMATED_ICON_FRAME_CLASS).not.toContain('pointer-events');
    expect(ANIMATED_ICON_FALLBACKS.BrainCircuit).toBe('Brain');
    const aliasSection = icons.slice(icons.indexOf('export const AlertCircle'));
    const aliases = Object.fromEntries(
      [...aliasSection.matchAll(/export const (\w+) = accessibleIcon\((\w+)Icon\);/g)].map(
        ([, alias, component]) => [alias, component],
      ),
    );
    expect(aliases).toEqual(ANIMATED_ICON_FALLBACKS);
  });

  test('desliga timelines e springs decorativos quando movimento reduzido está ativo', () => {
    const pageShell = read('src/client/components/ui/page-shell.tsx');
    const sidebar = read('src/client/components/layout/sidebar.tsx');
    const drawer = read('src/client/components/layout/mobile-nav-drawer.tsx');

    expect(pageShell).toContain('shouldAnimateDecoration(reduceMotion, animate)');
    expect(sidebar.match(/useReducedMotion\(\)/g)?.length).toBeGreaterThanOrEqual(2);
    expect(sidebar).toContain('{ duration: 0 }');
    expect(sidebar).toContain("{ type: 'spring'");
    expect(sidebar).toContain("layoutId={reduceMotion ? undefined : 'sidebar-pill'}");
    expect(drawer).toContain('duration: reduceMotion ? 0 : 0.22');
  });

  test('mantém sidebar estacionária, superfície e drawer mobile coerentes', () => {
    const sidebar = read('src/client/components/layout/sidebar.tsx');
    const sidebarPrimitive = read('src/client/components/ui/sidebar.tsx');
    const chrome = read('src/client/desktop-chrome.css');
    const appLayout = read('src/client/components/layout/app-layout.tsx');
    const drawer = read('src/client/components/layout/mobile-nav-drawer.tsx');

    expect(sidebarPrimitive).toContain('const SIDEBAR_WIDTH = 264');
    expect(sidebarPrimitive).toContain('collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH');
    expect(sidebar).toContain('id="desktop-sidebar"');
    expect(sidebarPrimitive).toContain('data-collapsed');
    expect(sidebar).not.toContain('SidebarRail');
    expect(sidebar).not.toContain('SidebarSpacer');
    expect(appLayout).toContain('<SidebarProvider');
    expect(appLayout).toContain('<SidebarInset');
    expect(chrome).toContain('margin-left: var(--sidebar-width)');
    expect(appLayout).not.toContain('md:rounded-2xl');
    expect(appLayout).not.toContain('md:my-3');
    expect(drawer).toContain('fica preparada fora da tela');
    expect(drawer).toContain("present ? 'pointer-events-auto' : 'pointer-events-none'");
    expect(drawer).toContain('inert={present ? undefined : true}');
    expect(drawer).toMatch(/<SidebarModeBody\s+user=\{user\}/);
    expect(drawer).toContain('onNavigate={present ? onClose : undefined}');
    expect(appLayout).toContain('<RecentDocumentsProvider key={data.user.id}>');
  });

  test('adota os primitives de página e dados nas telas administrativas', () => {
    const dataSurface = read('src/client/components/ui/data-surface.tsx');
    const integrations = read('src/client/pages/admin-integracoes.tsx');
    const users = read('src/client/pages/admin-usuarios.tsx');

    expect(PAGE_SHELL_WIDTHS.wide).toBe('max-w-[1600px]');
    expect(PAGE_SHELL_WIDTHS.workspace).toBe('max-w-[1600px]');
    expect(PAGE_SHELL_WIDTHS.reading).toBe('max-w-6xl');
    expect(Object.values(PAGE_SHELL_WIDTHS).every((value) => value.startsWith('max-w-'))).toBe(
      true,
    );
    expect(dataSurface).toContain('export const DataSurface');
    expect(integrations).toContain('<PageHeader');
    expect(integrations).toContain('<PageShell width="workspace">');
    expect(users).toContain('<DataSurface>');
    expect(users).toContain('<PageShell width="wide">');
  });

  test('mantém os controles utilizáveis quando a timeline não pode iniciar', () => {
    const removed: string[] = [];
    const targets = [
      {
        style: {
          removeProperty(property: string): string {
            removed.push(property);
            return '';
          },
        },
      },
    ];

    expect(
      safelyRunAnimation(
        () => {
          throw new Error('GSAP indisponível');
        },
        () => resetAnimationStyles(targets),
      ),
    ).toBe(false);
    expect(removed).toEqual(['opacity', 'visibility', 'transform']);
  });
});
