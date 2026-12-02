import { test } from '@playwright/test';
import { loginAdminVia } from './helpers';

const OUT = process.env.SHOTS_DIR ?? 'shots/before';
test('admin screenshots', async ({ page }) => {
  await page.goto('/login'); await page.screenshot({ path: `${OUT}/admin-login.png` });
  await loginAdminVia(page);
  for (const r of ['verification', 'users', 'refunds', 'sports', 'moderation', 'payouts', 'academies']) {
    await page.goto(`/${r}`); await page.waitForTimeout(1500); await page.screenshot({ path: `${OUT}/admin-${r}.png` });
  }
});
