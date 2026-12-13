import { expect, test } from '@playwright/test';
import { accept, call, cleanupAll, fresh, mobilePage, track, type Fresh } from './p2';

test.afterAll(cleanupAll);
/** 1v1 volleyball between two journey users (accounts, so it can be rated), one set to 15. */
async function mk1v1(a: Fresh, b: Fresh, mode: 'QUICK' | 'DETAILED') {
  const m = await call(a.t, 'POST', '/matches', { sportCode: 'VOLLEYBALL', myPlayerId: a.playerId, visibility: 'PRIVATE', scoringMode: mode, teamNames: { side1: 'Aces', side2: 'Wall' },
    volleyball: { teamSize: 1, mode: 'FIXED', setsToWin: 1, pointsPerSet: 15, decidingSetPoints: 15, liberoEnabled: false }, players: [{ sideNo: 2, role: 'STARTER', playerId: b.playerId }] });
  track(m.id, a.t); await accept(b.t, m.id); await call(a.t, 'POST', `/matches/${m.id}/start`); return m;
}
const slotOf = async (a: Fresh, id: string, sideNo: number) => (await call(a.t, 'GET', `/matches/${id}`)).slots.find((s: any) => s.sideNo === sideNo).slotNo as number;

test('VB confirm -> rating -> awards (Detailed): opponent confirms in the UI, rating moves, awards strip shows', async ({ browser }) => {
  const a = await fresh('Jvc'); const b = await fresh('Jvd'); const m = await mk1v1(a, b, 'DETAILED'); const s1 = await slotOf(a, m.id, 1);
  for (let i = 0; i < 15; i++) await call(a.t, 'POST', `/matches/${m.id}/rallies`, { pointWinnerSide: 1, action: i % 3 === 0 ? 'ACE' : 'KILL', actorSlotNo: s1 });
  await call(a.t, 'POST', `/matches/${m.id}/submit`, {});
  const p = await mobilePage(browser, b.t, `/match/${m.id}/confirm`); await expect(p.getByTestId('confirm')).toBeVisible({ timeout: 15000 });
  await p.getByTestId('confirm').click(); await expect(p.getByTestId('hub-score')).toBeVisible({ timeout: 15000 });
  await expect(p.getByTestId('rating-delta').first()).toBeVisible({ timeout: 15000 });
  await expect(p.getByTestId('awards-strip')).toBeVisible({ timeout: 15000 }); await expect(p.getByTestId('award-row').first()).toBeVisible();
  const c = await call(a.t, 'GET', `/players/${a.playerId}/career?sportCode=VOLLEYBALL`); expect(c.matches).toBeGreaterThan(0);
  await p.screenshot({ path: 'shots/after/vb-awards-summary.png', fullPage: true });
});

test('VB dispute works like badminton, Quick result shows the no-awards hint', async ({ browser }) => {
  const a = await fresh('Jve'); const b = await fresh('Jvf'); const m = await mk1v1(a, b, 'QUICK');
  for (let i = 0; i < 15; i++) await call(a.t, 'POST', `/matches/${m.id}/rallies`, { pointWinnerSide: 1 });
  await call(a.t, 'POST', `/matches/${m.id}/submit`, {});
  const h = await mobilePage(browser, a.t, `/match/${m.id}`); await expect(h.getByTestId('awards-quick-hint')).toHaveText('Score in Detailed mode to get awards', { timeout: 15000 }); // API sends the hint for SUBMITTED/CONFIRMED only
  const p = await mobilePage(browser, b.t, `/match/${m.id}/confirm`); await expect(p.getByTestId('dispute')).toBeVisible({ timeout: 15000 });
  await p.getByTestId('dispute').click(); await p.getByTestId('dispute-reason').fill('Wrong score'); await p.getByText('Send dispute', { exact: false }).last().click();
  await expect.poll(async () => (await call(a.t, 'GET', `/matches/${m.id}`)).status, { timeout: 10000 }).toBe('DISPUTED');
});
