import { test } from '@playwright/test';
import { call, mobilePage, PH, tk } from './p2';

/** Read-only screenshots of the seeded volleyball data at 390px (V-M4 gate). */
test('VB final shots', async ({ browser }) => {
  test.setTimeout(300_000); // ~55s alone, slower late in the full run
  const t = await tk(PH.sneha); const L = (await call(t, 'GET', '/competitions?sportCode=VOLLEYBALL&status=COMPLETED')).items.find((c: any) => /Kochi/.test(c.name));
  const shot = async (path: string, name: string, act?: (p: any) => Promise<void>) => { const p = await mobilePage(browser, t, path); await p.waitForTimeout(3000); if (act) await act(p); await p.screenshot({ path: `shots/vb-final/${name}.png`, fullPage: true }); };
  await shot('/home', 'live-now', async (p) => { await p.getByText('Sessions', { exact: true }).last().click({ timeout: 3000 }).catch(() => null); await p.waitForTimeout(2000); });
  await shot('/match/live-now', 'live-now-list');
  await shot('/match/tournaments', 'tournaments');
  await shot(`/tournament/${L.id}`, 'league-detail');
  await shot(`/tournament/${L.id}/fixture?category=TEAM`, 'league-fixture');
  await shot('/home', 'sneha-profile', async (p) => { await p.getByText('Profile', { exact: true }).last().click(); await p.waitForTimeout(2500); await p.getByText('Playing', { exact: true }).first().click({ timeout: 3000 }).catch(() => null); await p.waitForTimeout(2500); await p.getByTestId('award-badges').scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => null); await p.waitForTimeout(500); await p.screenshot({ path: 'shots/vb-final/profile-playing-awards.png' }); });
  await shot('/home', 'rankings', async (p) => { await p.getByText('Rankings', { exact: true }).last().click(); await p.waitForTimeout(2500); await p.getByText('Players', { exact: true }).first().click({ timeout: 3000 }).catch(() => null); await p.waitForTimeout(2500); });
});
