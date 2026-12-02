import type { Schemas } from '@kv/api-client';
import { ageOn, parseDob } from '../../lib/age';

export const MAX_CHILDREN = 6;
export type ChildForm = { first: string; last: string; dob: string; gender?: Schemas['Gender']; sports: string[]; cityId?: string };
export type ChildErrors = Partial<Record<'first' | 'last' | 'dob' | 'gender' | 'sports', 'required' | 'invalid' | 'tooOld'>>;
export function validateChild(f: ChildForm, now = new Date()): { errors: ChildErrors; body?: Schemas['PlayerCreate'] } {
  const errors: ChildErrors = {};
  if (f.first.trim().length < 1) errors.first = 'required';
  if (f.last.trim().length < 1) errors.last = 'required';
  const iso = parseDob(f.dob);
  if (!iso) errors.dob = 'invalid'; else if (ageOn(iso, now) >= 18) errors.dob = 'tooOld';
  if (!f.gender) errors.gender = 'required';
  if (!f.sports.length) errors.sports = 'required';
  if (Object.keys(errors).length) return { errors };
  return { errors, body: { firstName: f.first.trim(), lastName: f.last.trim(), dob: iso!, gender: f.gender!, ...(f.cityId ? { cityId: f.cityId } : {}), sports: f.sports.map((sportCode) => ({ sportCode })) } };
}
export const consentPayload = (leaderboard: boolean, media: boolean) => [
  { type: 'DATA_PROCESSING' as const, granted: true }, { type: 'LEADERBOARD_PUBLIC' as const, granted: leaderboard }, { type: 'MEDIA_PUBLIC' as const, granted: media },
];
