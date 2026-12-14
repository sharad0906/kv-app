import { fireEvent, render, screen } from '@testing-library/react-native';
import { ageOn, parseDob } from '../src/lib/age';
import { PHONE_RE } from '../src/lib/validation';
import { OtpInput } from '../src/components/OtpInput';
import RoleScreen from '../app/onboarding/role';
import Welcome from '../app/onboarding/welcome';
import { AgeQuestion } from '../src/features/onboarding/AgeQuestion';
import { eligibleForOwnLogin } from '../src/features/family/GiveLogin';
import Sports from '../app/onboarding/sports';

const mockPush = jest.fn(); const mockReplace = jest.fn();
jest.mock('expo-router', () => ({ useLocalSearchParams: () => ({}), router: { push: (...a: unknown[]) => mockPush(...a), replace: (...a: unknown[]) => mockReplace(...a) } }));
jest.mock('../src/api/hooks', () => ({
  useMe: () => ({ data: { city: { id: 'c1', name: 'Kochi' } } }), useCities: () => ({ data: [] }),
  useSports: () => ({ isLoading: false, isError: false, isRefetching: false, refetch: jest.fn(), data: [
    { code: 'VOLLEYBALL', name: 'Volleyball', abbr: 'VB', color: '#1747D1', enabled: true, cityCoachCount: 312, availableInCity: true, skills: [] },
    { code: 'CRICKET', name: 'Cricket', abbr: 'CR', color: '#0B1F3A', enabled: true, cityCoachCount: 920, availableInCity: true, skills: [] },
    { code: 'ARCHERY', name: 'Archery', abbr: 'AR', color: '#111111', enabled: true, cityCoachCount: 2, availableInCity: false, skills: [] }] }),
  useSaveSports: () => ({ mutateAsync: jest.fn(), isPending: false }), useRequestSport: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));
jest.mock('../src/api/teen', () => ({ useGiveLogin: () => ({ mutateAsync: jest.fn(), isPending: false }) }));
jest.mock('../src/api/family', () => ({ usePlayers: () => ({ data: [] }), useAddPlayerSports: () => ({ mutateAsync: jest.fn(), isPending: false }) }));

test('dob parsing and age', () => {
  expect(parseDob('02/12/2000')).toBe('2000-12-02'); expect(parseDob('31/02/2000')).toBeNull(); expect(parseDob('2/12/2000')).toBeNull();
  expect(ageOn('2008-12-03', new Date('2026-12-02T00:00:00Z'))).toBe(17); expect(ageOn('2008-12-02', new Date('2026-12-02T00:00:00Z'))).toBe(18);
});
test('phone regex', () => { expect(PHONE_RE.test('9000000001')).toBe(true); expect(PHONE_RE.test('1234567890')).toBe(false); expect(PHONE_RE.test('90000')).toBe(false); });
test('OtpInput strips non-digits and caps at 6', async () => {
  const on = jest.fn(); await render(<OtpInput value="" onChange={on} />);
  await fireEvent.changeText(screen.getByTestId('otp-input'), '12a3456789'); expect(on).toHaveBeenCalledWith('123456');
});
test('S01: welcome goes straight to phone (age asked after OTP, D-207)', async () => {
  await render(<Welcome />);
  await fireEvent.press(screen.getByLabelText('Continue with mobile number'));
  expect(mockPush).toHaveBeenCalledWith('/(auth)/phone');
});
test('age question: No -> 13+? -> under 13 stops with parent message', async () => {
  const on = jest.fn(); await render(<AgeQuestion onResult={on} />);
  expect(screen.getByText('Are you 18 or older?')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('No'));
  expect(screen.getByText('Are you 13 or older?')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('No'));
  expect(screen.getByTestId('under13')).toBeTruthy(); expect(on).not.toHaveBeenCalled();
});
test('age question: Yes -> adult; No then Yes -> teen', async () => {
  const on = jest.fn(); await render(<AgeQuestion onResult={on} />);
  await fireEvent.press(screen.getByLabelText('Yes')); expect(on).toHaveBeenCalledWith('adult');
  await fireEvent.press(screen.getByLabelText('No')); await fireEvent.press(screen.getByLabelText('Yes')); expect(on).toHaveBeenCalledWith('teen');
});
test('role screen has no DOB sheet and continues to profile', async () => {
  await render(<RoleScreen />);
  expect(screen.queryByLabelText('Date of birth (DD/MM/YYYY)')).toBeNull();
  await fireEvent.press(screen.getByLabelText('Continue'));
  expect(mockPush).toHaveBeenCalledWith('/onboarding/profile');
});
test('give-login only for managed children aged 13-17', () => {
  expect(eligibleForOwnLogin({ isSelf: false, age: 14 })).toBe(true); expect(eligibleForOwnLogin({ isSelf: false, age: 12 })).toBe(false);
  expect(eligibleForOwnLogin({ isSelf: true, age: 15 })).toBe(false); expect(eligibleForOwnLogin({ isSelf: false, age: 18 })).toBe(false);
});
test('S02: multi-select updates CTA; coming-soon shown from data', async () => {
  await render(<Sports />);
  expect(screen.getByText('Coming soon')).toBeTruthy();
  expect(screen.getByLabelText('Pick at least one sport').props.accessibilityState.disabled).toBe(true);
  await fireEvent.press(screen.getByLabelText(/^Volleyball/)); await fireEvent.press(screen.getByLabelText(/^Cricket/));
  expect(screen.getByLabelText('Continue · 2 sports selected')).toBeTruthy();
});
