import { ChevronDown, ChevronUp, Plus, X } from '@/components/ui/icons';
import type {
  CatalogModel as AiCatalogModel,
  ProviderCatalog as AiProviderCatalog,
} from '../../../lib/ai/catalog';
import type { TranslateFn } from '../../lib/i18n';
import { Badge } from '../ui/badge';
import { IconButton } from '../ui/icon-button';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

export type AiProviderId = 'openai' | 'anthropic' | 'openrouter' | 'xai' | 'google';
/** Chains also hold keyless `local` (speech-to-text on this server, spec 221). */
export type ChainProviderId = AiProviderId | 'local';
export type AiRoleId = 'fast' | 'standard' | 'vision' | 'stt';

export type { AiCatalogModel, AiProviderCatalog };

export type ChainEntry = { provider: ChainProviderId; model: string };
export type LocalStt = { available: boolean; model: string };
export type Chains = Partial<Record<AiRoleId, ChainEntry[]>>;
export type ReasoningEffort = 'off' | 'low' | 'medium' | 'high';
/** Only text roles have a user-configurable reasoning effort. */
export type Reasoning = Record<Exclude<AiRoleId, 'stt'>, ReasoningEffort>;

const EFFORTS: readonly ReasoningEffort[] = ['off', 'low', 'medium', 'high'];

export const AI_ROLE_IDS: readonly AiRoleId[] = ['fast', 'standard', 'vision', 'stt'];
export const MAX_CHAIN_LENGTH = 4;

const entryKey = (entry: ChainEntry) => `${entry.provider}::${entry.model}`;

function sameChain(a: Chains, b: Chains, role: AiRoleId): boolean {
  return (a[role] ?? []).map(entryKey).join('|') === (b[role] ?? []).map(entryKey).join('|');
}

export function chainsEqual(a: Chains, b: Chains): boolean {
  return AI_ROLE_IDS.every((role) => sameChain(a, b, role));
}

type RoleDraft = { chains: Chains; reasoning: Reasoning };

/** A credential refresh can fill empty roles or remove a provider. Keep independent edits. */
export function mergeRoleDraft(
  previous: RoleDraft,
  draft: RoleDraft,
  next: RoleDraft,
  configured: ReadonlySet<AiProviderId>,
): RoleDraft {
  const chains = { ...next.chains };
  const reasoning = { ...next.reasoning };
  for (const role of AI_ROLE_IDS) {
    if (!sameChain(previous.chains, draft.chains, role)) {
      chains[role] = (draft.chains[role] ?? []).filter(
        (entry) => entry.provider === 'local' || configured.has(entry.provider),
      );
    }
    if (role !== 'stt' && previous.reasoning[role] !== draft.reasoning[role]) {
      reasoning[role] = draft.reasoning[role];
    }
  }
  return { chains, reasoning };
}

export function reasoningEqual(a: Reasoning, b: Reasoning): boolean {
  return a.fast === b.fast && a.standard === b.standard && a.vision === b.vision;
}

function formatUsd(value: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'USD',
    maximumSignificantDigits: 3,
  }).format(value);
}

function capabilities(model: AiCatalogModel, t: TranslateFn): string | null {
  if (model.inputModalities) {
    const inputs = model.inputModalities.map((input) => t(`account.ai.input.${input}`));
    return inputs.join(' · ') + ' → ' + t('account.ai.input.text');
  }
  if (model.openRouterTranscription === 'verbose_json') return t('account.ai.timedAudio');
  if (model.openRouterTranscription === 'json') return t('account.ai.untimedAudio');
  return null;
}

function priceHint(model: AiCatalogModel, role: AiRoleId, t: TranslateFn, locale: string): string {
  if (role === 'stt' && model.openRouterTranscription === 'chat') {
    return t('account.ai.chatAudio');
  }
  return model.pricing.kind === 'tokens'
    ? t('account.ai.priceTokens', {
        input: formatUsd(model.pricing.inputPerMTok, locale),
        output: formatUsd(model.pricing.outputPerMTok, locale),
      })
    : t('account.ai.priceMinute', { price: formatUsd(model.pricing.perMinute, locale) });
}

interface RoleChainsEditorProps {
  catalog: AiProviderCatalog[];
  configured: ReadonlySet<AiProviderId>;
  local: LocalStt;
  chains: Chains;
  onChange: (next: Chains) => void;
  reasoning: Reasoning;
  onReasoningChange: (next: Reasoning) => void;
  disabled: boolean;
  t: TranslateFn;
  locale: string;
}

/** Ordered model list per role: the first entry is the primary, the rest are fallbacks. */
export function RoleChainsEditor({
  catalog,
  configured,
  local,
  chains,
  onChange,
  reasoning,
  onReasoningChange,
  disabled,
  t,
  locale,
}: RoleChainsEditorProps): React.ReactElement {
  function describe(
    entry: ChainEntry,
    role: AiRoleId,
  ): { label: string; hint: string | null; inputs?: string | null } {
    if (entry.provider === 'local') {
      return { label: t('account.ai.local.label'), hint: t('account.ai.local.free') };
    }
    const provider = catalog.find((item) => item.provider === entry.provider);
    const model = provider?.models.find((item) => item.id === entry.model);
    return provider && model
      ? {
          label: `${model.label} · ${provider.label}`,
          hint: priceHint(model, role, t, locale),
          inputs:
            role === 'stt' && model.openRouterTranscription === 'chat'
              ? null
              : capabilities(model, t),
        }
      : { label: `${entry.provider}:${entry.model}`, hint: null };
  }

  function update(role: AiRoleId, next: ChainEntry[]): void {
    onChange({ ...chains, [role]: next });
  }

  function move(role: AiRoleId, index: number, delta: -1 | 1): void {
    const next = [...(chains[role] ?? [])];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target]!, next[index]!];
    update(role, next);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {AI_ROLE_IDS.map((role) => {
        const chain = chains[role] ?? [];
        const used = new Set(chain.map(entryKey));
        const options = catalog
          .filter((provider) => configured.has(provider.provider))
          .flatMap((provider) =>
            provider.models
              .filter((model) => model.roles.includes(role))
              .map((model) => ({
                value: `${provider.provider}::${model.id}`,
                label: `${model.label} · ${provider.label}`,
                inputs: capabilities(model, t),
              })),
          );
        // Offered only while the sidecar answers; adding it is always the user's choice.
        if (role === 'stt' && local.available) {
          options.push({
            value: `local::${local.model}`,
            label: t('account.ai.local.label'),
            inputs: null,
          });
        }
        const available = options.filter((option) => !used.has(option.value));
        const full = chain.length >= MAX_CHAIN_LENGTH;
        const addId = `ai-chain-add-${role}`;
        return (
          <div
            key={role}
            className="min-w-0 space-y-3 rounded-xl border border-[var(--color-app-border)] bg-[var(--color-app-bg-elevated)] p-4 sm:p-5"
          >
            <div className="space-y-0.5">
              <Label htmlFor={addId} className="font-display text-base font-semibold">
                {t(`account.ai.role.${role}`)}
              </Label>
              <p className="text-xs leading-relaxed text-[var(--color-app-muted)]">
                {t(`account.ai.role.${role}Hint`)}
              </p>
            </div>
            {chain.length === 0 ? (
              <p className="text-xs text-[var(--color-app-muted)]">{t('account.ai.chainEmpty')}</p>
            ) : (
              <ol className="space-y-1.5">
                {chain.map((entry, index) => {
                  const shown = describe(entry, role);
                  const unavailable = entry.provider === 'local' && !local.available;
                  return (
                    <li
                      key={entryKey(entry)}
                      className="flex flex-wrap items-center justify-end gap-1 rounded-lg bg-[var(--color-app-surface)] py-2.5 pl-3 pr-2"
                    >
                      <div className="min-w-0 flex-[1_1_12rem] space-y-0.5 max-[420px]:min-w-full">
                        <p className="text-xs font-medium text-[var(--color-app-subtle)]">
                          {index === 0
                            ? t('account.ai.chainPrimary')
                            : t('account.ai.chainFallback', { n: index })}
                        </p>
                        <p className="flex flex-wrap items-center gap-1.5 [overflow-wrap:anywhere] text-sm font-medium text-[var(--color-app-fg)]">
                          {shown.label}
                          {unavailable && (
                            <Badge variant="muted" className="px-1.5 text-xs">
                              {t('account.ai.local.unavailable')}
                            </Badge>
                          )}
                        </p>
                        {shown.inputs && (
                          <p className="text-xs leading-relaxed text-[var(--color-app-muted)]">
                            {shown.inputs}
                          </p>
                        )}
                        {shown.hint && (
                          <p className="text-xs leading-relaxed text-[var(--color-app-muted)]">
                            {shown.hint}
                          </p>
                        )}
                      </div>
                      <div
                        className="flex shrink-0 items-center gap-1"
                        role="group"
                        aria-label={shown.label}
                      >
                        <IconButton
                          label={t('account.ai.moveUp')}
                          className="size-9 max-[420px]:size-11"
                          disabled={disabled || index === 0}
                          onClick={() => move(role, index, -1)}
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </IconButton>
                        <IconButton
                          label={t('account.ai.moveDown')}
                          className="size-9 max-[420px]:size-11"
                          disabled={disabled || index === chain.length - 1}
                          onClick={() => move(role, index, 1)}
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </IconButton>
                        <IconButton
                          label={t('account.ai.removeEntry')}
                          className="size-9 max-[420px]:size-11"
                          disabled={disabled}
                          onClick={() =>
                            update(
                              role,
                              chain.filter((_, position) => position !== index),
                            )
                          }
                        >
                          <X className="h-3.5 w-3.5" />
                        </IconButton>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
            <Select
              value=""
              disabled={disabled || full || available.length === 0}
              onValueChange={(value) => {
                const [provider, model] = value.split('::');
                if (provider && model) {
                  update(role, [...chain, { provider: provider as ChainProviderId, model }]);
                }
              }}
            >
              <SelectTrigger id={addId} className="h-11 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                  <SelectValue
                    placeholder={full ? t('account.ai.chainFull') : t('account.ai.chainAdd')}
                  />
                </span>
              </SelectTrigger>
              <SelectContent className="max-h-[var(--radix-select-content-available-height)] w-[max(20rem,var(--radix-select-trigger-width))] max-w-[calc(100vw-1.5rem)]">
                {available.map((option) => (
                  <SelectItem key={option.value} value={option.value} textValue={option.label}>
                    {option.label}
                    {option.inputs && (
                      <span className="block text-xs leading-relaxed text-[var(--color-app-muted)]">
                        {option.inputs}
                      </span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {role !== 'stt' && (
              <div className="space-y-1.5 pt-1">
                <Label htmlFor={`ai-reasoning-${role}`} className="text-xs">
                  {t('account.ai.reasoningLabel')}
                </Label>
                <Select
                  value={reasoning[role]}
                  disabled={disabled}
                  onValueChange={(value) =>
                    onReasoningChange({ ...reasoning, [role]: value as ReasoningEffort })
                  }
                >
                  <SelectTrigger id={`ai-reasoning-${role}`} className="h-11 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EFFORTS.map((effort) => (
                      <SelectItem key={effort} value={effort}>
                        {t(`account.ai.reasoning.${effort}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
