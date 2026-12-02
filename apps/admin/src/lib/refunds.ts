import type { Schemas } from '@kv/api-client';

export const inr = (paise = 0) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export const REFUND_TABS: { key: string; label: string; status: Schemas['RefundStatus'] }[] = [
  { key: 'admin', label: 'Needs admin', status: 'PENDING_ADMIN' }, { key: 'coach', label: 'With coach', status: 'PENDING_COACH' },
  { key: 'processed', label: 'Processed', status: 'PROCESSED' }, { key: 'rejected', label: 'Rejected', status: 'REJECTED' },
];
export type DecisionInput = { approve: boolean; amountRupees: string; note: string; computedPaise: number; paymentPaise: number };
/** Approve: amount in (0, payment]; defaults to the computed refund. Deny: a note is mandatory (audit). */
export function buildDecision(i: DecisionInput): { body?: { approve: boolean; approvedPaise?: number; note?: string }; error?: string } {
  const note = i.note.trim();
  if (!i.approve) return note ? { body: { approve: false, note } } : { error: 'A note is required to deny' };
  const raw = i.amountRupees.trim();
  const paise = raw === '' ? i.computedPaise : Math.round(Number(raw) * 100);
  if (!Number.isFinite(paise) || paise <= 0) return { error: 'Enter a valid amount' };
  if (paise > i.paymentPaise) return { error: `Cannot exceed the payment (${inr(i.paymentPaise)})` };
  return { body: { approve: true, approvedPaise: paise, ...(note ? { note } : {}) } };
}
export const isOpen = (s?: Schemas['RefundStatus']) => s === 'PENDING_ADMIN' || s === 'PENDING_COACH' || s === 'REQUESTED';
