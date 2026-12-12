import { expect, test } from '@playwright/test';
import { cleanupAll, call, fresh, mobilePage, track, trackSession } from './p2';

test.afterAll(cleanupAll);

/** J10: create a session, invite 3, they accept, add a match from the members, score it, close, reopen. */
test('J10 play session end to end', async ({ browser }) => {
  const [C, M1, M2, M3] = await Promise.all(['Jsa', 'Jsb', 'Jsc', 'Jsd'].map((x) => fresh(x)));
  const name = `J10 ${Date.now() % 100000}`;
  // create in the UI: it opens the session screen, not a list
  const c = await mobilePage(browser, C.t, '/play-session/new');
  await c.locator('input:not([inert] *)').first().fill(name); await c.getByTestId('create-session').click();
  await expect(c).toHaveURL(/\/play-session\/[0-9a-f-]{36}/, { timeout: 15000 });
  const sid = c.url().split('/play-session/')[1].split(/[/?]/)[0];
  const sess = await call(C.t, 'GET', `/sessions/${sid}`); trackSession(sid, C.t);
  // invite three; two accept, one stays pending
  for (const m of [M1, M2, M3]) await call(C.t, 'POST', `/sessions/${sid}/members`, { userId: m.userId, role: 'MEMBER' });
  await call(M1.t, 'PATCH', `/sessions/${sid}/members/${M1.userId}`, { accept: true }); await call(M2.t, 'PATCH', `/sessions/${sid}/members/${M2.userId}`, { accept: true });
  // add a match from the members: chips, accepted first, the invited one marked Pending, no app-wide search
  await c.goto(`/match/new?sessionId=${sid}`); await c.waitForTimeout(1500);
  await expect(c.getByTestId('member-chips')).toBeVisible({ timeout: 15000 });
  await expect(c.getByText(`${M3.first} ${M3.last[0]}.`.slice(0, 4), { exact: false }).first()).toBeVisible();
  await expect(c.getByText('Pending').first()).toBeVisible(); await expect(c.getByTestId('add-new-0')).toBeVisible(); await expect(c.getByText('Add someone new').first()).toBeVisible();
  await c.getByTestId('member-chips').getByText(M1.first, { exact: false }).first().click();
  await c.getByText('1 game', { exact: true }).first().click(); await c.getByText('11', { exact: true }).first().click();
  await c.getByText('Private', { exact: true }).first().click();
  await c.getByTestId('create-match').click(); await expect.poll(async () => ((await call(C.t, 'GET', `/sessions/${sid}`)).matches ?? []).length, { timeout: 20000 }).toBe(1);
  const sd = await call(C.t, 'GET', `/sessions/${sid}`); const mid = (sd.matches ?? [])[0]?.id; expect(mid).toBeTruthy(); track(mid, C.t);
  // start is blocked until the player accepts: shows who we wait for
  await c.goto(`/match/${mid}`); await expect(c.getByTestId('hub-start-disabled')).toBeVisible({ timeout: 15000 }); await expect(c.getByTestId('waiting-for')).toContainText(M1.first);
  const early = await fetch(`${process.env.KV_API ?? 'http://localhost:3200/v1'}/matches/${mid}/start`, { method: 'POST', headers: { authorization: `Bearer ${C.t.accessToken}` } }); expect(early.status).toBe(409);
  // accept, then score and finish; both sides confirm
  await call(M1.t, 'POST', `/matches/${mid}/invites/accept`, {});
  await c.reload(); await expect(c.getByTestId('hub-primary')).toBeVisible({ timeout: 15000 });
  await call(C.t, 'POST', `/matches/${mid}/start`); for (let i = 0; i < 25; i++) { const l = await call(C.t, 'POST', `/matches/${mid}/rallies`, { pointWinnerSide: 1 }); if (l.matchOver) break; }
  await call(C.t, 'POST', `/matches/${mid}/submit`, {}); await call(M1.t, 'POST', `/matches/${mid}/confirm`);
  expect((await call(C.t, 'GET', `/matches/${mid}`)).status).toBe('CONFIRMED');
  // close, reopen (same members, same history), start again with the same group
  await c.goto(`/play-session/${sid}`); await c.getByText('Close session').click(); await expect(c.getByTestId('reopen-session')).toBeVisible({ timeout: 15000 }); await expect(c.getByTestId('clone-session')).toBeVisible();
  await c.screenshot({ path: 'shots/after/p2-session-closed.png', fullPage: true });
  await c.getByTestId('reopen-session').click(); await expect(c.getByTestId('add-match')).toBeVisible({ timeout: 15000 });
  const re = await call(C.t, 'GET', `/sessions/${sid}`); expect(re.status).toBe('OPEN'); expect((re.members ?? []).length).toBe(sess.members.length + 3); expect((re.matches ?? []).length).toBe(1);
  await c.screenshot({ path: 'shots/after/p2-session-open.png', fullPage: true });
  await c.getByTestId('add-match').click(); await c.waitForTimeout(1500); await c.screenshot({ path: 'shots/after/p2-session-add-match.png', fullPage: true });
  const cl = await call(C.t, 'POST', `/sessions/${sid}/clone`, {}); trackSession(cl.id, C.t); expect(cl.id).not.toBe(sid);
});
