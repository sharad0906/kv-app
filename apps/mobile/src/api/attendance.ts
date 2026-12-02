import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { track } from '../lib/analytics';
import { unwrap } from '@kv/api-client';
import { api, errorCode } from '../lib/api';
import { flush, enqueue, type QueuedAttendance, type SendResult } from '../lib/offlineQueue';
import { uuid } from '../lib/time';

export const useRoster = (sessionId?: string) => useQuery({ queryKey: ['roster', sessionId], enabled: !!sessionId, queryFn: async () => unwrap(await api.GET('/sessions/{sessionId}/roster', { params: { path: { sessionId: sessionId! } } })) });
const put = async (i: Pick<QueuedAttendance, 'sessionId' | 'entries' | 'key'>) => unwrap(await api.PUT('/sessions/{sessionId}/attendance', { params: { path: { sessionId: i.sessionId }, header: { 'Idempotency-Key': i.key } }, body: { entries: i.entries } }));
/** Replays queued saves; permanent errors (window closed, forbidden, validation) are dropped, network errors retried later. */
export const replayQueue = () => flush(async (i): Promise<SendResult> => {
  try { await put(i); return 'ok'; } catch (e) { return errorCode(e) === 'NETWORK' || errorCode(e) === 'INTERNAL' ? 'retry' : 'drop'; }
});
export type SaveOutcome = { kind: 'saved'; roster: Awaited<ReturnType<typeof put>> } | { kind: 'queued' };
export function useSaveAttendance(sessionId: string) {
  const qc = useQueryClient();
  return useMutation<SaveOutcome, Error, QueuedAttendance['entries']>({
    mutationFn: async (entries) => {
      const item = { key: uuid(), sessionId, entries };
      try { return { kind: 'saved', roster: await put(item) }; } catch (e) {
        if (errorCode(e) === 'NETWORK') { await enqueue({ ...item, at: Date.now() }); return { kind: 'queued' }; }
        throw e;
      }
    },
    onSuccess: (r) => { if (r.kind === 'saved') track('attendance_marked'); if (r.kind === 'saved') qc.setQueryData(['roster', sessionId], r.roster); void qc.invalidateQueries({ queryKey: ['coach', 'dashboard'] }); },
  });
}
export const useSessionQr = (sessionId?: string) => useQuery({
  queryKey: ['qr', sessionId], enabled: !!sessionId, queryFn: async () => unwrap(await api.GET('/sessions/{sessionId}/qr', { params: { path: { sessionId: sessionId! } } })),
  refetchInterval: (q) => (q.state.data?.expiresAt ? Math.max(5000, new Date(q.state.data.expiresAt).getTime() - Date.now() - 5000) : 5000),
});
export const useCheckin = () => useMutation({
  mutationFn: async (b: { token: string; playerId: string }) => { unwrap(await api.POST('/sessions/checkin', { params: { header: { 'Idempotency-Key': uuid() } }, body: b })); return true; },
});
