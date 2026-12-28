import { describe, expect, test } from 'bun:test';
import { StreamProviderError } from 'ai';
import { AiError } from './errors';
import { startAiAttempt } from './attempt';
import { toAiError } from './error-mapping';

describe('AI attempt diagnostics', () => {
  test('emits only bounded fields for HTTP errors and success', () => {
    const events: unknown[] = [];
    const target = {
      provider: 'google' as const,
      model: 'gemini-4-hydrogen',
      apiKey: 'private-key',
    };
    const context = {
      role: 'vision' as const,
      operation: 'structured' as const,
      requestId: 'req-1',
      position: 2,
      attempt: 1,
    };
    const collect = (_level: string, _event: string, fields?: unknown) => {
      events.push(fields);
    };
    startAiAttempt(
      target,
      context,
      collect,
    )(new AiError('LLM_FAILED', 'source content', { status: 503, retryable: true }));
    startAiAttempt(target, context, collect)();
    expect(events[0]).toMatchObject({
      role: 'vision',
      operation: 'structured',
      request_id: 'req-1',
      provider: 'google',
      model: 'gemini-4-hydrogen',
      chain_position: 2,
      attempt: 1,
      duration_ms: expect.any(Number),
      outcome: 'error',
      error_code: 'LLM_FAILED',
      category: 'http',
      http_status: 503,
      retryable: true,
    });
    expect(events[1]).toMatchObject({ outcome: 'success' });
    expect(JSON.stringify(events)).not.toMatch(/private-key|source content/);
  });

  test('preserves the status and retryability of an SDK streaming error without the payload', () => {
    const error = new StreamProviderError({
      message: 'private message',
      statusCode: 503,
      isRetryable: true,
      data: { source: 'private payload' },
    });
    const mapped = toAiError(error, { provider: 'google', apiKey: 'private-key' });
    expect(mapped).toMatchObject({ code: 'LLM_FAILED', status: 503, retryable: true });
    expect(mapped.message + JSON.stringify(mapped)).not.toContain('private');
  });

  test('detects transient DNS failures inside provider errors without logging a hostname', () => {
    const failure = new Error('fetch failed', {
      cause: Object.assign(new Error('example.test'), { code: 'EAI_AGAIN' }),
    });
    const mapped = toAiError(failure, { provider: 'google', apiKey: 'private-key' });
    expect(mapped).toMatchObject({ code: 'LLM_FAILED', retryable: true, transport: 'dns' });
    expect(mapped.message).not.toContain('example.test');
  });
});
