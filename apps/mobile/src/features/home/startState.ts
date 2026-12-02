import type { Schemas } from '@kv/api-client';

export type StartState = { stage: 0 | 1 | 2 | 3; pct: number; steps: { key: 'profile' | 'venue' | 'batch' | 'verify'; done: boolean; href: string }[] };
/** Pure: derive verification stage (0 draft, 1 submitted, 2 verified, 3 live with batches) and checklist from coach data. */
export function startState(self: Schemas['CoachSelf'] | null | undefined, venues: number, batches: number): StartState {
  const sports = self?.sports ?? []; const verified = sports.some((x) => x.status === 'VERIFIED'); const submitted = verified || sports.some((x) => x.status === 'SUBMITTED');
  const profile = !!self && (self.completenessPct ?? 0) >= 80 && sports.length > 0;
  const stage = (verified && batches > 0 ? 3 : verified ? 2 : submitted ? 1 : 0) as 0 | 1 | 2 | 3;
  const steps = [
    { key: 'profile' as const, done: profile, href: '/coach-onboarding/1' }, { key: 'venue' as const, done: venues > 0, href: '/venues/new' },
    { key: 'batch' as const, done: batches > 0, href: '/batches/new' }, { key: 'verify' as const, done: submitted, href: '/coach-onboarding/5' },
  ];
  return { stage, pct: Math.round((steps.filter((x) => x.done).length / steps.length) * 100), steps };
}

