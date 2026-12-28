import { lookup } from 'node:dns/promises';
import { setTimeout as pause } from 'node:timers/promises';
import type { ChainProvider } from '../ai/catalog';
import { PROVIDER_BASE_URLS } from '../ai/client';
import { structuredLog } from '../structured-log';

const STARTUP_GRACE_SECONDS = 120;
type Dependencies = {
  uptime: () => number;
  resolve: (host: string) => Promise<unknown>;
  pause: (ms: number) => Promise<unknown>;
};

/** A restarted web process may recover a lease before Docker DNS is ready.
 * Keep the heartbeat running, and only check the user's configured text hosts.
 * A healthy fallback is enough. No paid requests or source URLs are involved.
 */
export async function waitForCaptureNetwork(
  providers: ChainProvider[],
  deps: Dependencies = { uptime: () => process.uptime(), resolve: lookup, pause },
) {
  if (deps.uptime() >= STARTUP_GRACE_SECONDS) return;
  const hosts = new Set(
    providers.flatMap((provider) =>
      provider === 'local' ? [] : [new URL(PROVIDER_BASE_URLS[provider]).hostname],
    ),
  );
  if (!hosts.size) return;
  let waiting = false;
  while (deps.uptime() < STARTUP_GRACE_SECONDS) {
    try {
      await Promise.any([...hosts].map((host) => deps.resolve(host)));
      return;
    } catch {
      if (!waiting) structuredLog('warning', 'capture-waiting-for-dns');
      waiting = true;
      const remaining = STARTUP_GRACE_SECONDS - deps.uptime();
      if (remaining <= 0) return;
      await deps.pause(Math.min(5, remaining) * 1000);
    }
  }
}
