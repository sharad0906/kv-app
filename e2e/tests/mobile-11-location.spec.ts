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
    const m = await me(phone);
    expect(m.city.id).toBe(await kochiId());
    expect(m.lat).toBeCloseTo(9.93, 2); expect(m.lng).toBeCloseTo(76.27, 2); // coarse position saved with the city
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
    await expect(page.getByTestId('loc-soon')).toContainText('Coming soon to your city');
  });
});

test.describe('unsupported area', () => {
  test.use({ permissions: ['geolocation'], geolocation: { latitude: 28.6139, longitude: 77.209 } }); // Delhi: no launched city within 60 km
  test('coming soon: position saved without a city, browsing the nearest city is explicit', async ({ page }) => {
    const phone = uniquePhone('9'); await startStudent(page, phone);
    await page.getByRole('button', { name: 'Use my location' }).click();
    await expect(page.getByTestId('loc-soon')).toContainText('Coming soon to your city');
    await expect.poll(async () => (await me(phone)).lat, { timeout: 8000 }).toBeCloseTo(28.61, 2);
    const m = await me(phone);
    expect(m.lng).toBeCloseTo(77.21, 2); expect(m.city?.id ?? null).toBeNull(); // no silent default city
    await page.getByRole('button', { name: /^Browse / }).click();
    await expect(page.getByText('What do you play?')).toBeVisible();
    expect((await me(phone)).city.id).toBeTruthy();
  });
});
