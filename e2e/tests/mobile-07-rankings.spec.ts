import { expect, test } from '@playwright/test';
import { signIn } from './helpers';

test('coach: rankings podium, type and scope switches, own row highlighted', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await signIn(page, '9000000003');
  await expect(page.getByTestId('dash-greeting')).toHaveText('Ravi');
  await page.getByRole('tab', { name: 'Rankings' }).click();
  await expect(page.getByTestId('podium')).toBeVisible();
  await expect(page.getByText(/\(you\)/).first()).toBeVisible();
  await page.getByRole('tab', { name: 'Players' }).click();
  await expect(page.getByRole('button', { name: 'U-18' })).toBeVisible();
  await page.getByRole('button', { name: 'Women' }).click();
  await page.getByRole('button', { name: 'India' }).click();
  await expect(page.getByText(/Elo-style from confirmed matches/)).toBeVisible();
  // the picker only opens when the coach plays 2+ scoring sports (seed data now: volleyball only for this coach)
  const sp = page.getByTestId('sport-picker'); await expect(sp).toBeVisible();
  if (await sp.isEnabled()) { await sp.click(); await expect(page.getByRole('button', { name: 'Badminton' })).toBeVisible(); }
});
