import { expect, test, type Page, type Route } from '@playwright/test';
import { signIn } from './helpers';

/**
 * P2-A screens (Play tab, setup, scorer pad, live, confirm, summary, Home additions).
 * The Phase 2 endpoints are stubbed here until the backend routes are live; auth and /me use the real API.
 */
const OUT = process.env.SHOTS_DIR ?? 'shots/after';
const MID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const slots = [
  { sideNo: 1, slotNo: 1, playerId: 'p1', displayName: 'Sneha Menon', initials: 'SM', status: 'ACCEPTED', parentApproval: 'NOT_REQUIRED', isMine: true, rating: 1012 },
  { sideNo: 2, slotNo: 1, playerId: 'p2', displayName: 'Arjun K.', initials: 'AK', status: 'ACCEPTED', parentApproval: 'NOT_REQUIRED', isMine: false, rating: 1040 },
];
const base = { id: MID, kind: 'FRIENDLY', sportCode: 'BADMINTON', category: 'SINGLES', format: 'BEST_OF_3', pointsPerGame: 21, deuce: true, funCommentary: true, slots, rated: false, ready: true, scorer: { mode: 'SELF' }, createdAt: '2026-12-12T08:00:00Z' };
const live = { matchId: MID, status: 'LIVE', version: 5, gameNo: 2, score: { side1: 20, side2: 19 }, gamesWon: { side1: 1, side2: 0 }, games: [{ gameNo: 1, side1: 21, side2: 17, winnerSide: 1 }, { gameNo: 2, side1: 20, side2: 19 }], serving: { sideNo: 1, serverPlayerId: 'p1', serverInitials: 'SM', serveFromRight: false }, matchOver: false, gamePointSide: 1, matchPointSide: 1, deuce: true, rallyCount: 52, lastRally: { id: 'r1', seq: 52, gameNo: 2, pointWinnerSide: 1 } };
const lines = [
  { seq: 1, kind: 'RALLY', tone: 'FUN', text: 'Smash to the back-left corner, clean winner.' }, { seq: 2, kind: 'STREAK', tone: 'NEUTRAL', text: 'Three in a row for Sneha.' },
  { seq: 3, kind: 'GAME_END', tone: 'NEUTRAL', text: 'Game one to Sneha, 21-17.' }, { seq: 4, kind: 'MATCH_POINT', tone: 'NEUTRAL', text: 'Match point for Sneha.' },
];
const json = (route: Route, body: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });

async function stub(page: Page, state: { match: object }) {
  await page.route(/\/v1\/matches\/live/, (r) => json(r, { items: [{ ...base, status: 'LIVE', games: live.games }], nextCursor: null }));
  await page.route(/\/v1\/matches\/[^/]+\/(live|rallies)/, (r) => json(r, live));
  await page.route(/\/v1\/matches\/[^/]+\/commentary/, (r) => json(r, { items: lines, latestSeq: 4, retractedSeqs: [], locale: 'en' }));
  await page.route(/\/v1\/matches\/[^/?]+$/, (r) => json(r, state.match));
  await page.route(/\/v1\/matches(\?.*)?$/, (r) => (r.request().method() === 'POST' ? json(r, { ...base, status: 'SCHEDULED' }, 201) : json(r, { items: [state.match], nextCursor: null })));
  await page.route(/\/v1\/match-players\/(search|recent)/, (r) => json(r, [{ playerId: 'p2', displayName: 'Arjun K.', initials: 'AK', cityName: 'Kochi', rating: 1040 }, { playerId: 'p3', displayName: 'Divya N.', initials: 'DN', cityName: 'Kochi', rating: 987 }]));
  await page.route(/\/v1\/players\/[^/]+\/career/, (r) => json(r, { playerId: 'p1', sportCode: 'BADMINTON', matches: 6, wins: 4, losses: 2, ratedMatches: 6, provisional: true, rating: 1058, winRate: 0.67 }));
}
const city = { id: '11111111-1111-4111-8111-111111111111', name: 'Kochi', state: 'Kerala', lat: 9.93, lng: 76.26 };
const me = { id: '22222222-2222-4222-8222-222222222222', name: 'Sneha Menon', language: 'en', city, roles: ['STUDENT'], lastActiveRole: 'STUDENT', kycStatus: 'NOT_STARTED', sportCodes: ['BADMINTON'], coachId: null, academyId: null, unreadNotifications: 0, unreadMessages: 0,
  players: [{ id: 'p1', displayName: 'Sneha Menon', isSelf: true, sports: [{ sportCode: 'BADMINTON' }] }] };
/** The real API is used when it is up; otherwise only auth, /me and reference data are stubbed too. */
async function stubAuth(page: Page) {
  const up = await fetch('http://localhost:3200/v1/sports').then((r) => r.ok).catch(() => false); if (up) return false;
  await page.route(/\/v1\/auth\/otp/, (r) => json(r, { resendAfterSeconds: 30 }, 202));
  await page.route(/\/v1\/auth\/(verify|refresh)/, (r) => json(r, { accessToken: 'a', refreshToken: 'r', expiresIn: 900, isNewUser: false }));
  await page.route(/\/v1\/me$/, (r) => json(r, me)); await page.route(/\/v1\/cities/, (r) => json(r, [city]));
  await page.route(/\/v1\/sports/, (r) => json(r, [{ code: 'BADMINTON', name: 'Badminton', abbr: 'BD', color: '#1747D1', enabled: true, availableInCity: true, cityCoachCount: 5, skills: [] }]));
  return true;
}
async function openAs(page: Page, state: { match: object }) {
  await stubAuth(page); await stub(page, state); await page.goto('/');
  await page.getByRole('button', { name: 'Continue with mobile number' }).click();
  await page.getByLabel('Date of birth (DD/MM/YYYY)').fill('01011990'); await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await signIn(page, '9000000001'); await page.waitForTimeout(2500);
}

test('p2-A screens', async ({ page }) => {
  const state = { match: { ...base, status: 'SUBMITTED', winnerSide: 1, gamesWon: { side1: 2, side2: 0 }, games: [{ gameNo: 1, side1: 21, side2: 17, winnerSide: 1 }, { gameNo: 2, side1: 21, side2: 19, winnerSide: 1 }], deadlineAt: new Date(Date.now() + 40 * 3_600_000).toISOString(), playerOfMatch: { playerId: 'p1', displayName: 'Sneha Menon' }, me: { sideNo: 2, canConfirm: true, needsMyAction: true, canScore: false } } };
  await openAs(page, state);
  await page.screenshot({ path: `${OUT}/p2-home.png`, fullPage: true });
  await page.getByRole('tab', { name: 'Play', exact: true }).last().click(); await page.waitForTimeout(1200);
  await expect(page.getByTestId('play-start')).toBeVisible(); await page.screenshot({ path: `${OUT}/p2-play-tab.png`, fullPage: true });
  await page.getByTestId('play-start').click(); await page.waitForTimeout(800);
  await page.getByTestId('slot-0').click(); await page.getByText('Recent', { exact: true }).click(); await page.getByTestId('player-result').first().click(); await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/p2-match-setup.png`, fullPage: true });
  await page.goto(`/match/${MID}/confirm`); await page.waitForTimeout(1500); await page.screenshot({ path: `${OUT}/p2-confirm.png`, fullPage: true });
  await page.goto(`/match/${MID}`); await page.waitForTimeout(1500); await page.screenshot({ path: `${OUT}/p2-summary.png`, fullPage: true });
  state.match = { ...base, status: 'LIVE', games: live.games, gamesWon: live.gamesWon, me: { sideNo: 1, canScore: true, isScorer: true } };
  await page.goto(`/match/${MID}/score`); await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Sneha Menon' }).first().click(); await page.getByTestId('result-WINNER').click(); await page.waitForTimeout(800);
  await expect(page.getByTestId('court-grid')).toBeVisible(); await page.screenshot({ path: `${OUT}/p2-scorer-pad.png`, fullPage: true });
  await page.goto(`/match/${MID}/live`); await page.waitForTimeout(2000); await page.screenshot({ path: `${OUT}/p2-live.png`, fullPage: true });
});
