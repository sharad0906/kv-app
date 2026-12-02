import { fireEvent, render, screen } from '@testing-library/react-native';
import { validateFile } from '../src/lib/upload';
import { draftToInput } from '../src/features/coach/StepSports';
import { basicsSchema } from '../src/features/coach/StepBasics';
import { IFSC_RE, UPI_RE } from '../src/features/coach/StepKyc';
import { buildVenue } from '../app/venues/[venueId]';
import { missingFromError } from '../src/api/coach';
import { ApiError } from '@kv/api-client';
import StatusScreen from '../src/features/coach/Status';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (...a: unknown[]) => mockPush(...a), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}) }));
jest.mock('react-native-maps', () => ({ __esModule: true, default: 'MapView', Marker: 'Marker' }));

test('upload validation: type and 10 MB cap', () => {
  expect(validateFile({ mimeType: 'application/pdf', size: 1000 })).toBeNull();
  expect(validateFile({ mimeType: 'image/gif', size: 1000 })).toBe('badType');
  expect(validateFile({ mimeType: 'image/png', size: 10 * 1024 * 1024 + 1 })).toBe('tooBig');
});
test('sport draft requires years and an age group, caps specialisations', () => {
  const ok = { years: '5', level: 'STATE' as const, specs: ['a', 'b', 'c', 'd', 'e', 'f'], headline: '', minAge: '8', maxAge: '18' };
  expect(draftToInput(ok)).toMatchObject({ yearsCoaching: 5, playingLevel: 'STATE', minAge: 8, maxAge: 18 });
  expect(draftToInput(ok)!.specialisations).toHaveLength(5);
  expect(draftToInput({ ...ok, years: '' })).toBeNull();
  expect(draftToInput({ ...ok, minAge: '20' })).toBeNull();
  expect(draftToInput({ ...ok, minAge: '' })).toBeNull();
  expect(draftToInput({ ...ok, level: undefined })).toBeNull();
});
test('bio min 80 chars, GSTIN format', () => {
  const base = { displayName: 'R', bio: 'x'.repeat(80), languages: ['English'], gstin: '' };
  expect(basicsSchema.safeParse(base).success).toBe(true);
  expect(basicsSchema.safeParse({ ...base, bio: 'short' }).success).toBe(false);
  expect(basicsSchema.safeParse({ ...base, gstin: '27ABCDE1234F1Z5' }).success).toBe(true);
  expect(basicsSchema.safeParse({ ...base, gstin: 'bad' }).success).toBe(false);
});
test('payout validation', () => {
  expect(IFSC_RE.test('HDFC0001234')).toBe(true); expect(IFSC_RE.test('HDFC1001234')).toBe(false);
  expect(UPI_RE.test('coach@okhdfc')).toBe(true); expect(UPI_RE.test('nope')).toBe(false);
});
test('venue payload builder', () => {
  const f = { name: 'Court', address: 'MG Rd', area: '', pincode: '682001', cityId: 'c1', pin: { lat: 9.9, lng: 76.2 }, sports: { VOLLEYBALL: 'INDOOR' }, facilities: ['PARKING'], photoKeys: [] };
  expect(buildVenue(f)).toMatchObject({ lat: 9.9, sports: [{ sportCode: 'VOLLEYBALL', venueType: 'INDOOR' }] });
  expect(buildVenue({ ...f, sports: {} })).toBeNull();
  expect(buildVenue({ ...f, pincode: '12' })).toBeNull();
  expect(buildVenue({ ...f, cityId: undefined })).toBeNull();
});
test('missing codes extracted from a 422', () => {
  const e = new ApiError(422, 'VALIDATION_FAILED', { type: 'x', title: 't', status: 422, code: 'VALIDATION_FAILED', errors: [{ field: 'KYC' }, { field: 'PHOTO' }] });
  expect(missingFromError(e)).toEqual(['KYC', 'PHOTO']); expect(missingFromError(new Error('x'))).toEqual([]);
});
test('S13 shows status per sport with rejection reason and fix action', async () => {
  await render(<StatusScreen refetch={jest.fn()} self={{ sports: [
    { sportCode: 'VOLLEYBALL', status: 'REJECTED', rejectionReason: 'Blurry certificate' }, { sportCode: 'BADMINTON', status: 'SUBMITTED' }, { sportCode: 'TENNIS', status: 'VERIFIED' }] } as never} />);
  expect(screen.getByText('Rejected')).toBeTruthy(); expect(screen.getByText('In review')).toBeTruthy(); expect(screen.getByText('Verified')).toBeTruthy();
  expect(screen.getByText('Reason: Blurry certificate')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Fix & resubmit')); expect(mockPush).toHaveBeenCalledWith('/coach-onboarding/4');
});
test('S13 empty state', async () => {
  await render(<StatusScreen refetch={jest.fn()} self={null} />);
  expect(screen.getByText('No sports submitted yet')).toBeTruthy();
});
