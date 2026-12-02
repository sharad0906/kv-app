// In-app fixtures for offline UI work (EXPO_PUBLIC_MOCK_FIXTURES=1). Mirrors spec/seed/sports.json + PRD sample data.
import { sportsFixture } from '../mocks/sports';

const json = (body: unknown, status = 200) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const city = { id: '11111111-1111-4111-8111-111111111111', name: 'Kochi', state: 'Kerala', lat: 9.93, lng: 76.26 };
let roles: string[] = ['COACH'];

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
  if (path === '/coach/venues') return json([{ id: 'v1', name: 'Kadavanthra Indoor' }, { id: 'v2', name: 'Marine Drive Sand' }]);
  if (path === '/coach/profile') return json({ id: 'c1', displayName: 'Ravi Kumar', sports: [{ sportCode: 'VOLLEYBALL', status: 'VERIFIED' }], policeVerified: true });
  if (path === '/coach/schedule') return json(scheduleFixture(new URL(req.url).searchParams.get('from') ?? ''));
  if (path === '/me') return json(meBody());
  return json({ type: 'about:blank', title: 'Not mocked', status: 404, code: 'NOT_FOUND' }, 404);
};
/** S09 sample day (screens.html) placed on every day of the requested week */
function scheduleFixture(from: string) {
  const items: unknown[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(`${from}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + i); const day = d.toISOString().slice(0, 10);
    const at = (hhmm: string) => new Date(new Date(`${day}T${hhmm}:00Z`).getTime() - 330 * 60_000).toISOString();
    items.push(
      { type: 'SLOTS_OPEN', startsAt: at('06:00'), title: '1-on-1 slots', subtitle: '6:00 · 6:45 · 7:30 AM · ₹800 each', slotIds: ['a', 'b', 'c'], tone: 'success' },
      { type: 'BLOCKED', startsAt: at('07:00'), title: 'School PT session', subtitle: '7:00–9:00 AM', tone: 'muted' },
      { type: 'BATCH_SESSION', startsAt: at('16:30'), title: 'Girls U-14 Foundation', enrolled: 12, capacity: 16, waitlist: 0, tone: 'primary' },
      { type: 'BATCH_SESSION', startsAt: at('18:00'), title: 'Evening Advanced', enrolled: 18, capacity: 18, waitlist: 5, tone: 'accent' },
      { type: 'ONE_ON_ONE', startsAt: at('20:15'), title: '1-on-1 · Meera P', isTrial: true },
    );
  }
  return items;
}
function meBody() {
  return { id: '22222222-2222-4222-8222-222222222222', name: 'Ananya S', language: 'en', city, roles, lastActiveRole: roles[0], kycStatus: 'NOT_STARTED',
    sportCodes: [], players: [], coachId: null, academyId: null, unreadNotifications: 0, unreadMessages: 0 };
}
