import { expect, test } from '@playwright/test';
import { API } from '../playwright.config';
import { apiToken, signIn } from './helpers';

/** A session whose attendance window is open right now: ended within the last 24 h (BR-44), found via the coach's own batches. */
async function recentSession(): Promise<string | undefined> {
  const h = { authorization: `Bearer ${await apiToken('9000000003')}` };
  const now = Date.now(); const day = (d: number) => new Date(now + d * 86400000).toISOString().slice(0, 10);
  for (const b of await (await fetch(`${API}/coach/batches`, { headers: h })).json()) {
    const ss = await (await fetch(`${API}/batches/${b.id}/sessions?from=${day(-2)}&to=${day(0)}`, { headers: h })).json();
    const s = ss.find((x: { endsAt: string; status: string }) => x.status !== 'CANCELLED' && new Date(x.endsAt).getTime() < now && now - new Date(x.endsAt).getTime() < 23 * 3600_000);
    if (s) return s.id;
  }
}

// Coach: dashboard -> roster -> mark all present -> save; QR screen; offline queue (network cut)
test('coach: mark attendance, offline save syncs, QR screen', async ({ page, context }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01011990');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await signIn(page, '9000000003');
  await expect(page.getByTestId('dash-greeting')).toHaveText('Ravi');
  const sid = await recentSession();
  test.skip(!sid, 'no session ended within the last 23 h');
  await page.getByRole('button', { name: 'Mark attendance' }).first().or(page.getByText('Occupancy')).first().waitFor();
  await page.goto(`/attendance/${sid}`);
  await expect(page.getByTestId('att-counts')).toBeVisible();
  test.skip(await page.getByText(/attendance window for this session is closed/).isVisible(), 'attendance window closed');
  await page.getByRole('button', { name: 'Mark all present' }).click();
  await page.getByTestId('att-save').click();
  await expect(page.getByText('Attendance saved')).toBeVisible();
  // offline: change one player to absent, save with the network down -> queued, then back online -> synced
  await page.getByRole('radio', { name: /Absent$/ }).first().click();
  await context.setOffline(true);
  await page.getByTestId('att-save').click();
  await expect(page.getByTestId('att-offline')).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText(/Synced 1 saved change/)).toBeVisible({ timeout: 30_000 });
  await page.goto(`/qr/${sid}`);
  await expect(page.getByTestId('qr-count').or(page.getByText(/QR is available from 15 minutes/)).first()).toBeVisible();
});

// Deterministic variant (roster + attendance endpoints stubbed): the real window is only open around sessions
test('coach: roster UI with stubbed API - mark all, offline queue, replay', async ({ page }) => {
  const entries = [{ playerId: '11111111-1111-4111-8111-111111111111', displayName: 'Arjun J', initials: 'AJ', age: 14, isTrial: false, status: null, source: null }, { playerId: '22222222-2222-4222-8222-222222222222', displayName: 'Meera P', initials: 'MP', age: 12, isTrial: true, status: null, source: null }];
  const roster = (st: Record<string, string> = {}) => ({ session: { id: 's1', title: 'Evening Advanced', startsAt: '2026-12-02T12:30:00Z', endsAt: '2026-12-02T14:00:00Z' }, windowOpen: true, entries: entries.map((e) => ({ ...e, status: st[e.playerId] ?? null })) });
  const puts: unknown[] = []; let down = false;
  await page.route('**/v1/sessions/s1/roster', (r) => r.fulfill({ json: roster() }));
  await page.route('**/v1/sessions/s1/attendance', async (r) => {
    if (down) { await r.abort('internetdisconnected'); return; }
    const body = r.request().postDataJSON() as { entries: { playerId: string; status: string }[] }; puts.push({ key: r.request().headers()['idempotency-key'], body });
    await r.fulfill({ json: roster(Object.fromEntries(body.entries.map((e) => [e.playerId, e.status]))) });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01011990');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await signIn(page, '9000000003');
  await expect(page.getByTestId('dash-greeting')).toHaveText('Ravi');
  await page.goto('/attendance/s1');
  await expect(page.getByTestId('att-counts')).toContainText('Unmarked 2');
  await page.getByRole('button', { name: 'Mark all present' }).click();
  await expect(page.getByTestId('att-counts')).toContainText('P 2');
  await page.getByTestId('att-save').click();
  await expect(page.getByText('Attendance saved')).toBeVisible();
  expect(puts).toHaveLength(1); expect((puts[0] as { key: string }).key).toMatch(/^[0-9a-f-]{36}$/);
  await page.getByRole('radio', { name: 'Meera P Absent' }).click();
  down = true;
  await page.getByTestId('att-save').click();
  await expect(page.getByTestId('att-offline')).toBeVisible();
  down = false;
  await expect(page.getByText(/Synced 1 saved change/)).toBeVisible({ timeout: 30_000 });
  expect(puts).toHaveLength(2);
});
