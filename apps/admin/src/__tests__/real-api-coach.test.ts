// S12/S14 flow against the real API. Run: KV_E2E_API=http://localhost:3200/v1 npm test -w @kv/admin
import { describe, expect, test } from 'vitest';
import { createApi, unwrap } from '@kv/api-client';

const base = process.env.KV_E2E_API;
(base ? describe : describe.skip)('real API: coach onboarding', () => {
  test('profile -> sport -> venue -> credential -> payout -> kyc -> submit', async () => {
    let tk: { accessToken: string; refreshToken: string } | null = null;
    const api = createApi({ baseUrl: base!, tokens: { getAccess: () => tk?.accessToken ?? null, getRefresh: () => tk?.refreshToken ?? null, set: (t) => { tk = t; } } });
    const phone = `8${String(Date.now()).slice(-9)}`;
    unwrap(await api.POST('/auth/otp', { body: { phone } }));
    tk = unwrap(await api.POST('/auth/verify', { body: { phone, otp: '123456' } }));
    const none = await api.GET('/coach/profile');
    expect([404, 403, 200]).toContain(none.response.status);
    const av = unwrap(await api.POST('/uploads', { body: { purpose: 'AVATAR', contentType: 'image/jpeg', sizeBytes: 1000 } }));
    unwrap(await api.POST('/coach/profile', { body: { displayName: 'Test Coach', bio: 'x'.repeat(90), languages: ['English'], photoKey: av.key! } }));
    unwrap(await api.PUT('/coach/sports/{sportCode}', { params: { path: { sportCode: 'VOLLEYBALL' } }, body: { yearsCoaching: 5, playingLevel: 'STATE', specialisations: ['Serve'], minAge: 8, maxAge: 18 } }));
    const early = await api.POST('/coach/sports/{sportCode}/submit', { params: { path: { sportCode: 'VOLLEYBALL' } } });
    expect(early.response.status).toBe(422);
    expect((early.error as { errors?: { field?: string }[] }).errors?.map((e) => e.field)).toEqual(expect.arrayContaining(['KYC']));
    const kochi = unwrap(await api.GET('/cities')).find((c) => c.name === 'Kochi')!;
    const sports = unwrap(await api.GET('/sports'));
    const vt = sports.find((s) => s.code === 'VOLLEYBALL')!.venueTypes![0].code!;
    const venue = unwrap(await api.POST('/venues', { body: { name: 'Court 1', address: 'MG Road', cityId: kochi.id!, lat: 9.93, lng: 76.26, sports: [{ sportCode: 'VOLLEYBALL', venueType: vt }] } }));
    expect(unwrap(await api.GET('/coach/venues')).map((v) => v.id)).toContain(venue.id);
    const up = unwrap(await api.POST('/uploads', { body: { purpose: 'CREDENTIAL', contentType: 'application/pdf', sizeBytes: 1000 } }));
    unwrap(await api.POST('/coach/credentials', { body: { sportCode: 'VOLLEYBALL', type: 'NIS', fileKey: up.key!, issuer: 'NIS', year: 2020 } }));
    unwrap(await api.PUT('/coach/payout-account', { body: { method: 'UPI', upiId: 'coach@okhdfc' } }));
    const k = unwrap(await api.POST('/me/kyc'));
    const ref = k.redirectUrl!.split('/').pop()!;
    await fetch(`${base}/_dev/kyc/${ref}/pass`, { method: 'POST' });
    const me = unwrap(await api.GET('/coach/profile'));
    expect(me.kycStatus).toBe('PASSED');
    const done = await api.POST('/coach/sports/{sportCode}/submit', { params: { path: { sportCode: 'VOLLEYBALL' } } });
    if (done.response.status !== 200) console.log('submit', JSON.stringify(done.error));
    expect(done.response.status).toBe(200);
    expect(unwrap(await api.GET('/coach/profile')).sports![0].status).toBe('SUBMITTED');
  });
});
