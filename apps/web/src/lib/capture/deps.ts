// ============================================================================
// Capture runtime dependencies: worker client + AI client adapter (spec 220)
// ============================================================================

import { generateStructured, resolveRoleChain, sttPrefersWav, transcribeAudio } from '../ai/client';
import type { AiRole, CaptureAi, CaptureDeps } from './ports';
import { waitForCaptureNetwork } from './startup';
import { createCaptureWorkerClient } from './worker-client';

const NOT_CONFIGURED = new Set(['AI_NOT_CONFIGURED', 'STT_NOT_CONFIGURED']);

async function configuredProviders(userId: string, role: AiRole) {
  try {
    const chain = await resolveRoleChain(userId, role);
    return chain.map((entry) => entry.provider);
  } catch (error) {
    const code = (error as { code?: unknown } | null)?.code;
    if (typeof code === 'string' && NOT_CONFIGURED.has(code)) return [];
    throw error;
  }
}

export const cloudCaptureAi: CaptureAi = {
  prepareCapture: async (userId, signal) => {
    const providers = await configuredProviders(userId, 'standard');
    if (!providers.length) return false;
    await waitForCaptureNetwork(providers, { signal });
    return true;
  },
  isRoleConfigured: async (userId, role) => (await configuredProviders(userId, role)).length > 0,
  chainLength: async (userId, role) => (await configuredProviders(userId, role)).length,
  // WAV preserves any available local STT fallback, including cloud-first chains.
  sttAudioFormat: async (userId) => ((await sttPrefersWav(userId)) ? 'wav' : 'mp3'),
  generateStructured: (input) => generateStructured(input),
  transcribeAudio: (input) => transcribeAudio(input),
};

let override: CaptureDeps | null = null;
let cached: CaptureDeps | null = null;

export function getCaptureDeps(): CaptureDeps {
  if (override) return override;
  cached ??= { worker: createCaptureWorkerClient(), ai: cloudCaptureAi };
  return cached;
}

/** Test seam: replace the worker and AI clients. Pass null to restore. */
export function setCaptureDepsForTests(deps: CaptureDeps | null): void {
  override = deps;
}
