import { expect, test, type Page } from '@playwright/test';
import { API } from '../playwright.config';
import { apiToken, signIn, uniquePhone } from './helpers';

const KOCHI = { latitude: 9.9312, longitude: 76.2673 };

async function startStudent(page: Page, phone: string) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01011990');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await signIn(page, phone);
  await page.getByLabel('First name').fill('Leela'); await page.getByLabel('Last name').fill('N');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByTestId('loc-title')).toHaveText('Where do you play?');
}
const me = async (phone: string) => (await fetch(`${API}/me`, { headers: { authorization: `Bearer ${await apiToken(phone)}` } })).json();
const kochiId = async () => ((await (await fetch(`${API}/cities`)).json()) as { id: string; name: string }[]).find((c) => c.name === 'Kochi')!.id;

test.describe('granted', () => {
  test.use({ permissions: ['geolocation'], geolocation: KOCHI });
  test('student: location granted -> "We found you in Kochi" -> saved -> Discover uses it', async ({ page }) => {
    const phone = uniquePhone('9'); await startStudent(page, phone);
    await page.getByRole('button', { name: 'Use my location' }).click();
    await expect(page.getByTestId('loc-found')).toHaveText('We found you in Kochi');
    await page.getByRole('button', { name: 'Yes, continue' }).click();
    await expect(page.getByText('What do you play?')).toBeVisible();
    expect((await me(phone)).city.id).toBe(await kochiId());
    await page.getByRole('checkbox', { name: /^Volleyball/ }).click();
    await page.getByRole('button', { name: /^Continue · 1 sport/ }).click();
    await page.getByRole('tab', { name: 'Discover' }).click();
    await expect(page.getByRole('button', { name: /Choose city.*Kochi/ })).toBeVisible();
  });
});

test.describe('denied', () => {
  test.use({ permissions: [] });
  test('student: location denied -> picker -> city saved; Change city lives in Settings', async ({ page }) => {
    const phone = uniquePhone('9'); await startStudent(page, phone);
    await page.getByRole('button', { name: 'Use my location' }).click();
    await expect(page.getByTestId('loc-note')).toBeVisible();
    await page.getByLabel('Search city').fill('koch');
    await page.getByRole('button', { name: /^Kochi/ }).first().click();
    await expect(page.getByText('What do you play?')).toBeVisible();
    expect((await me(phone)).city.id).toBe(await kochiId());
    await page.getByRole('checkbox', { name: /^Volleyball/ }).click();
    await page.getByRole('button', { name: /^Continue · 1 sport/ }).click();
    await page.getByRole('tab', { name: 'Profile' }).click();
    await expect(page.getByRole('button', { name: /Kochi · Change/ })).toBeVisible();
  });
  test('"Other city / notify me" is offered in the picker', async ({ page }) => {
    await startStudent(page, uniquePhone('9'));
    await page.getByRole('button', { name: 'Choose city manually' }).click();
    await page.getByRole('button', { name: 'Other city / notify me' }).click();
    await expect(page.getByText('Tell us your city')).toBeVisible();
  });
});
