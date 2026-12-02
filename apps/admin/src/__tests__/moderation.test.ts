import { describe, expect, it } from 'vitest';
import { canSearch, groupDemand, reportDecision, reviewDecision, stars, suspendBody } from '../lib/moderation';

describe('moderation rules', () => {
  it('requires a note to hide a review but not to publish', () => {
    expect(reviewDecision('HIDDEN', ' ').error).toMatch(/note is required/); expect(reviewDecision('HIDDEN', 'abusive').body).toEqual({ status: 'HIDDEN', note: 'abusive' }); expect(reviewDecision('PUBLISHED', '').body).toEqual({ status: 'PUBLISHED' });
  });
  it('requires an action description or allows dismiss without one', () => { expect(reportDecision('ACTIONED', '').error).toBeTruthy(); expect(reportDecision('DISMISSED', '').body).toEqual({ status: 'DISMISSED' }); });
  it('requires a reason to suspend', () => { expect(suspendBody(true, 'x').error).toBe('A reason is required'); expect(suspendBody(true, 'fraud').body).toEqual({ suspended: true, reason: 'fraud' }); });
  it('search needs 2+ chars; stars render', () => { expect(canSearch('a')).toBe(false); expect(canSearch(' ab ')).toBe(true); expect(stars(4)).toBe('★★★★☆'); });
  it('groups sport demand by sport, largest first', () => {
    const g = groupDemand([{ sport: 'Padel', cityId: 'a', count: 2 }, { sport: 'Squash', cityId: 'a', count: 5 }, { sport: 'Padel', cityId: 'b', count: 4 }], (id) => (id === 'a' ? 'Kochi' : 'Pune'));
    expect(g.map((x) => [x.sport, x.total])).toEqual([['Squash', 5], ['Padel', 6]].reverse().sort((a, b) => (b[1] as number) - (a[1] as number))); expect(g[0].cities[0]).toEqual({ city: 'Pune', count: 4 });
  });
});
