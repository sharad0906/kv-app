import { expect, test } from '@playwright/test';
import { cleanupAll, fresh, mobilePage } from './p2';

test.afterAll(cleanupAll);
/** Play tab copy is generic and built from Sport.scoringEnabled (D-202). */
test('Play tab lists scoring sports, generic Start a match copy', async ({ browser }) => {
  const u = await fresh('Vpc'); const p = await mobilePage(browser, u.t, '/play');
  await expect(p.getByTestId('play-sports')).toBeVisible({ timeout: 15000 });
  await expect(p.getByTestId('play-sports').getByTestId('sport-tag')).toHaveCount(2); await expect(p.getByText('More sports coming soon')).toBeVisible();
  await expect(p.getByText('Friendly match with live scoring')).toBeVisible(); await expect(p.getByText(/singles or doubles|for now/i)).toHaveCount(0);
  await p.screenshot({ path: 'shots/vb-final/play-tab.png' });
});
