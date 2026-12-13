import { test, expect } from '@playwright/test';
import { PH, mobilePage, tk } from './p2';

// Read-only: screenshots of match cards with the sport tag (Home Live now, Live now list). No data is created.
test('live cards name their sport', async ({ browser }) => {
  const t = await tk(PH.sneha);
  const home = await mobilePage(browser, t, '/home');
  const strip = home.getByTestId('live-strip');
  if (await strip.count()) { await home.waitForTimeout(3000); await strip.scrollIntoViewIfNeeded(); await expect(strip.getByTestId('sport-tag').first()).toBeVisible(); await strip.screenshot({ path: 'shots/sport-tag/home-live-now.png' }); }
  await home.screenshot({ path: 'shots/sport-tag/home.png', fullPage: true });
  const live = await mobilePage(browser, t, '/match/live-now');
  await expect(live.getByTestId('sport-tag').first()).toBeVisible(); await live.waitForTimeout(3000);
  await live.screenshot({ path: 'shots/sport-tag/live-now-list.png' });
});
