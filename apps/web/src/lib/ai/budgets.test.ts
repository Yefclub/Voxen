import { expect, spyOn, test } from 'bun:test';
import { APICallError } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { z } from 'zod';
import { createAiClient } from './client';

const models = ['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.5-flash-lite'];
const request = (model: MockLanguageModelV4, role: 'standard' | 'vision', signal?: AbortSignal) =>
  createAiClient({
    getRoles: async () => ({ [role]: models.map((model) => ({ provider: 'google', model })) }),
    getReasoning: async () => ({ fast: 'medium', standard: 'medium', vision: 'medium' }),
    getKey: async () => 'private-key',
    languageModel: () => model,
  }).generateStructured({
    userId: 'test-user',
    role,
    instructions: 'private-prompt',
    untrusted: [{ text: 'private-source' }],
    schema: z.object({ title: z.string() }),
    maxOutputTokens: 100,
    signal,
  });

test.each([
  ['vision', 20_000],
  ['standard', 60_000],
] as const)(
  'limits %s across the chain and shares one deadline across schema retries',
  async (role, entryMs) => {
    const spy = spyOn(AbortSignal, 'timeout');
    const model = new MockLanguageModelV4({
      doGenerate: async () => ({
        content: [{ type: 'text', text: 'invalid' }],
        finishReason: { unified: 'stop', raw: undefined },
        usage: {
          inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
          outputTokens: { total: 1, text: 1, reasoning: undefined },
        },
        warnings: [],
      }),
    });
    try {
      await expect(request(model, role)).rejects.toMatchObject({ code: 'LLM_FAILED' });
      expect(model.doGenerateCalls).toHaveLength(6);
      expect(spy.mock.calls.map(([ms]) => ms)).toEqual([entryMs * 2, entryMs, entryMs, entryMs]);
    } finally {
      spy.mockRestore();
    }
  },
);

test('does not spend a transport retry before falling back on HTTP 503', async () => {
  const model = new MockLanguageModelV4({
    doGenerate: async () => {
      throw new APICallError({
        message: 'unavailable',
        url: 'https://example.invalid',
        requestBodyValues: {},
        statusCode: 503,
        isRetryable: true,
      });
    },
  });
  await expect(request(model, 'standard')).rejects.toMatchObject({ status: 503 });
  expect(model.doGenerateCalls).toHaveLength(3);
});

test('an already expired caller cannot start an attempt', async () => {
  const model = new MockLanguageModelV4();
  await expect(request(model, 'vision', AbortSignal.abort())).rejects.toMatchObject({
    code: 'TIMEOUT',
  });
  expect(model.doGenerateCalls).toHaveLength(0);
});

test('expiration of the whole chain stops fallback', async () => {
  const budget = new AbortController();
  const normal = AbortSignal.timeout.bind(AbortSignal);
  const spy = spyOn(AbortSignal, 'timeout').mockImplementation((ms) =>
    ms === 40_000 ? budget.signal : normal(ms),
  );
  const model = new MockLanguageModelV4({
    doGenerate: async () => {
      budget.abort(new DOMException('deadline', 'TimeoutError'));
      throw new DOMException('deadline', 'TimeoutError');
    },
  });
  try {
    await expect(request(model, 'vision')).rejects.toMatchObject({ code: 'TIMEOUT' });
    expect(model.doGenerateCalls).toHaveLength(1);
  } finally {
    spy.mockRestore();
  }
});

test('a stalled settings lookup cannot hold a structured request past cancellation', async () => {
  const controller = new AbortController();
  const client = createAiClient({
    getRoles: () =>
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('stalled')), 300)),
    getReasoning: async () => ({ fast: 'medium', standard: 'medium', vision: 'medium' }),
  });
  const response = client.generateStructured({
    userId: 'test-user',
    role: 'standard',
    instructions: 'test',
    untrusted: [],
    schema: z.object({ title: z.string() }),
    maxOutputTokens: 100,
    signal: controller.signal,
  });
  controller.abort('caller cancelled');
  await expect(response).rejects.toMatchObject({ code: 'TIMEOUT' });
}, 1000);

test('a model ignoring abort releases its slot for fallback when the entry expires', async () => {
  const entry = new AbortController();
  let stalledCallSettled = false;
  const normal = AbortSignal.timeout.bind(AbortSignal);
  const spy = spyOn(AbortSignal, 'timeout').mockImplementation((ms) =>
    ms === 20_000 && !entry.signal.aborted ? entry.signal : normal(ms),
  );
  const model = new MockLanguageModelV4({
    doGenerate: async () => {
      if (!entry.signal.aborted) {
        entry.abort(new DOMException('deadline', 'TimeoutError'));
        return new Promise<never>((_, reject) =>
          setTimeout(() => {
            stalledCallSettled = true;
            reject(new Error('stalled'));
          }, 300),
        );
      }
      return {
        content: [{ type: 'text', text: '{"title":"Fallback"}' }],
        finishReason: { unified: 'stop', raw: undefined },
        usage: {
          inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
          outputTokens: { total: 1, text: 1, reasoning: undefined },
        },
        warnings: [],
      };
    },
  });
  try {
    await expect(request(model, 'vision')).resolves.toMatchObject({
      modelRef: 'google:gemini-3.8-flash',
      output: { title: 'Fallback' },
    });
    expect(stalledCallSettled).toBeFalse();
    expect(model.doGenerateCalls).toHaveLength(2);
  } finally {
    spy.mockRestore();
  }
}, 1000);
