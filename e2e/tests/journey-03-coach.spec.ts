import { expect, test } from '@playwright/test';
import { ADMIN, MOBILE, attach, loginAdminVia, pdf, png, signIn, uniquePhone, chooseCityIfAsked } from './helpers';

// AGENTS-FE flow 3: new coach OTP -> 5-step onboarding -> submit -> admin approves in web -> create batch -> schedule
test('new coach: onboarding, admin approval, batch creation', async ({ browser, request }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const coach = await ctx.newPage();
  const name = `E2E Coach ${Date.now()}`;
  await coach.goto(MOBILE);
  await coach.getByRole('button', { name: /^Coach\./ }).click();
  await coach.getByRole('button', { name: 'Continue with mobile number' }).click();
  await signIn(coach, uniquePhone('8'));
  await chooseCityIfAsked(coach);

  // step 1
  await expect(coach.getByText('Step 1 of 5')).toBeVisible();
  await attach(coach, 'Add a photo', png);
  await coach.getByLabel('Display name').fill(name);
  await coach.getByLabel('Bio (min 80 characters)').fill('Ten years coaching school and club volleyball with a focus on fundamentals, serve receive and match tactics.');
  await coach.getByRole('button', { name: 'English' }).click();
  await coach.getByRole('button', { name: 'Next' }).click();
  // step 2
  await expect(coach.getByText('Step 2 of 5')).toBeVisible();
  await coach.getByRole('checkbox', { name: 'Volleyball' }).click();
  await coach.getByLabel('Years coaching').fill('5');
  await coach.getByRole('button', { name: 'State' }).click();
  await coach.getByLabel('Min age').fill('8');
  await coach.getByLabel('Max age').fill('18');
  await coach.getByRole('button', { name: 'Next' }).click();
  // step 3 + S14 venue
  await expect(coach.getByText('Step 3 of 5')).toBeVisible();
  await coach.getByRole('button', { name: 'Add a venue' }).click();
  await coach.getByLabel('Venue name').fill('Kadavanthra Indoor');
  await coach.getByLabel('Address').fill('Kadavanthra, Kochi');
  await coach.getByRole('button', { name: 'Volleyball' }).click();
  await coach.getByRole('button', { name: 'Save venue' }).click();
  await expect(coach.getByText('Kadavanthra Indoor')).toBeVisible();
  await coach.getByRole('button', { name: 'Next' }).click();
  // step 4
  await expect(coach.getByText('Step 4 of 5')).toBeVisible();
  await attach(coach, 'Choose file', pdf);
  await coach.getByRole('button', { name: 'Add credential' }).click();
  await expect(coach.getByText(/NIS/).first()).toBeVisible();
  await coach.getByRole('button', { name: 'Next' }).click();
  // step 5
  await expect(coach.getByText('Step 5 of 5')).toBeVisible();
  await coach.getByRole('button', { name: 'Start KYC' }).click();
  await coach.getByRole('button', { name: 'Simulate KYC pass (dev)' }).click();
  await expect(coach.getByText('Verified').first()).toBeVisible();
  await coach.getByLabel('UPI ID').fill('coach@okhdfc');
  await coach.getByRole('button', { name: 'Verify & save' }).click();
  await expect(coach.getByText(/Account /)).toBeVisible();
  await coach.getByRole('button', { name: 'Submit for verification' }).click();
  await expect(coach.getByText('In review')).toBeVisible();

  // admin approves (A01)
  const admin = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  await loginAdminVia(admin);
  await admin.goto(`${ADMIN}/verification`);
  await expect(admin.getByRole('heading', { name: /Verification queue/ })).toBeVisible();
  // the queue is oldest-first and paginated; leftovers from earlier runs can push this coach past page 1
  await admin.waitForTimeout(2000);
  for (let i = 0; i < 10 && !(await admin.getByRole('button', { name: name }).count()) && (await admin.getByRole('button', { name: 'Load more' }).count()); i++) { await admin.getByRole('button', { name: 'Load more' }).click(); await admin.waitForTimeout(1000); }
  await admin.getByRole('button', { name: name }).click();
  await expect(admin.getByRole('tab', { name: 'NIS' })).toBeVisible();
  await admin.getByLabel('Police verification confirmed (allows coaching minors)').check();
  await admin.getByRole('button', { name: 'Approve' }).click();
  await expect(admin.getByRole('button', { name: name })).toHaveCount(0);

  // coach sees VERIFIED, creates a batch
  await coach.reload();
  await expect(coach.getByText('Verified')).toBeVisible();
  await coach.goto(`${MOBILE}/batches/new`);
  const today = new Date(Date.now() + 330 * 60_000);
  const dmy = `${String(today.getUTCDate()).padStart(2, '0')}/${String(today.getUTCMonth() + 1).padStart(2, '0')}/${today.getUTCFullYear()}`;
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][today.getUTCDay()];
  await coach.getByLabel('Batch title (max 40)').fill('E2E Evening');
  await coach.getByLabel('Min age').fill('14');
  await coach.getByLabel('Max age').fill('18');
  await coach.getByRole('button', { name: wd, exact: true }).first().click();
  await coach.getByLabel('Capacity (1-60)').fill('18');
  await coach.getByLabel('Fee (₹)').fill('1500');
  await coach.getByLabel('Start date (DD/MM/YYYY)').fill(dmy);
  await expect(coach.getByText('₹1,500/month')).toBeVisible();
  await coach.getByRole('button', { name: 'Publish' }).click();
  await expect(coach.getByText('E2E Evening').first()).toBeVisible();
  void request;
});
