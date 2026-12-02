/** Countdown to a session start. Pure so it can be tested; the screen ticks `now`. */
export type Countdown = { kind: 'now' | 'min' | 'hm' | 'days'; d?: number; h?: number; m?: number };
export function countdown(startsAt: string | undefined, now: number = Date.now(), endsAt?: string): Countdown | null {
  if (!startsAt) return null;
  const ms = new Date(startsAt).getTime() - now; if (Number.isNaN(ms)) return null;
  if (ms <= 0) return endsAt && new Date(endsAt).getTime() <= now ? null : { kind: 'now' };
  const mins = Math.ceil(ms / 60000);
  if (mins < 60) return { kind: 'min', m: mins };
  if (mins < 24 * 60) return { kind: 'hm', h: Math.floor(mins / 60), m: mins % 60 };
  return { kind: 'days', d: Math.floor(mins / (24 * 60)) };
}
export const countdownKey = (c: Countdown) => (c.kind === 'now' ? 'home.cdNow' : c.kind === 'min' ? 'home.cdMin' : c.kind === 'hm' ? 'home.cdHm' : c.d === 1 ? 'home.cdDay' : 'home.cdDays');
