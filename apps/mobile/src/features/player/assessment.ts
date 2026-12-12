import type { Schemas } from '@kv/api-client';

export type SkillDef = { code: string; label: string; custom?: boolean };
export const MIN = 1; export const MAX = 10; export const NOTE_MAX = 300;
export const clamp = (n: number) => Math.min(MAX, Math.max(MIN, Math.round(n)));
export const step = (v: number | undefined, d: 1 | -1, start = 5) => clamp((v ?? start - d) + d);
/** Template skills for the sport + the batch's custom skills (optional). */
export function skillList(template: { code: string; label: string }[] = [], custom: { code?: string; label?: string }[] = []): SkillDef[] {
  return [...template.map((s) => ({ code: s.code, label: s.label })), ...custom.filter((c) => c.code).map((c) => ({ code: c.code!, label: c.label ?? c.code!, custom: true }))];
}
export type FormErrors = { missing: string[]; note?: boolean };
/** BR-47: every template skill 1–10 is required, custom skills optional, note ≤ 300. */
export function buildAssessment(a: { playerId: string; sportCode: string; batchId?: string; skills: SkillDef[]; values: Record<string, number>; note: string }): { body?: Schemas['AssessmentInput']; errors: FormErrors } {
  const missing = a.skills.filter((s) => !s.custom && !(a.values[s.code] >= MIN)).map((s) => s.code);
  const note = a.note.trim(); const errors: FormErrors = { missing, ...(note.length > NOTE_MAX ? { note: true } : {}) };
  if (missing.length || errors.note) return { errors };
  const scores = a.skills.filter((s) => a.values[s.code] >= MIN).map((s) => ({ skillCode: s.code, score: clamp(a.values[s.code]) }));
  return { errors, body: { playerId: a.playerId, sportCode: a.sportCode as never, ...(a.batchId ? { batchId: a.batchId } : {}), scores, ...(note ? { note } : {}) } };
}
/** Pre-fill from this month's assessment when editing (BR-47 allows edits within the month). */
export function prefill(latest?: Schemas['Assessment'] | null, month = new Date().toISOString().slice(0, 7)): Record<string, number> {
  if (!latest || !(latest.periodMonth ?? '').startsWith(month)) return {};
  return Object.fromEntries((latest.scores ?? []).filter((s) => s.skillCode).map((s) => [s.skillCode!, s.score ?? 0]));
}
/** Skill change arrow: previous missing -> nothing; 0 -> grey dash; up green; down red. */
export const deltaView = (delta?: number | null, previous?: number | null): { mark: string; tone: 'up' | 'down' | 'flat'; label?: string } | null =>
  delta == null || previous == null ? null : delta > 0 ? { mark: '▲', tone: 'up', label: `+${delta}` } : delta < 0 ? { mark: '▼', tone: 'down', label: `${delta}` } : { mark: '–', tone: 'flat' };
export const deltaMark = (d?: number | null) => (d ? (d > 0 ? '▲' : '▼') : '');
/** Highest-scoring skill gets the accent colour (as in S07). */
export const topSkill = (scores: { skillCode?: string; score?: number }[] = []) => scores.reduce<{ skillCode?: string; score?: number } | undefined>((m, s) => ((s.score ?? 0) > (m?.score ?? -1) ? s : m), undefined)?.skillCode;
export function ratingTile(s?: { progressScore?: number | null; progressProvisional?: boolean; progressEligibility?: { attendedSessions?: number; hasAssessment?: boolean }; rating?: number | null; ratingProvisional?: boolean; ratingEligibility?: { attendedSessions?: number; hasAssessment?: boolean } }) {
  const score = s?.progressScore ?? s?.rating; const prov = s?.progressProvisional ?? s?.ratingProvisional; const el = s?.progressEligibility ?? s?.ratingEligibility;
  if (score != null) return { value: score.toLocaleString('en-IN'), sub: prov ? 'prov' : 'rated' } as const;
  return { value: '–', sub: 'pending', attended: el?.attendedSessions ?? 0, hasAssessment: !!el?.hasAssessment } as const;
}
