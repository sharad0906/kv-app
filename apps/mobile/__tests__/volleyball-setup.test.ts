import { buildVolleyballCreate, defaultForm, settle, unratedReason, startersNeeded, canRotate, subLimit, type Member } from '../src/features/volleyball/setup';
import { scoringSports, defaultScoringSport, mineFirst } from '../src/features/play/scoringSports';
import { assign, lineupBody, lineupComplete, rotate, unplaced } from '../src/features/volleyball/lineup';

const mk = (side: 1 | 2, n: number, from = 0): Member[] => Array.from({ length: n }, (_, i) => ({ sideNo: side, role: 'STARTER' as const, label: `p${side}${i + from}`, playerId: `p${side}${i + from}` }));

describe('scoring sports (D-172)', () => {
  test('falls back to badminton until the API sends scoringEnabled', () => { expect(scoringSports([{ code: 'BADMINTON' }, { code: 'VOLLEYBALL' }, { code: 'CRICKET' }]).map((s) => s.code)).toEqual(['BADMINTON']); });
  test('uses the flag when present', () => { expect(scoringSports([{ code: 'BADMINTON', scoringEnabled: true }, { code: 'VOLLEYBALL', scoringEnabled: true }, { code: 'CRICKET', scoringEnabled: false }]).map((s) => s.code)).toEqual(['BADMINTON', 'VOLLEYBALL']); });
  test('default follows enrolled, played, chosen', () => {
    expect(defaultScoringSport(['BADMINTON', 'VOLLEYBALL'], { enrolled: ['VOLLEYBALL'], played: ['BADMINTON'] })).toBe('VOLLEYBALL');
    expect(defaultScoringSport(['BADMINTON', 'VOLLEYBALL'], { played: ['VOLLEYBALL'], chosen: ['BADMINTON'] })).toBe('VOLLEYBALL');
    expect(defaultScoringSport(['BADMINTON', 'VOLLEYBALL'], {})).toBe('BADMINTON');
    expect(mineFirst(['BADMINTON', 'VOLLEYBALL'], ['VOLLEYBALL'])).toEqual(['VOLLEYBALL', 'BADMINTON']);
  });
});
describe('volleyball format rules', () => {
  test('indoor defaults (D-176)', () => { expect(defaultForm()).toMatchObject({ teamSize: 6, mode: 'ROTATION', pointsPerSet: 25 }); });
  test('rotation and libero only at 6-a-side', () => {
    expect(canRotate(6)).toBe(true); expect(canRotate(5)).toBe(false);
    expect(settle({ ...defaultForm(), teamSize: 5, liberoEnabled: true })).toMatchObject({ mode: 'FIXED', liberoEnabled: false });
    expect(settle({ ...defaultForm(), liberoEnabled: true }).liberoEnabled).toBe(true);
      });
  test('sub limit', () => { expect(subLimit(6)).toBe(6); expect(subLimit(4)).toBe(4); });
  test('unrated: 7-9 a side, or fewer than 2 rated players when N>2 (D-166, D-168)', () => {
    expect(unratedReason({ ...defaultForm(), teamSize: 7 }, [])).toBe('SIZE');
    const guests = (side: 1 | 2): Member[] => Array.from({ length: 5 }, (_, i) => ({ sideNo: side, role: 'STARTER' as const, label: 'g', guestName: `g${side}${i}` }));
    expect(unratedReason(defaultForm(), [...guests(1), ...mk(2, 6)])).toBe('GUESTS');
    expect(unratedReason(defaultForm(), [...mk(1, 5), ...mk(2, 6)])).toBeNull();
    expect(unratedReason({ ...defaultForm(), teamSize: 2 }, [])).toBeNull();
  });
});
describe('buildVolleyballCreate', () => {
  const two = settle({ ...defaultForm(), teamSize: 2 });
  const o = { fun: true, scorerMode: 'SELF' as const, scoringMode: 'QUICK' as const, myPlayerId: 'me' };
  test('needs every starter', () => { const f = defaultForm(); expect(startersNeeded(f, mk(1, 5), 1)).toBe(0); expect(buildVolleyballCreate(f, [...mk(1, 4), ...mk(2, 6)], o).error).toBe('players'); });
  test('builds the V8 body with roles, guests and libero', () => {
    const f = { ...defaultForm(), liberoEnabled: true }; const guest: Member = { sideNo: 2, role: 'BENCH', label: 'G', guestName: 'Gita' }; const lib: Member = { sideNo: 1, role: 'LIBERO', label: 'L', playerId: 'lib' };
    const r = buildVolleyballCreate(f, [...mk(1, 5), ...mk(2, 6), guest, lib], o); const b = r.body as { sportCode: string; volleyball: Record<string, unknown>; players: Record<string, unknown>[] };
    expect(b.sportCode).toBe('VOLLEYBALL'); expect(b.volleyball).toEqual({ teamSize: 6, mode: 'ROTATION', setsToWin: 2, pointsPerSet: 25, decidingSetPoints: 15, liberoEnabled: true });
    expect(b.players).toContainEqual({ sideNo: 2, role: 'BENCH', guestName: 'Gita' }); expect(b.players).toContainEqual({ sideNo: 1, role: 'LIBERO', playerId: 'lib' });
  });
  test('libero dropped when disabled; duplicates and scorer rejected', () => {
    const lib: Member = { sideNo: 1, role: 'LIBERO', label: 'L', playerId: 'lib' };
    expect((buildVolleyballCreate(defaultForm(), [...mk(1, 5), ...mk(2, 6), lib], o).body as { players: unknown[] }).players).toHaveLength(11);
    expect(buildVolleyballCreate(two, [...mk(1, 1), ...mk(2, 2), { sideNo: 1, role: 'BENCH', label: 'x', playerId: 'p10' }], o).error).toBe('duplicate');
    expect(buildVolleyballCreate(two, [...mk(1, 1), ...mk(2, 2)], { ...o, scorerMode: 'USER' }).error).toBe('scorer');
  });
});
describe('lineup', () => {
  const ps = [1, 2, 3, 4, 5, 6];
  test('assign moves a player instead of duplicating', () => { let l = assign({}, 1, 1); l = assign(l, 2, 1); expect(l[1]).toBeUndefined(); expect(l[2]).toBe(1); });
  test('complete needs six distinct', () => { let l = {}; ps.forEach((p, i) => { l = assign(l, i + 1, p); }); expect(lineupComplete(l)).toBe(true); expect(lineupComplete(assign(l, 1, 2))).toBe(false); });
  test('rotation is clockwise, body is ordered 1..6 with slotNo, libero never offered', () => {
    let l = {}; ps.forEach((p, i) => { l = assign(l, i + 1, p); }); const r = rotate(l); expect(r[1]).toBe(2); expect(r[6]).toBe(1);
    expect(lineupBody(1, 1, l).positions.map((x) => x.slotNo)).toEqual(ps);
    expect(unplaced({ 1: 1 }, [{ slotNo: 1, label: 'a' }, { slotNo: 13, label: 'z', role: 'LIBERO' }, { slotNo: 2, label: 'b' }]).map((s) => s.slotNo)).toEqual([2]);
  });
});

import { mySports, ownFirst } from '../src/features/persona/persona';
describe('own sports order (D-173)', () => {
  test('enrolled, then played, then chosen; own first in switchers', () => {
    const me = { personas: undefined, playedSports: [{ sportCode: 'BADMINTON' }], players: [{ id: 'p', enrolledSports: [{ sportCode: 'VOLLEYBALL' }] }], sportCodes: ['CRICKET'] } as never;
    expect(mySports(me)).toEqual(['VOLLEYBALL', 'BADMINTON', 'CRICKET']);
    expect(ownFirst(['BADMINTON', 'VOLLEYBALL'], mySports(me))).toEqual(['VOLLEYBALL', 'BADMINTON']);
  });
});

import { fitsMatch, membersToTeamBody, teamToMembers, validateTeam } from '../src/features/volleyball/teams';
describe('saved teams (D-178, CC-34)', () => {
  const team = { counts: { starters: 2, bench: 1, libero: 0 }, members: [{ id: '1', role: 'STARTER' as const, playerId: 'a', displayName: 'A', isGuest: false, order: 1 }, { id: '2', role: 'STARTER' as const, isGuest: true, displayName: 'G', order: 2 }, { id: '3', role: 'BENCH' as const, playerId: 'b', displayName: 'B', isGuest: false, order: 3 }] } as never as Parameters<typeof fitsMatch>[0];
  test('team to editor members keeps roles and guests', () => { const ms = teamToMembers(team, 1); expect(ms).toHaveLength(3); expect(ms[1]).toMatchObject({ role: 'STARTER', guestName: 'G' }); expect(ms[2].role).toBe('BENCH'); });
  test('fits by starter count', () => { expect(fitsMatch(team, 2)).toBe(true); expect(fitsMatch(team, 6)).toBe(false); });
  test('body (player id or guest name only) and validation', () => {
    const ms = teamToMembers(team, 1); expect(membersToTeamBody(' Spikers ', 'VOLLEYBALL', ms)).toEqual({ name: 'Spikers', sportCode: 'VOLLEYBALL', members: [{ role: 'STARTER', playerId: 'a' }, { role: 'STARTER', guestName: 'G' }, { role: 'BENCH', playerId: 'b' }] });
    expect(validateTeam('x', ms)).toBe('name'); expect(validateTeam('Spikers', [])).toBe('starters'); expect(validateTeam('Spikers', ms)).toBeNull();
  });
  test('a side is {teamId} or ad-hoc players + saveAsTeam; team sides list no players', () => {
    const two = settle({ ...defaultForm(), teamSize: 2 }); const o = { fun: true, scorerMode: 'SELF' as const, scoringMode: 'QUICK' as const };
    const r = buildVolleyballCreate(two, [{ sideNo: 1, role: 'STARTER', label: 'x', playerId: 'x' }], { ...o, teams: { 2: 'team-2' }, saveAs: { 1: 'Mine' } }).body as { sides: unknown[]; players: { sideNo: number }[]; volleyball: { variant: string } };
    expect(r.sides).toEqual([{ sideNo: 1, saveAsTeam: { name: 'Mine' } }, { sideNo: 2, teamId: 'team-2' }]); expect(r.players.every((p) => p.sideNo === 1)).toBe(true); expect('variant' in r.volleyball).toBe(false);
    expect(buildVolleyballCreate(two, [], { ...o, teams: { 1: 'a', 2: 'b' } }).body).toBeDefined();
  });
});
