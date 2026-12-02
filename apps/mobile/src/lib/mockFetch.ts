// In-app fixtures for offline UI work (EXPO_PUBLIC_MOCK_FIXTURES=1). Mirrors spec/seed/sports.json + PRD sample data.
import { sportsFixture } from '../mocks/sports';

const json = (body: unknown, status = 200) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const city = { id: '11111111-1111-4111-8111-111111111111', name: 'Kochi', state: 'Kerala', lat: 9.93, lng: 76.26 };
let roles: string[] = [];

export const mockFetch: typeof fetch = async (input, init) => {
  const req = input instanceof Request ? input : new Request(input as string, init);
  const path = new URL(req.url).pathname.replace(/^\/v1/, '');
  const m = req.method;
  if (path === '/auth/otp') return json({ resendAfterSeconds: 30 }, 202);
  if (path === '/auth/verify') {
    const b = (await req.json()) as { otp: string };
    if (b.otp !== '123456') return json({ type: 'about:blank', title: 'Invalid OTP', status: 400, code: 'OTP_INVALID' }, 400);
    return json({ accessToken: 'mock-access', refreshToken: 'mock-refresh', expiresIn: 900, isNewUser: roles.length === 0 });
  }
  if (path === '/auth/refresh') return json({ accessToken: 'mock-access', refreshToken: 'mock-refresh', expiresIn: 900, isNewUser: false });
  if (path === '/auth/logout') return json(null, 204);
  if (path === '/cities') return json([city]);
  if (path === '/sports') return json(sportsFixture);
  if (path === '/me/roles' && m === 'POST') { const b = (await req.json()) as { role: string }; roles.push(b.role); return json(meBody(), 201); }
  if (path === '/me/sports') return json(null, 204);
  if (path === '/sport-requests') return json({}, 201);
  if (path === '/me') return json(meBody());
  return json({ type: 'about:blank', title: 'Not mocked', status: 404, code: 'NOT_FOUND' }, 404);
};
function meBody() {
  return { id: '22222222-2222-4222-8222-222222222222', name: 'Ananya S', language: 'en', city, roles, lastActiveRole: roles[0], kycStatus: 'NOT_STARTED',
    sportCodes: [], players: [], coachId: null, academyId: null, unreadNotifications: 0, unreadMessages: 0 };
}
