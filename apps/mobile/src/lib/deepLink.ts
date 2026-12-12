/**
 * Map a notification deepLink (whistleup:// or legacy khelveer://) to an in-app route. Whitelist only: unknown targets return null
 * (the inbox stays put) so a crafted link can never navigate anywhere unexpected.
 */
export function routeForDeepLink(link?: string | null): string | null {
  if (!link) return null;
  const m = /^(?:khelveer|whistleup):\/\/([a-z-]+)(?:\/([\w-]+))?(?:\/([\w-]+))?/i.exec(link.trim()); if (!m) return null;
  const [, area, id, sub] = m; const uuid = id && /^[\w-]{1,64}$/.test(id) ? id : undefined;
  switch (area.toLowerCase()) {
    case 'sessions': case 'bookings': case 'payments': case 'attendance': return '/sessions';
    case 'coaches': return uuid ? (sub === 'trial' ? `/coaches/${uuid}/trial` : `/coaches/${uuid}`) : '/discover';
    case 'enrol': return uuid ? `/enrol/${uuid}` : null;
    case 'pay': return uuid ? `/pay/${uuid}` : null;
    case 'verification': return '/coach-onboarding/status';
    case 'batches': return uuid ? `/batches/${uuid}` : '/batches/list';
    case 'rankings': return '/rankings';
    case 'matches': return uuid ? (sub === 'live' ? `/match/${uuid}/live` : sub === 'confirm' ? `/match/${uuid}/confirm` : `/match/${uuid}`) : '/play';
    case 'match-invite': return uuid ? `/match/invite/${uuid}` : null;
    case 'notifications': return '/notifications';
    case 'family': return '/profile';
    default: return null;
  }
}
