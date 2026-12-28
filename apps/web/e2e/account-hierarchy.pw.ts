import { expect, test } from '@playwright/test';
import { db } from '../src/lib/db';
import { setSetting, setUserSetting } from '../src/lib/settings';
import { cleanupWorkspace, seedWorkspace } from './workspace-seed';

test.beforeEach(async () => {
  expect(new URL(process.env.DATABASE_URL ?? '').pathname).toMatch(/test|e2e/i);
  await setSetting('app_language', 'pt-BR');
});

test('provider controls keep key and role drafts separate across status checks', async ({
  page,
}) => {
  const seed = await seedWorkspace(page, 'provider-selection');
  try {
    await setUserSetting(
      seed.userId,
      'ai_provider_key:openrouter',
      'fixture-never-send-to-a-provider',
    );
    await page.route('**/api/account/ai/providers/**', async (route) => {
      if (route.request().url().endsWith('/openrouter/test')) {
        await route.fulfill({ json: { provider: { status: 'unknown' } } });
      } else {
        await route.fulfill({ status: 422, json: { code: 'LLM_AUTH' } });
      }
    });
    await page.setViewportSize({ width: 1280, height: 830 });
    await page.goto('/conta/ia');
    const editor = page.locator('#ai-provider-editor');
    const list = page.getByRole('group', { name: 'Escolher provedor' });
    await expect(list.getByRole('button').first()).toContainText('OpenRouter');
    await expect(editor.locator('input')).toHaveCount(0);
    const replace = editor.getByRole('button', { name: 'Trocar chave' });
    await replace.click();
    await expect(editor.locator('#ai-key-openrouter')).toBeFocused();
    await editor.getByRole('button', { name: 'Cancelar' }).click();
    await expect(replace).toBeFocused();
    await list.getByRole('button', { name: /OpenAI/ }).click();
    const input = editor.locator('#ai-key-openai');
    const draft = 'fake-credential-for-local-test';
    await input.fill(draft);
    await editor.getByRole('button', { name: 'Salvar' }).click();
    await expect(editor.getByRole('alert')).toContainText('Nada foi salvo');
    await expect(input).toHaveValue(draft);
    await list.getByRole('button', { name: /OpenRouter/ }).click();
    await page.locator('#ai-chain-add-fast').click();
    await page.getByRole('option').first().click();
    const save = page.getByRole('button', { name: 'Salvar papéis' });
    await expect(save).toBeEnabled();
    const reload = page.waitForResponse((response) => response.url().endsWith('/api/account/ai'));
    await editor.getByRole('button', { name: 'Testar' }).click();
    await reload;
    await expect(save).toBeEnabled();
    await expect(page.locator('#ai-chain-add-fast').locator('..')).toContainText('Muse Ember');
    await page.getByRole('button', { name: 'Desfazer alterações' }).click();
    await expect(save).toBeDisabled();
    await page.setViewportSize({ width: 320, height: 795 });
    await page.getByRole('combobox', { name: 'Escolher provedor' }).click();
    await page.getByRole('option', { name: /OpenAI/ }).click();
    await expect(input).toHaveValue(draft);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  } finally {
    await cleanupWorkspace(seed.userId);
  }
});

test('administrator access actions keep permanent deletion behind confirmation', async ({
  page,
}) => {
  const seed = await seedWorkspace(page, 'admin-actions');
  try {
    await db.user.update({ where: { id: seed.userId }, data: { role: 'ADMIN' } });
    const email = 'reader@example.test';
    const user = {
      id: 'reader',
      name: 'Ana',
      email,
      role: 'USER',
      status: 'APPROVED',
      approvedAt: null,
    };
    let deleted = false;
    await page.route('**/api/admin/usuarios**', async (route) => {
      if (route.request().method() === 'DELETE') deleted = true;
      await route.fulfill({ json: { users: [user] } });
    });
    await page.goto('/admin/usuarios');
    await expect(page.getByRole('button', { name: 'Apagar', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Gerenciar ' + email }).click();
    await page.getByRole('menuitem', { name: 'Apagar' }).click();
    const dialog = page.getByRole('dialog');
    const confirm = dialog.getByRole('button', { name: 'Excluir definitivamente' });
    await expect(confirm).toBeDisabled();
    await dialog.getByRole('textbox').fill(email);
    await expect(confirm).toBeEnabled();
    await dialog.getByRole('button', { name: 'Cancelar' }).click();
    await expect(dialog).toBeHidden();
    expect(deleted).toBe(false);
  } finally {
    await cleanupWorkspace(seed.userId);
  }
});
