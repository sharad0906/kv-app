import { expect, test } from '@playwright/test';
import { call, cleanupAll, fresh, mobilePage, rating, track } from './p2';

test.afterAll(cleanupAll);

/** Journey 1 (D-92): self-scored friendly. Create, invite, accept, start, score a full match, submit, other side confirms, ratings change. */
for (const mode of ['Quick score', 'Detailed'] as const) test(`J1 self-scored friendly end to end (${mode})`, async ({ browser }) => {
  const SN = await fresh('Jtone'); const AN = await fresh('Jttwo'); const sneha = SN.t; const anjali = AN.t;
  const sp = SN.playerId; const ap = AN.playerId; const before = [await rating(sneha, sp), await rating(anjali, ap)];

  // Sneha creates the match in the UI
  const s = await mobilePage(browser, sneha, '/match/new');
  await expect(s.getByText("We'll score it ourselves")).toBeVisible(); await expect(s.getByText('Someone else scores')).toBeVisible(); await expect(s.getByText('One of you records the points')).toBeVisible();
  await s.getByText("We'll score it ourselves").click();
  await s.screenshot({ path: 'shots/after/p2-match-setup.png', fullPage: true });
  await s.getByRole('radio', { name: mode }).or(s.getByText(mode, { exact: true })).first().click();
  await s.getByRole('radio', { name: '1 game' }).or(s.getByText('1 game', { exact: true })).first().click();
  await s.getByText('11', { exact: true }).first().click();
  await s.getByTestId('slot-0').click(); await s.getByTestId('picker-search').fill(AN.last); await s.getByTestId('player-result').first().click();
  await s.getByText('Private', { exact: true }).first().click(); // journeys stay out of Live now
  await s.getByTestId('create-match').click();
  await expect(s.getByTestId('hub-score')).toBeVisible({ timeout: 20000 });
  const id = s.url().split('/match/')[1].split(/[/?]/)[0]; expect(id).toMatch(/^[0-9a-f-]{36}$/); track(id, sneha);
  await expect(s.getByTestId('hub-primary')).toHaveCount(0); // not ready yet

  // Anjali accepts in the UI
  const a = await mobilePage(browser, anjali, `/match/${id}`);
  await a.getByTestId('hub-primary').click(); await a.waitForTimeout(1200);

  // Either player can start and score a self-scored match: Anjali starts, Sneha scores
  await s.reload(); await expect(s.getByTestId('hub-primary')).toBeVisible({ timeout: 15000 }); await s.getByTestId('hub-primary').click();
  await expect(s.getByTestId('quick-1')).toBeVisible({ timeout: 15000 });
  if (mode === 'Quick score') { await expect(s.getByTestId('quick-pad')).toBeVisible(); await expect(s.getByTestId('hitters')).toHaveCount(0); }
  for (let i = 0; i < 11; i++) { await s.getByTestId('quick-1').click(); await s.waitForTimeout(450); }
  await expect(s.getByTestId('open-submit')).toBeVisible({ timeout: 10000 }); await s.getByTestId('open-submit').click(); await s.getByTestId('submit-result').click();
  await expect(s).toHaveURL(new RegExp(`/match/${id}$`), { timeout: 15000 });

  // the other side confirms
  await a.goto(`/match/${id}/confirm`); await a.getByTestId('confirm').click(); await a.waitForTimeout(1500);
  await a.goto(`/match/${id}`); await expect(a.getByTestId('rating-delta').first()).toBeVisible({ timeout: 15000 });
  const m = await call(sneha, 'GET', `/matches/${id}`); expect(m.status).toBe('CONFIRMED'); expect(m.rated).toBe(true);
  const after = [await rating(sneha, sp), await rating(anjali, ap)];
  expect(after[0]).toBeGreaterThan(before[0] ?? 0); expect(after[1]).toBeLessThan(before[1] ?? 99999);
});
