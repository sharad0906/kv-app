import { createApi } from '@kv/api-client';

const res = (status: number, body?: unknown) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

test('401 triggers one refresh then retries with the new token', async () => {
  let tokens: { accessToken: string; refreshToken: string } | null = { accessToken: 'old', refreshToken: 'r1' };
  const calls: string[] = [];
  const fakeFetch = (async (input: Request | string, init?: RequestInit) => {
    const req = input instanceof Request ? input : new Request(input, init);
    const url = new URL(req.url).pathname; calls.push(`${url}:${req.headers.get('authorization')}`);
    if (url.endsWith('/auth/refresh')) return res(200, { accessToken: 'new', refreshToken: 'r2', expiresIn: 900, isNewUser: false });
    if (req.headers.get('authorization') === 'Bearer old') return res(401, { code: 'UNAUTHORIZED', title: 'x', status: 401, type: 'about:blank' });
    return res(200, { id: 'u1' });
  }) as typeof fetch;
  const api = createApi({ baseUrl: 'http://x/v1', fetch: fakeFetch, tokens: { getAccess: () => tokens?.accessToken ?? null, getRefresh: () => tokens?.refreshToken ?? null, set: (t) => { tokens = t; } } });
  const r = await api.GET('/me');
  expect(r.response.status).toBe(200);
  expect(tokens?.refreshToken).toBe('r2');
  expect(calls.filter((c) => c.includes('/auth/refresh'))).toHaveLength(1);
});

test('failed refresh clears tokens and signs out', async () => {
  let tokens: { accessToken: string; refreshToken: string } | null = { accessToken: 'old', refreshToken: 'r1' };
  const out = jest.fn();
  const fakeFetch = (async (input: Request | string, init?: RequestInit) => {
    const req = input instanceof Request ? input : new Request(input, init);
    return res(401, { code: 'UNAUTHORIZED', title: 'x', status: 401, type: 'about:blank' });
  }) as typeof fetch;
  const api = createApi({ baseUrl: 'http://x/v1', fetch: fakeFetch, tokens: { getAccess: () => tokens?.accessToken ?? null, getRefresh: () => tokens?.refreshToken ?? null, set: (t) => { tokens = t; }, onSignedOut: out } });
  const r = await api.GET('/me');
  expect(r.response.status).toBe(401);
  expect(tokens).toBeNull(); expect(out).toHaveBeenCalled();
});
