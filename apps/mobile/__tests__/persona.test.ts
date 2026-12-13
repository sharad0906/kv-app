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
  it('Progress over enrolled, Players are badminton-only, Coaches over own sports', () => {
    expect(boardSports('PROGRESS', all, ['VOLLEYBALL', 'CRICKET'], ['BADMINTON'])).toEqual(['VOLLEYBALL', 'CRICKET']); expect(boardSports('PLAYER', all, ['VOLLEYBALL'], ['BADMINTON'])).toEqual(['BADMINTON']);
    expect(boardSports('PLAYER', all, ['VOLLEYBALL'], [])).toEqual(['BADMINTON']); expect(boardSports('PLAYER', ['VOLLEYBALL'], [], [])).toEqual([]);
    expect(boardSports('COACH', all, ['VOLLEYBALL'], ['BADMINTON'])).toEqual(['VOLLEYBALL', 'BADMINTON']);
  });
  it('a new student with no enrolments or matches sees only the sports they chose (no Football/Cricket fallback)', () => {
    expect(boardSports('COACH', all, [], [], ['VOLLEYBALL'])).toEqual(['VOLLEYBALL']); expect(boardSports('ACADEMY', all, [], [], ['VOLLEYBALL'])).toEqual(['VOLLEYBALL']);
    expect(boardSports('PROGRESS', all, [], [], ['VOLLEYBALL'])).toEqual(['VOLLEYBALL']); expect(boardSports('PLAYER', all, [], [], ['VOLLEYBALL'])).toEqual(['BADMINTON']);
    expect(boardSports('COACH', all, [], [], [])).toEqual(all);
  });
  it('settles the selected sport', () => { expect(settleSport('CRICKET', ['VOLLEYBALL', 'CRICKET'])).toBe('CRICKET'); expect(settleSport('BADMINTON', ['VOLLEYBALL', 'CRICKET'])).toBe('VOLLEYBALL'); expect(settleSport(undefined, [])).toBeUndefined(); });
});

import { nextSlotLabel, scheduleLine, startsOnLabel } from '../src/features/persona/persona';
describe('enrolled batch without sessions', () => {
  const sched = [{ weekday: 4, startTime: '06:00' }, { weekday: 2, startTime: '07:00' }];
  it('lists the weekly slots', () => { expect(scheduleLine(sched)).toBe('Tue 7:00 AM · Thu 6:00 AM'); expect(scheduleLine(undefined)).toBe(''); });
  it('finds the next slot in IST', () => {
    const tue = Date.parse('2026-12-14T00:00:00Z'); // Mon 14 Dec 2026 05:30 IST -> next is Tue 7:00 AM
    expect(nextSlotLabel(sched, tue)).toBe('Tomorrow · 7:00 AM');
    expect(nextSlotLabel(sched, Date.parse('2026-12-15T00:30:00Z'))).toBe('Today · 7:00 AM'); // Tue 06:00 IST
    expect(nextSlotLabel(sched, Date.parse('2026-12-15T02:00:00Z'))).toBe('Thu · 6:00 AM'); // Tue 07:30 IST
    expect(nextSlotLabel([], tue)).toBeNull();
  });
  it('shows a start date only for batches in the future', () => { expect(startsOnLabel('2026-12-20', '2026-12-12')).toBe('20 Dec'); expect(startsOnLabel('2026-08-24', '2026-12-12')).toBeNull(); expect(startsOnLabel(null)).toBeNull(); });
});
