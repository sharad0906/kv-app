import { isCancelled, mapsUrl, refundOutcome, whenLabel } from '../src/features/sessions/util';

describe('sessions util', () => {
  const now = new Date('2026-12-02T05:00:00Z');
  it('labels today / tomorrow / dated in IST', () => {
    expect(whenLabel('2026-12-02T12:30:00Z', now)).toBe('Today · 6:00 PM');
    expect(whenLabel('2026-12-03T01:00:00Z', now)).toBe('Tomorrow · 6:30 AM');
    expect(whenLabel('2026-12-07T12:30:00Z', now)).toMatch(/^Mon, 7 Dec · 6:00 PM$/);
  });
  it('builds a directions link only with coordinates', () => {
    expect(mapsUrl(9.9, 76.2)).toBe('https://www.google.com/maps/dir/?api=1&destination=9.9,76.2'); expect(mapsUrl()).toBeNull();
  });
  it('flags cancelled sessions and refund outcomes', () => {
    expect(isCancelled({ session: { status: 'CANCELLED' } })).toBe(true); expect(isCancelled({ session: { status: 'SCHEDULED' } })).toBe(false);
    expect(refundOutcome({ status: 'PROCESSED' })).toBe('processed'); expect(refundOutcome({ status: 'PENDING_COACH' })).toBe('pending');
  });
});
