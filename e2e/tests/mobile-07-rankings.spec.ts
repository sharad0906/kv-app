import { expect, test } from '@playwright/test';
import { signIn } from './helpers';

test('coach: rankings podium, type and scope switches, own row highlighted', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01011990');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await signIn(page, '9000000003');
  await expect(page.getByTestId('dash-greeting')).toHaveText('Ravi');
  await page.getByRole('tab', { name: 'Rankings' }).click();
  await expect(page.getByTestId('podium')).toBeVisible();
  await expect(page.getByText(/\(you\)/).first()).toBeVisible();
  await page.getByRole('tab', { name: 'Players' }).click();
  await expect(page.getByRole('button', { name: 'U-18' })).toBeVisible();
  await page.getByRole('button', { name: 'Women' }).click();
  await page.getByRole('button', { name: 'India' }).click();
  await expect(page.getByText(/Separate leaderboards for every sport/)).toBeVisible();
  await page.getByTestId('sport-picker').click();
  await expect(page.getByRole('button', { name: 'Badminton' })).toBeVisible();
});
