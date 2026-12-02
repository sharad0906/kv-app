import type { Schemas } from '@kv/api-client';
import { eligibleFor } from '../discover/trial';

export type Plan = 'MONTHLY' | 'QUARTERLY' | 'PER_SESSION' | 'PACKAGE';
/** Plans the batch offers (BR: monthly may add quarterly when the coach enabled it). */
export function planOptions(b: Pick<Schemas['Batch'], 'feeType' | 'quarterlyEnabled'>): Plan[] {
  if (b.feeType === 'PER_SESSION') return ['PER_SESSION'];
  if (b.feeType === 'PACKAGE') return ['PACKAGE'];
  return b.quarterlyEnabled ? ['MONTHLY', 'QUARTERLY'] : ['MONTHLY'];
}
export function planPrice(b: Pick<Schemas['Batch'], 'feePaise' | 'quarterlyPricePaise' | 'quarterlyDiscountPct'>, plan: Plan): number {
  if (plan === 'QUARTERLY') return b.quarterlyPricePaise ?? Math.round(b.feePaise * 3 * (1 - (b.quarterlyDiscountPct ?? 0) / 100));
  return b.feePaise;
}
export const autopayMax = (amountPaise: number) => Math.round(amountPaise * 1.2);
export type Block = 'age' | 'gender' | 'consent' | null;
/** Why a player can't take this batch (shown instead of a disabled button with no reason). */
export function enrolBlock(p: Schemas['Player'], b: Pick<Schemas['Batch'], 'minAge' | 'maxAge' | 'gender'>): Block {
  if (p.isMinor && p.consentsComplete === false) return 'consent';
  if (!eligibleFor({ age: p.age, gender: p.gender }, { minAge: b.minAge, maxAge: b.maxAge })) return 'age';
  if (!eligibleFor({ gender: p.gender }, { gender: b.gender })) return 'gender';
  return null;
}
export type PayPhase = 'success' | 'failed' | 'processing' | 'waiting';
export const POLL_LIMIT_MS = 60_000;
/** Truth comes from the webhook; the app only polls up to 60 s (US-PAY-01). */
export function payPhase(status: Schemas['Payment']['status'] | undefined, elapsedMs: number): PayPhase {
  if (status === 'CAPTURED' || status === 'REFUNDED' || status === 'PARTIALLY_REFUNDED') return 'success';
  if (status === 'FAILED') return 'failed';
  return elapsedMs >= POLL_LIMIT_MS ? 'processing' : 'waiting';
}
export function holdLeft(iso: string | null | undefined, now = Date.now()): { expired: boolean; mm: string } | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - now; if (ms <= 0) return { expired: true, mm: '0:00' };
  const s = Math.ceil(ms / 1000); return { expired: false, mm: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` };
}
