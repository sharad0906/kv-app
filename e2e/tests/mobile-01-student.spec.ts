import { expect, test } from '@playwright/test';
import { signIn, uniquePhone, chooseCityIfAsked } from './helpers';

// AGENTS-FE flow 1 (part available in M1): OTP -> role -> sports -> student home. Discover/enrol/pay join in M2.
test('new student: welcome -> DOB -> OTP -> profile -> sports -> home', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Find your coach. Track every skill. Rise in the rankings.')).toBeVisible();
  // under-18 stops with the parent message
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01012018');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('Ask a parent to sign up and add you.')).toBeVisible();
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01011990');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await signIn(page, uniquePhone('9'));
  await page.getByLabel('First name').fill('Ananya');
  await page.getByLabel('Last name').fill('S');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await chooseCityIfAsked(page);
  await expect(page.getByText('What do you play?')).toBeVisible();
  await page.getByRole('checkbox', { name: /^Volleyball/ }).click();
  await page.getByRole('checkbox', { name: /^Badminton/ }).click();
  await page.getByRole('button', { name: 'Continue · 2 sports selected' }).click();
  await expect(page.getByRole('tab', { name: 'Home' })).toBeVisible();
  for (const tab of ['Discover', 'Sessions', 'Rankings', 'Profile']) await expect(page.getByRole('tab', { name: tab })).toBeVisible();
});
