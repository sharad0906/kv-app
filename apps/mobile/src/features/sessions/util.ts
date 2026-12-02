import type { Schemas } from '@kv/api-client';
import { istDate, istTimeLabel } from '../../lib/time';

export const mapsUrl = (lat?: number, lng?: number) => (lat != null && lng != null ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}` : null);
const todayKey = (now: Date) => istDate(now);
/** "Today · 6:00 PM", "Tomorrow · …" or "Fri, 4 Dec · …" (IST). */
export function whenLabel(iso: string, now = new Date()): string {
  const d = istDate(iso); const today = todayKey(now);
  const tm = istDate(new Date(now.getTime() + 86400000));
  const day = d === today ? 'Today' : d === tm ? 'Tomorrow' : new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  return `${day} · ${istTimeLabel(iso)}`;
}
export const isCancelled = (s: Schemas['StudentSession']) => s.session?.status === 'CANCELLED';
export type RefundOutcome = 'processed' | 'pending';
export const refundOutcome = (r: Pick<Schemas['Refund'], 'status'>): RefundOutcome => (r.status === 'PROCESSED' || r.status === 'APPROVED' ? 'processed' : 'pending');
export const canStopAutopay = (e: Pick<Schemas['Enrolment'], 'autopayActive'>) => !!e.autopayActive;
