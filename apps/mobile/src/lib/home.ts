import type { Schemas } from '@kv/api-client';
/** Landing route for a role group */
export function homeFor(role?: Schemas['Role'] | null): '/(coach)/dashboard' | '/(student)/home' {
  if (role === 'COACH') return '/(coach)/dashboard';
  return '/(student)/home';
}
