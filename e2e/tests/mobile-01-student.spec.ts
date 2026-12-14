import { expect, test } from '@playwright/test';
import { signIn, uniquePhone, chooseCityIfAsked } from './helpers';

// AGENTS-FE flow 1 (part available in M1): OTP -> role -> sports -> student home. Discover/enrol/pay join in M2.
test('new student: welcome -> DOB -> OTP -> profile -> sports -> home', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Find your coach. Track every skill. Rise in the rankings.')).toBeVisible();
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await signIn(page, uniquePhone('9'));
  // under 13 stops with the parent message
  await page.getByRole('button', { name: 'No', exact: true }).click();
  await page.getByRole('button', { name: 'No', exact: true }).click();
  await expect(page.getByTestId('under13')).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Yes', exact: true }).click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  // a teen DOB is blocked on the profile step
  await page.getByLabel('First name').fill('Ananya'); await page.getByLabel('Last name').fill('S');
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01012018');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByText('This date of birth is under 18.')).toBeVisible();
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01011990');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await chooseCityIfAsked(page);
  await expect(page.getByText('What do you play?')).toBeVisible();
  await page.getByRole('checkbox', { name: /^Volleyball/ }).click();
  await page.getByRole('checkbox', { name: /^Badminton/ }).click();
  await page.getByRole('button', { name: 'Continue · 2 sports selected' }).click();
  await expect(page.getByRole('tab', { name: 'Home' })).toBeVisible();
  for (const tab of ['Discover', 'Sessions', 'Rankings', 'Profile']) await expect(page.getByRole('tab', { name: tab })).toBeVisible();
});
