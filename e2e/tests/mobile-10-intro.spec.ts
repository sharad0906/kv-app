import { expect, test } from '@playwright/test';

// Animated opening: shows once per cold start, ~1.6 s, tap to skip, reduce-motion gets a static fade.
test('intro plays then hands off to the app', async ({ page }) => {
  await page.goto('/?intro=1');
  await expect(page.getByTestId('intro')).toBeVisible();
  await page.waitForTimeout(900); await page.screenshot({ path: 'shots/after/intro-mid.png' });
  await expect(page.getByTestId('intro')).toHaveCount(0, { timeout: 4000 });
  await expect(page.getByRole('button', { name: 'Continue with mobile number' })).toBeVisible();
});
test('intro is skippable by tap', async ({ page }) => {
  await page.goto('/?intro=1');
  await page.getByTestId('intro').click({ position: { x: 20, y: 20 } });
  await expect(page.getByTestId('intro')).toHaveCount(0, { timeout: 1200 });
});
test('reduce motion shows a short static fade', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?intro=1');
  await expect(page.getByTestId('intro')).toBeVisible();
  await expect(page.getByTestId('intro')).toHaveCount(0, { timeout: 2500 });
});
test('no intro on plain loads in the e2e build', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('intro')).toHaveCount(0);
});
