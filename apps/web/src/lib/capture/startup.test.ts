import { expect, spyOn, test } from 'bun:test';
import { cloudCaptureAi, setCaptureDepsForTests } from './deps';
import { makeDeps, freshCalls } from '../../../tests/fixtures/capture-fakes';
import { textRoleConfigured } from './submit';
import { findCatalogModel } from '../ai/catalog';
import { waitForCaptureNetwork } from './startup';

test('submission and chain metadata checks never wait for DNS', async () => {
  const client = await import('../ai/client');
  const startup = await import('./startup');
  const roles = spyOn(client, 'resolveRoleChain').mockResolvedValue([
    {
      provider: 'google',
      model: 'gemini-4-hydrogen',
      catalog: findCatalogModel('google', 'gemini-4-hydrogen')!,
      apiKey: 'unused',
    },
  ]);
  const network = spyOn(startup, 'waitForCaptureNetwork').mockResolvedValue(undefined);
  setCaptureDepsForTests({ ...makeDeps({ calls: freshCalls() }), ai: cloudCaptureAi });
  try {
    expect(await textRoleConfigured('user')).toBe(true);
    expect(await cloudCaptureAi.chainLength('user', 'standard')).toBe(1);
    expect(network).not.toHaveBeenCalled();
    const signal = new AbortController().signal;
    expect(await cloudCaptureAi.prepareCapture!('user', signal)).toBe(true);
    expect(network).toHaveBeenCalledWith(['google'], { signal });
  } finally {
    network.mockRestore();
    roles.mockRestore();
    setCaptureDepsForTests(null);
  }
});

test('a pending lookup cannot outlive the remaining boot grace period', async () => {
  const result = waitForCaptureNetwork(['google'], {
    uptime: () => 119.99,
    resolve: () => new Promise<never>(() => {}),
    pause: async () => {},
  });
  expect(await Promise.race([result, Bun.sleep(300).then(() => 'late')])).toBeUndefined();
});

test.each(['lookup', 'pause'])('lease loss interrupts a pending %s', async (phase) => {
  const controller = new AbortController();
  const lost = new Error('lease lost');
  const stall = () => {
    controller.abort(lost);
    return new Promise<never>(() => {});
  };
  const result = waitForCaptureNetwork(['google'], {
    signal: controller.signal,
    uptime: () => 1,
    resolve: phase === 'lookup' ? stall : async () => Promise.reject(new Error('offline')),
    pause: stall,
  });
  await expect(Promise.race([result, Bun.sleep(300)])).rejects.toBe(lost);
});

test('a temporary boot DNS failure is retried before paying for a capture attempt', async () => {
  const hosts: string[] = [];
  let seconds = 1;
  await waitForCaptureNetwork(['google', 'google'], {
    uptime: () => seconds,
    pause: async () => {
      seconds += 5;
    },
    resolve: async (host) => {
      hosts.push(host);
      if (hosts.length === 1) throw new Error('offline');
    },
  });
  expect(hosts).toEqual(['generativelanguage.googleapis.com', 'generativelanguage.googleapis.com']);
});

test('any configured endpoint releases startup and normal operation skips the probe', async () => {
  let calls = 0;
  const resolve = async (host: string) => {
    calls++;
    if (host !== 'openrouter.ai') throw new Error('offline');
  };
  const pause = async () => {
    throw new Error('unexpected delay');
  };
  await waitForCaptureNetwork(['google', 'openrouter'], { resolve, pause, uptime: () => 1 });
  expect(calls).toBe(2);
  await waitForCaptureNetwork(['google'], { resolve, pause, uptime: () => 300 });
  expect(calls).toBe(2);
});

test('the boot grace period ends even when DNS stays down', async () => {
  let seconds = 119;
  await waitForCaptureNetwork(['google'], {
    resolve: async () => {
      throw new Error('offline');
    },
    uptime: () => seconds,
    pause: async (ms) => {
      seconds += ms / 1000;
    },
  });
  expect(seconds).toBe(120);
});
