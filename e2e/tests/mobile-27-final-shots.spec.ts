import { test } from '@playwright/test';
import { mobilePage, tk } from './p2';

/** Final shots as 9000000001: Home (Playing), Play, Profile. */
test('p2 final shots', async ({ browser }) => {
  const t = await tk('9000000001'); const p = await mobilePage(browser, t, '/home'); await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  await p.getByText('Playing', { exact: true }).click().catch(() => null); await p.waitForTimeout(1200); await p.screenshot({ path: 'shots/after/p2-final-home.png' });
  await p.getByRole('tab', { name: /^Play$/ }).click(); await p.waitForTimeout(1500); await p.screenshot({ path: 'shots/after/p2-final-play.png' });
  await p.getByRole('tab', { name: /^Profile$/ }).click(); await p.waitForTimeout(1500); await p.screenshot({ path: 'shots/after/p2-final-profile.png' });
});
