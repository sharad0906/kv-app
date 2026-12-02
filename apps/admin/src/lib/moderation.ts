import type { Schemas } from '@kv/api-client';

export type ReviewAction = 'PUBLISHED' | 'HIDDEN';
/** Hiding a review needs a note (audit trail); republishing doesn't. */
export function reviewDecision(status: ReviewAction, note: string): { body?: { status: ReviewAction; note?: string }; error?: string } {
  const n = note.trim(); if (status === 'HIDDEN' && !n) return { error: 'A note is required to hide a review' };
  return { body: { status, ...(n ? { note: n } : {}) } };
}
export function reportDecision(status: 'ACTIONED' | 'DISMISSED', note: string): { body?: { status: 'ACTIONED' | 'DISMISSED'; note?: string }; error?: string } {
  const n = note.trim(); if (status === 'ACTIONED' && !n) return { error: 'Describe the action taken' };
  return { body: { status, ...(n ? { note: n } : {}) } };
}
export function suspendBody(suspended: boolean, reason: string): { body?: { suspended: boolean; reason: string }; error?: string } {
  const r = reason.trim(); return r.length < 3 ? { error: 'A reason is required' } : { body: { suspended, reason: r } };
}
export const canSearch = (q: string) => q.trim().length >= 2;
export const stars = (n = 0) => '★'.repeat(Math.max(0, Math.min(5, n))) + '☆'.repeat(5 - Math.max(0, Math.min(5, n)));
export const roleLabel = (u: Pick<Schemas['AdminUser'], 'roles'>) => (u.roles ?? []).join(' · ') || '—';
export type Demand = { sport?: string; cityId?: string; count?: number };
/** Sport requests grouped by sport (desc by total), each with per-city counts. */
export function groupDemand(rows: Demand[], cityName: (id?: string) => string): { sport: string; total: number; cities: { city: string; count: number }[] }[] {
  const m = new Map<string, { total: number; cities: { city: string; count: number }[] }>();
  rows.forEach((r) => { const k = r.sport ?? '—'; const g = m.get(k) ?? { total: 0, cities: [] }; g.total += r.count ?? 0; g.cities.push({ city: cityName(r.cityId), count: r.count ?? 0 }); m.set(k, g); });
  return [...m.entries()].map(([sport, g]) => ({ sport, total: g.total, cities: g.cities.sort((a, b) => b.count - a.count) })).sort((a, b) => b.total - a.total);
}
