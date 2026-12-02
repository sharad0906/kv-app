import { describe, expect, it } from 'vitest';
import { emptySport, toBody, toForm, validateSport } from '@/lib/sportForm';
import { CONFIG_DEFAULTS, parseConfigValue } from '@/lib/configKeys';

const vb = { code: 'VOLLEYBALL', name: 'Volleyball', abbr: 'VB', color: '#1747D1', enabled: true, skills: [{ code: 'SERVE', label: 'Serve', sortOrder: 2 }, { code: 'BLOCK', label: 'Block', sortOrder: 1, optional: true }],
  attributes: [{ code: 'POSITION', label: 'Position', type: 'ENUM' as const, options: ['SETTER', 'LIBERO'] }], venueTypes: [{ code: 'INDOOR', label: 'Indoor' }] };

describe('A04 sport form', () => {
  it('round-trips and renumbers skill order', () => {
    const f = toForm(vb);
    expect(f.skills.map((s) => s.code)).toEqual(['BLOCK', 'SERVE']);
    const b = toBody(f);
    expect(b.skills!.map((s) => s.sortOrder)).toEqual([1, 2]);
    expect(b.attributes![0].options).toEqual(['SETTER', 'LIBERO']);
    expect(validateSport(f)).toEqual({});
  });
  it('validates required fields', () => {
    const e = validateSport({ ...emptySport(), code: 'bad code', abbr: 'TOOLONG', color: 'red' });
    expect(Object.keys(e)).toEqual(expect.arrayContaining(['code', 'name', 'abbr', 'color', 'skills']));
  });
  it('rejects duplicate skill codes and ENUM without options', () => {
    const f = toForm(vb);
    expect(validateSport({ ...f, skills: [f.skills[0], f.skills[0]] }).skills).toMatch(/unique/);
    expect(validateSport({ ...f, attributes: [{ code: 'X', label: 'X', type: 'ENUM', options: '' }] }).attributes).toBeTruthy();
  });
  it('config values parse as JSON', () => {
    expect(parseConfigValue('10')).toEqual({ ok: true, value: 10 });
    expect(parseConfigValue('{"a":1}')).toEqual({ ok: true, value: { a: 1 } });
    expect(parseConfigValue('{bad')).toEqual({ ok: false });
    expect(CONFIG_DEFAULTS.COMMISSION_PCT).toBe(10);
  });
});
