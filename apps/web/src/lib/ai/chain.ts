import type { ResolvedRole } from './client';
import { AiError } from './errors';

export type ChainContext = { requestId: string; position: number };
export type Attempt<T> =
  | { ok: true; value: T; costUsd: number | null; knownCostUsd?: number }
  | { ok: false; error: AiError; costUsd: number | null };

/** Failed requests may be billed too. Never replace unknown usage with zero. */
export function addCost(total: number | null, next: number | null): number | null {
  return total === null || next === null ? null : Math.round((total + next) * 1e8) / 1e8;
}

export function withTimeout(signal: AbortSignal | undefined, timeoutMs: number): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

/** Also stop waiting on settings or an SDK implementation that ignores cancellation. */
export async function withinDeadline<T>(
  signal: AbortSignal,
  start: () => Promise<T>,
  speech?: { provider: ResolvedRole['provider']; caller?: AbortSignal },
): Promise<T> {
  const expired = () =>
    new AiError('TIMEOUT', 'The model deadline expired.', {
      provider: speech?.provider,
      // A stalled local sidecar can be retried. The caller's own deadline is final.
      retryable: speech?.provider === 'local' && !speech.caller?.aborted,
    });
  if (signal.aborted) throw expired();
  let abort!: () => void;
  const interrupted = new Promise<never>((_, reject) => {
    abort = () => reject(expired());
    signal.addEventListener('abort', abort, { once: true });
  });
  try {
    return await Promise.race([interrupted, start()]);
  } finally {
    signal.removeEventListener('abort', abort);
  }
}

/** Share an opaque diagnostic id across retries, never the source or provider keys. */
export async function runChain<T>(
  chain: readonly ResolvedRole[],
  signal: AbortSignal | undefined,
  attempt: (resolved: ResolvedRole, context: ChainContext) => Promise<Attempt<T>>,
): Promise<{ value: T; costUsd: number | null; modelRef: string; knownCostUsd?: number }> {
  const requestId = crypto.randomUUID();
  let costUsd: number | null = 0;
  let knownFailedUsd = 0;
  let lastError: AiError | undefined;
  for (const [index, resolved] of chain.entries()) {
    if (signal?.aborted) break;
    const outcome = await attempt(resolved, { requestId, position: index + 1 });
    costUsd = addCost(costUsd, outcome.costUsd);
    if (outcome.ok) {
      const subtotal = knownFailedUsd + (outcome.costUsd ?? outcome.knownCostUsd ?? 0);
      return {
        value: outcome.value,
        costUsd,
        ...(costUsd === null && { knownCostUsd: Math.round(subtotal * 1e8) / 1e8 }),
        modelRef: `${resolved.provider}:${resolved.model}`,
      };
    }
    knownFailedUsd += outcome.costUsd ?? outcome.error.knownCostUsd ?? 0;
    lastError = outcome.error;
  }
  const failure =
    signal?.aborted && lastError?.code !== 'TIMEOUT'
      ? new AiError('TIMEOUT', 'The model chain was interrupted.', {
          provider: lastError?.provider,
        })
      : (lastError ?? new AiError('LLM_FAILED', 'The model call failed.'));
  failure.costUsd = costUsd;
  if (costUsd === null) failure.knownCostUsd = Math.round(knownFailedUsd * 1e8) / 1e8;
  throw failure;
}
