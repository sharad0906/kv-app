import type { Schemas } from '@kv/api-client';
/** Landing route for a role group */
export function homeFor(role?: Schemas['Role'] | null): '/(coach)/dashboard' | '/(student)/home' | '/(academy)/home' {
  if (role === 'COACH') return '/(coach)/dashboard';
  if (role === 'ACADEMY_ADMIN') return '/(academy)/home';
  return '/(student)/home';
}
