import { counts, effective, markAll, parseQr, qrPayload, refreshInMs, sortRoster, toEntries } from '../src/features/attendance/util';
import { enqueue, flush, readQueue, type Store } from '../src/lib/offlineQueue';

const mem = (): Store => { const m: Record<string, string> = {}; return { getItem: async (k) => m[k] ?? null, setItem: async (k, v) => { m[k] = v; } }; };
const roster = [{ playerId: 'a', status: 'PRESENT' as const }, { playerId: 'b', status: null }, { playerId: 'c', status: null, isTrial: true }];

describe('roster edits', () => {
  it('merges edits over server state and only sends changes', () => {
    const edits = { a: 'PRESENT' as const, b: 'ABSENT' as const };
    expect(effective(roster[1], edits)).toBe('ABSENT'); expect(toEntries(roster, edits)).toEqual([{ playerId: 'b', status: 'ABSENT' }]);
    expect(counts(roster, edits)).toEqual({ PRESENT: 1, ABSENT: 1, EXCUSED: 0, unmarked: 1 });
  });
  it('marks all present and puts trial players first', () => { expect(Object.values(markAll(roster))).toEqual(['PRESENT', 'PRESENT', 'PRESENT']); expect(sortRoster(roster)[0].playerId).toBe('c'); });
});
describe('qr', () => {
  it('round-trips and rejects junk', () => { expect(parseQr(qrPayload('abc.DEF-123456'))).toBe('abc.DEF-123456'); expect(parseQr('abc.DEF-123456')).toBe('abc.DEF-123456'); expect(parseQr('https://x.y/z')).toBeNull(); expect(parseQr('short')).toBeNull(); });
  it('refreshes before expiry, never faster than 5 s', () => { const now = Date.parse('2026-12-02T10:00:00Z'); expect(refreshInMs('2026-12-02T10:01:00Z', now)).toBe(55000); expect(refreshInMs('2026-12-02T10:00:01Z', now)).toBe(5000); });
});
describe('offline queue', () => {
  it('keeps one pending save per session (latest wins)', async () => {
    const s = mem(); await enqueue({ key: '1', sessionId: 'x', entries: [], at: 1 }, s); await enqueue({ key: '2', sessionId: 'x', entries: [], at: 2 }, s); await enqueue({ key: '3', sessionId: 'y', entries: [], at: 3 }, s);
    expect((await readQueue(s)).map((i) => i.key)).toEqual(['2', '3']);
  });
  it('replays in order, drops permanent errors, stops on network failure', async () => {
    const s = mem(); for (const k of ['1', '2', '3']) await enqueue({ key: k, sessionId: k, entries: [], at: 1 }, s);
    const r = await flush(async (i) => (i.key === '1' ? 'ok' : i.key === '2' ? 'drop' : 'retry'), s);
    expect([r.sent.length, r.dropped.length, r.left.map((i) => i.key)]).toEqual([1, 1, ['3']]);
    expect((await readQueue(s)).map((i) => i.key)).toEqual(['3']);
  });
});
