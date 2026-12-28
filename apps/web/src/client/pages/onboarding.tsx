import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Upload,
  Users,
  Lock,
  Languages,
} from '@/components/ui/icons';
import type { LucideIcon } from '@/components/ui/icons';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import * as AvatarPrimitive from '@radix-ui/react-avatar';
import { Spinner } from '../components/ui/spinner';
import { AuthFrame } from '../components/layout/auth-frame';
import { cn } from '../lib/utils';
import { ApiError, apiPost } from '../lib/api';
import { useMe } from '../lib/hooks';
import { Button } from '../components/ui/button';
import { LOCALES, useI18n, type Locale } from '../lib/i18n';
import { detectBrowserTimezone, TimezoneSelect } from '../components/timezone-select';

type Step = 'idioma' | 'fuso' | 'modo' | 'perfil' | 'pronto';

export function OnboardingPage(): React.ReactElement {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('idioma');

  useEffect(() => {
    if (step !== 'pronto') return;
    const timer = window.setTimeout(() => navigate('/transcricoes', { replace: true }), 1400);
    return () => window.clearTimeout(timer);
  }, [step, navigate]);

  const { data, loading, refresh, mutate } = useMe();

  // Spinner SÓ no primeiro carregamento (data ainda null) — refetches
  // subsequentes (após upload de avatar, etc.) não devem desmontar o
  // wizard e resetar o state interno do <OnboardingContent>.
  if (loading && !data) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <Spinner size={20} className="text-[var(--color-app-muted)]" />
      </div>
    );
  }
  if (data && !data.user) return <Navigate to="/entrar" replace />;
  if (data && data.user && data.user.status !== 'APPROVED')
    return <Navigate to="/pendente" replace />;
  if (data && data.user && data.user.role !== 'ADMIN') return <Navigate to="/" replace />;
  if (data?.onboardingDone && step !== 'pronto') return <Navigate to="/" replace />;

  return (
    <OnboardingContent
      userName={data?.user?.name ?? ''}
      refresh={refresh}
      step={step}
      setStep={setStep}
      onFinish={(language) => {
        setStep('pronto');
        mutate((current) =>
          current.user?.id === data?.user?.id
            ? { ...current, language, setupComplete: true, onboardingDone: true }
            : current,
        );
      }}
    />
  );
}

function OnboardingContent({
  userName,
  refresh,
  step,
  setStep,
  onFinish,
}: {
  userName: string;
  refresh: () => Promise<void>;
  step: Step;
  setStep: (next: Step) => void;
  onFinish: (language: Locale) => void;
}): React.ReactElement {
  const { locale, setLocale, t } = useI18n();
  const [appLanguage, setAppLanguage] = useState<Locale>(locale);
  const [appTimezone, setAppTimezone] = useState(() => detectBrowserTimezone());
  const [allowSignups, setAllowSignups] = useState<boolean>(true);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<'avatar' | 'finish' | null>(null);

  useEffect(() => {
    if (step === 'idioma') setAppLanguage(locale);
  }, [locale, step]);

  function chooseLanguage(next: Locale): void {
    setAppLanguage(next);
    setLocale(next);
    setStep('fuso');
  }

  function chooseModo(allow: boolean): void {
    setAllowSignups(allow);
    setStep('perfil');
  }

  async function uploadAvatar(file: File): Promise<void> {
    setError(null);
    setPending('avatar');
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      const res = await fetch('/api/onboarding/avatar', {
        method: 'POST',
        body: fd,
        credentials: 'include',
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? t('onboarding.error.avatar'));
      }
      const data = (await res.json()) as { image: string };
      setAvatarPreview(data.image);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('onboarding.error.avatar'));
    } finally {
      setPending(null);
    }
  }

  async function finishOnboarding(): Promise<void> {
    setError(null);
    setPending('finish');
    try {
      await apiPost('/api/onboarding', {
        allow_signups: allowSignups,
        app_language: appLanguage,
        app_timezone: appTimezone,
      });
      onFinish(appLanguage);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('onboarding.error.finish'));
    } finally {
      setPending(null);
    }
  }

  const loading = pending !== null;
  const stepOrder: Step[] = ['idioma', 'fuso', 'modo', 'perfil'];
  const currentIdx = stepOrder.indexOf(step);
  const names =
    locale === 'pt-BR'
      ? ['Idioma', 'Fuso horário', 'Acesso', 'Perfil']
      : ['Language', 'Time zone', 'Access', 'Profile'];

  if (step === 'pronto') {
    return (
      <FullScreenShell>
        <div role="status" className="text-center">
          <CheckCircle2
            className="mx-auto h-14 w-14 text-[var(--color-app-success-fg)]"
            aria-hidden
          />
          <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] mt-8 break-words">
            {t('onboarding.done.title', { name: userName.split(' ')[0] || 'admin' })}
          </h1>
          <p className="text-[15px] text-[var(--color-app-muted)] mt-3">
            {t('onboarding.done.sub')}
          </p>
        </div>
      </FullScreenShell>
    );
  }

  return (
    <FullScreenShell>
      <div className="w-full max-w-2xl">
        <ol
          className="mb-9 grid grid-cols-4 gap-2"
          aria-label={locale === 'pt-BR' ? 'Progresso' : 'Progress'}
        >
          {stepOrder.map((id, i) => (
            <li key={id} aria-current={step === id ? 'step' : undefined} className="min-w-0">
              <div
                aria-hidden
                className={cn(
                  'mb-3 h-1 rounded-full transition-colors motion-reduce:transition-none',
                  i <= currentIdx
                    ? 'bg-[var(--color-accent-primary)]'
                    : 'bg-[var(--color-app-border)]',
                )}
              />
              <span
                className={cn(
                  'flex items-center gap-1.5 text-xs sm:text-sm',
                  step === id
                    ? 'font-semibold text-[var(--color-app-fg)]'
                    : 'text-[var(--color-app-muted)]',
                )}
              >
                {i < currentIdx && (
                  <CheckCircle2
                    aria-hidden
                    className="hidden h-4 w-4 shrink-0 text-[var(--color-app-success-fg)] sm:block"
                  />
                )}
                {names[i]}
              </span>
            </li>
          ))}
        </ol>

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <AnimatePresence mode="wait">
          {step === 'idioma' && (
            <Slide key="idioma">
              <Heading title={t('onboarding.language.title')} sub={t('onboarding.language.sub')} />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <ModeCard
                  Icon={Languages}
                  title={LOCALES['pt-BR'].nativeName}
                  desc={t('onboarding.language.ptHint')}
                  selected={appLanguage === 'pt-BR'}
                  onClick={() => chooseLanguage('pt-BR')}
                />
                <ModeCard
                  Icon={Languages}
                  title={LOCALES.en.nativeName}
                  desc={t('onboarding.language.enHint')}
                  selected={appLanguage === 'en'}
                  onClick={() => chooseLanguage('en')}
                />
              </div>
            </Slide>
          )}

          {step === 'fuso' && (
            <Slide key="fuso">
              <Heading title={t('onboarding.timezone.title')} sub={t('onboarding.timezone.sub')} />
              <div className="space-y-5">
                <TimezoneSelect
                  id="onboarding-timezone"
                  value={appTimezone}
                  onChange={setAppTimezone}
                  label={t('onboarding.timezone.label')}
                  hint={t('onboarding.timezone.hint')}
                />
                <div className="flex flex-wrap justify-between gap-2 pt-2">
                  <Button
                    variant="ghost"
                    className="min-h-11"
                    type="button"
                    onClick={() => setStep('idioma')}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    {t('common.back')}
                  </Button>
                  <Button
                    variant="primary"
                    className="min-h-11"
                    type="button"
                    onClick={() => setStep('modo')}
                  >
                    {t('common.continue')}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Slide>
          )}

          {step === 'modo' && (
            <Slide key="modo">
              <Heading title={t('onboarding.mode.title')} sub={t('onboarding.mode.sub')} />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ModeCard
                  Icon={Users}
                  title={t('onboarding.mode.team')}
                  desc={t('onboarding.mode.teamDesc')}
                  selected={allowSignups}
                  onClick={() => chooseModo(true)}
                />
                <ModeCard
                  Icon={Lock}
                  title={t('onboarding.mode.solo')}
                  desc={t('onboarding.mode.soloDesc')}
                  selected={!allowSignups}
                  onClick={() => chooseModo(false)}
                />
              </div>
              <div className="flex flex-wrap justify-between gap-2 pt-2 mt-6">
                <Button
                  variant="ghost"
                  className="min-h-11"
                  type="button"
                  onClick={() => setStep('fuso')}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {t('common.back')}
                </Button>
              </div>
            </Slide>
          )}

          {step === 'perfil' && (
            <Slide key="perfil">
              <Heading title={t('onboarding.profile.title')} sub={t('onboarding.profile.sub')} />
              <div className="mb-6 flex flex-wrap items-center gap-4">
                <Avatar className="h-20 w-20 bg-[var(--color-app-surface)] border border-[var(--color-app-border-strong)]">
                  {avatarPreview && (
                    <AvatarPrimitive.Image
                      src={avatarPreview}
                      alt={userName}
                      className="h-full w-full object-cover"
                    />
                  )}
                  <AvatarFallback className="bg-transparent text-[var(--color-app-fg)] font-semibold text-2xl">
                    {userName
                      .split(/\s+/)
                      .map((p) => p[0])
                      .filter(Boolean)
                      .slice(0, 2)
                      .join('')
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="space-y-2">
                  <label className="inline-flex min-h-11 items-center gap-2 cursor-pointer focus-within:ring-2 focus-within:ring-[var(--theme-focus)] rounded-lg border border-[var(--color-app-border-strong)] bg-[var(--color-app-surface)] hover:bg-[var(--color-app-surface-hover)] px-3.5 py-2 text-sm font-medium transition-colors">
                    {pending === 'avatar' ? <Spinner /> : <Upload className="h-3.5 w-3.5" />}
                    {t('onboarding.profile.upload')}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      disabled={loading}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.currentTarget.value = '';
                        if (f) void uploadAvatar(f);
                      }}
                    />
                  </label>
                  <p className="text-xs text-[var(--color-app-muted)]">
                    {t('onboarding.profile.fileHint')}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap justify-between gap-2 pt-2">
                <Button
                  variant="ghost"
                  className="min-h-11"
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setError(null);
                    setStep('modo');
                  }}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  {t('common.back')}
                </Button>
                <Button
                  variant="primary"
                  className="min-h-11"
                  type="button"
                  onClick={finishOnboarding}
                  disabled={loading}
                >
                  {t('onboarding.profile.finish')}
                  {pending === 'finish' ? <Spinner /> : <Sparkles className="h-4 w-4" />}
                </Button>
              </div>
            </Slide>
          )}
        </AnimatePresence>
      </div>
    </FullScreenShell>
  );
}

function FullScreenShell({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <div className="h-dvh overflow-y-auto overscroll-contain">
      <AuthFrame story={false}>{children}</AuthFrame>
    </div>
  );
}

function Slide({ children }: { children: React.ReactNode }): React.ReactElement {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { x: 12 }}
      animate={{ x: 0 }}
      exit={reduceMotion ? undefined : { x: -12 }}
      transition={{ duration: reduceMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {children}
    </motion.div>
  );
}

function Heading({ title, sub }: { title: string; sub: string }): React.ReactElement {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="mb-7 space-y-2">
      <h1
        ref={heading}
        tabIndex={-1}
        className="font-display text-3xl font-semibold tracking-[-0.025em] outline-none"
      >
        {title}
      </h1>
      <p className="text-base text-[var(--color-app-muted)] leading-relaxed">{sub}</p>
    </div>
  );
}

function ModeCard({
  Icon,
  title,
  desc,
  selected,
  onClick,
}: {
  Icon: LucideIcon;
  title: string;
  desc: string;
  selected: boolean;
  onClick: () => void;
}): React.ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        'group relative rounded-xl border p-5 text-left transition-colors duration-150 motion-reduce:transition-none',
        selected
          ? 'border-[var(--color-accent-primary)] bg-[var(--color-accent-primary-soft)]'
          : 'border-[var(--color-app-border)] bg-[var(--color-app-bg-elevated)] hover:border-[var(--color-app-border-strong)] hover:bg-[var(--color-app-surface-hover)]',
      )}
    >
      <div
        className={cn(
          'h-9 w-9 rounded-lg flex items-center justify-center mb-3 transition-colors',
          selected
            ? 'bg-[var(--color-accent-primary-soft)] text-[var(--color-accent-primary)]'
            : 'bg-[var(--color-app-surface-hover)] text-[var(--color-app-muted)]',
        )}
      >
        <Icon className="h-4 w-4" />
      </div>
      {selected && (
        <CheckCircle2
          aria-hidden="true"
          className="absolute right-5 top-5 h-5 w-5 text-[var(--color-accent-primary)]"
        />
      )}
      <p className="mb-1 flex items-center justify-between gap-2 font-display text-lg font-semibold tracking-tight">
        {title}
        <ArrowRight
          aria-hidden
          className="h-4 w-4 shrink-0 text-[var(--color-accent-primary)] motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
        />
      </p>
      <p className="text-sm text-[var(--color-app-subtle)] leading-relaxed">{desc}</p>
    </button>
  );
}
