import { expect, test } from '@playwright/test';
import { cleanupAll, call, fresh, mkMatch, mobilePage } from './p2';

test.afterAll(cleanupAll);

/** D-96: visibility choice at setup, badge, creator edit, private state, follow a player. */
test('J9 match visibility: set, badge, private to outsiders, edit, follow', async ({ browser }) => {
  const [SN, AN, AR] = await Promise.all(['Jta', 'Jtb', 'Jtc'].map((x) => fresh(x))); const sneha = SN.t; const anjali = AN.t; const arjun = AR.t;
  const m = await mkMatch(sneha, AN.playerId, { visibility: 'PRIVATE' });
  expect(m.visibility).toBe('PRIVATE');
  // creator sees the editor and the lock badge on the card
  const s = await mobilePage(browser, sneha, `/match/${m.id}`); await expect(s.getByTestId('visibility-edit')).toBeVisible({ timeout: 15000 });
  await s.goto('/match/mine'); await expect(s.getByTestId('vis-badge').first()).toBeVisible({ timeout: 15000 });
  // an outsider sees the private message
  const o = await mobilePage(browser, arjun, `/match/${m.id}`); await expect(o.getByText('This match is private')).toBeVisible({ timeout: 15000 });
  // creator widens it in the UI; the outsider can now open it
  await s.goto(`/match/${m.id}`); await s.getByTestId('visibility-edit').getByText('Public', { exact: true }).click(); await s.waitForTimeout(1500);
  expect((await call(sneha, 'GET', `/matches/${m.id}`)).visibility).toBe('PUBLIC');
  // outsiders only ever see matches that have started (scheduled ones stay with the players)
  await call(anjali, 'POST', `/matches/${m.id}/invites/accept`, {}); await call(sneha, 'POST', `/matches/${m.id}/start`);
  await o.reload(); await expect(o.getByText('This match is private')).toHaveCount(0); await expect(o.getByTestId('hub-score')).toBeVisible({ timeout: 15000 });
  // follow Anjali from her profile
  const au = AN.userId; await call(arjun, 'DELETE', `/users/${au}/follow`).catch(() => null);
  const p = await mobilePage(browser, arjun, `/player/${AN.playerId}?name=Anjali&sportCode=BADMINTON`); // no uid: Follow comes from the career payload (CC-27)
  await p.getByTestId('follow-player').click(); await expect(p.getByTestId('follow-player')).toContainText('Following', { timeout: 10000 });
  // setup shows the choice
  const n = await mobilePage(browser, sneha, '/match/new'); await expect(n.getByTestId('visibility-hint')).toBeVisible(); await n.getByText('Private', { exact: true }).first().click(); await expect(n.getByTestId('visibility-hint')).toContainText('Only the players');
});
