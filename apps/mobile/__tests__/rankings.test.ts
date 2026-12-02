import { buildLeaderboardQuery, changeMark, defaultSport, pinnedMe, podium } from '../src/features/rankings/util';

const e = (rank: number, id = String(rank)) => ({ rank, entityId: id });
describe('rankings util', () => {
  it('builds the query by scope and only applies player filters to player boards', () => {
    const city = { id: 'c1', state: 'Kerala' };
    expect(buildLeaderboardQuery({ type: 'COACH', sportCode: 'VOLLEYBALL', scope: 'CITY', gender: 'FEMALE' }, city)).toMatchObject({ type: 'COACH', scope: 'CITY', cityId: 'c1' });
    expect(buildLeaderboardQuery({ type: 'COACH', sportCode: 'VOLLEYBALL', scope: 'CITY', gender: 'FEMALE' }, city)).not.toHaveProperty('gender');
    expect(buildLeaderboardQuery({ type: 'PLAYER', sportCode: 'VOLLEYBALL', scope: 'STATE', gender: 'FEMALE', ageBand: 'U18' }, city)).toMatchObject({ state: 'Kerala', gender: 'FEMALE', ageBand: 'U18' });
    expect(buildLeaderboardQuery({ type: 'PLAYER', sportCode: 'X', scope: 'INDIA' }, city)).not.toHaveProperty('cityId');
  });
  it('orders the podium 2-1-3 and keeps the rest', () => {
    const r = podium([e(1), e(2), e(3), e(4)]); expect(r.top.map((x) => x.rank)).toEqual([2, 1, 3]); expect(r.rest.map((x) => x.rank)).toEqual([4]);
    expect(podium([e(1)]).top.map((x) => x.rank)).toEqual([1]);
  });
  it('pins me only when outside the loaded list', () => { expect(pinnedMe(e(40, 'm'), [e(1), e(2)])?.rank).toBe(40); expect(pinnedMe(e(2, '2'), [e(1), e(2)])).toBeNull(); expect(pinnedMe(null, [])).toBeNull(); });
  it('marks rank changes and picks the default sport', () => {
    expect(changeMark(3)).toEqual({ text: '▲ 3', tone: 'up' }); expect(changeMark(-1)).toEqual({ text: '▼ 1', tone: 'down' }); expect(changeMark(0).tone).toBe('flat');
    expect(defaultSport(['TENNIS', 'VOLLEYBALL'], [{ code: 'VOLLEYBALL' }, { code: 'CRICKET' }])).toBe('VOLLEYBALL'); expect(defaultSport([], [{ code: 'CRICKET' }])).toBe('CRICKET');
  });
});
