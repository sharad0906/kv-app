import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { API } from '../playwright.config';
import { MOBILE, apiToken, signIn, chooseCityIfAsked } from './helpers';

const BACKEND = join(__dirname, '..', '..', '..', 'backend');
/** SMS is stubbed: read the parent's invite token straight from the dev DB (pg from backend/node_modules). */
function inviteToken(phone10: string, kind = 'TEEN_SIGNUP'): string {
  const url = /^DATABASE_URL=(.*)$/m.exec(readFileSync(join(BACKEND, '.env'), 'utf8'))![1].replace(/^"|"$/g, '');
  const code = `const {Client}=require('pg');(async()=>{const c=new Client({connectionString:process.argv[1]});await c.connect();const r=await c.query("select token from parent_link_invites where phone=$1 and kind=$2 and status='PENDING' order by created_at desc limit 1",['+91'+process.argv[2],process.argv[3]]);console.log(r.rows[0].token);await c.end()})()`;
  return execFileSync('node', ['-e', code, url, phone10, kind], { cwd: BACKEND }).toString().trim();
}
const dob15 = () => { const d = new Date(); return `${String(d.getUTCDate()).padStart(2, '0')}${String(d.getUTCMonth() + 1).padStart(2, '0')}${d.getUTCFullYear() - 15}`; };

// UJ2: teen 15 -> OTP -> No -> 13+ -> teen form -> parent approves (KYC) -> teen active; under 13 stops
test('UJ2 teen onboarding with parent approval', async ({ browser }) => {
  const n = String(Date.now()).slice(-8); const teenPhone = `97${n}`; const parentPhone = `97${String(Number(n) + 1).padStart(8, '0')}`;
  const teen = await (await browser.newContext({ baseURL: MOBILE, viewport: { width: 390, height: 844 } })).newPage();
  await teen.goto('/');
  await teen.getByRole('button', { name: 'Continue with mobile number' }).click();
  await signIn(teen, teenPhone);
  await teen.getByRole('button', { name: 'No', exact: true }).click();
  await teen.getByRole('button', { name: 'Yes', exact: true }).click();
  await teen.getByLabel('First name').fill('Tara'); await teen.getByLabel('Last name').fill('Teen');
  await teen.getByLabel('Date of birth (DD/MM/YYYY)').fill(dob15());
  await teen.getByLabel("Parent's mobile number").fill(parentPhone);
  await teen.getByRole('button', { name: 'Ask parent to approve' }).click();
  await expect(teen.getByTestId('teen-waiting')).toBeVisible();

  const token = inviteToken(parentPhone);
  const parent = await (await browser.newContext({ baseURL: MOBILE, viewport: { width: 390, height: 844 } })).newPage();
  await parent.goto(`/parent/approve/${token}`);
  await parent.getByRole('button', { name: 'Log in to continue' }).click();
  await signIn(parent, parentPhone);
  await parent.getByRole('button', { name: 'Verify with KYC' }).click();
  await parent.getByRole('button', { name: /dev/i }).first().click();
  await parent.getByRole('checkbox', { name: /parent or legal guardian/ }).click();
  await parent.getByRole('button', { name: 'Approve and activate' }).click();
  await expect(parent.getByTestId('teen-approved')).toBeVisible();

  await chooseCityIfAsked(teen);
  await expect(teen.getByText('What do you play?')).toBeVisible({ timeout: 30_000 });
});

test('UJ2 under 13 stops', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await signIn(page, `97${String(Date.now()).slice(-8)}`);
  await page.getByRole('button', { name: 'No', exact: true }).click();
  await page.getByRole('button', { name: 'No', exact: true }).click();
  await expect(page.getByTestId('under13')).toBeVisible();
});

// U-FE-04: parent gives a managed 14-year-old their own login; the teen claims it from the SMS link
test('UJ2 give own login: parent gives, teen claims', async ({ browser }) => {
  const n = String(Date.now()).slice(-8); const parentPhone = `97${n}`; const teenPhone = `97${String(Number(n) + 7).padStart(8, '0')}`;
  const tok = await apiToken(parentPhone); const H = { authorization: `Bearer ${tok}`, 'content-type': 'application/json' };
  const post = async (path: string, body?: unknown) => { const r = await fetch(`${API}${path}`, { method: 'POST', headers: H, body: body ? JSON.stringify(body) : undefined }); expect(r.ok, `${path} ${r.status}`).toBe(true); return r.json(); };
  await post('/me/roles', { role: 'PARENT' });
  const k = await post('/me/kyc'); await fetch(`${API}/_dev/kyc/${String(k.redirectUrl).split('/').pop()}/pass`, { method: 'POST' });
  const y = new Date().getUTCFullYear() - 14; const sports = await (await fetch(`${API}/sports`)).json();
  const child = await post('/players', { firstName: 'Kiran', lastName: 'Kid', dob: `${y}-01-15`, gender: 'MALE', sports: [{ sportCode: sports[0].code }] });
  await post(`/players/${child.id}/consents`, { textVersion: '2026-12-01', consents: [{ type: 'DATA_PROCESSING', granted: true }, { type: 'LEADERBOARD_PUBLIC', granted: false }, { type: 'MEDIA_PUBLIC', granted: false }] });
  await post(`/players/${child.id}/give-login`, { phone: teenPhone });
  const claimToken = inviteToken(teenPhone, 'GIVE_LOGIN');
  const teen = await (await browser.newContext({ baseURL: MOBILE, viewport: { width: 390, height: 844 } })).newPage();
  await teen.goto(`/teen/claim/${claimToken}`);
  await teen.getByRole('button', { name: 'Log in to continue' }).click();
  await signIn(teen, teenPhone);
  await teen.getByRole('button', { name: 'Take over my profile' }).click();
  await expect(teen.getByTestId('claim-done')).toBeVisible();
});
