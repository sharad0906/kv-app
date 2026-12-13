import { expect, test } from '@playwright/test';
import { cleanupAll, trackSession, track, adminPage, call, fresh, freshSelector, mobilePage, playPoints, ratedPair } from './p2';
import { adminTokens, freshCoach, tokensFor } from './helpers';
import { PH, tk } from './p2';

test.afterAll(cleanupAll);

test('J3 tournament: create, enter, fixture, score, advance', async ({ browser }) => {
  const org = await freshCoach(); const coach = await tokensFor(org.phone); const fr = await Promise.all(['Jta', 'Jtb', 'Jtc', 'Jtd'].map((x) => fresh(x))); const ppl = fr.map((f) => f.t);
  const c = await call(coach, 'POST', '/competitions', { name: `J3 Cup ${Date.now() % 100000}`, sportCode: 'BADMINTON', categories: [{ category: 'SINGLES', fixtureType: 'KNOCKOUT', format: 'SINGLE_GAME', pointsPerGame: 11, deuce: true }] });
  await call(coach, 'PATCH', `/competitions/${c.id}`, { status: 'ENTRIES_OPEN' });
  // one player enters through the UI, the others by API
  const ui = await mobilePage(browser, ppl[0], `/tournament/${c.id}`);
  await ui.getByTestId('join-SINGLES').click(); await ui.getByTestId('confirm-join').click(); await ui.waitForTimeout(1500);
  const entries0 = await call(coach, 'GET', `/competitions/${c.id}/entries`); expect(entries0.length).toBe(1);
  for (const t of ppl.slice(1)) await call(t, 'POST', `/competitions/${c.id}/entries`, { category: 'SINGLES', playerId: fr[ppl.indexOf(t)].playerId });
  const fx = await call(coach, 'POST', `/competitions/${c.id}/fixture`, { category: 'SINGLES', fixtureType: 'KNOCKOUT' });
  expect(fx.rounds.length).toBe(2); const r1 = fx.rounds[0].matches; expect(r1.length).toBe(2);
  const ou = await mobilePage(browser, coach, `/tournament/${c.id}/fixture?category=SINGLES`); await expect(ou.getByTestId('fx-match').first()).toBeVisible({ timeout: 15000 });
  // score both semi-finals as the organiser (organiser/assigned scorer)
  for (const m of r1) track(m.id, coach);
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
  const [P, Q] = await Promise.all([fresh('Jtp'), fresh('Jtq')]); await ratedPair(P, Q);
  const S = await freshSelector(await adminTokens()); const sel = S.t; const anjali = P.t; const ap = P.playerId;
  // the search has no name filter: page through the rating-sorted list until the new player shows up
  let cursor = ''; let found = false;
  for (let i = 0; i < 12 && !found; i++) { const r = await call(sel, 'GET', `/selector/players?sportCode=BADMINTON&minMatches=1&limit=50${cursor}`); found = JSON.stringify(r.items).includes(ap); cursor = r.nextCursor ? `&cursor=${encodeURIComponent(r.nextCursor)}` : ''; if (!cursor) break; }
  expect(found).toBe(true);
  const sl = await call(sel, 'POST', '/selector/shortlists', { name: `J6 ${Date.now() % 100000}` });
  await call(sel, 'POST', `/selector/shortlists/${sl.id}/players`, { playerId: ap, note: 'good net play' });
  const cr = await call(sel, 'POST', '/selector/contact-requests', { playerId: ap, message: 'Trial next week?' });
  const pl = await mobilePage(browser, anjali, '/match/contact-requests'); await expect(pl.getByText(/Trial next week/).first()).toBeVisible({ timeout: 15000 });
  await call(anjali, 'POST', `/contact-requests/${cr.id}/respond`, { accept: true });
  const mine = await call(sel, 'GET', '/selector/contact-requests'); expect(JSON.stringify(mine.items ?? mine)).toContain('ACCEPTED');
  const ad = await adminPage(browser, sel, '/selector'); await expect(ad.getByText(/shortlist/i).first()).toBeVisible({ timeout: 20000 });
});

for (const [name, phone] of [['student-only', '9000000004'], ['player-only', '9000000010'], ['both', '9000000001']] as const) {
  test(`J7 persona ${name}: Home, Profile, Rankings`, async ({ browser }) => {
    const t = await tk(phone); const me = await call(t, 'GET', '/me');
    const p = await mobilePage(browser, t, '/home'); await expect(p.getByText(/Application error|Something went wrong/)).toHaveCount(0);
    const training = me.personas?.student, playing = me.personas?.player;
    await expect(p.getByText('Playing', { exact: true })).toHaveCount(training && playing ? 1 : 0);
    if (training && !playing) await expect(p.getByText(/Find your first coach/i)).toHaveCount((me.enrolments ?? me.enrolledSports ?? me.sportCodes ?? []).length ? 0 : 1);
    if (playing) { await p.goto('/match/mine'); await p.waitForTimeout(1500); const cards = await p.getByTestId('match-card').count(); if (cards) expect(await p.getByTestId('match-card').getByTestId('match-when').count()).toBe(cards); /* a date on every card */ await p.goto('/home'); await p.waitForTimeout(1200); }
    await p.getByRole('tab', { name: /Profile/i }).click(); await p.waitForTimeout(1200); await expect(p.getByText(/Something went wrong/)).toHaveCount(0);
    await p.getByRole('tab', { name: /Rankings/i }).click(); await p.waitForTimeout(1500); await expect(p.getByText(/Something went wrong/)).toHaveCount(0);
    expect(await p.locator('body').innerText()).toMatch(/Rank/i);
  });
}

test('J7 Sneha: every My matches card on Home shows a date', async ({ browser }) => {
  const t = await tk('9000000001'); const p = await mobilePage(browser, t, '/home');
  await p.getByText('Playing', { exact: true }).click().catch(() => null); await p.waitForTimeout(1500);
  const cards = await p.getByTestId('match-card').count(); expect(cards).toBeGreaterThan(0);
  expect(await p.getByTestId('match-card').getByTestId('match-when').count()).toBe(cards);
  for (const txt of await p.getByTestId('match-card').getByTestId('match-when').allInnerTexts()) expect(txt).toMatch(/Today|\d{1,2} [A-Z][a-z]{2}/);
  expect(await p.getByTestId('match-card').getByTestId('status-pill').count() + await p.getByTestId('match-card').getByTestId('live-pill').count()).toBe(cards); // an icon pill on every card
  expect(await p.locator('body').innerText()).not.toMatch(/\b(BADMINTON|VOLLEYBALL|CRICKET|FOOTBALL|TENNIS|TABLE_TENNIS)\b/); // sport names, never codes
  await p.locator('body').evaluate(() => window.scrollTo(0, 0));
  const first = p.getByTestId('match-card').first(); await first.scrollIntoViewIfNeeded(); await p.screenshot({ path: 'shots/after/p2-home-mymatches.png' });
  await p.getByText('Training', { exact: true }).click(); await p.waitForTimeout(1200);
  // Training follows the selected sport chip: only that sport's sessions, or a plain 'No upcoming X sessions'
  const up = await call(t, 'GET', '/me/sessions?tab=UPCOMING&limit=50'); const sessions: any[] = up.items ?? [];
  for (const chip of ['Volleyball', 'Cricket']) { const c = p.getByText(chip, { exact: true }); if (!(await c.count())) continue; await c.first().click(); await p.waitForTimeout(1000);
    const n = sessions.filter((x) => (x.session?.sportCode ?? '').toLowerCase() === chip.toLowerCase()).length;
    await expect(p.getByTestId('no-sport-sessions')).toHaveCount(n ? 0 : 1); if (!n) await expect(p.getByText(`No upcoming ${chip} sessions`)).toBeVisible(); }
  await p.getByText('Volleyball', { exact: true }).first().click().catch(() => null); await p.waitForTimeout(800); await p.evaluate(() => window.scrollTo(0, 0)); expect(await p.locator('body').innerText()).not.toMatch(/\b(BADMINTON|VOLLEYBALL|CRICKET|FOOTBALL|TENNIS)\b/); await p.screenshot({ path: 'shots/after/p2-home-training.png' });
});

test('J7 Sneha: Live now leaves out my matches, resume card, Play hints', async ({ browser }) => {
  const t = await tk('9000000001'); const mine = await call(t, 'GET', '/matches?status=LIVE&limit=20'); const live: any[] = mine.items ?? [];
  const scoring = live.filter((m) => m.me?.canScore || m.me?.isScorer);
  const p = await mobilePage(browser, t, '/home'); await p.getByText('Playing', { exact: true }).click().catch(() => null); await p.waitForTimeout(1500);
  // exactly one resume card when I am scoring a live match, none otherwise
  await expect(p.getByTestId('resume-scoring')).toHaveCount(scoring.length ? 1 : 0);
  if (scoring.length) await expect(p.getByText("You're scoring")).toBeVisible();
  // none of my own live matches in the Live now strip
  const strip = p.getByTestId('live-strip'); if (await strip.count()) expect(await strip.first().innerText()).not.toContain('Sneha');
  // my live matches sit at the top of My matches with the Live badge
  const cards = p.getByTestId('match-card'); if (live.length) await expect(cards.first()).toContainText(/live/i);
  const hs = new Set<number>(); for (const c of await p.getByTestId('match-card').all()) hs.add(Math.round((await c.boundingBox())!.height)); for (const c of await p.getByTestId('live-card').all()) hs.add(Math.round((await c.boundingBox())!.height)); expect([...hs].every((h) => h > 100 && h < 300)).toBe(true); // cards hug their content (D-100L): no fixed height, no big gaps; 300 allows the FE-114 sport tag row and the Watch live button
  const lc = p.getByTestId('live-card'); if (await lc.count()) {
    await expect(lc.first().getByTestId('live-pill')).toContainText('LIVE'); await expect(lc.first().getByTestId('match-context')).not.toBeEmpty(); expect(await lc.first().getByTestId('match-row').count()).toBe(2);
    const lw = Math.round((await lc.first().boundingBox())!.width); const mc = p.getByTestId('match-card'); if (await mc.count()) expect(lw).toBe(Math.round((await mc.first().boundingBox())!.width)); // Live now is as wide as My matches
    if ((await lc.count()) > 1) await expect(p.getByTestId('live-dots')).toBeVisible(); // several live matches: paged with dots
  }
  await p.screenshot({ path: 'shots/after/p2-home-live.png' });
  await p.goto('/play'); await p.waitForTimeout(1500);
  await expect(p.getByText('Casual matches with friends, no fixtures')).toBeVisible(); await expect(p.getByText('Brackets and a champion')).toBeVisible();
  await expect(p.getByTestId('live-strip')).toHaveCount(0); // Play keeps only the Live now row, with a count badge
  const lr = await call(t, 'GET', '/matches/live?limit=20'); if ((lr.items ?? []).length) await expect(p.getByTestId('play-live')).toContainText(/\d/);
  await p.screenshot({ path: 'shots/after/p2-play.png' });
});
