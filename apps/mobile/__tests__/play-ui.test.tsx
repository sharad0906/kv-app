import { fireEvent, render, screen } from '@testing-library/react-native';
import { awaitingMe, liveOnly, showRatingTile } from '../src/features/play/util';
import { routeForDeepLink } from '../src/lib/deepLink';
import { CommentaryList, CourtGrid, MomentBanner, ScoreHeader } from '../src/features/play/PlayParts';
import { ConfirmResultCard, LiveNowStrip, PlayerRatingTile } from '../src/features/home/PlayHome';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (...a: unknown[]) => mockPush(...a), replace: jest.fn(), canGoBack: () => true, back: jest.fn() } }));
jest.mock('../src/api/matches', () => ({ useMatchPlayerSearch: () => ({ data: [] }), useRecentOpponents: () => ({ data: [] }) }));

const slots = [{ sideNo: 1, slotNo: 1, playerId: 'a', displayName: 'Asha' }, { sideNo: 2, slotNo: 1, playerId: 'b', displayName: 'Ravi' }] as never;
const match = (o: object) => ({ id: 'm1', status: 'LIVE', sportCode: 'BADMINTON', slots, games: [{ gameNo: 1, side1: 5, side2: 3 }], me: {}, ...o }) as never;

test('court grid: 9 zones, picking reports row and column', async () => {
  const onPick = jest.fn(); await render(<CourtGrid onPick={onPick} />);
  await fireEvent.press(screen.getByTestId('zone-BACK-LEFT')); expect(onPick).toHaveBeenCalledWith('BACK', 'LEFT');
  expect(screen.getAllByRole('button')).toHaveLength(9);
});
test('score header shows both scores and the server marker', async () => {
  await render(<ScoreHeader slots={slots} score={{ side1: 20, side2: 19 }} serving={{ sideNo: 1 }} gameNo={2} />);
  expect(screen.getByTestId('score-1').props.children).toBe(20); expect(screen.getByLabelText('Serving')).toBeTruthy(); expect(screen.getByText('Asha')).toBeTruthy();
});
test('banners and commentary highlights', async () => {
  await render(<><MomentBanner kind="MATCH_POINT" /><CommentaryList empty="none" lines={[{ seq: 1, kind: 'RALLY', tone: 'NEUTRAL', text: 'Smash!' }, { seq: 2, kind: 'DEUCE', tone: 'NEUTRAL', text: 'Deuce' }] as never} /></>);
  expect(screen.getByText('Match point')).toBeTruthy(); expect(screen.getAllByTestId('moment-line')).toHaveLength(1); expect(screen.getAllByTestId('line')).toHaveLength(1);
});
test('home: live strip shows live only and opens the live view', async () => {
  const items = liveOnly([match({}), match({ id: 'm2', status: 'SCHEDULED' })]); await render(<LiveNowStrip items={items} />);
  expect(screen.getAllByTestId('live-card')).toHaveLength(1); await fireEvent.press(screen.getByTestId('live-card')); expect(mockPush).toHaveBeenCalledWith('/match/m1/live');
});
test('home: strip is hidden when nothing is live', async () => { await render(<LiveNowStrip items={[]} />); expect(screen.queryByTestId('live-strip')).toBeNull(); });
test('home: confirm card only for submitted matches awaiting me', async () => {
  const items = awaitingMe([match({ status: 'SUBMITTED', me: { needsMyAction: true } }), match({ id: 'm3', status: 'SUBMITTED', me: {} }), match({ id: 'm4', status: 'LIVE', me: { needsMyAction: true } })]);
  expect(items).toHaveLength(1); await render(<ConfirmResultCard items={items} />); await fireEvent.press(screen.getByText('Review')); expect(mockPush).toHaveBeenCalledWith('/match/m1/confirm');
});
test('home: rating tile after the first rated match only', async () => {
  expect(showRatingTile({ rating: null, ratedMatches: 0 })).toBe(false); expect(showRatingTile({ rating: 1012, ratedMatches: 1 })).toBe(true);
  await render(<PlayerRatingTile career={{ rating: 1012, ratedMatches: 1, provisional: true, winRate: 1 } as never} />); expect(screen.getByText('1012')).toBeTruthy(); expect(screen.getByText(/Provisional/)).toBeTruthy();
});
test('deep links reach matches and invites', async () => {
  expect(routeForDeepLink('whistleup://matches/3f2504e0-4f89-41d3-9a0c-0305e82c3301/confirm')).toBe('/match/3f2504e0-4f89-41d3-9a0c-0305e82c3301/confirm');
  expect(routeForDeepLink('whistleup://match-invite/abc123')).toBe('/match/invite/abc123'); expect(routeForDeepLink('whistleup://matches')).toBe('/play');
});

import { ContactRequestCard } from '../src/features/home/PlayHome';
test('home: contact card shows only when requests are pending', async () => {
  await render(<ContactRequestCard count={0} />); expect(screen.queryByTestId('contact-card')).toBeNull();
  await render(<ContactRequestCard count={2} />); await fireEvent.press(screen.getByText('Review')); expect(mockPush).toHaveBeenCalledWith('/match/contact-requests');
});

import { ResumeScoringCard, ScorerTaskCard, SportChips, ViewSwitch } from '../src/features/persona/Views';
test('persona: scorer task card, view switch and sport chips', async () => {
  await render(<ScorerTaskCard tasks={{ count: 0 }} />); expect(screen.queryByTestId('scorer-task')).toBeNull();
  await render(<ScorerTaskCard tasks={{ count: 2, next: match({ status: 'LIVE', me: {} }) }} />); expect(screen.queryByTestId('scorer-task')).toBeNull(); // live scoring is the Resume card
  await render(<ResumeScoringCard match={match({ status: 'LIVE', me: {} })} />); await fireEvent.press(screen.getByTestId('resume-scoring')); expect(screen.getByText("You're scoring")).toBeTruthy(); expect(mockPush).toHaveBeenCalledWith('/match/m1/score');
  const onChange = jest.fn(); await render(<ViewSwitch value="TRAINING" onChange={onChange} />); await fireEvent.press(screen.getByText('Playing')); expect(onChange).toHaveBeenCalledWith('PLAYING');
  await render(<SportChips codes={['A']} onPick={jest.fn()} />); expect(screen.queryAllByTestId('sport-chips')).toHaveLength(0);
});
