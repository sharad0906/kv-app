// Auth -> S01 role -> S02 sports against the real API. Run: KV_E2E_API=http://localhost:3200/v1 npm test -w @kv/admin
import { describe, expect, test } from 'vitest';
import { createApi, unwrap } from '@kv/api-client';

const base = process.env.KV_E2E_API;
const d = base ? describe : describe.skip;
d('real API: auth -> role -> sports', () => {
  test('new student onboarding', async () => {
    let tk: { accessToken: string; refreshToken: string } | null = null;
    const api = createApi({ baseUrl: base!, tokens: { getAccess: () => tk?.accessToken ?? null, getRefresh: () => tk?.refreshToken ?? null, set: (t) => { tk = t; } } });
    const phone = `9${String(Date.now()).slice(-9)}`;
    await unwrap(await api.POST('/auth/otp', { body: { phone } }));
    const bad = await api.POST('/auth/verify', { body: { phone, otp: '000000' } });
    expect(bad.response.ok).toBe(false);
    const v = unwrap(await api.POST('/auth/verify', { body: { phone, otp: '123456' } }));
    expect(v.isNewUser).toBe(true); tk = v;
    const cities = unwrap(await api.GET('/cities')); const kochi = cities.find((c) => c.name === 'Kochi')!;
    const sports = unwrap(await api.GET('/sports', { params: { query: { cityId: kochi.id } } }));
    expect(sports.length).toBeGreaterThanOrEqual(10);
    expect(sports[0]).toHaveProperty('cityCoachCount');
    const young = await api.POST('/me/roles', { body: { role: 'STUDENT', selfPlayer: { firstName: 'A', lastName: 'B', dob: '2018-01-01', gender: 'MALE' } } });
    expect(young.response.status).toBe(422); expect((young.error as { code: string }).code).toBe('AGE_UNDER_18');
    const me = unwrap(await api.POST('/me/roles', { body: { role: 'STUDENT', selfPlayer: { firstName: 'Ananya', lastName: 'S', dob: '1999-05-01', gender: 'FEMALE' } } }));
    expect(me.roles).toContain('STUDENT');
    await api.PATCH('/me', { body: { cityId: kochi.id } });
    unwrap(await api.PUT('/me/sports', { body: { sportCodes: [sports[0].code, sports[1].code] } }));
    const after = unwrap(await api.GET('/me'));
    expect(after.sportCodes).toHaveLength(2);
    expect(after.city?.name).toBe('Kochi');
  });
});
