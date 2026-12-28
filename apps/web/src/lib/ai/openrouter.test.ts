import { describe, expect, test } from 'bun:test';
import { ToolLoopAgent, isStepCount, tool } from 'ai';
import { z } from 'zod';
import { AI_CATALOG, estimateTextCostUsd, modelServesRole } from './catalog';
import { callOptions, createAiClient } from './client';

const MUSE = 'meta/muse-ember-1.1';
const ROUTING = { require_parameters: true, data_collection: 'deny' };
const CHAT = 'https://openrouter.ai/api/v1/chat/completions';
const TEST_KEY = 'openrouter-test-credential';
const USER = 'user-a';

function setup(model: string, respond: (requestIndex: number) => Response) {
  const requests: Array<{ url: string; body: Record<string, unknown>; headers: Headers }> = [];
  const chain = [{ provider: 'openrouter' as const, model }];
  const client = createAiClient({
    getKey: async () => TEST_KEY,
    getRoles: async () => ({ vision: chain, standard: chain }),
    getReasoning: async () => ({ fast: 'medium', standard: 'medium', vision: 'off' }),
    fetch: (async (input: RequestInfo | URL, init?: RequestInit) => {
      requests.push({
        url: String(input),
        body: JSON.parse(String(init?.body)),
        headers: new Headers(init?.headers),
      });
      return respond(requests.length);
    }) as typeof fetch,
  });
  return { requests, client };
}

describe('OpenRouter multimodal catalog', () => {
  test('the reviewed five-input models serve text and vision and arbitrary ids stay unavailable', () => {
    const catalog = AI_CATALOG.openrouter;
    expect(catalog.defaults).toMatchObject({ fast: MUSE, standard: MUSE, vision: MUSE });
    const models = catalog.models.filter((model) => model.inputModalities?.includes('audio'));
    expect(models.map((model) => model.id)).toEqual([
      MUSE,
      'meta/muse-ember',
      'meta/muse-spark-open',
      'meta/muse-wonder',
      'google/gemini-helium',
      'google/gemini-4-hydrogen',
      'google/gemini-4-neon',
      'google/gemini-4-carbon',
      'google/gemini-4-argon',
      'google/gemini-3.8-flash',
      'google/gemini-3.5-flash-lite',
      'google/gemini-3.5-flash',
    ]);
    for (const model of models) {
      expect(model.inputModalities).toEqual(['text', 'image', 'audio', 'video', 'file']);
      expect(model.vision).toBe(true);
      expect(model.contextWindow).toBe(1_048_576);
      expect(model.roles).toEqual(expect.arrayContaining(['fast', 'standard', 'vision']));
      expect(model.reasoning).toBe(true);
      expect(estimateTextCostUsd(model, { inputTokens: 1, outputTokens: 1 })).toBeGreaterThan(0);
    }
    expect(modelServesRole('openrouter', MUSE + ':free', 'fast')).toBe(false);
    expect(modelServesRole('openrouter', 'openrouter/auto', 'vision')).toBe(false);
    expect(modelServesRole('google', MUSE, 'standard')).toBe(false);
  });

  test.each([
    ['anthropic/claude-haiku-5.5', 100_000, 0.1, 0.5, 0.5, 2.5],
    ['openai/gpt-6-luna', 272_000, 0.1, 0.5, 0.2, 0.75],
    ['x-ai/grok-4.3', 200_000, 1.25, 2.5, 2.5, 5],
    ['deepseek/deepseek-v4.1-flash', 200_000, 0.05, 0.24, 0.05, 0.24],
  ] as const)(
    'retains %s with reviewed modalities and prompt tiers',
    (id, threshold, baseIn, baseOut, longIn, longOut) => {
      const model = AI_CATALOG.openrouter.models.find((candidate) => candidate.id === id)!;
      expect(model.inputModalities).toEqual(
        id.startsWith('deepseek/') ? ['text', 'image'] : ['text', 'image', 'file'],
      );
      const cost = (inputTokens: number) =>
        estimateTextCostUsd(model, { inputTokens, outputTokens: 1000 });
      expect(cost(threshold)).toBeCloseTo((threshold * baseIn + 1000 * baseOut) / 1e6, 7);
      expect(cost(threshold + 1)).toBeCloseTo(((threshold + 1) * longIn + 1000 * longOut) / 1e6, 7);
    },
  );

  test.each([
    [MUSE, 'minimal'],
    ['meta/muse-spark-open', 'low'],
    ['google/gemini-4-hydrogen', 'low'],
    ['google/gemini-helium', 'minimal'],
  ])(
    '%s sends strict JSON schema and image bytes with minimum reasoning',
    async (model, effort) => {
      const { client, requests } = setup(model, () =>
        Response.json({
          choices: [
            {
              index: 0,
              message: { role: 'assistant', content: '{"title":"OK"}' },
              finish_reason: 'stop',
            },
          ],
          usage: { prompt_tokens: 1000, completion_tokens: 500, total_tokens: 1500 },
        }),
      );
      const result = await client.generateStructured({
        userId: USER,
        role: 'vision',
        instructions: 'Describe the frame.',
        untrusted: [{ text: 'sample' }, { image: new Uint8Array([1, 2]), mime: 'image/jpeg' }],
        schema: z.object({ title: z.string() }),
        maxOutputTokens: 200,
      });
      expect(result.output).toEqual({ title: 'OK' });
      if (model === MUSE) expect(result.costUsd).toBeCloseTo(0.000245, 10);
      expect(requests).toHaveLength(1);
      const { url, headers, body } = requests[0]!;
      expect(url).toBe(CHAT);
      expect(headers.get('authorization')).toBe('Bearer ' + TEST_KEY);
      expect(body).toMatchObject({
        model,
        provider: ROUTING,
        reasoning: { effort, exclude: true },
        max_tokens: 2200,
        response_format: {
          type: 'json_schema',
          json_schema: {
            strict: true,
            schema: { properties: { title: { type: 'string' } }, required: ['title'] },
          },
        },
      });
      expect(body.messages).toContainEqual(
        expect.objectContaining({
          role: 'user',
          content: expect.arrayContaining([
            expect.objectContaining({
              type: 'image_url',
              image_url: expect.objectContaining({ url: 'data:image/jpeg;base64,AQI=' }),
            }),
          ]),
        }),
      );
      expect(body.tools).toBeUndefined();
      expect(body.plugins).toBeUndefined();
    },
  );

  test('the assistant streams a permitted tool call and sends its result back to Muse', async () => {
    const { client, requests } = setup(MUSE, (i) => {
      const delta =
        i === 1
          ? {
              tool_calls: [
                {
                  index: 0,
                  id: 'call_1',
                  type: 'function',
                  function: { name: 'search_knowledge', arguments: '{"query":"test"}' },
                },
              ],
            }
          : { content: 'Found.' };
      const data = [
        { delta: { role: 'assistant', ...delta }, finish_reason: null },
        { delta: {}, finish_reason: i === 1 ? 'tool_calls' : 'stop' },
      ]
        .map(
          (choice) =>
            'data: ' +
            JSON.stringify({ id: 'chat-1', model: MUSE, choices: [{ index: 0, ...choice }] }) +
            '\n\n',
        )
        .join('');
      return new Response(data + 'data: [DONE]\n\n', {
        headers: { 'content-type': 'text/event-stream' },
      });
    });
    const entry = await client.resolveRole(USER, 'standard');
    if (entry.provider !== 'openrouter') throw new Error('Expected OpenRouter');
    const agent = new ToolLoopAgent({
      model: client.providerLanguageModel(entry),
      tools: {
        search_knowledge: tool({
          inputSchema: z.object({ query: z.string() }),
          execute: async ({ query }) => 'match for ' + query,
        }),
      },
      stopWhen: isStepCount(2),
      maxRetries: 0,
      ...callOptions(entry.provider, entry.catalog, 'medium'),
    });
    const result = await agent.stream({ prompt: 'Search for test.' });
    expect(await result.text).toBe('Found.');
    expect(requests).toHaveLength(2);
    for (const { url, body } of requests) {
      expect(url).toBe(CHAT);
      expect(body).toMatchObject({
        model: MUSE,
        provider: ROUTING,
        stream: true,
        reasoning: { effort: 'medium', exclude: true },
      });
      expect(body.tools).toMatchObject([
        { type: 'function', function: { name: 'search_knowledge' } },
      ]);
      expect(body.plugins).toBeUndefined();
    }
    expect(requests[1]!.body.messages).toContainEqual(
      expect.objectContaining({
        role: 'tool',
        tool_call_id: 'call_1',
        content: 'match for test',
      }),
    );
  });
});

test.each([[false], [true]])('missing OpenRouter usage stays unknown (retry %s)', async (retry) => {
  const { client, requests } = setup(MUSE, (index) => {
    const invalid = retry && index === 1;
    return Response.json({
      choices: [
        {
          index: 0,
          message: { role: 'assistant', content: invalid ? 'invalid' : '{"title":"OK"}' },
          finish_reason: 'stop',
        },
      ],
      ...(invalid
        ? { usage: { prompt_tokens: 1000, completion_tokens: 500, total_tokens: 1500 } }
        : {}),
    });
  });
  const result = await client.generateStructured({
    userId: USER,
    role: 'standard',
    instructions: 'Return a title.',
    untrusted: [{ text: 'sample' }],
    schema: z.object({ title: z.string() }),
    maxOutputTokens: 100,
  });
  expect(requests).toHaveLength(retry ? 2 : 1);
  expect(result.costUsd).toBeNull();
  expect(result.knownCostUsd).toBe(retry ? 0.000245 : 0);
  expect(result.usage).toEqual({ inputTokens: undefined, outputTokens: undefined });
});
