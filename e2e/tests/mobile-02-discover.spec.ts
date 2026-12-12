import { expect, test, type Page } from '@playwright/test';
import { signIn, uniquePhone, chooseCityIfAsked } from './helpers';

async function newStudent(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01011990');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await signIn(page, uniquePhone('9'));
  await page.getByLabel('First name').fill('Meera');
  await page.getByLabel('Last name').fill('K');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await chooseCityIfAsked(page);
  await page.getByRole('checkbox', { name: /^Volleyball/ }).click();
  await page.getByRole('button', { name: /^Continue · 1 sport/ }).click();
  await expect(page.getByRole('tab', { name: 'Home' })).toBeVisible();
}

// AGENTS-FE flow 1 (M2 part): discover -> coach profile -> free trial -> booked
test('student: discover -> coach profile -> book free trial', async ({ page }) => {
  await newStudent(page);
  await page.getByRole('tab', { name: 'Discover' }).click();
  await expect(page.getByText('Find a coach', { exact: true }).last()).toBeVisible();
  await page.getByRole('button', { name: /Choose city/ }).click();
  await page.getByRole('button', { name: /^Kochi/ }).click();
  await page.locator('input:not([inert] *)').first().fill('Ravi');
  await page.getByText('Ravi Kumar').last().click();
  await expect(page.getByText('Coach profile')).toBeVisible();
  await expect(page.getByText('Coach Score')).toBeVisible();
  await page.getByRole('button', { name: 'Book free trial' }).click();
  await expect(page.getByText('Who is it for?')).toBeVisible();
  await page.getByRole('radio', { name: /1-on-1 slot/ }).first().click();
  await page.getByRole('button', { name: /Confirm/ }).click();
  await expect(page.getByTestId('trial-done')).toBeVisible();
});

// parent flow: KYC (dev pass) -> child details + consent -> child added -> switcher
test('parent: add child with consent', async ({ page }) => {
  page.on('response', (r) => { if (r.url().includes('/v1/') && r.status() >= 400) console.log('HTTP', r.status(), r.request().method(), r.url()); });
  await newStudent(page);
  await page.getByRole('tab', { name: 'Profile' }).click();
  await page.getByRole('button', { name: 'Add child' }).click();
  await page.getByRole('button', { name: 'Verify with KYC' }).click();
  await page.getByRole('button', { name: /dev/i }).first().click();
  await page.getByLabel('Child’s first name').fill('Arjun');
  await page.getByLabel('Child’s last name').fill('Nair');
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('14032014');
  await page.getByRole('tab', { name: 'Male', exact: true }).click();
  await page.getByText('Volleyball', { exact: true }).click();
  await page.getByRole('checkbox', { name: /parent \/ legal guardian/ }).click();
  await page.getByRole('button', { name: 'Give consent & continue' }).click();
  await expect(page.getByTestId('child-added')).toBeVisible();
});
