import { boardSports, enrolledCodes, nextMatchAt, personasOf, pickView, playedCodes, settleSport } from '../src/features/persona/persona';

const me = (o: object = {}) => ({ players: [{ id: 'p1', enrolledSports: [{ sportCode: 'VOLLEYBALL', status: 'ACTIVE' }, { sportCode: 'CRICKET', status: 'ACTIVE' }] }], playedSports: [{ sportCode: 'BADMINTON', matches: 7 }], ...o }) as never;
describe('personas', () => {
  it('derives student and player from enrolled and played sports', () => {
    expect(personasOf(me())).toEqual({ student: true, player: true });
    expect(personasOf(me({ playedSports: [] }))).toEqual({ student: true, player: false });
    expect(personasOf(me({ players: [{ id: 'p', enrolledSports: [] }] }))).toEqual({ student: false, player: true });
    expect(personasOf(me({ personas: { student: false, player: true } }))).toEqual({ student: false, player: true });
  });
  it('keeps the two sport lists apart', () => { expect(enrolledCodes(me())).toEqual(['VOLLEYBALL', 'CRICKET']); expect(playedCodes(me())).toEqual(['BADMINTON']); expect(enrolledCodes(me(), 'zzz')).toEqual([]); });
});
describe('home view', () => {
  const both = { student: true, player: true };
  it('single persona decides alone', () => { expect(pickView({ student: true, player: false }, 'PLAYING')).toBe('TRAINING'); expect(pickView({ student: false, player: true }, 'TRAINING')).toBe('PLAYING'); });
  it('both: remembered wins, else the sooner event, training on ties', () => {
    expect(pickView(both, 'PLAYING', '2026-12-13T05:00:00Z', null)).toBe('PLAYING');
    expect(pickView(both, null, '2026-12-13T05:00:00Z', '2026-12-12T20:00:00Z')).toBe('PLAYING'); expect(pickView(both, null, '2026-12-12T05:00:00Z', '2026-12-12T20:00:00Z')).toBe('TRAINING');
    expect(pickView(both, null, null, null)).toBe('TRAINING'); expect(pickView(both, null, null, '2026-12-12T20:00:00Z')).toBe('PLAYING');
  });
  it('next match: live is now, scheduled uses its time, finished ignored', () => {
    const now = Date.parse('2026-12-12T10:00:00Z');
    expect(nextMatchAt([{ status: 'CONFIRMED', createdAt: '2026-12-01T00:00:00Z' }, { status: 'SCHEDULED', scheduledAt: '2026-12-12T18:00:00Z', createdAt: 'x' }] as never, now)).toBe('2026-12-12T18:00:00.000Z');
    expect(nextMatchAt([{ status: 'LIVE', createdAt: 'x' }, { status: 'SCHEDULED', scheduledAt: '2026-12-12T18:00:00Z', createdAt: 'x' }] as never, now)).toBe('2026-12-12T10:00:00.000Z'); expect(nextMatchAt([], now)).toBeNull();
  });
});
describe('board sports', () => {
  const all = ['VOLLEYBALL', 'CRICKET', 'BADMINTON'];
  it('Progress over enrolled, Players over played, browse all when neither', () => {
    expect(boardSports('PROGRESS', all, ['VOLLEYBALL', 'CRICKET'], ['BADMINTON'])).toEqual(['VOLLEYBALL', 'CRICKET']); expect(boardSports('PLAYER', all, ['VOLLEYBALL'], ['BADMINTON'])).toEqual(['BADMINTON']);
    expect(boardSports('PLAYER', all, ['VOLLEYBALL'], [])).toEqual(all); expect(boardSports('COACH', all, ['VOLLEYBALL'], ['BADMINTON'])).toEqual(all);
  });
  it('settles the selected sport', () => { expect(settleSport('CRICKET', ['VOLLEYBALL', 'CRICKET'])).toBe('CRICKET'); expect(settleSport('BADMINTON', ['VOLLEYBALL', 'CRICKET'])).toBe('VOLLEYBALL'); expect(settleSport(undefined, [])).toBeUndefined(); });
});
