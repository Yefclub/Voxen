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
    await page.keyboard.press('Control+k');
    await expect(page.getByRole('searchbox')).toBeFocused();
    await page.getByRole('searchbox').fill('Matrix');
    await expect(page.getByRole('status').filter({ hasText: /^2 resultados para/ })).toBeVisible();
    await page.getByRole('heading', { name: 'Matrix source', exact: true }).click();
    await page.locator('a[href$="#document-content"]').click();
    await expect(page).toHaveURL(/#document-content$/);
    await expect(page.locator('#document-content')).toBeFocused();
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
    await page.locator('a[href$="#document-content"]').click();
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
test('Back from a linked note preserves the draft after a passage jump and late write failure', async ({
  page,
}) => {
  const seed = await seedWorkspace(page, 'reader-back');
  let release = (): void => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    const created = await page.request.post(`/api/transcripts/${seed.transcriptId}/notes`, {
      data: {
        title: 'Linked draft',
        anchors: [
          {
            transcriptId: seed.transcriptId,
            selectedQuote: seed.topicLabel,
            startLine: 3,
            endLine: 3,
          },
        ],
      },
    });
    expect(created.status()).toBe(201);
    const { note } = (await created.json()) as { note: { id: string } };
    await page.goto('/transcricoes?q=Matrix');
    await page.getByRole('heading', { name: 'Matrix source', exact: true }).click();
    const linked = page.locator('#linked-notes-card');
    await linked.getByRole('link', { name: 'Abrir passagem', exact: true }).click();
    await expect(page).toHaveURL(/#l=3-3$/);
    await expect(page.locator('#citation-l-3')).toBeInViewport();
    await linked.getByRole('link', { name: 'Abrir nota', exact: true }).click();
    await page.getByRole('button', { name: 'Editar', exact: true }).click();

    let attempts = 0;
    await page.route(`**/api/notes/${note.id}`, async (route) => {
      if (route.request().method() === 'PATCH' && ++attempts === 1) {
        await gate;
        return route.fulfill({ status: 503, json: { error: 'Temporarily unavailable' } });
      }
      return route.continue();
    });
    const title = page.locator('[data-note-editor-toolbar] input');
    await title.fill('Draft after a reader jump');
    await page.evaluate(() => window.history.back());
    await expect.poll(() => attempts).toBe(1);
    await expect(page).toHaveURL(`/notas/${note.id}`);
    await expect(page.getByText('Salvando', { exact: true })).toBeVisible();
    release();
    await expect(page.getByText('Falha ao salvar.', { exact: true })).toBeVisible();
    await expect(title).toHaveValue('Draft after a reader jump');
    await page.getByRole('button', { name: 'Tentar novamente', exact: true }).click();
    await expect(page.getByText('Rev. 2', { exact: true })).toBeVisible();
    await page.evaluate(() => window.history.back());
    await expect(page).toHaveURL(`/transcricoes/${seed.transcriptId}#l=3-3`);
    await page.locator('main').getByRole('link', { name: 'Biblioteca', exact: true }).click();
    await expect(page.getByRole('searchbox')).toHaveValue('Matrix');
  } finally {
    release();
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

test('a recent source opens an editable question without making an AI request', async ({
  page,
}) => {
  const seed = await seedWorkspace(page, 'source-question');
  try {
    const messages: string[] = [];
    await page.route('**/api/chat/messages', (route) => {
      messages.push(route.request().method());
      return route.abort();
    });
    await page.goto('/chat');
    const suggestions = page.getByRole('region', { name: 'Pergunte sobre uma captura recente' });
    await expect(suggestions.getByRole('button')).toHaveCount(2);
    await suggestions.getByRole('button', { name: 'Matrix source', exact: true }).click();
    const input = page.getByRole('textbox', { name: 'Mensagem' });
    await expect(input).toBeFocused();
    await expect(input).toContainText('“Matrix source”');
    await expect(suggestions).toHaveCount(0);
    await input.fill('Outra pergunta');
    await expect(input).toHaveText('Outra pergunta');
    expect(messages).toEqual([]);
    await page.route('**/api/transcripts?limit=2', (route) =>
      route.fulfill({ status: 503, json: { error: 'Unavailable' } }),
    );
    await page.reload();
    await page.getByRole('button', { name: 'Conectar ideias', exact: true }).click();
    await expect(input).toContainText('Ajude-me a encontrar relações');
    expect(messages).toEqual([]);
  } finally {
    await cleanupWorkspace(seed.userId);
  }
});
