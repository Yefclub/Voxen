import { useState } from 'react';
import { AlertTriangle, KeyRound, RefreshCw, Save, Trash2 } from '@/components/ui/icons';
import { useI18n, type I18nKey } from '../../lib/i18n';
import { useMediaQuery } from '../../lib/use-media-query';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Spinner } from '../ui/spinner';
import type { AiProviderCatalog, AiProviderId } from './ai-role-chains';

export interface ProviderStatus {
  provider: AiProviderId;
  configured: boolean;
  last4: string | null;
  status: 'valid' | 'invalid' | 'unknown' | null;
  validatedAt: string | null;
}

interface ConnectionsProps {
  catalog: AiProviderCatalog[];
  providers: ProviderStatus[];
  keys: Partial<Record<AiProviderId, string>>;
  onChange: (provider: AiProviderId, value: string | undefined) => void;
  onSave: (provider: AiProviderId) => void;
  onTest: (provider: AiProviderId) => void;
  onRemove: (provider: AiProviderCatalog) => void;
  busy: string | null;
  error: { action: string; message: string } | null;
}

function KeyStatus({ data }: { data?: ProviderStatus }): React.ReactElement {
  const { t } = useI18n();
  if (!data?.configured) {
    return (
      <span className="text-xs text-[var(--color-app-muted)]">{t('account.ai.status.none')}</span>
    );
  }
  const label: I18nKey = `account.ai.status.${data.status ?? 'unknown'}`;
  return (
    <Badge
      variant={
        data.status === 'valid' ? 'success' : data.status === 'invalid' ? 'danger' : 'warning'
      }
    >
      {t(label)}
    </Badge>
  );
}

export function AiConnections({
  catalog,
  providers,
  keys,
  onChange,
  onSave,
  onTest,
  onRemove,
  busy,
  error,
}: ConnectionsProps): React.ReactElement | null {
  const { t, locale } = useI18n();
  const wide = useMediaQuery('(min-width: 1024px)');
  const [selected, setSelected] = useState<string | null>(null);
  const entries = catalog
    .map((item) => ({
      item,
      status: providers.find((p) => p.provider === item.provider),
    }))
    .sort((a, b) => Number(!!b.status?.configured) - Number(!!a.status?.configured));
  const current = entries.find(({ item }) => item.provider === selected) ?? entries[0];
  if (!current) return null;
  const { item, status } = current;
  const provider = item.provider;
  const configured = status?.configured === true;
  const inputId = `ai-key-${provider}`;
  const draft = keys[provider];
  function replaceKey(edit: boolean): void {
    onChange(provider, edit ? '' : undefined);
    requestAnimationFrame(() =>
      document.getElementById(edit ? inputId : `${inputId}-replace`)?.focus(),
    );
  }
  const editing = !configured || draft !== undefined;
  const defaultModel = item.models.find((model) => model.id === item.defaults.standard);
  const valid = /^[\x21-\x7e]{20,300}$/.test(draft?.trim() ?? '');
  const issue = error?.action.endsWith(`:${provider}`) ? error.message : null;
  return (
    <section aria-labelledby="ai-keys" className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-semibold tracking-tight" id="ai-keys">
          {t('account.ai.keysTitle')}
        </h2>
        <p className="text-sm text-[var(--color-app-muted)]" role="status">
          {t('account.ai.keysCount', {
            count: providers.filter((entry) => entry.configured).length,
            total: catalog.length,
          })}
        </p>
      </div>
      <div className="grid min-w-0 overflow-hidden rounded-xl border border-[var(--color-app-border)] bg-[var(--color-app-bg-elevated)] lg:grid-cols-[minmax(15rem,28%)_minmax(0,1fr)]">
        {wide ? (
          <div
            role="group"
            aria-label={t('account.ai.chooseProvider')}
            className="space-y-1 border-r border-[var(--color-app-border)] bg-[var(--color-app-surface)] p-2"
          >
            {entries.map(({ item: option, status: entry }) => (
              <button
                type="button"
                key={option.provider}
                aria-pressed={option.provider === provider}
                aria-controls="ai-provider-editor"
                disabled={busy !== null}
                className="flex min-h-12 w-full flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-[var(--color-app-subtle)] hover:bg-[var(--color-app-surface-hover)] aria-pressed:bg-[var(--color-accent-primary-soft)] aria-pressed:text-[var(--color-accent-primary)] focus-visible:outline-2 focus-visible:outline-[var(--theme-focus)]"
                onClick={() => setSelected(option.provider)}
              >
                {option.label}
                <KeyStatus data={entry} />
              </button>
            ))}
          </div>
        ) : (
          <div className="min-w-0 px-4 pt-4">
            <Select value={provider} disabled={busy !== null} onValueChange={setSelected}>
              <SelectTrigger
                aria-label={t('account.ai.chooseProvider')}
                className="h-auto min-h-11"
              >
                <SelectValue>{item.label}</SelectValue>
              </SelectTrigger>
              <SelectContent className="max-w-[calc(100vw-2.5rem)]">
                {entries.map(({ item: option, status: entry }) => (
                  <SelectItem
                    key={option.provider}
                    value={option.provider}
                    textValue={option.label}
                    className="min-h-11"
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      {option.label}
                      <KeyStatus data={entry} />
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div id="ai-provider-editor" className="flex min-w-0 flex-col gap-4 p-4 sm:p-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {wide && <h3 className="font-display text-lg font-semibold">{item.label}</h3>}
            {!wide && <KeyStatus data={status} />}
            {configured && status.last4 && (
              <span className="font-mono text-sm">••••{status.last4}</span>
            )}
            {configured && status.validatedAt && (
              <span className="text-xs text-[var(--color-app-muted)]">
                {t('account.ai.validatedAt', {
                  date: new Date(status.validatedAt).toLocaleString(locale, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }),
                })}
              </span>
            )}
          </div>
          {configured && status.status !== 'valid' && (
            <p className="flex max-w-prose gap-2 text-sm text-[var(--color-app-warning-fg)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {t(
                status.status === 'invalid'
                  ? 'account.ai.invalidWarning'
                  : 'account.ai.unknownWarning',
              )}
            </p>
          )}
          {provider === 'anthropic' && (
            <p className="max-w-prose text-sm text-[var(--color-app-muted)]">
              {t('account.ai.anthropicNoStt')}
            </p>
          )}
          {provider === 'openrouter' && defaultModel && (
            <p className="max-w-prose text-sm leading-relaxed text-[var(--color-app-subtle)]">
              {t('account.ai.openRouterCapture', { model: defaultModel.label })}
            </p>
          )}
          {provider === 'google' && (
            <p className="flex max-w-prose gap-2 text-sm leading-relaxed text-[var(--color-app-subtle)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-app-warning-fg)]" />
              {t('account.ai.geminiFreeTier')}
            </p>
          )}
          {editing ? (
            <form
              className="space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (valid && !busy) onSave(provider);
              }}
            >
              <Label htmlFor={inputId}>{t('account.ai.keyLabel')}</Label>
              <Input
                key={inputId}
                id={inputId}
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={draft ?? ''}
                disabled={busy !== null}
                aria-describedby={`${inputId}-hint`}
                aria-invalid={!!draft && !valid}
                placeholder={t(
                  configured ? 'account.ai.replacePlaceholder' : 'account.ai.keyPlaceholder',
                )}
                onChange={(event) => onChange(provider, event.target.value)}
                className="h-11"
              />
              <p
                id={`${inputId}-hint`}
                className={
                  draft && !valid
                    ? 'text-xs leading-relaxed text-[var(--color-app-danger)]'
                    : 'text-xs leading-relaxed text-[var(--color-app-muted)]'
                }
              >
                {t(draft && !valid ? 'account.ai.invalidKey' : 'account.ai.keyHint')}
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  className="min-h-11"
                  disabled={busy !== null || !valid}
                >
                  {busy === `save:${provider}` ? <Spinner /> : <Save className="h-4 w-4" />}
                  {t('account.ai.save')}
                </Button>
                {configured && (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={busy !== null}
                    onClick={() => replaceKey(false)}
                  >
                    {t('common.cancel')}
                  </Button>
                )}
              </div>
            </form>
          ) : (
            <div className="mt-auto flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                className="min-h-11 max-sm:px-2"
                disabled={busy !== null}
                onClick={() => onTest(provider)}
              >
                {busy === `test:${provider}` ? <Spinner /> : <RefreshCw className="h-4 w-4" />}
                {t('account.ai.test')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="min-h-11 max-sm:px-2"
                disabled={busy !== null}
                id={`${inputId}-replace`}
                onClick={() => replaceKey(true)}
              >
                <KeyRound className="h-4 w-4 max-sm:hidden" />
                {t('account.ai.replace')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="ml-auto min-h-11 min-w-11 max-sm:px-2 text-[var(--color-app-danger)]"
                aria-label={t('account.ai.remove')}
                disabled={busy !== null}
                onClick={() => onRemove(item)}
              >
                {busy === `remove:${provider}` ? <Spinner /> : <Trash2 className="h-4 w-4" />}
                <span className="max-sm:sr-only">{t('account.ai.remove')}</span>
              </Button>
            </div>
          )}
          {issue && (
            <p role="alert" className="text-sm text-[var(--color-app-danger)]">
              {issue}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
