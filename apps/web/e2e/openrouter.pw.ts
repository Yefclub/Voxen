import { expect, test } from '@playwright/test';
import { cleanupWorkspace, seedWorkspace } from './workspace-seed';
import { setSetting, setUserSetting } from '../src/lib/settings';

for (const [locale, width] of [
  ['pt-BR', 1280],
  ['en', 320],
] as const) {
  test(`OpenRouter role choices and untimed transcription in ${locale}`, async ({ page }) => {
    expect(new URL(process.env.DATABASE_URL ?? '').pathname).toMatch(/test|e2e/i);
    const workspace = await seedWorkspace(page, 'openrouter');
    const pt = locale === 'pt-BR';
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await setSetting('app_language', locale);
      await setUserSetting(
        workspace.userId,
        'ai_provider_key:openrouter',
        'fixture-never-send-to-a-provider',
      );
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/conta/ia');
      await expect(page.locator('#ai-chain-add-stt')).toBeVisible();
      await expect(page.getByText(pt ? /quadros de vídeo/ : /sampled video frames/)).toBeVisible();
      for (const role of ['fast', 'standard', 'vision', 'stt']) {
        await page.locator('#ai-chain-add-' + role).click();
        const options = page.getByRole('option');
        const muse = options.first();
        await expect(muse).toContainText('Muse Ember 1.1');
        await expect(muse).toContainText(
          pt ? 'Texto · Imagem · Áudio · Vídeo · PDF' : 'Text · Image · Audio · Video · PDF',
        );
        await expect(options.filter({ hasText: 'Gemini 4 Hydrogen' })).toHaveCount(1);
        const bounds = (await page.getByRole('listbox').boundingBox())!;
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
        await muse.click();
      }
      const stt = page.locator('#ai-chain-add-stt').locator('..');
      await expect(stt).toContainText(pt ? 'Sem marcações de tempo' : 'No timestamps');
      await expect(stt).not.toContainText('1M');
      if (width === 320) {
        const item = stt.getByRole('listitem').first();
        const text = (await item.locator('p').last().boundingBox())!;
        const actions = (await item.getByRole('button').first().boundingBox())!;
        expect(actions.y).toBeGreaterThanOrEqual(text.y + text.height);
      }
      await page.locator('#ai-chain-add-stt').click();
      await page.getByRole('option', { name: /Whisper Large/ }).click();
      const up = stt.getByRole('button', { name: pt ? 'Subir' : 'Move up' }).last();
      await up.click();
      await expect(stt.getByRole('listitem').first()).toContainText('Whisper');
      await stt
        .getByRole('button', { name: pt ? 'Descer' : 'Move down' })
        .first()
        .click();
      await stt
        .getByRole('button', { name: pt ? 'Tirar da lista' : 'Remove from list' })
        .last()
        .click();
      await expect(stt.getByRole('listitem')).toHaveCount(1);
      const save = page.getByRole('button', { name: pt ? 'Salvar papéis' : 'Save roles' });
      await save.click();
      await expect(save).toBeDisabled();
      await page.reload();
      await expect(stt).toContainText('Muse Ember 1.1');
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
      expect(errors).toEqual([]);
    } finally {
      await setSetting('app_language', 'pt-BR');
      await cleanupWorkspace(workspace.userId);
    }
  });
}
