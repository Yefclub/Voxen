import { useEffect, useMemo, useState } from 'react';
import { Save } from '@/components/ui/icons';
import { toast } from '@/lib/toast';
import { AccountPageNav } from '../components/account/account-page-nav';
import { ResearchPreferencesSection } from '../components/account/research-preferences';
import { OrganizationPreferencesSection } from '../components/account/organization-preferences';
import {
  chainsEqual,
  mergeRoleDraft,
  reasoningEqual,
  RoleChainsEditor,
  type Reasoning,
  type AiProviderCatalog as ProviderCatalog,
  type AiProviderId as Provider,
  type Chains,
  type LocalStt,
} from '../components/account/ai-role-chains';
import { AiConnections, type ProviderStatus } from '../components/account/ai-connections';
import { Button } from '../components/ui/button';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { PageHeader, PageShell } from '../components/ui/page-shell';
import { Spinner } from '../components/ui/spinner';
import { FetchError } from '../components/ui/fetch-error';
import { ApiError, apiDelete, apiGet, apiPost, apiPut } from '../lib/api';
import { useI18n, type TranslateFn } from '../lib/i18n';

type ProbeStatus = 'valid' | 'invalid' | 'unknown';

interface AiSettings {
  providers: ProviderStatus[];
  chains: Chains;
  reasoning: Reasoning;
  catalog: ProviderCatalog[];
  local: LocalStt;
}

function errorMessage(error: unknown, t: TranslateFn): string {
  if (error instanceof ApiError) {
    const code = (error.body as { code?: string } | undefined)?.code;
    if (code === 'INVALID_KEY') return t('account.ai.invalidKey');
    if (code === 'RATE_LIMITED') return t('account.ai.rateLimited');
    if (code === 'INVALID_ROLES') return t('account.ai.rolesInvalid');
    if (code === 'LLM_AUTH') return t('account.ai.rejected');
  }
  return t('common.error');
}

export function ContaIaPage(): React.ReactElement {
  const { t, locale } = useI18n();
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [draftChains, setDraftChains] = useState<Chains>({});
  const [draftReasoning, setDraftReasoning] = useState<Reasoning>({
    fast: 'medium',
    standard: 'medium',
    vision: 'medium',
  });
  const [keys, setKeys] = useState<Partial<Record<Provider, string>>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{ action: string; message: string } | null>(null);
  const [removeTarget, setRemoveTarget] = useState<ProviderCatalog | null>(null);

  async function refresh(): Promise<void> {
    setLoadError(null);
    setRefreshing(true);
    try {
      const next = await apiGet<AiSettings>('/api/account/ai');
      const draft = settings
        ? mergeRoleDraft(
            settings,
            { chains: draftChains, reasoning: draftReasoning },
            next,
            new Set(next.providers.filter((item) => item.configured).map((item) => item.provider)),
          )
        : next;
      setSettings(next);
      setDraftChains(draft.chains);
      setDraftReasoning(draft.reasoning);
    } catch (error) {
      setLoadError(errorMessage(error, t));
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function run(action: string, task: () => Promise<void>): Promise<void> {
    if (busy || refreshing || loadError) return;
    setActionError(null);
    setBusy(action);
    try {
      await task();
    } catch (error) {
      setActionError({ action, message: errorMessage(error, t) });
    } finally {
      setBusy(null);
    }
  }

  function changeKey(provider: Provider, value: string | undefined): void {
    setKeys((current) => ({ ...current, [provider]: value }));
    if (actionError?.action.endsWith(`:${provider}`)) setActionError(null);
  }

  const saveKey = (provider: Provider) =>
    run(`save:${provider}`, async () => {
      const response = await apiPut<{ result: ProbeStatus }>(
        `/api/account/ai/providers/${provider}`,
        { apiKey: (keys[provider] ?? '').trim() },
      );
      toast[response.result === 'valid' ? 'success' : 'warning'](
        response.result === 'valid' ? t('account.ai.saved') : t('account.ai.savedUnknown'),
      );
      changeKey(provider, undefined);
      await refresh();
    });

  const testKey = (provider: Provider) =>
    run(`test:${provider}`, async () => {
      const result = await apiPost<{ provider: ProviderStatus }>(
        `/api/account/ai/providers/${provider}/test`,
      );
      if (result.provider.status === 'valid') toast.success(t('account.ai.tested'));
      await refresh();
    });

  const removeKey = (provider: Provider) =>
    run(`remove:${provider}`, async () => {
      await apiDelete(`/api/account/ai/providers/${provider}`);
      toast.success(t('account.ai.removed'));
      await refresh();
    });

  const saveRoles = () =>
    run('roles', async () => {
      const saved = await apiPut<Pick<AiSettings, 'chains' | 'reasoning'>>(
        '/api/account/ai/roles',
        { ...draftChains, reasoning: draftReasoning },
      );
      setSettings((previous) => previous && { ...previous, ...saved });
      setDraftChains(saved.chains);
      setDraftReasoning(saved.reasoning);
      toast.success(t('account.ai.rolesSaved'));
    });

  const configured = useMemo(
    () =>
      new Set(
        (settings?.providers ?? []).filter((item) => item.configured).map((item) => item.provider),
      ),
    [settings],
  );

  // The editor shows with no key when local STT is offered or already in the chain.
  const canEditRoles =
    settings !== null &&
    (configured.size > 0 ||
      settings.local.available ||
      (settings.chains.stt ?? []).some((entry) => entry.provider === 'local'));

  const rolesChanged =
    settings !== null &&
    (!chainsEqual(draftChains, settings.chains) ||
      !reasoningEqual(draftReasoning, settings.reasoning));

  const blocked = busy !== null || refreshing || loadError !== null;

  return (
    <PageShell width="wide">
      <PageHeader title={t('account.ai.title')} description={t('account.ai.description')} />

      <AccountPageNav />

      {loadError && (
        <FetchError message={loadError} onRetry={() => void refresh()} retrying={refreshing} />
      )}

      {settings === null ? (
        !loadError && (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        )
      ) : (
        <>
          <AiConnections
            catalog={settings.catalog}
            providers={settings.providers}
            keys={keys}
            onChange={changeKey}
            onSave={saveKey}
            onTest={testKey}
            onRemove={setRemoveTarget}
            busy={busy ?? (blocked ? 'refresh' : null)}
            error={actionError}
          />

          <section aria-labelledby="ai-roles" className="space-y-4">
            <div className="space-y-1">
              <h2 id="ai-roles" className="font-display text-xl font-semibold tracking-tight">
                {t('account.ai.rolesTitle')}
              </h2>
              {canEditRoles && (
                <p className="max-w-prose text-sm leading-relaxed text-[var(--color-app-muted)]">
                  {t('account.ai.rolesDescription')} {t('account.ai.reasoningHint')}
                </p>
              )}
            </div>
            {!canEditRoles && !rolesChanged ? (
              <p className="text-sm text-[var(--color-app-muted)]">{t('account.ai.rolesEmpty')}</p>
            ) : (
              <>
                <RoleChainsEditor
                  catalog={settings.catalog}
                  configured={configured}
                  local={settings.local}
                  chains={draftChains}
                  onChange={setDraftChains}
                  reasoning={draftReasoning}
                  onReasoningChange={setDraftReasoning}
                  disabled={blocked}
                  t={t}
                  locale={locale}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    variant="primary"
                    className="min-h-11"
                    disabled={blocked || !rolesChanged}
                    onClick={() => void saveRoles()}
                  >
                    {busy === 'roles' ? <Spinner /> : <Save className="h-4 w-4" />}
                    {t('account.ai.rolesSave')}
                  </Button>
                  {rolesChanged && (
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={blocked}
                      onClick={() => {
                        setDraftChains(settings.chains);
                        setDraftReasoning(settings.reasoning);
                        if (actionError?.action === 'roles') setActionError(null);
                      }}
                    >
                      {t('account.ai.discard')}
                    </Button>
                  )}
                </div>
                {actionError?.action === 'roles' && (
                  <p className="text-sm text-[var(--color-app-danger)]" role="alert">
                    {actionError.message}
                  </p>
                )}
              </>
            )}
          </section>
          <OrganizationPreferencesSection />
          <ResearchPreferencesSection />
        </>
      )}

      <ConfirmDialog
        open={removeTarget !== null}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
        title={t('account.ai.removeTitle', { provider: removeTarget?.label ?? '' })}
        description={t('account.ai.removeDescription')}
        confirmLabel={t('account.ai.remove')}
        variant="destructive"
        onConfirm={async () => {
          const target = removeTarget;
          setRemoveTarget(null);
          if (target) await removeKey(target.provider);
        }}
      />
    </PageShell>
  );
}
