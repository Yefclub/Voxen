import { describe, expect, test } from 'bun:test';
import { mergeRoleDraft, type Chains, type Reasoning } from './ai-role-chains';

const google = { provider: 'google', model: 'gemini-4-hydrogen' } as const;
const router = { provider: 'openrouter', model: 'meta/muse-ember-1.1' } as const;
const local = { provider: 'local', model: 'parakeet-tdt-0.6b-v3' } as const;
const reasoning: Reasoning = { fast: 'medium', standard: 'medium', vision: 'medium' };

describe('Role drafts across credential changes', () => {
  test('accepts new defaults only where the user did not edit the chain or reasoning', () => {
    const previous = { chains: { fast: [google], standard: [google] }, reasoning };
    const draft = {
      chains: { fast: [], standard: [router, google] },
      reasoning: { ...reasoning, fast: 'off' as const },
    };
    const next = {
      chains: { fast: [google], standard: [google], vision: [router], stt: [router] },
      reasoning: { ...reasoning, vision: 'low' as const },
    };
    expect(mergeRoleDraft(previous, draft, next, new Set(['openrouter', 'google']))).toEqual({
      chains: { fast: [], standard: [router, google], vision: [router], stt: [router] },
      reasoning: { ...reasoning, vision: 'low', fast: 'off' },
    });
  });

  test('drops removed providers from unsaved chains while retaining local and fallback order', () => {
    const previous = { chains: { standard: [router], stt: [router] }, reasoning };
    const chains: Chains = { standard: [google, router], stt: [router, local] };
    const draft = { chains, reasoning };
    expect(mergeRoleDraft(previous, draft, { chains: {}, reasoning }, new Set(['google']))).toEqual(
      {
        chains: { standard: [google], stt: [local] },
        reasoning,
      },
    );
    expect(chains.stt).toHaveLength(2);
  });
});
