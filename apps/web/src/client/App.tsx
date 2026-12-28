import { useViewportMetrics } from './lib/use-viewport-metrics';
import {
  createBrowserRouter,
  RouterProvider,
  Routes,
  Route,
  Navigate,
  useLocation,
  useRouteError,
} from 'react-router-dom';
import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { Toaster } from './components/ui/sonner';
import { Spinner } from './components/ui/spinner';
import { AppLayout } from './components/layout/app-layout';
import { AdminLayout } from './components/layout/admin-layout';
import { AuthLayout } from './components/layout/auth-layout';
import { I18nProvider, useI18n } from './lib/i18n';
import { ThemeProvider } from './lib/theme-provider';
import { useMe } from './lib/hooks';
import { SignOutGuardContext, type SignOutGuard } from './lib/use-sign-out';
import { PwaInstallPrompt, shouldOfferInstall } from './components/pwa-install-prompt';
import { MobilePortraitBoundary } from './components/mobile-portrait-boundary';
import { LinkProvider } from '@astryxdesign/core/Link';
import { WorkspaceLink } from './components/layout/workspace-link';

// Telas carregadas somente quando a rota precisa delas. O shell, a sessao e a
// navegacao continuam no bundle inicial; areas com editor, grafo e Markdown
// deixam de atrasar a primeira abertura do chat no web e no PWA instalado.
const LoginPage = lazy(() =>
  import('./pages/login').then(({ LoginPage }) => ({ default: LoginPage })),
);
const CadastroPage = lazy(() =>
  import('./pages/cadastro').then(({ CadastroPage }) => ({ default: CadastroPage })),
);
const PendentePage = lazy(() =>
  import('./pages/pendente').then(({ PendentePage }) => ({ default: PendentePage })),
);
const QrLoginPage = lazy(() =>
  import('./pages/qr-login').then(({ QrLoginPage }) => ({ default: QrLoginPage })),
);
const OnboardingPage = lazy(() =>
  import('./pages/onboarding').then(({ OnboardingPage }) => ({ default: OnboardingPage })),
);
const SetupPage = lazy(() =>
  import('./pages/setup').then(({ SetupPage }) => ({ default: SetupPage })),
);
const AdminUsuariosPage = lazy(() =>
  import('./pages/admin-usuarios').then(({ AdminUsuariosPage }) => ({
    default: AdminUsuariosPage,
  })),
);
const AdminIntegracoesPage = lazy(() =>
  import('./pages/admin-integracoes').then(({ AdminIntegracoesPage }) => ({
    default: AdminIntegracoesPage,
  })),
);
const AdminAutenticacaoPage = lazy(() =>
  import('./pages/admin-autenticacao').then(({ AdminAutenticacaoPage }) => ({
    default: AdminAutenticacaoPage,
  })),
);
const ContaPage = lazy(() =>
  import('./pages/conta').then(({ ContaPage }) => ({ default: ContaPage })),
);
const ContaMcpPage = lazy(() =>
  import('./pages/conta-mcp').then(({ ContaMcpPage }) => ({ default: ContaMcpPage })),
);
const ContaIaPage = lazy(() =>
  import('./pages/conta-ia').then(({ ContaIaPage }) => ({ default: ContaIaPage })),
);
const OAuthConsentPage = lazy(() =>
  import('./pages/oauth-consent').then(({ OAuthConsentPage }) => ({ default: OAuthConsentPage })),
);
const TranscricoesPage = lazy(() =>
  import('./pages/transcricoes').then(({ TranscricoesPage }) => ({ default: TranscricoesPage })),
);
const TranscricaoDetalhePage = lazy(() =>
  import('./pages/transcricoes-detalhe').then(({ TranscricaoDetalhePage }) => ({
    default: TranscricaoDetalhePage,
  })),
);
const CapturarPage = lazy(() =>
  import('./pages/capturar').then(({ CapturarPage }) => ({ default: CapturarPage })),
);
const ChatPage = lazy(() => import('./pages/chat').then(({ ChatPage }) => ({ default: ChatPage })));
const NotasPage = lazy(() =>
  import('./pages/notas').then(({ NotasPage }) => ({ default: NotasPage })),
);
const GrafoPage = lazy(() =>
  import('./pages/grafo').then(({ GrafoPage }) => ({ default: GrafoPage })),
);
const GuiaPage = lazy(() => import('./pages/guia').then(({ GuiaPage }) => ({ default: GuiaPage })));
const NovidadesPage = lazy(() =>
  import('./pages/novidades').then(({ NovidadesPage }) => ({ default: NovidadesPage })),
);

// A data router supplies useBlocker to editors while keeping the existing route
// tree, including its lazy boundaries and relative redirects, in one place.
const router = createBrowserRouter([
  { path: '*', Component: WorkspaceRouter, ErrorBoundary: PropagateRouteError },
]);

function PropagateRouteError(): never {
  // Preserve the localized, reloadable ErrorBoundary above App.
  throw useRouteError();
}

function WorkspaceRouter(): React.ReactElement {
  return (
    <LinkProvider component={WorkspaceLink}>
      <MobilePortraitBoundary>
        <Toaster />
        <PwaInstallGate />
        <AppRoutes />
      </MobilePortraitBoundary>
    </LinkProvider>
  );
}

export function App(): React.ReactElement {
  useViewportMetrics();
  const signOutGuard = useRef<SignOutGuard | null>(null);
  return (
    <I18nProvider>
      <ThemeProvider>
        <I18nRuntimeSync />
        <SignOutGuardContext.Provider value={signOutGuard}>
          <RouterProvider router={router} />
        </SignOutGuardContext.Provider>
      </ThemeProvider>
    </I18nProvider>
  );
}

function PwaInstallGate(): React.ReactElement {
  const { data } = useMe();
  const { pathname } = useLocation();
  const offer = shouldOfferInstall(pathname, Boolean(window.opener));
  return <PwaInstallPrompt enabled={Boolean(data?.user) && offer} />;
}

function PublicRouteBoundary({ children }: { children: ReactNode }): React.ReactElement {
  return <Suspense fallback={<FullscreenRouteLoading />}>{children}</Suspense>;
}

function FullscreenRouteLoading(): React.ReactElement {
  const { t } = useI18n();
  return (
    <div className="flex min-h-dvh items-center justify-center p-6">
      <Spinner size={20} className="text-[var(--color-app-muted)]" />
      <span className="sr-only">{t('common.loading')}</span>
    </div>
  );
}

/** Redirect that preserves search/hash (legacy `/dashboard`, share-target query params). */
function RedirectPreserveSearch({ to }: { to: string }): React.ReactElement {
  const location = useLocation();
  return <Navigate to={`${to}${location.search}${location.hash}`} replace />;
}

function AppRoutes(): React.ReactElement {
  return (
    <Routes>
      {/* Auth (sem login) */}
      <Route
        element={
          <PublicRouteBoundary>
            <AuthLayout />
          </PublicRouteBoundary>
        }
      >
        <Route path="/entrar" element={<LoginPage />} />
        <Route path="/cadastro" element={<CadastroPage />} />
      </Route>

      {/* Wizard de onboarding do admin (sem sidebar) */}
      <Route
        path="/onboarding"
        element={
          <PublicRouteBoundary>
            <OnboardingPage />
          </PublicRouteBoundary>
        }
      />

      {/* Estado de espera (sem layout) */}
      <Route
        path="/pendente"
        element={
          <PublicRouteBoundary>
            <PendentePage />
          </PublicRouteBoundary>
        }
      />

      {/* Consumo do QR de login (sem layout; device chega sem sessão) */}
      <Route
        path="/qr-login"
        element={
          <PublicRouteBoundary>
            <QrLoginPage />
          </PublicRouteBoundary>
        }
      />

      {/* App autenticado */}
      <Route element={<AppLayout />}>
        <Route path="/" element={<Navigate to="/transcricoes" replace />} />
        <Route path="/dashboard" element={<Navigate to="/transcricoes" replace />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/chat/:id" element={<Navigate to="/chat" replace />} />
        <Route path="/setup" element={<RedirectPreserveSearch to="/admin/configuracao" />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="configuracao" replace />} />
          <Route path="configuracao" element={<SetupPage />} />
          <Route path="usuarios" element={<AdminUsuariosPage />} />
          <Route path="integracoes" element={<AdminIntegracoesPage />} />
          <Route path="autenticacao" element={<AdminAutenticacaoPage />} />
        </Route>
        <Route path="/conta" element={<ContaPage />} />
        <Route path="/conta/mcp" element={<ContaMcpPage />} />
        <Route path="/conta/ia" element={<ContaIaPage />} />
        <Route path="/oauth/consent" element={<OAuthConsentPage />} />
        <Route path="/fila" element={<Navigate to="/transcricoes" replace />} />
        <Route path="/jobs" element={<Navigate to="/transcricoes" replace />} />
        <Route path="/jobs/:id" element={<Navigate to="/transcricoes" replace />} />
        <Route path="/capturar" element={<CapturarPage />} />
        <Route path="/transcricoes" element={<TranscricoesPage />} />
        <Route path="/transcricoes/:id" element={<TranscricaoDetalhePage />} />
        <Route path="/downloads" element={<Navigate to="/transcricoes" replace />} />
        <Route path="/notas" element={<NotasPage />} />
        <Route path="/notas/:id" element={<NotasPage />} />
        <Route path="/automacoes" element={<Navigate to="/transcricoes" replace />} />
        <Route path="/artefatos" element={<Navigate to="/transcricoes" replace />} />
        <Route path="/guia" element={<GuiaPage />} />
        <Route path="/grafo" element={<GrafoPage />} />
        <Route path="/novidades" element={<NovidadesPage />} />
        <Route path="/extensao" element={<Navigate to="/transcricoes" replace />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function I18nRuntimeSync(): null {
  const { data } = useMe();
  const { setLocale } = useI18n();

  useEffect(() => {
    if (data?.language) setLocale(data.language);
  }, [data?.language, setLocale]);

  return null;
}
