import type { Schemas } from '@kv/api-client';
import { isoDate, parseDMY } from '../../lib/time';

export type Entry = { weekday: number; startTime: string; durationMin: number };
export type BatchFormState = {
  sportCode?: string; venueId?: string; title: string; level: Schemas['Level']; minAge: string; maxAge: string; gender: Schemas['BatchGender'];
  schedule: Entry[]; capacity: string; feeType: Schemas['FeeType']; fee: string; pkgSessions: string; pkgDays: string;
  trialAllowed: boolean; trialFee: string; startDate: string; endDate: string;
};
export const blankBatch = (): BatchFormState => ({ title: '', level: 'BEGINNER', minAge: '', maxAge: '', gender: 'OPEN', schedule: [{ weekday: 1, startTime: '18:00', durationMin: 60 }],
  capacity: '', feeType: 'MONTHLY', fee: '', pkgSessions: '', pkgDays: '', trialAllowed: false, trialFee: '0', startDate: '', endDate: '' });

export type Errors = Partial<Record<'sportCode' | 'venueId' | 'title' | 'age' | 'schedule' | 'capacity' | 'fee' | 'package' | 'trialFee' | 'startDate' | 'endDate', true>>;

/** BR-15 validation + payload. status DRAFT or ACTIVE. */
export function buildBatch(f: BatchFormState, status: 'DRAFT' | 'ACTIVE'): { body?: Schemas['BatchInput']; errors: Errors } {
  const e: Errors = {};
  const n = (s: string) => (s.trim() === '' ? NaN : Number(s));
  if (!f.sportCode) e.sportCode = true; if (!f.venueId) e.venueId = true;
  if (!f.title.trim() || f.title.length > 40) e.title = true;
  const minAge = n(f.minAge); const maxAge = n(f.maxAge);
  if (!Number.isInteger(minAge) || !Number.isInteger(maxAge) || minAge < 3 || maxAge > 99 || minAge > maxAge) e.age = true;
  const days = f.schedule.map((s) => s.weekday);
  if (!f.schedule.length || f.schedule.length > 7 || new Set(days).size !== days.length || f.schedule.some((s) => s.durationMin < 30 || s.durationMin > 240 || !/^[0-2]\d:[0-5]\d$/.test(s.startTime))) e.schedule = true;
  const cap = n(f.capacity); if (!Number.isInteger(cap) || cap < 1 || cap > 60) e.capacity = true;
  const fee = n(f.fee); if (!Number.isFinite(fee) || fee < 0 || fee > 50000) e.fee = true;
  if (f.feeType === 'PACKAGE' && (!(n(f.pkgSessions) >= 1) || !(n(f.pkgDays) >= 1))) e.package = true;
  const trialFee = f.trialFee === '' ? 0 : n(f.trialFee); if (f.trialAllowed && (!Number.isFinite(trialFee) || trialFee < 0)) e.trialFee = true;
  const sd = parseDMY(f.startDate); if (!sd) e.startDate = true;
  const ed = f.endDate ? parseDMY(f.endDate) : null; if (f.endDate && (!ed || (sd && isoDate(ed) < isoDate(sd)))) e.endDate = true;
  if (Object.keys(e).length) return { errors: e };
  return { errors: e, body: {
    sportCode: f.sportCode!, venueId: f.venueId!, title: f.title.trim(), level: f.level, minAge, maxAge, gender: f.gender, schedule: f.schedule, capacity: cap, feeType: f.feeType, feePaise: Math.round(fee * 100),
    ...(f.feeType === 'PACKAGE' ? { packageSessions: n(f.pkgSessions), packageValidDays: n(f.pkgDays) } : {}),
    trialAllowed: f.trialAllowed, ...(f.trialAllowed ? { trialFeePaise: Math.round(trialFee * 100) } : {}),
    startDate: isoDate(sd!), ...(ed ? { endDate: isoDate(ed) } : {}), status } };
}
/** Server 422 field names -> form error keys */
export function serverErrors(fields: string[]): Errors {
  const map: Record<string, keyof Errors> = { title: 'title', minAge: 'age', maxAge: 'age', schedule: 'schedule', capacity: 'capacity', feePaise: 'fee', startDate: 'startDate', endDate: 'endDate', venueId: 'venueId', sportCode: 'sportCode' };
  const e: Errors = {}; for (const f of fields) { const k = map[f.split(/[.\[]/)[0]]; if (k) e[k] = true; } return e;
}
