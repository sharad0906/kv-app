import { expect, test } from '@playwright/test';
import { tokensFor } from './helpers';

// Academy owner on the admin web: signs in, lands on A07 only (no platform admin pages)
test('academy owner: console shows A07 only, with coaches and earnings', async ({ page }) => {
  const t = await tokensFor('9000000006');
  await page.addInitScript((tk) => localStorage.setItem('kv.admin.tokens', JSON.stringify(tk)), t);
  await page.goto('/verification');
  await expect(page).toHaveURL(/\/academies/);
  await expect(page.getByTestId('academy-title')).toContainText('Kochi Smash Academy');
  await expect(page.getByRole('link', { name: /Verification queue/ })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Academies/ })).toBeVisible();
  await expect(page.getByText('Rahul Menon').first()).toBeVisible();
  await expect(page.getByText('Gross')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send invite' })).toBeVisible();
});
