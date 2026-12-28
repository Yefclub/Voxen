import { expect, test } from '@playwright/test';
import { setSetting } from '../src/lib/settings';
import { cleanupWorkspace, seedWorkspace } from './workspace-seed';

test('recent documents follow visits, preserve the query and drop missing documents on open', async ({
  page,
}) => {
  expect(new URL(process.env.DATABASE_URL ?? '').pathname).toMatch(/test|e2e/i);
  await setSetting('app_language', 'pt-BR');
  const seed = await seedWorkspace(page, 'recent-documents');
  try {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto('/transcricoes?q=Matrix');
    const sidebar = page.locator('#desktop-sidebar');
    const recent = sidebar.getByRole('region', { name: 'Abertos recentemente' });
    const toggle = recent.getByRole('button', { name: 'Abertos recentemente' });
    const links = recent.getByRole('link');
    const back = page.locator('main').getByRole('link', { name: 'Biblioteca', exact: true });
    const title = 'Matrix source';
    const first = page.getByRole('heading', { name: title, exact: true });
    await expect(first).toBeVisible();
    await expect(recent).toHaveCount(0);
    await first.click();
    await expect(links).toHaveText([title]);
    await expect(links.locator('img')).toHaveAttribute(
      'src',
      `/api/transcripts/${seed.transcriptId}/preview`,
    );
    await back.click();
    await page.getByRole('heading', { name: seed.connectedLabel, exact: true }).click();
    await expect(links).toHaveText([seed.connectedLabel, title]);
    await toggle.click();
    await expect(links).toHaveCount(0);
    await toggle.click();
    await links.last().click();
    await expect(links).toHaveText([title, seed.connectedLabel]);
    await back.click();
    await expect(page.getByRole('searchbox')).toHaveValue('Matrix');
    let status = 503;
    await page.route(`**/api/transcripts/${seed.transcriptId}?includeTrash=1`, (route) =>
      route.fulfill({ status, json: { error: 'Unavailable' } }),
    );
    await links.first().click();
    await expect(page.getByText('Unavailable', { exact: true })).toBeVisible();
    await expect(links).toHaveText([title, seed.connectedLabel]);
    status = 404;
    await page.getByRole('button', { name: 'Tentar novamente', exact: true }).click();
    await expect(links).toHaveText([seed.connectedLabel]);
    await sidebar.getByRole('link', { name: 'Biblioteca', exact: true }).click();
    await expect(page.getByRole('searchbox')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('searchbox')).toBeVisible();
    await expect(recent).toHaveCount(0);
  } finally {
    await cleanupWorkspace(seed.userId);
  }
});

test('a session refresh under a different account clears recent documents without a reload', async ({
  page,
}) => {
  expect(new URL(process.env.DATABASE_URL ?? '').pathname).toMatch(/test|e2e/i);
  await setSetting('app_language', 'pt-BR');
  const seed = await seedWorkspace(page, 'recent-session');
  try {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`/transcricoes/${seed.transcriptId}`);
    const sidebar = page.locator('#desktop-sidebar');
    const recent = sidebar.getByRole('region', { name: 'Abertos recentemente' });
    await expect(recent).toBeVisible();
    await sidebar.getByRole('link', { name: 'Biblioteca', exact: true }).click();
    await expect(page.getByRole('searchbox')).toBeVisible();
    await expect(recent).toBeVisible();

    // A theme change revalidates the session without a full page load.
    await page.route('**/api/me', async (route) => {
      const response = await route.fetch();
      const me = await response.json();
      await route.fulfill({
        response,
        json: { ...me, user: { ...me.user, id: 'another-account', name: 'Another User' } },
      });
    });
    const light = sidebar.getByRole('radio', { name: 'Mudar para tema claro' });
    const dark = sidebar.getByRole('radio', { name: 'Mudar para tema escuro' });
    await ((await light.isChecked()) ? dark : light).click();
    await expect(sidebar.getByRole('button', { name: /Another User/ })).toBeVisible();
    await expect(recent).toHaveCount(0);
  } finally {
    await cleanupWorkspace(seed.userId);
  }
});
