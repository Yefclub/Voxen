import { structuredLog, validCorrelationId } from '../structured-log';
import type { AiRole, ChainProvider } from './catalog';
import type { AiError } from './errors';

type AttemptContext = {
  role: AiRole;
  operation: 'structured' | 'speech' | 'assistant';
  requestId: string;
  position: number;
  attempt: number;
  chunk?: number;
  jobId?: string;
};

/** Select fields explicitly. The resolved entry contains a key and upstream errors can echo data. */
export function startAiAttempt(
  entry: { provider: ChainProvider; model: string },
  context: AttemptContext,
  log = structuredLog,
) {
  const start = performance.now();
  return (error?: AiError, category?: 'schema' | 'cancelled') => {
    const status = error?.status;
    const httpStatus =
      status && Number.isInteger(status) && status >= 100 && status <= 599 ? status : undefined;
    log(error ? 'warning' : 'info', 'ai-attempt-finished', {
      operation: context.operation,
      request_id: validCorrelationId(context.requestId),
      job_id: validCorrelationId(context.jobId) ?? undefined,
      role: context.role,
      provider: entry.provider,
      model: entry.model,
      chain_position: context.position,
      attempt: context.attempt,
      chunk_index: context.chunk,
      duration_ms: Math.round(performance.now() - start),
      outcome: error ? 'error' : 'success',
      error_code: error?.code,
      category:
        category ??
        (error
          ? (error.transport ??
            (error.code === 'TIMEOUT' ? 'timeout' : httpStatus ? 'http' : 'provider'))
          : undefined),
      http_status: httpStatus,
      retryable: error?.retryable,
    });
  };
}
