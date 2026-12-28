import { expect, test } from '@playwright/test';
import { cleanupWorkspace, seedWorkspace } from './workspace-seed';
import { setSetting } from '../src/lib/settings';

test.beforeEach(async () => {
  expect(new URL(process.env.DATABASE_URL ?? '').pathname).toMatch(/test|e2e/i);
  await setSetting('app_language', 'pt-BR');
});

test('one desktop capture destination, persistent layout and return to the same query', async ({
  page,
}) => {
  const seed = await seedWorkspace(page, 'library-layout');
  try {
    await page.goto('/transcricoes');
    await expect(page.locator('a[href="/capturar"]:visible')).toHaveCount(1);
    const grid = page.getByRole('button', { name: 'Ver em grade' });
    await grid.click();
    await expect(grid).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.library-grid-item')).toHaveCount(2);
    await page.reload();
    await expect(grid).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('searchbox').fill('Matrix');
    await expect(page.getByRole('status').filter({ hasText: /^2 resultados para/ })).toBeVisible();
    await page.getByRole('heading', { name: 'Matrix source', exact: true }).click();
    await page.locator('a[href="#document-content"]').click();
    await expect(page).toHaveURL(/#document-content$/);
    await page.locator('main').getByRole('link', { name: 'Biblioteca', exact: true }).click();
    await expect(page.getByRole('searchbox')).toHaveValue('Matrix');
    await page.getByRole('button', { name: 'Ver em lista' }).click();
    await expect(page.locator('.library-result-row')).toHaveCount(2);
    await page.goto('/transcricoes?status=archived');
    await expect(page.getByText('Nenhum conteúdo com esses filtros')).toBeVisible();
    await page.getByRole('button', { name: 'Limpar filtros' }).click();
    await expect(page.locator('.library-result-row')).toHaveCount(2);
  } finally {
    await cleanupWorkspace(seed.userId);
  }
});
test('a new library leads directly to capture and completion sound is opt-in', async ({ page }) => {
  const seed = await seedWorkspace(page, 'empty-library');
  try {
    await page.route('**/api/transcripts?*', (route) =>
      route.fulfill({ json: { transcripts: [], query: '', total: 0, offset: 0 } }),
    );
    await page.goto('/transcricoes');
    await page.getByRole('link', { name: 'Adicionar primeiro conteúdo' }).click();
    await expect(page).toHaveURL(/\/capturar$/);
    await page.goto('/conta');
    const sound = page.getByRole('switch', { name: 'Som de captura concluída' });
    await expect(sound).not.toBeChecked();
    const cue = page.waitForResponse('**/sounds/capture-complete.wav');
    await sound.click();
    expect((await cue).ok()).toBe(true);
    await page.reload();
    await expect(sound).toBeChecked();
    await sound.click();
    await expect(sound).not.toBeChecked();
  } finally {
    await cleanupWorkspace(seed.userId);
  }
});

test('a failed sign-out keeps the workspace visible and lets the user retry', async ({ page }) => {
  const seed = await seedWorkspace(page, 'sign-out');
  try {
    await page.goto('/transcricoes');
    await page.route(
      '**/api/auth/sign-out',
      (route) => route.fulfill({ status: 503, json: { error: 'Unavailable' } }),
      { times: 1 },
    );
    const trigger = page.getByRole('button', { name: /^Menu do usuário:/ });
    const leave = page.getByRole('menuitem', { name: 'Sair', exact: true });
    await trigger.click();
    await leave.click();
    await expect(
      page.getByText('Não foi possível sair. Verifique a conexão e tente de novo.'),
    ).toBeVisible();
    await expect(page.getByRole('searchbox')).toBeVisible();
    await trigger.click();
    await leave.click();
    await expect(page).toHaveURL(/\/entrar/);
  } finally {
    await cleanupWorkspace(seed.userId);
  }
});

test('mobile back after an in-document jump restores the library search', async ({ page }) => {
  const seed = await seedWorkspace(page, 'mobile-reader');
  try {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('/transcricoes?q=Matrix');
    await page.getByRole('heading', { name: 'Matrix source', exact: true }).click();
    await page.locator('a[href="#document-content"]').click();
    await expect(page).toHaveURL(/#document-content$/);
    await page
      .locator('[data-app-header]')
      .getByRole('button', { name: 'Voltar', exact: true })
      .click();
    await expect(page.getByRole('searchbox')).toHaveValue('Matrix');
  } finally {
    await cleanupWorkspace(seed.userId);
  }
});
test('a conversation suggestion opens an editable draft without sending', async ({ page }) => {
  const seed = await seedWorkspace(page, 'draft');
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/transcricoes');
    await page.getByRole('button', { name: 'Mais opções e perfil' }).click();
    await page.getByRole('dialog').getByRole('link', { name: 'Conversar' }).click();
    let requests = 0;
    await page.route('**/api/chat/messages', (route) => {
      requests++;
      return route.abort();
    });
    await page.getByRole('button', { name: 'Conectar ideias' }).click();
    const draft = page.getByRole('textbox', { name: 'Mensagem' });
    await expect(draft).toContainText('Ajude-me a encontrar relações');
    await draft.fill('Outro assunto');
    await expect(draft).toHaveText('Outro assunto');
    expect(requests).toBe(0);
  } finally {
    await cleanupWorkspace(seed.userId);
  }
});
