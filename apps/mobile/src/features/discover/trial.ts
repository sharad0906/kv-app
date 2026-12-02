import type { Schemas } from '@kv/api-client';
import { istDate } from '../../lib/time';

export type Eligibility = { minAge?: number; maxAge?: number; gender?: Schemas['BatchGender'] };
export type Choice = { eligibility?: Eligibility; key: string; kind: 'SESSION' | 'SLOT'; id: string; startsAt: string; endsAt?: string; title: string; venue?: string; pricePaise: number };
export type DayGroup = { date: string; items: Choice[] };

export function sessionChoice(s: Schemas['Session'], b: Schemas['Batch']): Choice {
  return { key: `s-${s.id}`, kind: 'SESSION', id: s.id!, startsAt: s.startsAt!, endsAt: s.endsAt, title: s.title ?? b.title, venue: s.venue?.name ?? b.venue?.name, pricePaise: b.trialFeePaise ?? 0, eligibility: { minAge: b.minAge, maxAge: b.maxAge, gender: b.gender } };
}
export function slotChoice(s: Schemas['Slot'], title: string, venue?: string): Choice {
  const end = s.startsAt && s.durationMin ? new Date(new Date(s.startsAt).getTime() + s.durationMin * 60000).toISOString() : undefined;
  return { key: `l-${s.id}`, kind: 'SLOT', id: s.id!, startsAt: s.startsAt!, endsAt: end, title, venue, pricePaise: s.pricePaise ?? 0 };
}
/** Group by IST date, chronological. */
export function groupByDate(items: Choice[]): DayGroup[] {
  const m = new Map<string, Choice[]>();
  [...items].sort((a, b) => a.startsAt.localeCompare(b.startsAt)).forEach((c) => { const d = istDate(c.startsAt); m.set(d, [...(m.get(d) ?? []), c]); });
  return [...m.entries()].map(([date, items]) => ({ date, items }));
}
/** Request body: batch session -> TRIAL, slot -> ONE_ON_ONE. */
export function bookingBody(playerId: string, c: Choice) {
  return c.kind === 'SESSION' ? { type: 'TRIAL' as const, playerId, sessionId: c.id } : { type: 'ONE_ON_ONE' as const, playerId, slotId: c.id };
}
const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
export function calendarUrl(title: string, startsAt: string, endsAt?: string, location?: string): string {
  const end = endsAt ?? new Date(new Date(startsAt).getTime() + 3600000).toISOString();
  const q = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${stamp(startsAt)}/${stamp(end)}`, ...(location ? { location } : {}) });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}
export type PlayerState = 'ok' | 'used' | 'consent';
export function playerState(p: Schemas['Player'], used: string[] = []): PlayerState {
  if (p.isMinor && p.consentsComplete === false) return 'consent';
  return used.includes(p.id!) ? 'used' : 'ok';
}
/** Mirrors the server rule (NOT_ELIGIBLE_AGE / gender) so ineligible sessions are never offered. Slots carry no restriction. */
export function eligibleFor(p: Pick<Schemas['Player'], 'age' | 'gender'> | undefined, e?: Eligibility): boolean {
  if (!p || !e) return true;
  if (p.age != null && ((e.minAge != null && p.age < e.minAge) || (e.maxAge != null && p.age > e.maxAge))) return false;
  if ((e.gender === 'GIRLS' || e.gender === 'WOMEN') && p.gender && p.gender !== 'FEMALE') return false;
  if ((e.gender === 'BOYS' || e.gender === 'MEN') && p.gender && p.gender !== 'MALE') return false;
  return true;
}
