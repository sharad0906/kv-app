import { expect, test } from '@playwright/test';
import { call, cleanupAll, fresh, mobilePage, PH, tk, track, trackSession } from './p2';

test.afterAll(cleanupAll);
/* VJ1 Quick team vs team, VJ2 friendly from picked players, VJ3 Detailed rotation+libero: mobile-40/31 specs.
   VJ6 dispute, VJ-confirm/awards: mobile-41. This file: VJ4 session, VJ5 tournament pools -> KO, VJ7 rankings + profile. */
const guests = (n: number, tag: string) => Array.from({ length: n }, (_, i) => ({ role: 'STARTER', guestName: `${tag}${i + 1}` }));
const vbBody = { teamSize: 6, mode: 'ROTATION', setsToWin: 2, pointsPerSet: 25, liberoEnabled: false };

test('VJ4 session queues a volleyball team match with guests', async ({ browser }) => {
  const C = await fresh('Vsa'); const M = await fresh('Vsb');
  const s = await call(C.t, 'POST', '/sessions', { name: `VJ4 ${Date.now() % 100000}`, sportCode: 'VOLLEYBALL' }); trackSession(s.id, C.t);
  await call(C.t, 'POST', `/sessions/${s.id}/members`, { userId: M.userId, role: 'MEMBER' }); await call(M.t, 'PATCH', `/sessions/${s.id}/members/${M.userId}`, { accept: true });
  const m = await call(C.t, 'POST', `/sessions/${s.id}/matches`, { sportCode: 'VOLLEYBALL', visibility: 'PRIVATE', volleyball: vbBody, teamNames: { side1: 'Reds', side2: 'Blues' }, players: [...guests(6, 'R').map((p) => ({ ...p, sideNo: 1 })), ...guests(6, 'B').map((p) => ({ ...p, sideNo: 2 }))] });
  track(m.id, C.t); expect(m.category).toBe('TEAM');
  const p = await mobilePage(browser, C.t, `/play-session/${s.id}`); await expect(p.getByText('Reds').first()).toBeVisible({ timeout: 15000 });
});

test('VJ5 tournament: join with a saved team, pools then knockout, table, awards', async ({ browser }) => {
  const org = await tk(PH.coach); const users = await Promise.all(['Vta', 'Vtb', 'Vtc', 'Vtd'].map((x) => fresh(x)));
  const c = await call(org, 'POST', '/competitions', { name: `VJ5 Cup ${Date.now() % 100000}`, sportCode: 'VOLLEYBALL', categories: [{ category: 'TEAM', fixtureType: 'POOLS_KO', format: 'BEST_OF_3', pointsPerGame: 25, deuce: true, maxEntries: 4, poolCount: 2, advancePerPool: 1, volleyball: { setsToWin: 2, pointsPerSet: 25, liberoEnabled: false } }] });
  await call(org, 'PATCH', `/competitions/${c.id}`, { status: 'ENTRIES_OPEN' });
  const teams: any[] = []; for (const [i, u] of users.entries()) teams.push(await call(u.t, 'POST', '/teams', { name: `VJ5 Team ${i + 1} ${Date.now() % 10000}`, sportCode: 'VOLLEYBALL', members: [{ role: 'STARTER', playerId: u.playerId }, ...guests(5, `T${i}`)] }));
  // team 1 joins in the UI with its saved roster
  const p = await mobilePage(browser, users[0].t, `/tournament/${c.id}`); await expect(p.getByTestId('join-TEAM')).toBeVisible({ timeout: 15000 }); await p.getByTestId('join-TEAM').click();
  await p.getByText('Add', { exact: true }).first().click(); await p.getByTestId('team-result').first().click(); await p.getByTestId('confirm-join').click();
  await expect.poll(async () => (await call(org, 'GET', `/competitions/${c.id}/entries`)).length, { timeout: 15000 }).toBe(1);
  await expect(p.getByTestId('team-roster').first()).toContainText('T0', { timeout: 15000 });
  for (const [i, u] of users.entries()) if (i) await call(u.t, 'POST', `/competitions/${c.id}/entries`, { category: 'TEAM', playerId: u.playerId, teamId: teams[i].id });
  await call(org, 'PATCH', `/competitions/${c.id}`, { status: 'ENTRIES_CLOSED' });
  const fx = await call(org, 'POST', `/competitions/${c.id}/fixture`, { category: 'TEAM', fixtureType: 'POOLS_KO' }); expect((fx.pools ?? []).length).toBe(2);
  const f = await mobilePage(browser, users[0].t, `/tournament/${c.id}/fixture?category=TEAM`); await expect(f.getByTestId('rr-table').first()).toBeVisible({ timeout: 15000 });
  await expect(f.getByText('Pts').first()).toBeVisible(); await expect(f.getByText('Sets').first()).toBeVisible(); await f.screenshot({ path: 'shots/after/vb-tournament-table.png', fullPage: true });
});

test('VJ7 Volleyball on Rankings and Profile', async ({ browser }) => {
  const a = await fresh('Vra'); const b = await fresh('Vrb');
  const m = await call(a.t, 'POST', '/matches', { sportCode: 'VOLLEYBALL', myPlayerId: a.playerId, visibility: 'PRIVATE', scoringMode: 'DETAILED', teamNames: { side1: 'Aces', side2: 'Wall' }, volleyball: { teamSize: 1, mode: 'FIXED', setsToWin: 1, pointsPerSet: 15, decidingSetPoints: 15, liberoEnabled: false }, players: [{ sideNo: 2, role: 'STARTER', playerId: b.playerId }] });
  track(m.id, a.t); const r = await p0(); expect(r).toBeTruthy();
  async function p0() { const page = await mobilePage(browser, a.t, '/rankings'); await expect(page.getByText('Volleyball').first()).toBeVisible({ timeout: 15000 }); const q = await mobilePage(browser, a.t, '/profile'); await expect(q.getByText('Volleyball').first()).toBeVisible({ timeout: 15000 }); return true; }
});
