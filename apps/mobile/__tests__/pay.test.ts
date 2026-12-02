import { autopayMax, enrolBlock, holdLeft, payPhase, planOptions, planPrice } from '../src/features/pay/pricing';

describe('pricing', () => {
  it('offers plans from the fee type', () => {
    expect(planOptions({ feeType: 'MONTHLY', quarterlyEnabled: true })).toEqual(['MONTHLY', 'QUARTERLY']);
    expect(planOptions({ feeType: 'MONTHLY' })).toEqual(['MONTHLY']);
    expect(planOptions({ feeType: 'PACKAGE' })).toEqual(['PACKAGE']);
    expect(planOptions({ feeType: 'PER_SESSION' })).toEqual(['PER_SESSION']);
  });
  it('prices quarterly with the discount, preferring the server price', () => {
    expect(planPrice({ feePaise: 250000, quarterlyDiscountPct: 10 }, 'QUARTERLY')).toBe(675000);
    expect(planPrice({ feePaise: 250000, quarterlyPricePaise: 680000 }, 'QUARTERLY')).toBe(680000);
    expect(planPrice({ feePaise: 250000 }, 'MONTHLY')).toBe(250000);
  });
  it('autopay max is fee x 1.2', () => { expect(autopayMax(250000)).toBe(300000); });
  it('explains why a player is blocked', () => {
    const b = { minAge: 8, maxAge: 16, gender: 'GIRLS' as const };
    expect(enrolBlock({ age: 12, gender: 'FEMALE', isMinor: true, consentsComplete: false }, b)).toBe('consent');
    expect(enrolBlock({ age: 30, gender: 'FEMALE' }, b)).toBe('age');
    expect(enrolBlock({ age: 12, gender: 'MALE' }, b)).toBe('gender');
    expect(enrolBlock({ age: 12, gender: 'FEMALE' }, b)).toBeNull();
  });
});
describe('payment polling', () => {
  it('maps status and elapsed time to a phase', () => {
    expect(payPhase('CAPTURED', 0)).toBe('success'); expect(payPhase('FAILED', 0)).toBe('failed');
    expect(payPhase('CREATED', 10_000)).toBe('waiting'); expect(payPhase('AUTHORIZED', 60_000)).toBe('processing');
  });
  it('counts the hold down', () => {
    const now = Date.parse('2026-12-02T10:00:00Z');
    expect(holdLeft('2026-12-02T10:09:30Z', now)).toEqual({ expired: false, mm: '9:30' });
    expect(holdLeft('2026-12-02T09:59:00Z', now)?.expired).toBe(true); expect(holdLeft(null)).toBeNull();
  });
});
