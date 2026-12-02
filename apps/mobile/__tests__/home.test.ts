import { countdown, countdownKey } from '../src/features/home/countdown';

describe('countdown', () => {
  const now = Date.parse('2026-12-02T10:00:00Z');
  it('rounds up to minutes under an hour', () => { expect(countdown('2026-12-02T10:20:30Z', now)).toEqual({ kind: 'min', m: 21 }); });
  it('shows hours and minutes within a day', () => { expect(countdown('2026-12-02T12:15:00Z', now)).toEqual({ kind: 'hm', h: 2, m: 15 }); });
  it('shows days beyond 24h', () => { expect(countdown('2026-12-05T10:00:00Z', now)).toEqual({ kind: 'days', d: 3 }); });
  it('is "now" once started and null for bad input', () => { expect(countdown('2026-12-02T09:00:00Z', now)).toEqual({ kind: 'now' }); expect(countdown(undefined, now)).toBeNull(); expect(countdownKey({ kind: 'now' })).toBe('home.cdNow'); });
});
