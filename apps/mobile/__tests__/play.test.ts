import { bareBody, buildCreate, classifyQuery, gamesLabel, hoursLeft, inviteShareText, mergeFeed, momentBanner, otherSlots, playerIdFromQr, pointWinnerFor, primaryAction, rallyBody, sideName, validPhone } from '../src/features/play/util';

const slots = [
  { sideNo: 1, slotNo: 1, playerId: 'a', displayName: 'Asha', status: 'ACCEPTED', parentApproval: 'NOT_REQUIRED' },
  { sideNo: 2, slotNo: 1, playerId: 'b', displayName: 'Ravi', status: 'ACCEPTED', parentApproval: 'NOT_REQUIRED' },
] as never;

describe('rally entry', () => {
  it('derives the point winner from result and hitter', () => {
    expect(pointWinnerFor('WINNER', 1)).toBe(1); expect(pointWinnerFor('UNFORCED_ERROR', 1)).toBe(2); expect(pointWinnerFor('FORCED_ERROR', 2)).toBe(1); expect(pointWinnerFor('SERVICE_FAULT', 2)).toBe(1);
  });
  it('2 taps build a rally body', () => {
    expect(rallyBody(slots, 'a', 'WINNER')).toEqual({ lastHitterPlayerId: 'a', result: 'WINNER', pointWinnerSide: 1 });
    expect(rallyBody(slots, 'a', 'UNFORCED_ERROR')?.pointWinnerSide).toBe(2);
  });
  it('service fault defaults the hitter to the server; others need a hitter', () => {
    expect(rallyBody(slots, undefined, 'SERVICE_FAULT', { serverPlayerId: 'b' })).toMatchObject({ lastHitterPlayerId: 'b', pointWinnerSide: 1 });
    expect(rallyBody(slots, undefined, 'WINNER')).toBeNull();
    expect(rallyBody(slots, 'zzz', 'WINNER')).toBeNull();
  });
  it('bare point is just the side', () => { expect(bareBody(2)).toEqual({ pointWinnerSide: 2 }); });
  it('banners', () => {
    expect(momentBanner({ matchPointSide: 1, gamePointSide: 1, matchOver: false })).toBe('MATCH_POINT');
    expect(momentBanner({ gamePointSide: 2, matchOver: false })).toBe('GAME_POINT');
    expect(momentBanner({ gamePointSide: 2, matchOver: true })).toBeNull();
  });
});

describe('labels', () => {
  it('names and games', () => { expect(sideName(slots, 1)).toBe('Asha'); expect(sideName(slots, 2)).toBe('Ravi'); expect(gamesLabel([{ gameNo: 1, side1: 21, side2: 18 }, { gameNo: 2, side1: 19, side2: 21 }] as never)).toBe('21-18  19-21'); });
  it('deadline hours', () => { const n = Date.parse('2026-12-01T00:00:00Z'); expect(hoursLeft('2026-12-01T05:10:00Z', n)).toBe(6); expect(hoursLeft('2026-11-30T00:00:00Z', n)).toBeNull(); expect(hoursLeft(null, n)).toBeNull(); });
});

describe('commentary merge', () => {
  const line = (seq: number, text = 'x') => ({ seq, kind: 'RALLY', tone: 'NEUTRAL', text }) as never;
  it('appends, dedupes, sorts and removes retracted lines', () => {
    const a = mergeFeed([], { items: [line(1), line(2)], retractedSeqs: [] });
    const b = mergeFeed(a, { items: [line(2, 'again'), line(3)], retractedSeqs: [1] });
    expect(b.map((x) => x.seq)).toEqual([2, 3]); expect(b[0].text).toBe('again');
  });
});

describe('setup', () => {
  it('slots by category', () => { expect(otherSlots('SINGLES')).toHaveLength(1); expect(otherSlots('DOUBLES').map((s) => s.sideNo)).toEqual([1, 2, 2]); });
  it('classifies queries', () => {
    expect(classifyQuery('98765 43210')).toBe('PHONE'); expect(classifyQuery('Asha')).toBe('NAME'); expect(classifyQuery('a')).toBe('TOO_SHORT');
    expect(classifyQuery('3f2504e0-4f89-41d3-9a0c-0305e82c3301')).toBe('PLAYER_ID');
  });
  it('phone and QR parsing', () => { expect(validPhone('+91 98765 43210')).toBe(true); expect(validPhone('12345')).toBe(false); expect(playerIdFromQr('whistleup://players/3f2504e0-4f89-41d3-9a0c-0305e82c3301')).toBe('3f2504e0-4f89-41d3-9a0c-0305e82c3301'); expect(playerIdFromQr('nope')).toBeNull(); });
  const base = { sportCode: 'BADMINTON', category: 'SINGLES' as const, format: 'BEST_OF_3' as const, pointsPerGame: 21 as const, deuce: true, fun: true, scorerMode: 'SELF' as const };
  it('builds a create body with an invite or player', () => {
    const r = buildCreate({ ...base, picks: [{ sideNo: 2, invitePhone: '9876543210', inviteName: 'Dev', label: 'Dev' }] });
    expect(r.body?.players).toEqual([{ sideNo: 2, invitePhone: '9876543210', inviteName: 'Dev' }]); expect(r.body?.scorerMode).toBe('SELF');
    expect(buildCreate({ ...base, picks: [{ sideNo: 2, playerId: 'p', label: 'P' }] }).body?.players?.[0]).toEqual({ sideNo: 2, playerId: 'p' });
  });
  it('flags missing players and scorer', () => {
    expect(buildCreate({ ...base, category: 'DOUBLES', picks: [{ sideNo: 2, playerId: 'p', label: 'P' }] }).error).toBe('players');
    expect(buildCreate({ ...base, scorerMode: 'USER', picks: [{ sideNo: 2, playerId: 'p', label: 'P' }] }).error).toBe('scorer');
    expect(buildCreate({ ...base, scorerMode: 'USER', scorer: { sideNo: 1, label: 'S', userId: 'u1' }, picks: [{ sideNo: 2, playerId: 'p', label: 'P' }] }).body?.scorerUserId).toBe('u1');
  });
  it('share text carries the link', () => { expect(inviteShareText('https://x/y', 'Asha')).toContain('https://x/y'); });
});

describe('hub action', () => {
  const m = (o: object) => ({ status: 'SCHEDULED', ready: true, me: {}, ...o }) as never;
  it('picks the primary action', () => {
    expect(primaryAction(m({ ready: false, me: { needsMyAction: true } }))).toBe('ACCEPT');
    expect(primaryAction(m({ me: { canScore: true } }))).toBe('START');
    expect(primaryAction(m({ status: 'LIVE', me: { canScore: true } }))).toBe('SCORE');
    expect(primaryAction(m({ status: 'LIVE' }))).toBe('WATCH');
    expect(primaryAction(m({ status: 'SUBMITTED', me: { canConfirm: true } }))).toBe('CONFIRM');
    expect(primaryAction(m({ status: 'CONFIRMED' }))).toBe('NONE');
  });
});

import { canAcceptEntry, entriesOpen, h2hRecord, myEntry, pctText, sideLabel } from '../src/features/play/util';
describe('tournaments', () => {
  const entry = { id: 'e1', category: 'DOUBLES', status: 'PENDING_PARTNER', players: [{ playerId: 'a', displayName: 'A' }, { playerId: 'b', displayName: 'B' }] } as never;
  it('only the invited partner can accept a pending pairing', () => {
    expect(canAcceptEntry(entry, ['b'])).toBe(true); expect(canAcceptEntry(entry, ['a'])).toBe(false);
    expect(canAcceptEntry({ ...(entry as object), status: 'CONFIRMED' } as never, ['b'])).toBe(false);
  });
  it('finds my entry and ignores withdrawn ones', () => {
    expect(myEntry([entry], 'DOUBLES', ['a'])?.id).toBe('e1'); expect(myEntry([{ ...(entry as object), status: 'WITHDRAWN' } as never], 'DOUBLES', ['a'])).toBeUndefined(); expect(myEntry([entry], 'SINGLES', ['a'])).toBeUndefined();
  });
  it('join opens only while entries are open', () => { expect(entriesOpen({ status: 'ENTRIES_OPEN' })).toBe(true); expect(entriesOpen({ status: 'LIVE' })).toBe(false); });
  it('placeholder knockout slots read TBD', () => {
    expect(sideLabel({ slots: [{ sideNo: 1, playerId: 'a', displayName: 'Asha' }] } as never, 1, 'TBD')).toBe('Asha'); expect(sideLabel({ slots: [] } as never, 2, 'TBD')).toBe('TBD');
  });
  it('formats stats', () => { expect(pctText(0.667)).toBe('67%'); expect(pctText(null)).toBe('–'); expect(h2hRecord({ wins: 2, losses: 1 })).toBe('2-1'); });
});

it('friend scorer needs the userId from the lookup', () => {
  const b = { sportCode: 'BADMINTON', category: 'SINGLES' as const, format: 'BEST_OF_3' as const, pointsPerGame: 21 as const, deuce: true, fun: true, scorerMode: 'USER' as const, picks: [{ sideNo: 2 as const, playerId: 'p', label: 'P' }] };
  expect(buildCreate({ ...b, scorer: { sideNo: 1, label: 'S', userId: 'u9' } }).body?.scorerUserId).toBe('u9'); expect(buildCreate(b).error).toBe('scorer');
});

import { canScoreMatch } from '../src/features/play/util';
it('either player on a self-scored ready match can start and score', () => {
  const m = (o: object) => ({ status: 'SCHEDULED', ready: true, scorer: { mode: 'SELF' }, me: { sideNo: 2 }, ...o }) as never;
  expect(canScoreMatch(m({}))).toBe(true); expect(primaryAction(m({}))).toBe('START'); expect(primaryAction(m({ status: 'LIVE' }))).toBe('SCORE');
  expect(canScoreMatch(m({ ready: false }))).toBe(false); expect(canScoreMatch(m({ scorer: { mode: 'USER' } }))).toBe(false); expect(canScoreMatch(m({ me: {} }))).toBe(false);
});

import { matchWhen, matchContext, sortMatches } from '../src/features/play/util';
it('match card date, context and ordering', () => {
  expect(matchWhen({ status: 'SCHEDULED', scheduledAt: '2026-12-14T19:00:00' })).toBe('Mon 14 Dec · 7:00 PM');
  expect(matchWhen({ status: 'CONFIRMED', endedAt: '2026-12-12T10:00:00' })).toBe('Played 12 Dec');
  expect(matchWhen({ status: 'SCHEDULED', createdAt: '2026-12-12T15:40:00' })).toBe('Created Sat 12 Dec \u00b7 3:40 PM');
  expect(matchWhen({ status: 'LIVE', startedAt: '2026-12-12T15:42:00' })).toBe('Live \u00b7 started 3:42 PM');
  expect(matchWhen({ status: 'LIVE' })).toBe('');
  expect(matchContext({ competitionName: 'Kochi Open', roundName: 'QF' })).toBe('Kochi Open · QF'); expect(matchContext({ sessionName: 'Sunday doubles' })).toBe('Sunday doubles');
  const r = sortMatches([{ status: 'CONFIRMED', endedAt: '2026-12-01T00:00:00' }, { status: 'LIVE' }, { status: 'SCHEDULED', scheduledAt: '2026-12-20T00:00:00' }, { status: 'SCHEDULED', scheduledAt: '2026-12-14T00:00:00' }, { status: 'CONFIRMED', endedAt: '2026-12-10T00:00:00' }]);
  expect(r.map((x) => x.status + (x.scheduledAt ?? x.endedAt ?? '').slice(5, 10))).toEqual(['SCHEDULED12-14', 'SCHEDULED12-20', 'LIVE', 'CONFIRMED12-10', 'CONFIRMED12-01']);
});

import { visibilityOf, visibilityCapped, isPrivateError, defaultVisibility, buildCreate as bc } from '../src/features/play/util';
it('visibility defaults, cap and private error', () => {
  expect(defaultVisibility).toBe('FOLLOWERS'); expect(visibilityOf({ visibility: 'PUBLIC', effectiveVisibility: 'FOLLOWERS' })).toBe('FOLLOWERS');
  expect(visibilityCapped({ visibility: 'PUBLIC', effectiveVisibility: 'FOLLOWERS' })).toBe(true); expect(visibilityCapped({ visibility: 'PRIVATE', effectiveVisibility: 'PRIVATE' })).toBe(false);
  expect(isPrivateError('NOT_FOUND')).toBe(true); expect(isPrivateError('X')).toBe(false); void bc;
});

import { liveToWatch, scoringNow } from '../src/features/play/util';
it('live strip leaves out my matches; resume card finds the one I score', () => {
  const L = (id: string, me?: object, extra?: object) => ({ id, status: 'LIVE', ready: true, scorer: { mode: 'SELF' }, me, ...extra }) as never;
  const items = [L('a', { sideNo: 1 }), L('b', { isScorer: true }), L('c', {}), L('d', undefined), L('e', {})];
  expect(liveToWatch(items, ['e']).map((m: { id: string }) => m.id)).toEqual(['c', 'd']);
  expect(scoringNow([L('c', {}), L('b', { isScorer: true, canScore: true })])).toMatchObject({ id: 'b' }); expect(scoringNow([L('c', {})])).toBeUndefined();
  const r = sortMatches([{ status: 'SCHEDULED', scheduledAt: '2026-12-14T00:00:00' }, { status: 'CONFIRMED', endedAt: '2026-12-01T00:00:00' }, { status: 'LIVE' }], true);
  expect(r.map((x) => x.status)).toEqual(['LIVE', 'SCHEDULED', 'CONFIRMED']);
});

import { memberChips, waitingFor, startBlocked } from '../src/features/play/util';
it('session members as chips, waiting names, blocked start, userId picks', () => {
  const s = { members: [{ userId: 'a', displayName: 'Asha', status: 'INVITED', role: 'MEMBER' }, { userId: 'b', displayName: 'Bo', status: 'ACCEPTED', role: 'MEMBER' }, { userId: 'c', displayName: 'Cy', status: 'DECLINED', role: 'MEMBER' }, { userId: 'me', displayName: 'Me', status: 'ACCEPTED', role: 'MEMBER' }, { userId: 'd', displayName: 'Di', status: 'ACCEPTED', role: 'SCORER' }] } as never;
  expect(memberChips(s, 'me').map((c) => `${c.label}${c.pending ? '?' : ''}`)).toEqual(['Bo', 'Asha?']); expect(memberChips(s, 'me', ['b']).map((c) => c.userId)).toEqual(['a']);
  expect(waitingFor({ slots: [{ status: 'ACCEPTED', displayName: 'X' }, { status: 'INVITED', displayName: 'Asha' }, { status: 'INVITED', invitePhoneMasked: '98xxxx' }] })).toEqual(['Asha', '98xxxx']);
  expect(startBlocked({ status: 'SCHEDULED', ready: false, me: { isCreator: true } } as never)).toBe(true); expect(startBlocked({ status: 'SCHEDULED', ready: true, me: { isCreator: true } } as never)).toBe(false);
  const r = buildCreate({ sportCode: 'BADMINTON', category: 'SINGLES', format: 'SINGLE_GAME', pointsPerGame: 11, deuce: true, fun: true, picks: [{ sideNo: 2, userId: 'u1', playerId: 'p1', label: 'X' }], scorerMode: 'SELF', inSession: true });
  expect((r.body as { players: object[] }).players).toEqual([{ sideNo: 2, userId: 'u1' }]);
});

import { liveMeta, liveRows, liveContext } from '../src/features/play/util';
it('live card: context, meta line and leading row', () => {
  expect(liveContext({})).toBe('Friendly'); expect(liveContext({ competitionName: 'Kochi Open', roundName: 'QF' })).toBe('Kochi Open · QF'); expect(liveContext({ sessionName: 'Sunday' })).toBe('Sunday');
  const now = new Date('2026-12-12T20:00:00');
  expect(liveMeta({ startedAt: '2026-12-12T15:41:00', format: 'BEST_OF_3', pointsPerGame: 21, venueName: 'Indoor Hall', cityName: 'Kochi' }, now)).toBe('Today 3:41 PM | Best of 3 · 21 | Indoor Hall, Kochi');
  expect(liveMeta({ startedAt: '2026-12-10T15:41:00', format: 'SINGLE_GAME', pointsPerGame: 11 }, now)).toBe('Thu 10 Dec · 3:41 PM | 1 game · 11');
  const r = liveRows({ slots: [{ sideNo: 1, displayName: 'A B', playerId: 'a' }, { sideNo: 2, displayName: 'C D', playerId: 'c' }], games: [{ side1: 21, side2: 15 }, { side1: 7, side2: 9 }], gamesWon: { side1: 1, side2: 0 } } as never);
  expect(r.map((x) => [x.gamesWon, x.current, x.lead])).toEqual([[1, 7, false], [0, 9, true]]);
});
