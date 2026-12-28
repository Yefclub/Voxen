import { expect, test } from 'bun:test';
import { waitForCaptureNetwork } from './startup';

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
