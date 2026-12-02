import type { Schemas } from '@kv/api-client';

export type Status = 'PRESENT' | 'ABSENT' | 'EXCUSED';
export type Entry = NonNullable<Schemas['Roster']['entries']>[number];
export const STATUS_ORDER: Status[] = ['PRESENT', 'ABSENT', 'EXCUSED'];
/** Local edits keyed by playerId over server state. */
export const effective = (e: Entry, edits: Record<string, Status>): Status | null => edits[e.playerId!] ?? e.status ?? null;
export function toEntries(roster: Entry[], edits: Record<string, Status>) { return roster.filter((e) => edits[e.playerId!] && edits[e.playerId!] !== e.status).map((e) => ({ playerId: e.playerId!, status: edits[e.playerId!] })); }
export function markAll(roster: Entry[], status: Status = 'PRESENT'): Record<string, Status> { return Object.fromEntries(roster.map((e) => [e.playerId!, status])); }
export function counts(roster: Entry[], edits: Record<string, Status>) {
  const c = { PRESENT: 0, ABSENT: 0, EXCUSED: 0, unmarked: 0 };
  roster.forEach((e) => { const s = effective(e, edits); if (s) c[s]++; else c.unmarked++; });
  return c;
}
/** Trial players first so the coach sees them highlighted at the top; stable otherwise. */
export const sortRoster = (r: Entry[]) => [...r].sort((a, b) => Number(!!b.isTrial) - Number(!!a.isTrial));
/** QR payload scanned by the student app: just the opaque token plus session id (token is bound to the session server-side). */
export const qrPayload = (token: string) => `whistleup://checkin/${token}`;
export function parseQr(data: string): string | null { const m = /^(?:(?:khelveer|whistleup):\/\/checkin\/)?([\w.\-~]{8,512})$/.exec(data.trim()); return m ? m[1] : null; }
/** Seconds until the next token refresh (poll a little before expiry, minimum 5 s). */
export const refreshInMs = (expiresAt: string, now = Date.now()) => Math.max(5000, new Date(expiresAt).getTime() - now - 5000);
