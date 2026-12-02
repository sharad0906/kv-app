import type { Schemas } from '@kv/api-client';
import { inr } from './refunds';

export type Payout = Schemas['Payout'];
export const PAYOUT_TABS: { key: string; label: string; status: Schemas['PayoutStatus'] }[] = [
  { key: 'pending', label: 'Pending approval', status: 'PENDING' }, { key: 'processing', label: 'Processing', status: 'PROCESSING' },
  { key: 'paid', label: 'Paid', status: 'PAID' }, { key: 'failed', label: 'Failed', status: 'FAILED' },
];
/** Only PENDING (approve) and FAILED (retry) payouts can be (re)approved. */
export const canApprove = (p: Payout) => p.status === 'PENDING' || p.status === 'FAILED';
export const totals = (ps: Payout[]) => ps.reduce((a, p) => ({ gross: a.gross + (p.grossPaise ?? 0), commission: a.commission + (p.commissionPaise ?? 0), gst: a.gst + (p.gstOnCommissionPaise ?? 0), refunds: a.refunds + (p.refundsPaise ?? 0), net: a.net + (p.netPaise ?? 0) }), { gross: 0, commission: 0, gst: 0, refunds: 0, net: 0 });
const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
export function toCsv(ps: Payout[]): string {
  const head = ['Payee', 'Period start', 'Period end', 'Gross (INR)', 'Commission (INR)', 'GST on commission (INR)', 'Refunds (INR)', 'Net (INR)', 'Status', 'Scheduled for'];
  const r = (n?: number) => ((n ?? 0) / 100).toFixed(2);
  return [head.map(q).join(','), ...ps.map((p) => [p.payeeName, p.periodStart, p.periodEnd, r(p.grossPaise), r(p.commissionPaise), r(p.gstOnCommissionPaise), r(p.refundsPaise), r(p.netPaise), p.status, p.scheduledFor].map(q).join(','))].join('\n');
}
export { inr };
