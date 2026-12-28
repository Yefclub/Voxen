import { expect, test, type Page } from '@playwright/test';
import { db } from '../src/lib/db';
import { setSetting } from '../src/lib/settings';

async function signInNoteUser(page: Page): Promise<string> {
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const email = `note-e2e-${suffix}@voxen.local`;
  const password = 'safe-note-e2e-password-123';
  const signup = await page.request.post('/api/auth/sign-up/email', {
    data: { email, password, name: 'Note E2E' },
  });
  expect(signup.ok()).toBeTruthy();
  await db.user.update({ where: { email }, data: { status: 'APPROVED' } });
  await setSetting('onboarding_done', 'true');
  const signin = await page.request.post('/api/auth/sign-in/email', {
    data: { email, password },
  });
  expect(signin.ok()).toBeTruthy();
  return email;
}

test('preserves a stale draft and restores an immutable note revision', async ({
  page,
}, testInfo) => {
  test.skip(process.env.VOXEN_E2E !== '1', 'Run against an isolated Voxen test database.');

  await signInNoteUser(page);
  const create = await page.request.post('/api/notes', {
    data: { kind: 'NOTE', title: 'Playwright revision', content: 'Original body' },
  });
  expect(create.status()).toBe(201);
  const created = (await create.json()) as { note: { id: string; revision: number } };
  expect(created.note.revision).toBe(1);

  await page.goto(`/notas/${created.note.id}`);
  await expect(page.getByText('Rev. 1', { exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('note-revision-before.png'), fullPage: true });

  const external = await page.request.patch(`/api/notes/${created.note.id}`, {
    data: { expectedRevision: 1, content: 'Changed by another surface' },
  });
  expect(external.ok()).toBeTruthy();

  await page.getByRole('button', { name: 'Editar' }).click();
  const title = page.locator('[data-note-editor-toolbar] input');
  await title.fill('Local stale draft');
  await page.getByRole('button', { name: 'Salvar' }).click();
  const conflict = page.locator('[data-note-revision-conflict]');
  await expect(conflict).toBeVisible();
  await expect(title).toHaveValue('Local stale draft');
  await page.screenshot({
    path: testInfo.outputPath('note-revision-conflict.png'),
    fullPage: true,
  });

  await page.getByRole('button', { name: 'Carregar versão atual' }).click();
  await expect(page.getByText('Rev. 2', { exact: true })).toBeVisible();
  await expect(title).toHaveValue('Playwright revision');

  await page.getByRole('button', { name: 'Histórico' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: /Rev\. 1/ }).click();
  await expect(page.getByText('Original body')).toBeVisible();
  const historyPanel = (await page.getByRole('dialog').boundingBox())!;
  const restoreButton = (await page
    .getByRole('button', { name: 'Restaurar revisão' })
    .boundingBox())!;
  expect(restoreButton.y + restoreButton.height).toBeLessThanOrEqual(
    historyPanel.y + historyPanel.height,
  );
  expect(restoreButton.y + restoreButton.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  await page.screenshot({ path: testInfo.outputPath('note-revision-history.png'), fullPage: true });
  await page.getByRole('button', { name: 'Restaurar revisão' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByText('Rev. 3', { exact: true })).toBeVisible();

  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    const overflow = await page
      .locator('[data-app-main]')
      .evaluate((element) => element.scrollWidth - element.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await expect(page.getByRole('button', { name: 'Histórico' })).toBeInViewport();
    await expect(page.getByRole('button', { name: 'Preview', exact: true })).toBeInViewport();
  }

  await page.getByRole('button', { name: 'Histórico' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const overflow = await dialog.evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.screenshot({ path: testInfo.outputPath('note-revision-mobile.png'), fullPage: true });
});

test('keeps a draft on a delayed save error when switching notes and saves before leaving', async ({
  page,
}) => {
  test.skip(process.env.VOXEN_E2E !== '1', 'Run against an isolated Voxen test database.');
  const email = await signInNoteUser(page);
  let failFirst = (): void => {};
  const gate = new Promise<void>((resolve) => {
    failFirst = resolve;
  });
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    const create = async (title: string): Promise<string> => {
      const response = await page.request.post('/api/notes', {
        data: { kind: 'NOTE', title, content: 'Original body' },
      });
      expect(response.status()).toBe(201);
      const { note } = (await response.json()) as { note: { id: string } };
      return note.id;
    };

    const first = await create('First draft');
    const second = await create('Next document');
    let attempts = 0;
    await page.route(`**/api/notes/${first}`, async (route) => {
      if (route.request().method() === 'PATCH' && ++attempts === 1) {
        await gate;
        await route.fulfill({ status: 503, json: { error: 'Temporarily unavailable' } });
        return;
      }
      await route.continue();
    });

    await page.goto(`/notas/${first}`);
    await page.getByRole('button', { name: 'Editar', exact: true }).click();
    const title = page.locator('[data-note-editor-toolbar] input');
    const next = page.getByRole('link', { name: 'Next document', exact: true });
    await title.fill('Preserved local title');
    await next.click();
    await expect.poll(() => attempts).toBe(1);
    await expect(page).toHaveURL(`/notas/${first}`);
    await expect(page.getByText('Salvando', { exact: true })).toBeVisible();
    failFirst();
    await expect(page.getByText('Falha ao salvar.', { exact: true })).toBeVisible();
    await expect(title).toHaveValue('Preserved local title');
    await expect(page).toHaveURL(`/notas/${first}`);
    await page.getByRole('button', { name: 'Tentar novamente', exact: true }).click();
    await expect(page.getByText('Rev. 2', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(`/notas/${first}`);
    expect(attempts).toBe(2);

    await next.click();
    await expect(page).toHaveURL(`/notas/${second}`);
    await page.getByRole('button', { name: 'Editar', exact: true }).click();
    const editor = page.locator('.cm-content[contenteditable=true]');
    await editor.fill('Unsaved body at navigation');
    await expect(page.getByText('Pendente', { exact: true })).toBeVisible();
    await page.getByRole('link', { name: 'Todas as notas', exact: true }).click();
    await expect(page).toHaveURL('/notas');
    await expect(
      page.getByRole('link', { name: 'Preserved local title', exact: true }),
    ).toBeVisible();
    const response = await page.request.get(`/api/notes/${second}`);
    const { note } = (await response.json()) as { note: { content: string } };
    expect(note.content).toContain('Unsaved body at navigation');
  } finally {
    failFirst();
    await db.user.delete({ where: { email } });
  }
});
