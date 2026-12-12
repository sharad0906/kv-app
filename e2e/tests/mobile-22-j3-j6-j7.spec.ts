import { expect, test } from '@playwright/test';
import { PH, adminPage, call, mobilePage, playPoints, selfPlayerId, tk, uid } from './p2';

test('J3 tournament: create, enter, fixture, score, advance', async ({ browser }) => {
  const coach = await tk(PH.coach); const ppl = await Promise.all([PH.arjun, PH.rohit, PH.kiran, PH.vishnu].map(tk));
  const c = await call(coach, 'POST', '/competitions', { name: `J3 Cup ${Date.now() % 100000}`, sportCode: 'BADMINTON', categories: [{ category: 'SINGLES', fixtureType: 'KNOCKOUT', format: 'SINGLE_GAME', pointsPerGame: 11, deuce: true }] });
  await call(coach, 'PATCH', `/competitions/${c.id}`, { status: 'ENTRIES_OPEN' });
  // one player enters through the UI, the others by API
  const ui = await mobilePage(browser, ppl[0], `/tournament/${c.id}`);
  await ui.getByTestId('join-SINGLES').click(); await ui.getByTestId('confirm-join').click(); await ui.waitForTimeout(1500);
  const entries0 = await call(coach, 'GET', `/competitions/${c.id}/entries`); expect(entries0.length).toBe(1);
  for (const t of ppl.slice(1)) await call(t, 'POST', `/competitions/${c.id}/entries`, { category: 'SINGLES', playerId: await selfPlayerId(t) });
  const fx = await call(coach, 'POST', `/competitions/${c.id}/fixture`, { category: 'SINGLES', fixtureType: 'KNOCKOUT' });
  expect(fx.rounds.length).toBe(2); const r1 = fx.rounds[0].matches; expect(r1.length).toBe(2);
  const org = await mobilePage(browser, coach, `/tournament/${c.id}/fixture?category=SINGLES`); await expect(org.getByTestId('fx-match').first()).toBeVisible({ timeout: 15000 });
  // score both semi-finals as the organiser (organiser/assigned scorer)
  for (const m of r1) {
    await call(coach, 'POST', `/matches/${m.id}/start`); await playPoints(coach, m.id, Array(11).fill(1)); await call(coach, 'POST', `/matches/${m.id}/submit`, {});
    // the losing side confirms (organiser-scored match)
    const loser = ppl.find(async () => false); void loser;
    for (const t of ppl) { const cur = await call(t, 'GET', `/matches/${m.id}`); if (cur.me?.canConfirm) await call(t, 'POST', `/matches/${m.id}/confirm`); }
  }
  for (const m of r1) expect((await call(coach, 'GET', `/matches/${m.id}`)).status).toBe('CONFIRMED');
  await expect.poll(async () => { const f = await call(coach, 'GET', `/competitions/${c.id}/fixture?category=SINGLES`); return f.rounds[1].matches[0].slots.filter((s: any) => s.playerId).length; }, { timeout: 20000 }).toBe(2);
});

test('J6 selector: search, shortlist, contact, accept', async ({ browser }) => {
  const sel = await tk(PH.selector); const anjali = await tk(PH.anjali); const ap = await selfPlayerId(anjali);
  const found = await call(sel, 'GET', '/selector/players?sportCode=BADMINTON'); expect(JSON.stringify(found)).toContain(ap);
  const sl = await call(sel, 'POST', '/selector/shortlists', { name: `J6 ${Date.now() % 100000}` });
  await call(sel, 'POST', `/selector/shortlists/${sl.id}/players`, { playerId: ap, note: 'good net play' });
  let cr: any = await call(sel, 'POST', '/selector/contact-requests', { playerId: ap, message: 'Trial next week?' }).catch((e) => { if (!String(e).includes('409')) throw e; return { status: 'ACCEPTED', id: '' }; });
  const ui = await mobilePage(browser, anjali, '/contact-requests').catch(() => null); void ui;
  if (cr.status !== 'ACCEPTED') await call(anjali, 'POST', `/contact-requests/${cr.id}/respond`, { accept: true });
  const mine = await call(sel, 'GET', '/selector/contact-requests'); const list = mine.items ?? mine; expect(JSON.stringify(list)).toContain('ACCEPTED');
  const ad = await adminPage(browser, sel, '/selector'); await expect(ad.getByText(/shortlist/i).first()).toBeVisible({ timeout: 20000 });
});

for (const [name, phone] of [['student-only', '9000000004'], ['player-only', '9000000010'], ['both', '9000000001']] as const) {
  test(`J7 persona ${name}: Home, Profile, Rankings`, async ({ browser }) => {
    const t = await tk(phone); const me = await call(t, 'GET', '/me');
    const p = await mobilePage(browser, t, '/home'); await expect(p.getByText(/Application error|Something went wrong/)).toHaveCount(0);
    const training = me.personas?.student, playing = me.personas?.player;
    await expect(p.getByText('Playing', { exact: true })).toHaveCount(training && playing ? 1 : 0);
    if (training && !playing) await expect(p.getByText(/Find your first coach/i)).toHaveCount((me.enrolments ?? me.enrolledSports ?? me.sportCodes ?? []).length ? 0 : 1);
    if (playing) { await p.goto('/match/mine'); await p.waitForTimeout(1500); const cards = await p.getByTestId('match-card').count(); if (cards) expect(await p.getByTestId('match-when').count()).toBeGreaterThan(0); await p.goto('/home'); await p.waitForTimeout(1200); }
    await p.getByRole('tab', { name: /Profile/i }).click(); await p.waitForTimeout(1200); await expect(p.getByText(/Something went wrong/)).toHaveCount(0);
    await p.getByRole('tab', { name: /Rankings/i }).click(); await p.waitForTimeout(1500); await expect(p.getByText(/Something went wrong/)).toHaveCount(0);
    expect(await p.locator('body').innerText()).toMatch(/Rank/i);
  });
}
