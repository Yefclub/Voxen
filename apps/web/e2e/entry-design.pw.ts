import { expect, test } from '@playwright/test';
import { db } from '../src/lib/db';
import { setSetting } from '../src/lib/settings';

test.use({ serviceWorkers: 'block' });
test.beforeEach(async () => {
  test.skip(process.env.VOXEN_E2E !== '1', 'Requires an isolated Voxen workspace.');
  expect(new URL(process.env.DATABASE_URL ?? '').pathname).toMatch(/test|e2e/i);
  await setSetting('app_language', 'pt-BR');
});

test('the scene can pause independently of credentials, sign-in and the intended destination', async ({
  page,
}) => {
  const email = `scene-${crypto.randomUUID()}@voxen.local`;
  const password = crypto.randomUUID();
  const signup = await page.request.post('/api/auth/sign-up/email', {
    data: { email, password, name: 'Entry test' },
  });
  expect(signup.ok()).toBeTruthy();
  try {
    await db.user.update({ where: { email }, data: { status: 'APPROVED', role: 'USER' } });
    await setSetting('onboarding_done', 'true');
    await page.context().clearCookies();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/entrar?next=/capturar');
    const title = page.locator('.alpine-title');
    await expect(title).toHaveCSS('color', 'rgb(255, 255, 255)');
    await page.getByRole('button', { name: 'Mudar para tema claro' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(title).toHaveCSS('color', 'rgb(255, 255, 255)');
    await page.locator('#email').fill(email);
    await page.locator('#password').fill(password);
    const birds = page.locator('.alpine-swifts');
    await expect(birds).toHaveAttribute('src', '/brand/swifts.gif');
    await page.getByRole('button', { name: 'Pausar animação' }).click();
    await expect(birds).toHaveAttribute('src', '/brand/swifts.svg');
    await expect(page.locator('.alpine-boat')).toHaveCSS('animation-play-state', 'paused');
    await expect(page.locator('#email')).toHaveValue(email);
    await page.getByRole('button', { name: 'Reproduzir animação' }).click();
    await expect(page.locator('.alpine-boat')).toHaveCSS('animation-play-state', 'running');
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(page).toHaveURL(/\/capturar$/);
    const sidebar = page.locator('#desktop-sidebar');
    const disclosure = sidebar.getByRole('button', { name: 'Configurações' });
    await expect(disclosure).toHaveAttribute('aria-expanded', 'false');
    await disclosure.click();
    await expect(sidebar.locator('a[href="/admin"]')).toHaveCount(0);
    const providers = sidebar.locator('a[href="/conta/ia"]');
    await providers.click();
    await expect(providers).toHaveAttribute('aria-current', 'page');
  } finally {
    await db.user.delete({ where: { email } });
  }
});

test('reduced motion uses still artwork even at narrow phone widths', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(new URL(request.url()).pathname));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 660 });
  await page.goto('/cadastro');
  await expect(page.locator('.alpine-swifts')).toHaveAttribute('src', '/brand/swifts.svg');
  await expect(page.locator('.alpine-scene button')).toHaveCount(0);
  await page.locator('#name').fill('Voxen');
  expect(requests).not.toContain('/brand/swifts.gif');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
