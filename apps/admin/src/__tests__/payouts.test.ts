import { describe, expect, it } from 'vitest';
import { canApprove, toCsv, totals } from '@/lib/payouts';

const p = [{ id: '1', payeeName: 'Ravi, "K"', status: 'PENDING', grossPaise: 100000, commissionPaise: 15000, gstOnCommissionPaise: 2700, refundsPaise: 0, netPaise: 82300 }, { id: '2', status: 'PAID', netPaise: 500 }] as never[];
describe('payouts', () => {
  it('only pending/failed are approvable', () => { expect(canApprove(p[0])).toBe(true); expect(canApprove(p[1])).toBe(false); });
  it('totals sum paise', () => { expect(totals(p)).toMatchObject({ gross: 100000, net: 82800 }); });
  it('csv escapes quotes and converts to rupees', () => { const c = toCsv(p); expect(c).toContain('"Ravi, ""K"""'); expect(c).toContain('"823.00"'); });
});
