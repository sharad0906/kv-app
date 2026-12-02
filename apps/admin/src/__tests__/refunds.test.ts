import { describe, expect, it } from 'vitest';
import { buildDecision, inr, isOpen } from '../lib/refunds';

const base = { amountRupees: '', note: '', computedPaise: 150000, paymentPaise: 250000 };
describe('refund decision', () => {
  it('approves the computed amount by default', () => { expect(buildDecision({ ...base, approve: true }).body).toEqual({ approve: true, approvedPaise: 150000 }); });
  it('accepts an override within the payment and rejects beyond it', () => {
    expect(buildDecision({ ...base, approve: true, amountRupees: '2000', note: 'goodwill' }).body).toEqual({ approve: true, approvedPaise: 200000, note: 'goodwill' });
    expect(buildDecision({ ...base, approve: true, amountRupees: '2600' }).error).toMatch(/Cannot exceed/);
    expect(buildDecision({ ...base, approve: true, amountRupees: 'abc' }).error).toBe('Enter a valid amount');
  });
  it('requires a note to deny', () => {
    expect(buildDecision({ ...base, approve: false }).error).toBe('A note is required to deny');
    expect(buildDecision({ ...base, approve: false, note: 'Outside policy' }).body).toEqual({ approve: false, note: 'Outside policy' });
  });
  it('formats rupees and open states', () => { expect(inr(250000)).toBe('₹2,500'); expect(isOpen('PENDING_ADMIN')).toBe(true); expect(isOpen('PROCESSED')).toBe(false); });
});
