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

async function createNote(page: Page, title: string): Promise<string> {
  const response = await page.request.post('/api/notes', {
    data: { kind: 'NOTE', title, content: 'Original body' },
  });
  expect(response.status()).toBe(201);
  const { note } = (await response.json()) as { note: { id: string } };
  return note.id;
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
    const first = await createNote(page, 'First draft');
    const second = await createNote(page, 'Next document');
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

test('discard restores the last confirmed text before a delayed refresh', async ({ page }) => {
  test.skip(process.env.VOXEN_E2E !== '1', 'Run against an isolated Voxen test database.');
  const email = await signInNoteUser(page);
  let release = (): void => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  try {
    const id = await createNote(page, 'Original title');
    await page.goto(`/notas/${id}`);
    await page.getByRole('button', { name: 'Editar', exact: true }).click();
    const title = page.locator('[data-note-editor-toolbar] input');
    const editor = page.locator('.cm-content[contenteditable=true]');
    await title.fill('Confirmed title');
    await title.press('Tab');
    await expect(page.getByText('Rev. 2', { exact: true })).toBeVisible();

    let reject = true;
    let reads = 0;
    await page.route(`**/api/notes/${id}`, async (route) => {
      if (route.request().method() === 'GET') {
        reads++;
        await gate;
      } else if (route.request().method() === 'PATCH' && reject) {
        await route.fulfill({ status: 503, json: { error: 'Temporarily unavailable' } });
        return;
      }
      await route.continue();
    });

    const discard = async (savedTitle: string): Promise<void> => {
      await editor.fill('Rejected local body');
      await title.fill('Rejected local title');
      await title.press('Tab');
      await expect(page.getByText('Falha ao salvar.', { exact: true })).toBeVisible();
      const discardButton = { name: 'Descartar alterações', exact: true };
      await page.getByRole('button', discardButton).click();
      await page.getByRole('dialog').getByRole('button', discardButton).click();
      await expect(page.getByRole('dialog')).not.toBeVisible();
      await expect(title).toHaveValue(savedTitle);
      await expect(editor).toHaveText('Original body');
    };
    await discard('Confirmed title');
    await expect.poll(() => reads).toBeGreaterThan(0);
    reject = false;
    await title.fill('Fresh edit');
    await title.press('Tab');
    await expect(page.getByText('Rev. 3', { exact: true })).toBeVisible();
    const response = await page.request.get(`/api/notes/${id}`);
    expect((await response.json()).note).toMatchObject({
      title: 'Fresh edit',
      content: 'Original body',
    });

    await page.getByRole('button', { name: 'Histórico' }).click();
    const history = page.getByRole('dialog');
    await history.getByRole('button', { name: /Rev\. 1/ }).click();
    await history.getByRole('button', { name: 'Restaurar revisão' }).click();
    await expect(page.getByText('Rev. 4', { exact: true })).toBeVisible();
    reject = true;
    await discard('Original title');
    await expect(page.getByText('Rev. 4', { exact: true })).toBeVisible();
  } finally {
    release();
    await db.user.delete({ where: { email } });
  }
});

test('mobile sign-out and drawer navigation return focus to recovery when saving fails', async ({
  page,
}) => {
  test.skip(process.env.VOXEN_E2E !== '1', 'Run against an isolated Voxen test database.');
  const email = await signInNoteUser(page);
  let fail = (): void => {};
  const gate = new Promise<void>((resolve) => {
    fail = resolve;
  });
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    const id = await createNote(page, 'Mobile draft');
    let signOutRequests = 0;
    await page.route('**/api/auth/sign-out', async (route) => {
      signOutRequests++;
      await route.fulfill({ status: 503 });
    });
    await page.route(`**/api/notes/${id}`, async (route) => {
      if (route.request().method() === 'PATCH') {
        await gate;
        await route.fulfill({ status: 503, json: { error: 'Temporarily unavailable' } });
        return;
      }
      await route.continue();
    });
    await page.goto(`/notas/${id}`);
    await page.getByRole('button', { name: 'Editar', exact: true }).click();
    const title = page.locator('[data-note-editor-toolbar] input');
    await title.fill('Mobile unsaved title');
    await page.getByRole('button', { name: 'Mais opções e perfil' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Sair', exact: true }).click();
    fail();
    const retry = page.getByRole('button', { name: 'Tentar novamente', exact: true });
    await expect(dialog).not.toBeVisible();
    await expect(retry).toBeFocused();
    await expect(title).toHaveValue('Mobile unsaved title');
    expect(signOutRequests).toBe(0);

    await page.locator('[data-app-main]').evaluate((main) => {
      const start = new Touch({ identifier: 1, target: main, clientX: 8, clientY: 140 });
      const end = new Touch({ identifier: 1, target: main, clientX: 260, clientY: 140 });
      main.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [start] }));
      main.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [end] }));
    });
    await dialog.getByRole('link', { name: 'Biblioteca', exact: true }).click();
    await expect(dialog).not.toBeVisible();
    await expect(retry).toBeFocused();
    await expect(page).toHaveURL(`/notas/${id}`);
    await expect(title).toHaveValue('Mobile unsaved title');
  } finally {
    fail();
    await db.user.delete({ where: { email } });
  }
});
