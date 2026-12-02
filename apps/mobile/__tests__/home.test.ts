import { countdown, countdownKey } from '../src/features/home/countdown';

describe('countdown', () => {
  const now = Date.parse('2026-12-02T10:00:00Z');
  it('rounds up to minutes under an hour', () => { expect(countdown('2026-12-02T10:20:30Z', now)).toEqual({ kind: 'min', m: 21 }); });
  it('shows hours and minutes within a day', () => { expect(countdown('2026-12-02T12:15:00Z', now)).toEqual({ kind: 'hm', h: 2, m: 15 }); });
  it('shows days beyond 24h', () => { expect(countdown('2026-12-05T10:00:00Z', now)).toEqual({ kind: 'days', d: 3 }); });
  it('is "now" once started and null for bad input', () => { expect(countdown('2026-12-02T09:00:00Z', now)).toEqual({ kind: 'now' }); expect(countdown(undefined, now)).toBeNull(); expect(countdownKey({ kind: 'now' })).toBe('home.cdNow'); });
});

import { startState } from '../src/features/home/startState';
describe('coach start state', () => {
  it('draft coach with nothing set up', () => { expect(startState({ completenessPct: 20, sports: [] } as never, 0, 0)).toMatchObject({ stage: 0, pct: 0 }); });
  it('submitted then verified then live', () => {
    const mk = (status: string) => ({ completenessPct: 100, sports: [{ status }] }) as never;
    expect(startState(mk('SUBMITTED'), 1, 0).stage).toBe(1);
    expect(startState(mk('VERIFIED'), 1, 0).stage).toBe(2);
    expect(startState(mk('VERIFIED'), 1, 2)).toMatchObject({ stage: 3, pct: 100 });
  });
});

it('uses a singular key for one day', () => { expect(countdownKey({ kind: 'days', d: 1 })).toBe('home.cdDay'); expect(countdownKey({ kind: 'days', d: 3 })).toBe('home.cdDays'); });
