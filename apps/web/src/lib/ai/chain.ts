import type { ResolvedRole } from './client';
import { AiError } from './errors';

export type ChainContext = { requestId: string; position: number };
export type Attempt<T> =
  | { ok: true; value: T; costUsd: number | null }
  | { ok: false; error: AiError; costUsd: number | null };

/** Failed requests may be billed too. Never replace unknown usage with zero. */
export function addCost(total: number | null, next: number | null): number | null {
  return total === null || next === null ? null : Math.round((total + next) * 1e8) / 1e8;
}

export function withTimeout(signal: AbortSignal | undefined, timeoutMs: number): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

/** Share an opaque diagnostic id across retries, never the source or provider keys. */
export async function runChain<T>(
  chain: readonly ResolvedRole[],
  signal: AbortSignal | undefined,
  attempt: (resolved: ResolvedRole, context: ChainContext) => Promise<Attempt<T>>,
): Promise<{ value: T; costUsd: number | null; modelRef: string }> {
  const requestId = crypto.randomUUID();
  let costUsd: number | null = 0;
  let lastError: AiError | undefined;
  for (const [index, resolved] of chain.entries()) {
    if (signal?.aborted) break;
    const outcome = await attempt(resolved, { requestId, position: index + 1 });
    costUsd = addCost(costUsd, outcome.costUsd);
    if (outcome.ok) {
      return { value: outcome.value, costUsd, modelRef: `${resolved.provider}:${resolved.model}` };
    }
    lastError = outcome.error;
  }
  const failure =
    signal?.aborted && lastError?.code !== 'TIMEOUT'
      ? new AiError('TIMEOUT', 'The model chain was interrupted.', {
          provider: lastError?.provider,
        })
      : (lastError ?? new AiError('LLM_FAILED', 'The model call failed.'));
  failure.costUsd = costUsd;
  throw failure;
}
