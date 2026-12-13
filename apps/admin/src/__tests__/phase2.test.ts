import { describe, expect, it } from 'vitest';
import { addScorer, canRequestContact, contactLabel, NEXT, buildCompetition, canGenerate, confirmedCount, emptyFilters, emptyForm, parseIds, resolveBody, selectorQuery } from '../lib/phase2';
import { allowedHrefs, canUseConsole, landingFor } from '../lib/auth';

const hrefs = ['/verification', '/academies', '/tournaments', '/disputes', '/selector-approvals', '/selector'];
describe('tournament builder', () => {
  it('needs a name and a category', () => {
    expect(buildCompetition({ ...emptyForm(), name: 'ab' }).error).toMatch(/Name/);
    const f = emptyForm(); f.name = 'City Open'; f.cats.SINGLES.on = false; expect(buildCompetition(f).error).toMatch(/category/);
  });
  it('builds a body with only chosen categories and filled fields', () => {
    const f = emptyForm(); f.name = ' City Open '; f.cats.DOUBLES.on = true; f.cats.DOUBLES.fixtureType = 'ROUND_ROBIN'; f.cats.DOUBLES.maxEntries = '8';
    const b = buildCompetition(f).body!; expect(b.name).toBe('City Open'); expect(b.categories.map((c) => c.category)).toEqual(['SINGLES', 'DOUBLES']);
    expect(b.categories[1]).toMatchObject({ fixtureType: 'ROUND_ROBIN', maxEntries: 8 }); expect(b.categories[0]).not.toHaveProperty('maxEntries'); expect(b).not.toHaveProperty('venueName');
  });
  it('rejects bad dates and max entries', () => {
    const f = emptyForm(); f.name = 'City Open'; f.startsOn = '2026-12-10'; f.endsOn = '2026-12-01'; expect(buildCompetition(f).error).toMatch(/End date/);
    f.endsOn = ''; f.cats.SINGLES.maxEntries = '1'; expect(buildCompetition(f).error).toMatch(/max entries/);
  });
});
describe('status flow and fixture', () => {
  it('walks DRAFT to COMPLETED', () => { expect(NEXT.DRAFT?.to).toBe('ENTRIES_OPEN'); expect(NEXT.ENTRIES_CLOSED?.to).toBe('LIVE'); expect(NEXT.COMPLETED).toBeUndefined(); });
  it('draws a fixture only when closed, undrawn and with 2+ confirmed entries', () => {
    expect(canGenerate('ENTRIES_CLOSED', {}, 2)).toBe(true); expect(canGenerate('ENTRIES_OPEN', {}, 8)).toBe(false); expect(canGenerate('ENTRIES_CLOSED', { fixtureGenerated: true }, 8)).toBe(false); expect(canGenerate('ENTRIES_CLOSED', {}, 1)).toBe(false);
  });
  it('counts confirmed entries per category', () => { expect(confirmedCount([{ category: 'SINGLES', status: 'CONFIRMED' }, { category: 'SINGLES', status: 'PENDING_PARTNER' }, { category: 'DOUBLES', status: 'CONFIRMED' }] as never, 'SINGLES')).toBe(1); });
  it('parses scorer ids', () => { expect(parseIds('3F2504E0-4F89-41D3-9A0C-0305E82C3301, x, 3f2504e0-4f89-41d3-9a0c-0305e82c3301')).toEqual(['3f2504e0-4f89-41d3-9a0c-0305e82c3301']); });
  it('resolve body', () => { expect(resolveBody('VOID', ' ')).toEqual({ action: 'VOID' }); expect(resolveBody('CONFIRM', 'ok')).toEqual({ action: 'CONFIRM', note: 'ok' }); });
});
describe('selector search and access', () => {
  it('sends only filled filters; win rate in percent', () => {
    expect(selectorQuery(emptyFilters())).toEqual({ sportCode: 'BADMINTON', limit: 25 });
    expect(selectorQuery({ ...emptyFilters(), state: 'Kerala', minRating: '1100', minWinRate: '60', ageBand: 'U16' })).toMatchObject({ state: 'Kerala', minRating: 1100, minWinRate: 0.6, ageBand: 'U16' });
  });
  it('selector sees only the workspace, admin never sees it, academy admin sees tournaments', () => {
    expect(allowedHrefs({ roles: ['SELECTOR'] }, hrefs)).toEqual(['/selector']); expect(allowedHrefs({ roles: ['PLATFORM_ADMIN'] }, hrefs)).not.toContain('/selector');
    expect(allowedHrefs({ roles: ['ACADEMY_ADMIN', 'SELECTOR'] }, hrefs)).toEqual(['/academies', '/tournaments', '/selector']); expect(landingFor({ roles: ['ACADEMY_ADMIN', 'SELECTOR'] })).toBe('/selector');
    expect(allowedHrefs({ roles: ['ACADEMY_ADMIN'] }, hrefs)).toEqual(['/academies', '/tournaments']); expect(canUseConsole({ roles: ['SELECTOR'] })).toBe(true); expect(canUseConsole({ roles: ['STUDENT'] })).toBe(false); expect(landingFor({ roles: ['SELECTOR'] })).toBe('/selector');
  });
});

describe('contact requests', () => {
  it('requests only when none is open', () => { expect(canRequestContact('NONE')).toBe(true); expect(canRequestContact(undefined)).toBe(true); expect(canRequestContact('REQUESTED')).toBe(false); expect(canRequestContact('ACCEPTED')).toBe(false); });
  it('labels', () => { expect(contactLabel('REQUESTED')).toBe('Requested'); expect(contactLabel()).toBe('Not requested'); });
});

it('adds a scorer only once', () => { const a = addScorer([], { id: 'u1', name: 'A' }); expect(addScorer(a, { id: 'u1', name: 'A' })).toHaveLength(1); expect(addScorer(a, { id: 'u2', name: 'B' })).toHaveLength(2); });

describe('which sport (D-172)', () => {
  test('only badminton scores until the API sends scoringEnabled', async () => {
    const { scoringSports, builderReady } = await import('@/lib/phase2');
    expect(scoringSports([{ code: 'BADMINTON' }, { code: 'VOLLEYBALL' }]).map((s) => s.code)).toEqual(['BADMINTON']);
    expect(scoringSports([{ code: 'BADMINTON', scoringEnabled: true }, { code: 'VOLLEYBALL', scoringEnabled: true }, { code: 'CRICKET', scoringEnabled: false }]).map((s) => s.code)).toEqual(['BADMINTON', 'VOLLEYBALL']);
    expect(builderReady('BADMINTON')).toBe(true); expect(builderReady('VOLLEYBALL')).toBe(true); expect(builderReady('CRICKET')).toBe(false);
  });
});

describe('volleyball tournament builder (VB-FE-32)', () => {
  it('builds one TEAM category with pools, 25 points and best of 5', async () => {
    const { buildCompetition, emptyForm } = await import('@/lib/phase2');
    const f = { ...emptyForm(), sportCode: 'VOLLEYBALL', name: 'Monsoon Cup' }; const r = buildCompetition(f);
    expect(r.body?.categories).toHaveLength(1);
    expect(r.body?.categories[0]).toMatchObject({ category: 'TEAM', fixtureType: 'POOLS_KNOCKOUT', format: 'BEST_OF_5', pointsPerGame: 25, groupCount: 2, advancePerGroup: 2, teamSize: 6, liberoEnabled: true });
  });
  it('rejects too few teams for the pools and a bad team size', async () => {
    const { buildCompetition, emptyForm } = await import('@/lib/phase2'); const base = { ...emptyForm(), sportCode: 'VOLLEYBALL', name: 'Monsoon Cup' };
    expect(buildCompetition({ ...base, vb: { ...base.vb, maxEntries: '3' } }).error).toMatch(/too few/);
    expect(buildCompetition({ ...base, vb: { ...base.vb, teamSize: '12' } }).error).toMatch(/Team size/);
    expect(buildCompetition({ ...base, vb: { ...base.vb, fixtureType: 'ROUND_ROBIN' } }).body?.categories[0]).not.toHaveProperty('groupCount');
  });
});
