import { expect, test } from '@playwright/test';
import { cleanupWorkspace, seedWorkspace } from './workspace-seed';

test.use({
  serviceWorkers: 'block',
  viewport: { width: 320, height: 740 },
  screen: { width: 320, height: 740 },
  hasTouch: true,
  isMobile: true,
});

test('shows file recovery progress beside a failed capture and retries the correct history page', async ({
  page,
}) => {
  expect(new URL(process.env.DATABASE_URL ?? '').pathname).toMatch(/test|e2e/i);
  const workspace = await seedWorkspace(page, 'capture-feedback');
  const failed = {
    id: 'failed-source',
    sourceUrl: 'https://example.test/blocked',
    kind: 'link',
    status: 'FAILED',
    attempt: 1,
    costUsd: null,
    queuedAt: new Date().toISOString(),
    error: { code: 'IP_BLOCKED', action: 'upload' },
  };
  let retry = false;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  try {
    await page.route('**/api/captures?*', async (route) => {
      const cursor = new URL(route.request().url()).searchParams.get('cursor');
      if (!cursor) return route.fulfill({ json: { captures: [failed], nextCursor: 'older' } });
      expect(cursor).toBe('older');
      if (!retry) {
        retry = true;
        return route.fulfill({ status: 503, json: { error: 'Offline' } });
      }
      return route.fulfill({
        json: {
          captures: [{ ...failed, id: 'prior', sourceUrl: 'https://example.test/earlier' }],
          nextCursor: null,
        },
      });
    });
    await page.route('**/api/captures/upload', async (route) => {
      await gate;
      await route.fulfill({ status: 413, json: { error: { code: 'TOO_LARGE' } } });
    });
    await page.goto('/capturar?job=failed-source');
    const current = page.getByRole('region', { name: 'Captura atual' });
    const upload = current.getByRole('button', { name: 'Enviar arquivo' });
    await expect(upload).toBeVisible();
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), upload.click()]);
    await chooser.setFiles({
      name: 'recording.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Example'),
    });
    await expect(current.getByRole('progressbar')).toBeVisible();
    await expect(current.getByRole('button', { name: 'Enviar arquivo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await expect(current.getByText(/recording\.txt/)).toBeVisible();
    release();
    await expect(current.getByRole('alert').filter({ hasText: '500 MB' })).toBeVisible();
    await expect(current.getByRole('progressbar')).toHaveCount(0);
    await page.getByText('Capturas recentes', { exact: true }).click();
    await page.getByRole('button', { name: 'Carregar mais' }).click();
    await expect(page.getByText('Offline')).toBeVisible();
    await page.getByRole('button', { name: 'Tentar de novo', exact: true }).last().click();
    await expect(page.getByText('example.test/earlier')).toBeVisible();
    await expect(page.getByText('Offline')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  } finally {
    release();
    await cleanupWorkspace(workspace.userId);
  }
});

test('plays the optional sound only for a live foreground completion', async ({ page }) => {
  expect(new URL(process.env.DATABASE_URL ?? '').pathname).toMatch(/test|e2e/i);
  const workspace = await seedWorkspace(page, 'capture-completion');
  const active = {
    id: 'live',
    sourceUrl: 'https://example.test/source',
    kind: 'link',
    status: 'RUNNING',
    stage: 'interpreting',
    percent: 72,
    attempt: 1,
    costUsd: null,
    queuedAt: new Date().toISOString(),
  };
  const done = {
    ...active,
    status: 'DONE',
    stage: 'done',
    percent: 100,
    transcript: { id: workspace.transcriptId, title: 'Matrix source' },
  };
  let complete = false;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  try {
    await page.addInitScript(() => {
      localStorage.setItem('voxen:capture-sound', 'on');
      HTMLMediaElement.prototype.play = async function () {
        if (this.src.endsWith('/sounds/capture-complete.wav')) {
          sessionStorage.setItem('cues', String(Number(sessionStorage.getItem('cues')) + 1));
        }
      };
    });
    await page.route('**/api/captures?*', (route) =>
      route.fulfill({ json: { captures: [complete ? done : active], nextCursor: null } }),
    );
    await page.route('**/api/captures/live/events', async (route) => {
      await gate;
      await route.fulfill({
        contentType: 'text/event-stream',
        body: `event: progress\ndata: ${JSON.stringify({ snapshot: done })}\n\n`,
      });
    });
    await page.goto('/capturar?job=live');
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '72');
    complete = true;
    release();
    const documentPath = '/transcricoes/' + workspace.transcriptId;
    await expect(page).toHaveURL(documentPath);
    expect(await page.evaluate(() => sessionStorage.getItem('cues'))).toBe('1');

    await page.goto('/capturar?job=live');
    await expect(page).toHaveURL(documentPath);
    expect(await page.evaluate(() => sessionStorage.getItem('cues'))).toBe('1');
  } finally {
    release();
    await cleanupWorkspace(workspace.userId);
  }
});
