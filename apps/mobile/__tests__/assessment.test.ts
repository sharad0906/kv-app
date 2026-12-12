import { buildAssessment, clamp, deltaMark, deltaView, prefill, ratingTile, skillList, step, topSkill } from '../src/features/player/assessment';

const skills = skillList([{ code: 'SERVE', label: 'Serve' }, { code: 'SET', label: 'Set' }], [{ code: 'JUMP', label: 'Jump serve' }]);
const base = { playerId: 'p', sportCode: 'VOLLEYBALL', skills, note: '' };
describe('assessment form', () => {
  it('requires every template skill, custom ones optional', () => {
    expect(buildAssessment({ ...base, values: { SERVE: 7 } }).errors.missing).toEqual(['SET']);
    const ok = buildAssessment({ ...base, values: { SERVE: 7, SET: 5 } });
    expect(ok.body?.scores).toEqual([{ skillCode: 'SERVE', score: 7 }, { skillCode: 'SET', score: 5 }]);
    expect(buildAssessment({ ...base, values: { SERVE: 7, SET: 5, JUMP: 9 }, note: ' good ', batchId: 'b' }).body).toMatchObject({ batchId: 'b', note: 'good', scores: expect.arrayContaining([{ skillCode: 'JUMP', score: 9 }]) });
  });
  it('limits the note to 300 chars', () => { expect(buildAssessment({ ...base, values: { SERVE: 1, SET: 1 }, note: 'x'.repeat(301) }).errors.note).toBe(true); });
  it('steps within 1..10 starting near the middle', () => { expect(step(undefined, 1)).toBe(5); expect(step(10, 1)).toBe(10); expect(step(1, -1)).toBe(1); expect(clamp(11)).toBe(10); });
  it('prefills only this month, marks deltas, finds the top skill', () => {
    expect(prefill({ periodMonth: '2026-12-01', scores: [{ skillCode: 'SERVE', score: 6 }] }, '2026-12')).toEqual({ SERVE: 6 });
    expect(prefill({ periodMonth: '2026-11-01', scores: [{ skillCode: 'SERVE', score: 6 }] }, '2026-12')).toEqual({});
    expect([deltaMark(2), deltaMark(-1), deltaMark(0)]).toEqual(['▲', '▼', '']);
    expect([deltaView(2, 5)?.mark, deltaView(-1, 5)?.mark, deltaView(0, 6)?.mark, deltaView(null, null)]).toEqual(['▲', '▼', '–', null]);
    expect(topSkill([{ skillCode: 'A', score: 4 }, { skillCode: 'B', score: 8 }])).toBe('B');
  });
  it('shows a provisional rating or pending progress', () => {
    expect(ratingTile({ rating: 1284, ratingProvisional: true })).toMatchObject({ value: '1,284', sub: 'prov' });
    expect(ratingTile({ rating: null, ratingEligibility: { attendedSessions: 2, hasAssessment: false } })).toMatchObject({ sub: 'pending', attended: 2 });
  });
});
