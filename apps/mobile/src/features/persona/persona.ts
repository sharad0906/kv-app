import type { Schemas } from '@kv/api-client';

export type View = 'TRAINING' | 'PLAYING';
type MeLike = Pick<Schemas['Me'], 'personas' | 'playedSports' | 'players'> | null | undefined;

/** D-91: personas are derived. Student = has enrolled sports; Player = has played matches or chose Player at onboarding. */
export function personasOf(me: MeLike): { student: boolean; player: boolean } {
  const enrolled = enrolledCodes(me).length > 0;
  return { student: me?.personas?.student ?? enrolled, player: me?.personas?.player ?? (me?.playedSports?.length ?? 0) > 0 };
}
/** Sport codes the person trains in (enrolments). Optionally limited to one player. */
export function enrolledCodes(me: MeLike, playerId?: string | null): string[] {
  const ps = (me?.players ?? []).filter((p) => !playerId || p.id === playerId);
  return [...new Set(ps.flatMap((p) => (p.enrolledSports ?? []).map((e) => e.sportCode)))].filter(Boolean) as string[];
}
/** D-173: the person's own sports in default order: enrolled, then played, then chosen at onboarding. */
export const mySports = (me: (MeLike & { sportCodes?: string[] | null }) | null | undefined): string[] => [...new Set([...enrolledCodes(me), ...playedCodes(me), ...((me?.sportCodes ?? []) as string[])])];
/** Own sports first (in D-173 order), the rest keep their order. */
export const ownFirst = (codes: string[], mine: string[]): string[] => [...mine.filter((c) => codes.includes(c)), ...codes.filter((c) => !mine.includes(c))];
/** Sport codes the person plays matches in. */
export const playedCodes = (me: MeLike): string[] => [...new Set((me?.playedSports ?? []).map((s) => s.sportCode))];

/** Which Home view opens: the remembered one when it still applies, the only persona, else whichever event is sooner (training wins ties). */
export function pickView(p: { student: boolean; player: boolean }, remembered: View | null | undefined, nextSessionAt?: string | null, nextMatchAt?: string | null): View {
  if (p.player && !p.student) return 'PLAYING';
  if (p.student && !p.player) return 'TRAINING';
  if (remembered === 'TRAINING' || remembered === 'PLAYING') return remembered;
  if (nextMatchAt && (!nextSessionAt || Date.parse(nextMatchAt) < Date.parse(nextSessionAt))) return 'PLAYING';
  return 'TRAINING';
}
/** Earliest upcoming moment among my matches: a LIVE one counts as now. */
export function nextMatchAt(items: Pick<Schemas['Match'], 'status' | 'scheduledAt' | 'createdAt'>[] | undefined, now = Date.now()): string | null {
  let best: number | null = null;
  for (const m of items ?? []) {
    if (m.status !== 'LIVE' && m.status !== 'SCHEDULED') continue;
    const at = m.status === 'LIVE' ? now : Date.parse(m.scheduledAt ?? m.createdAt ?? ''); if (Number.isNaN(at)) continue; if (best === null || at < best) best = at;
  }
  return best === null ? null : new Date(best).toISOString();
}
/** Sports selectable on a board: Progress over enrolled sports, Players over played sports; neither persona -> browse all. */
/** Sports a leaderboard type may show. Own sports = enrolled, then played, then the sports chosen at onboarding (Me.sportCodes).
 * PROGRESS uses enrolled sports, else chosen; COACH/ACADEMY/PLAYER use own sports, else every sport. PLAYER boards only exist for
 * PLAYER_BOARD_SPORTS (match scoring: badminton and volleyball): other sports show a 'coming soon' state, never someone else's sport. */
export const PLAYER_BOARD_SPORTS = ['BADMINTON', 'VOLLEYBALL'];
export function boardSports(type: 'PROGRESS' | 'PLAYER' | 'COACH' | 'ACADEMY', all: string[], enrolled: string[], played: string[], chosen: string[] = []): string[] {
  const ok = (xs: string[]) => [...new Set(xs)].filter((c) => all.includes(c));
  if (type === 'PROGRESS') { const e = ok(enrolled); return e.length ? e : ok(chosen).length ? ok(chosen) : all; }
  const own = ok(type === 'PLAYER' ? [...played, ...enrolled, ...chosen] : [...enrolled, ...played, ...chosen]); return own.length ? own : all;
}
/** Keep the current sport if allowed, else the first allowed one. */
export const settleSport = (current: string | undefined, allowed: string[]) => (current && allowed.includes(current) ? current : allowed[0]);

const IST = 330 * 60_000; const DAY = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const t12 = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
type Slot = { weekday: number; startTime: string };
/** "Tue 7:00 AM · Thu 6:00 AM" from a batch's weekly schedule (ISO weekdays). */
export const scheduleLine = (sched?: Slot[]): string => [...(sched ?? [])].sort((a, b) => a.weekday - b.weekday || a.startTime.localeCompare(b.startTime)).map((x) => `${DAY[x.weekday] ?? ''} ${t12(x.startTime)}`).join(' · ');
/** Next weekly slot after now (IST): "Today · 7:00 AM", "Tomorrow · ..." or "Thu · 6:00 AM". */
export function nextSlotLabel(sched: Slot[] | undefined, nowMs = Date.now()): string | null {
  if (!sched?.length) return null; const n = new Date(nowMs + IST); const nowMin = n.getUTCHours() * 60 + n.getUTCMinutes(); const today = ((n.getUTCDay() + 6) % 7) + 1;
  for (let off = 0; off < 8; off++) {
    const wd = ((today - 1 + off) % 7) + 1; const times = sched.filter((x) => x.weekday === wd).map((x) => x.startTime).sort();
    const hit = times.find((tm) => off > 0 || Number(tm.slice(0, 2)) * 60 + Number(tm.slice(3, 5)) > nowMin); if (!hit) continue;
    return `${off === 0 ? 'Today' : off === 1 ? 'Tomorrow' : DAY[wd]} · ${t12(hit)}`;
  }
  return null;
}
/** "Starts on 24 Aug" when the batch has not started yet, else null. */
export function startsOnLabel(startDate?: string | null, todayIso = new Date(Date.now() + IST).toISOString().slice(0, 10)): string | null {
  if (!startDate || startDate <= todayIso) return null; return new Date(`${startDate}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}
export const UNLOCK_SESSIONS = 4;
