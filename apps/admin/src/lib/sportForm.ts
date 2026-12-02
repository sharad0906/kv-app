import type { Schemas } from '@kv/api-client';

export type SkillRow = { code: string; label: string; optional: boolean };
export type AttrRow = { code: string; label: string; type: 'ENUM' | 'TEXT' | 'NUMBER'; options: string };
export type VenueTypeRow = { code: string; label: string };
export type SportForm = {
  code: string; name: string; nameHi: string; abbr: string; color: string; enabled: boolean;
  skills: SkillRow[]; attributes: AttrRow[]; venueTypes: VenueTypeRow[];
};
export const emptySport = (): SportForm => ({ code: '', name: '', nameHi: '', abbr: '', color: '#1747D1', enabled: true, skills: [], attributes: [], venueTypes: [] });

export function toForm(s: Schemas['Sport']): SportForm {
  return {
    code: s.code, name: s.name, nameHi: s.nameHi ?? '', abbr: s.abbr, color: s.color, enabled: s.enabled !== false,
    skills: [...(s.skills ?? [])].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)).map((k) => ({ code: k.code ?? '', label: k.label ?? '', optional: !!k.optional })),
    attributes: (s.attributes ?? []).map((a) => ({ code: a.code ?? '', label: a.label ?? '', type: (a.type ?? 'TEXT') as AttrRow['type'], options: (a.options ?? []).join(', ') })),
    venueTypes: (s.venueTypes ?? []).map((v) => ({ code: v.code ?? '', label: v.label ?? '' })),
  };
}
const CODE = /^[A-Z][A-Z0-9_]*$/;
/** Returns field -> message errors (empty = valid) */
export function validateSport(f: SportForm): Record<string, string> {
  const e: Record<string, string> = {};
  if (!CODE.test(f.code)) e.code = 'Use UPPER_SNAKE_CASE';
  if (!f.name.trim()) e.name = 'Required';
  if (!f.abbr.trim() || f.abbr.length > 3) e.abbr = '1 to 3 characters';
  if (!/^#[0-9A-Fa-f]{6}$/.test(f.color)) e.color = 'Use #RRGGBB';
  if (f.skills.length === 0) e.skills = 'Add at least one skill';
  const dup = (rows: { code: string }[]) => new Set(rows.map((r) => r.code)).size !== rows.length;
  if (f.skills.some((s) => !CODE.test(s.code) || !s.label.trim())) e.skills = 'Each skill needs an UPPER_SNAKE code and a label';
  else if (dup(f.skills)) e.skills = 'Skill codes must be unique';
  if (f.attributes.some((a) => !CODE.test(a.code) || !a.label.trim() || (a.type === 'ENUM' && !a.options.trim()))) e.attributes = 'Each attribute needs code, label and (for ENUM) options';
  if (f.venueTypes.some((v) => !CODE.test(v.code) || !v.label.trim())) e.venueTypes = 'Each venue type needs an UPPER_SNAKE code and a label';
  return e;
}
export function toBody(f: SportForm): Schemas['Sport'] {
  return {
    code: f.code, name: f.name.trim(), nameHi: f.nameHi.trim() || null, abbr: f.abbr.trim(), color: f.color, enabled: f.enabled,
    skills: f.skills.map((s, i) => ({ code: s.code, label: s.label.trim(), sortOrder: i + 1, optional: s.optional })),
    attributes: f.attributes.map((a) => ({ code: a.code, label: a.label.trim(), type: a.type, ...(a.type === 'ENUM' ? { options: a.options.split(',').map((o) => o.trim()).filter(Boolean) } : {}) })),
    venueTypes: f.venueTypes.map((v) => ({ code: v.code, label: v.label.trim() })),
  };
}
