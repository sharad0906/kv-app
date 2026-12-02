import { buildSearchQuery, defaultFilters } from '../src/api/discovery';
import { feeLabel, sportQuickFilters } from '../src/features/discover/format';
import { enrolTarget } from '../src/features/discover/coachProfile';
import { bookingBody, calendarUrl, groupByDate, eligibleFor, playerState, sessionChoice, slotChoice } from '../src/features/discover/trial';
import { consentPayload, validateChild } from '../src/features/discover/child';
import { routeForDeepLink } from '../src/lib/deepLink';
import { groupNotifications } from '../src/lib/notifGroup';

const t = (k: string) => ({ 'disc.perMonth': '/mo', 'disc.perSession': '/session', 'disc.perPackage': '/package' } as Record<string, string>)[k] ?? k;

describe('discover query', () => {
  it('sets only filled params and converts rupees to paise', () => {
    const q = buildSearchQuery({ ...defaultFilters(), sportCode: 'VOLLEYBALL', feeMaxRupees: 3000, minRating4: true, level: 'BEGINNER' }, 9.9, 76.2) as Record<string, unknown>;
    expect(q).toMatchObject({ sportCode: 'VOLLEYBALL', lat: 9.9, lng: 76.2, feeMaxPaise: 300000, minRating: 4, level: 'BEGINNER' });
    expect(q.gender).toBeUndefined(); expect(q.q).toBeUndefined();
  });
  it('formats fees and orders the user sports first', () => {
    expect(feeLabel({ fromFeePaise: 250000, feeUnit: 'MONTH' }, t)).toBe('₹2,500/mo');
    expect(feeLabel({}, t)).toBeUndefined();
    expect(sportQuickFilters([{ code: 'A' }, { code: 'B' }, { code: 'C', enabled: false }] as never, ['B']).map((s) => s.code)).toEqual(['B', 'A']);
  });
});
describe('coach profile', () => {
  it('enrols into the first batch with seats, else the first', () => {
    expect(enrolTarget([{ id: 'a', seatsLeft: 0 }, { id: 'b', seatsLeft: 3 }] as never)?.id).toBe('b');
    expect(enrolTarget([{ id: 'a', seatsLeft: 0 }] as never)?.id).toBe('a');
    expect(enrolTarget([])).toBeUndefined();
  });
});
describe('trial booking', () => {
  const sess = sessionChoice({ id: 's1', startsAt: '2026-12-07T12:30:00Z', endsAt: '2026-12-07T14:30:00Z' } as never, { title: 'Evening', trialFeePaise: 0 } as never);
  const slot = slotChoice({ id: 'l1', startsAt: '2026-12-07T04:00:00Z', durationMin: 60, pricePaise: 80000 } as never, '1-on-1');
  it('groups by IST date, chronologically', () => {
    const g = groupByDate([sess, slot, { ...slot, key: 'x', startsAt: '2026-12-08T04:00:00Z' }]);
    expect(g.map((d) => d.date)).toEqual(['2026-12-07', '2026-12-08']); expect(g[0].items[0].id).toBe('l1');
  });
  it('maps choices to booking bodies', () => {
    expect(bookingBody('p', sess)).toEqual({ type: 'TRIAL', playerId: 'p', sessionId: 's1' });
    expect(bookingBody('p', slot)).toEqual({ type: 'ONE_ON_ONE', playerId: 'p', slotId: 'l1' });
  });
  it('flags used trials and missing consent', () => {
    expect(playerState({ id: 'p', isMinor: true, consentsComplete: false } as never)).toBe('consent');
    expect(playerState({ id: 'p' } as never, ['p'])).toBe('used'); expect(playerState({ id: 'q' } as never, ['p'])).toBe('ok');
  });
  it('filters sessions by player age and gender', () => {
    expect(eligibleFor({ age: 36, gender: 'FEMALE' }, { minAge: 8, maxAge: 16, gender: 'OPEN' })).toBe(false);
    expect(eligibleFor({ age: 12, gender: 'MALE' }, { minAge: 8, maxAge: 16, gender: 'GIRLS' })).toBe(false);
    expect(eligibleFor({ age: 12, gender: 'FEMALE' }, { minAge: 8, maxAge: 16, gender: 'GIRLS' })).toBe(true);
    expect(eligibleFor({ age: 3 }, undefined)).toBe(true);
  });
  it('builds a calendar link', () => { expect(calendarUrl('Trial', '2026-12-07T12:30:00Z', '2026-12-07T14:30:00Z')).toContain('dates=20261207T123000Z%2F20261207T143000Z'); });
});
describe('add child', () => {
  const ok = { first: 'Arjun', last: 'Nair', dob: '14/03/2014', gender: 'MALE' as const, sports: ['VOLLEYBALL'] };
  it('validates and builds the body', () => { expect(validateChild(ok, new Date('2026-12-02')).body).toMatchObject({ firstName: 'Arjun', dob: '2014-03-14', sports: [{ sportCode: 'VOLLEYBALL' }] }); });
  it('rejects adults, bad dates and empty sports', () => {
    expect(validateChild({ ...ok, dob: '14/03/2000' }, new Date('2026-12-02')).errors.dob).toBe('tooOld');
    expect(validateChild({ ...ok, dob: '31/02/2014' }).errors.dob).toBe('invalid');
    expect(validateChild({ ...ok, sports: [], gender: undefined }).errors).toMatchObject({ sports: 'required', gender: 'required' });
  });
  it('always grants data processing', () => { expect(consentPayload(false, false)[0]).toEqual({ type: 'DATA_PROCESSING', granted: true }); });
});
describe('deep links + inbox', () => {
  it('routes known links and rejects unknown ones', () => {
    expect(routeForDeepLink('khelveer://coaches/abc-1')).toBe('/coaches/abc-1');
    expect(routeForDeepLink('khelveer://coaches/abc-1/trial')).toBe('/coaches/abc-1/trial');
    expect(routeForDeepLink('khelveer://sessions/123')).toBe('/sessions');
    expect(routeForDeepLink('https://evil.example')).toBeNull(); expect(routeForDeepLink('khelveer://nope/1')).toBeNull(); expect(routeForDeepLink(null)).toBeNull();
  });
  it('groups Today / Earlier', () => {
    const g = groupNotifications([{ id: '1', createdAt: '2026-12-02T05:00:00Z' }, { id: '2', createdAt: '2026-11-30T05:00:00Z' }] as never, '2026-12-02');
    expect(g.map((x) => [x.key, x.items.length])).toEqual([['today', 1], ['earlier', 1]]);
  });
});
import { maskDob } from '../src/lib/age';
it('masks DOB input', () => { expect(maskDob('14032014')).toBe('14/03/2014'); expect(maskDob('1403')).toBe('14/03'); expect(maskDob('14/03/20149999')).toBe('14/03/2014'); });
