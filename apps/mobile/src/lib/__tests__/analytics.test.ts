import { _queued, _resetEvents, track } from '../analytics';
jest.mock('../api', () => ({ api: { POST: jest.fn() } }));
jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { version: '1.0.0' } } }));

describe('analytics (BR-43)', () => {
  beforeEach(() => _resetEvents());
  it('queues events with platform and version and drops child identifiers', () => {
    track('trial_booked', { sport: 'BADMINTON', playerId: 'kid-1', displayName: 'Kabir' });
    const e = _queued()[0];
    expect(e.name).toBe('trial_booked');
    expect(e.props).toMatchObject({ sport: 'BADMINTON', appVersion: '1.0.0' });
    expect(e.props).not.toHaveProperty('playerId');
    expect(e.props).not.toHaveProperty('displayName');
    _resetEvents();
  });
});
