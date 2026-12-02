export type QueuedAttendance = { key: string; sessionId: string; entries: { playerId: string; status: 'PRESENT' | 'ABSENT' | 'EXCUSED' }[]; at: number };
const KEY = 'kv.attendance.queue';
export type Store = { getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void> };
// loaded lazily so unit tests (and web SSR) don't need the native module
const as = () => (require('@react-native-async-storage/async-storage') as { default: Store }).default;
export const defaultStore: Store = { getItem: (k) => as().getItem(k), setItem: (k, v) => as().setItem(k, v) };

export async function readQueue(store: Store = defaultStore): Promise<QueuedAttendance[]> {
  try { return JSON.parse((await store.getItem(KEY)) ?? '[]') as QueuedAttendance[]; } catch { return []; }
}
/** One pending save per session: a newer save for the same session replaces the older one (last write wins, new idempotency key). */
export async function enqueue(item: QueuedAttendance, store: Store = defaultStore): Promise<QueuedAttendance[]> {
  const q = [...(await readQueue(store)).filter((x) => x.sessionId !== item.sessionId), item];
  await store.setItem(KEY, JSON.stringify(q)); return q;
}
export type SendResult = 'ok' | 'drop' | 'retry';
/**
 * Replay in order. 'ok' and 'drop' (permanent 4xx such as a closed window) leave the queue; 'retry' (network) stops the replay
 * and keeps the remainder. Returns what was sent / dropped so the UI can tell the coach.
 */
export async function flush(send: (i: QueuedAttendance) => Promise<SendResult>, store: Store = defaultStore): Promise<{ sent: QueuedAttendance[]; dropped: QueuedAttendance[]; left: QueuedAttendance[] }> {
  const q = await readQueue(store); const sent: QueuedAttendance[] = []; const dropped: QueuedAttendance[] = []; let i = 0;
  for (; i < q.length; i++) {
    const r = await send(q[i]);
    if (r === 'retry') break;
    (r === 'ok' ? sent : dropped).push(q[i]);
  }
  const left = q.slice(i); await store.setItem(KEY, JSON.stringify(left));
  return { sent, dropped, left };
}
