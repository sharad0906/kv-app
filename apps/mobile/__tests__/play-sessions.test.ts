import { eligibleScorers, moveInQueue, myInvite, promotable, queueable } from '../src/features/play/util';

const s = { members: [{ userId: 'm1', displayName: 'Meera', status: 'ACCEPTED', role: 'MEMBER' }, { userId: 'm2', displayName: 'Ravi', status: 'INVITED', role: 'MEMBER' }, { userId: 'm3', displayName: 'Dev', status: 'ACCEPTED', role: 'SCORER' }],
  followers: [{ userId: 'f1', displayName: 'Fan' }, { userId: 'm1', displayName: 'Meera' }] } as never;
describe('session scorer candidates', () => {
  it('accepted members and followers, not playing, no duplicates, no pending invitees', () => {
    expect(eligibleScorers(s, []).map((x) => x.userId).sort()).toEqual(['f1', 'm1', 'm3']);
    expect(eligibleScorers(s, ['m1', undefined]).map((x) => x.userId).sort()).toEqual(['f1', 'm3']);
    expect(eligibleScorers(s, [])[0].kind).toBe('MEMBER');
  });
  it('promotable followers exclude people already in the session', () => { expect(promotable(s).map((f) => f.userId)).toEqual(['f1']); });
});
describe('queue', () => {
  it('moves matches up and down within bounds', () => {
    expect(moveInQueue(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']); expect(moveInQueue(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c']); expect(moveInQueue(['a', 'b'], 'x', 1)).toEqual(['a', 'b']);
  });
  it('only unfinished matches are reorderable', () => { expect(queueable({ status: 'SCHEDULED' } as never)).toBe(true); expect(queueable({ status: 'CONFIRMED' } as never)).toBe(false); });
  it('detects my pending invite and its role', () => {
    expect(myInvite({ me: { memberStatus: 'INVITED', memberRole: 'SCORER' } } as never)).toBe('SCORER'); expect(myInvite({ me: { memberStatus: 'INVITED', memberRole: 'MEMBER' } } as never)).toBe('MEMBER'); expect(myInvite({ me: { memberStatus: 'ACCEPTED' } } as never)).toBeNull();
  });
});
