import { expect, test } from '@playwright/test';
import { setSetting } from '../src/lib/settings';
import { cleanupWorkspace, seedWorkspace } from './workspace-seed';

test.beforeEach(async ({ page }) => {
  expect(new URL(process.env.DATABASE_URL ?? '').pathname).toMatch(/test|e2e/i);
  await setSetting('app_language', 'pt-BR');
  await page.setViewportSize({ width: 1360, height: 900 });
});

const name = 'Buscar na biblioteca';

test('desktop search opens recent documents, supports keyboard navigation and restores the library query', async ({
  page,
}, testInfo) => {
  const seed = await seedWorkspace(page, 'workspace-search');
  try {
    await page.goto('/capturar');
    const trigger = page.getByRole('button', { name, exact: true });
    const dialog = page.getByRole('dialog', { name });
    const search = dialog.getByRole('searchbox', { name });
    const capture = page.getByRole('textbox', { name: 'Link para capturar' });
    await capture.fill('https://example.test/draft');
    await capture.press('Control+k');
    await expect(dialog).toHaveCount(0);
    await expect(capture).toBeFocused();
    await trigger.click();
    await expect(search).toBeFocused();
    await expect(dialog.getByRole('link', { name: /Matrix source/ })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('workspace-search.png') });
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(capture).toHaveValue('https://example.test/draft');
    await capture.clear();

    await trigger.press('Control+k');
    await expect(search).toBeFocused();
    await search.fill('connected');
    const document = dialog.getByRole('link', { name: new RegExp(seed.connectedLabel) });
    await expect(document).toBeVisible();
    await expect(dialog.getByRole('link', { name: /Matrix source/ })).toHaveCount(0);
    await page.keyboard.press('ArrowDown');
    await expect(document).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(search).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(dialog).toHaveCount(0);
    await expect(
      page.getByRole('heading', { name: seed.connectedLabel, exact: true }),
    ).toBeVisible();
    await page.locator('main').getByRole('link', { name: 'Biblioteca', exact: true }).click();
    await expect(page).toHaveURL(/\/transcricoes\?q=connected$/);
    const library = page.getByRole('searchbox');
    await expect(library).toHaveValue('connected');
    await trigger.click();
    await expect(library).toBeFocused();
    await trigger.focus();
    await page.keyboard.press('Control+k');
    await expect(library).toBeFocused();
    await expect(dialog).toHaveCount(0);
  } finally {
    await cleanupWorkspace(seed.userId);
  }
});

test('retries a failed query without losing it and opens all results by mouse', async ({
  page,
}) => {
  const seed = await seedWorkspace(page, 'workspace-retry');
  try {
    await page.route(
      (url) =>
        url.pathname === '/api/transcripts' &&
        url.searchParams.get('limit') === '5' &&
        url.searchParams.get('q') === 'Matrix',
      (route) => route.fulfill({ status: 503, json: { error: 'Unavailable' } }),
      { times: 1 },
    );
    await page.goto('/capturar');
    await page.getByRole('button', { name, exact: true }).click();
    const dialog = page.getByRole('dialog', { name });
    const search = dialog.getByRole('searchbox', { name });
    await search.fill('Matrix');
    await dialog.getByRole('button', { name: 'Tentar novamente' }).click();
    await expect(search).toHaveValue('Matrix');
    await expect(dialog.getByRole('link', { name: /Matrix source/ })).toBeVisible();
    await dialog.getByRole('link', { name: 'Ver todos os resultados' }).click();
    await expect(page).toHaveURL(/\/transcricoes\?q=Matrix$/);
    await expect(page.getByRole('searchbox')).toHaveValue('Matrix');
  } finally {
    await cleanupWorkspace(seed.userId);
  }
});

test('Back closes quick search and later sidebar navigation keeps it closed', async ({ page }) => {
  const seed = await seedWorkspace(page, 'workspace-history');
  try {
    const sidebar = page.locator('#desktop-sidebar');
    const trigger = sidebar.getByRole('button', { name, exact: true });
    const dialog = page.getByRole('dialog', { name });
    await page.goto('/transcricoes');
    await sidebar.locator('a[href="/capturar"]').click();
    await expect(page).toHaveURL('/capturar');
    await trigger.click();
    await expect(dialog.getByRole('searchbox')).toBeFocused();

    await page.goBack();
    await expect(page).toHaveURL('/transcricoes');
    await expect(dialog).toHaveCount(0);
    await sidebar.locator('a[href="/notas"]').click();
    await expect(page).toHaveURL('/notas');
    await expect(page.locator('main h1')).toHaveText('Notas');
    await expect(dialog).toHaveCount(0);

    await sidebar.locator('a[href="/capturar"]').click();
    await expect(page).toHaveURL('/capturar');
    await expect(page.locator('main h1')).toHaveText('Capturas');
    await trigger.click();
    await expect(dialog.getByRole('searchbox')).toBeFocused();
    await page.goBack();
    await expect(page).toHaveURL('/notas');
    await expect(page.locator('main h1')).toHaveText('Notas');
    await expect(dialog).toHaveCount(0);
    await page.goForward();
    await expect(page).toHaveURL('/capturar');
    await expect(page.locator('main h1')).toHaveText('Capturas');
    await expect(dialog).toHaveCount(0);
  } finally {
    await cleanupWorkspace(seed.userId);
  }
});
