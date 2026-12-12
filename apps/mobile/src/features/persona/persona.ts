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
export function boardSports(type: 'PROGRESS' | 'PLAYER' | 'COACH' | 'ACADEMY', all: string[], enrolled: string[], played: string[]): string[] {
  const own = type === 'PROGRESS' ? enrolled : type === 'PLAYER' ? played : [];
  const okOwn = own.filter((c) => all.includes(c)); return okOwn.length ? okOwn : all;
}
/** Keep the current sport if allowed, else the first allowed one. */
export const settleSport = (current: string | undefined, allowed: string[]) => (current && allowed.includes(current) ? current : allowed[0]);
