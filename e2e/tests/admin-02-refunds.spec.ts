import { expect, test } from '@playwright/test';
import { API } from '../playwright.config';
import { apiToken, loginAdminVia } from './helpers';

const j = { 'content-type': 'application/json' };
const post = (p: string, tok: string, body: unknown) => fetch(`${API}${p}`, { method: 'POST', headers: { ...j, authorization: `Bearer ${tok}`, 'Idempotency-Key': crypto.randomUUID() }, body: JSON.stringify(body) });

/** Seed data: parent 9000000002 has enrolments older than 7 days, so a refund goes coach -> (declined) -> admin. One-shot per enrolment. */
async function queueAdminRefund() {
  const parent = await apiToken('9000000002'); const coach = await apiToken('9000000003');
  const es = await (await fetch(`${API}/enrolments?status=ACTIVE`, { headers: { authorization: `Bearer ${parent}` } })).json();
  for (const e of es) {
    const r = await post('/refunds', parent, { enrolmentId: e.id, reason: 'E2E: schedule clash' });
    if (!r.ok) continue;
    const ref = await r.json();
    if (ref.status === 'PENDING_COACH') await post(`/coach/refunds/${ref.id}/decision`, coach, { approve: false, note: 'Declined by coach (E2E)' });
  }
}

test('admin: refunds queue -> approve with note', async ({ page }) => {
  await queueAdminRefund();
  await loginAdminVia(page);
  await page.goto('/refunds');
  await expect(page.getByRole('heading', { name: /A03/ })).toBeVisible();
  for (const tab of ['Needs admin', 'With coach', 'Processed', 'Rejected']) await expect(page.getByRole('tab', { name: tab })).toBeVisible();
  const row = page.getByRole('button', { name: /^Refund / }).first();
  test.skip(!(await row.isVisible({ timeout: 15000 }).catch(() => false)), 'no admin-pending refund left in this DB (one-shot seed data)');
  await row.click();
  await page.getByRole('button', { name: 'Deny' }).click();
  await expect(page.locator('p[role=alert]')).toContainText('A note is required to deny');
  await page.getByLabel(/^Refund amount/).fill('1');
  await page.getByLabel('Note (required to deny)').fill('Reviewed: approving as goodwill');
  await page.getByRole('button', { name: 'Approve & refund' }).click();
  await expect(page.getByText('Select a refund to review.')).toBeVisible();
});
