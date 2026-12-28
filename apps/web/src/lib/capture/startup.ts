import { lookup } from 'node:dns/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import type { ChainProvider } from '../ai/catalog';
import { withinDeadline, withTimeout } from '../ai/chain';
import { PROVIDER_BASE_URLS } from '../ai/client';
import { structuredLog } from '../structured-log';

const STARTUP_GRACE_SECONDS = 120;
type Dependencies = {
  signal?: AbortSignal;
  uptime?: () => number;
  resolve?: (host: string) => Promise<unknown>;
  pause?: (ms: number) => Promise<unknown>;
};

/** A restarted web process may recover a lease before Docker DNS is ready.
 * Keep the heartbeat running, and only check the user's configured text hosts.
 * A healthy fallback is enough. No paid requests or source URLs are involved.
 */
export async function waitForCaptureNetwork(
  providers: ChainProvider[],
  { signal, uptime = () => process.uptime(), resolve = lookup, pause = sleep }: Dependencies,
) {
  signal?.throwIfAborted();
  const remaining = STARTUP_GRACE_SECONDS - uptime();
  if (remaining <= 0) return;
  const hosts = new Set(
    providers.flatMap((provider) =>
      provider === 'local' ? [] : [new URL(PROVIDER_BASE_URLS[provider]).hostname],
    ),
  );
  if (!hosts.size) return;
  const deadline = withTimeout(signal, Math.ceil(remaining * 1000));
  let waiting = false;
  try {
    while (uptime() < STARTUP_GRACE_SECONDS) {
      const ready = await withinDeadline(deadline, () =>
        Promise.any([...hosts].map((host) => resolve(host))).then(
          () => true,
          () => false,
        ),
      );
      if (ready) break;
      if (!waiting) structuredLog('warning', 'capture-waiting-for-dns');
      waiting = true;
      const seconds = STARTUP_GRACE_SECONDS - uptime();
      if (seconds <= 0) break;
      await withinDeadline(deadline, () => pause(Math.min(5, seconds) * 1000));
    }
  } catch (error) {
    if (!deadline.aborted) throw error;
  }
  // A boot deadline releases the worker. Losing the lease must stop it.
  signal?.throwIfAborted();
}
