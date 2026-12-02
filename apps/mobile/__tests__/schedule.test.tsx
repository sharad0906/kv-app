import { fireEvent, render, screen } from '@testing-library/react-native';
import { blankBatch, buildBatch, serverErrors } from '../src/features/schedule/batchForm';
import { buildSlotBody, buildTimeOffBody } from '../src/features/schedule/SlotSheet';
import { addMinutes, istToIso, istDate, scheduleLabel, weekOf, parseDMY } from '../src/lib/time';
import ScheduleScreen from '../app/(coach)/schedule';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (...a: unknown[]) => mockPush(...a), replace: jest.fn(), back: jest.fn() } }));
jest.mock('../src/api/schedule', () => ({
  useSchedule: () => ({ isLoading: false, isError: false, isRefetching: false, refetch: jest.fn(), data: [
    { type: 'SLOTS_OPEN', startsAt: new Date().toISOString(), title: '1-on-1 slots', subtitle: '6:00 · 6:45 · ₹800 each', slotIds: ['a', 'b', 'c'], tone: 'success' },
    { type: 'BATCH_SESSION', startsAt: new Date().toISOString(), title: 'Evening Advanced', enrolled: 18, capacity: 18, waitlist: 5 },
    { type: 'BLOCKED', startsAt: new Date().toISOString(), title: 'School PT session', subtitle: '7:00–9:00 AM', tone: 'muted' },
    { type: 'ONE_ON_ONE', startsAt: new Date().toISOString(), title: '1-on-1 · Meera P', isTrial: true }] }),
  useCreateSlots: () => ({ mutateAsync: jest.fn(), isPending: false }), useTimeOff: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));
jest.mock('../src/api/coach', () => ({ useCoachVenues: () => ({ data: [{ id: 'v1', name: 'Kadavanthra Indoor' }], refetch: jest.fn() }), useCoachSelf: () => ({ data: { sports: [{ sportCode: 'VOLLEYBALL' }] } }) }));
jest.mock('../src/api/hooks', () => ({ useSports: () => ({ data: [{ code: 'VOLLEYBALL', name: 'Volleyball' }] }) }));

const good = { ...blankBatch(), sportCode: 'VOLLEYBALL', venueId: 'v1', title: 'Evening Advanced', minAge: '14', maxAge: '18', capacity: '18', fee: '1500', startDate: '02/12/2026' };

test('IST conversion and week strip', () => {
  expect(istToIso('02/12/2026', '06:00')).toBe('2026-12-02T00:30:00.000Z');
  expect(istDate('2026-12-01T20:00:00Z')).toBe('2026-12-02');
  expect(weekOf('2026-12-02')[0]).toBe('2026-11-30'); expect(weekOf('2026-12-02')[6]).toBe('2026-12-06');
  expect(addMinutes('23:45', 30)).toBe('00:15'); expect(parseDMY('31/02/2026')).toBeNull();
  expect(scheduleLabel([{ weekday: 3, startTime: '18:00', durationMin: 120 }, { weekday: 1, startTime: '18:00', durationMin: 120 }], (n) => ['', 'Mon', '', 'Wed'][n])).toBe('Mon · Wed  6–8 PM');
});
test('batch BR-15 validation', () => {
  const ok = buildBatch(good, 'ACTIVE');
  expect(ok.body).toMatchObject({ feePaise: 150000, status: 'ACTIVE', startDate: '2026-12-02', minAge: 14 });
  expect(buildBatch({ ...good, title: 'x'.repeat(41) }, 'DRAFT').errors.title).toBe(true);
  expect(buildBatch({ ...good, capacity: '61' }, 'DRAFT').errors.capacity).toBe(true);
  expect(buildBatch({ ...good, fee: '50001' }, 'DRAFT').errors.fee).toBe(true);
  expect(buildBatch({ ...good, minAge: '19' }, 'DRAFT').errors.age).toBe(true);
  expect(buildBatch({ ...good, schedule: [{ weekday: 1, startTime: '18:00', durationMin: 20 }] }, 'DRAFT').errors.schedule).toBe(true);
  expect(buildBatch({ ...good, schedule: [{ weekday: 1, startTime: '18:00', durationMin: 60 }, { weekday: 1, startTime: '19:00', durationMin: 60 }] }, 'DRAFT').errors.schedule).toBe(true);
  expect(buildBatch({ ...good, feeType: 'PACKAGE' }, 'DRAFT').errors.package).toBe(true);
  expect(buildBatch({ ...good, endDate: '01/12/2026' }, 'DRAFT').errors.endDate).toBe(true);
  expect(serverErrors(['minAge', 'schedule[0].durationMin', 'feePaise'])).toEqual({ age: true, schedule: true, fee: true });
});
test('slot and time-off payloads', () => {
  expect(buildSlotBody({ sportCode: 'VOLLEYBALL', venueId: 'v1', date: '02/12/2026', time: '06:00', duration: 45, buffer: '10', price: '800', repeatUntil: '31/12/2026' }))
    .toMatchObject({ startsAt: '2026-12-02T00:30:00.000Z', durationMin: 45, bufferMin: 10, pricePaise: 80000, repeatWeeklyUntil: '2026-12-31' });
  expect(buildSlotBody({ sportCode: 'V', venueId: 'v', date: '02/12/2026', time: '06:00', duration: 60, buffer: '45', price: '1', repeatUntil: '' })).toBeNull();
  expect(buildTimeOffBody({ fromDate: '02/12/2026', fromTime: '07:00', toDate: '02/12/2026', toTime: '09:00', reason: 'PT' }).ok).toBe(true);
  expect(buildTimeOffBody({ fromDate: '02/12/2026', fromTime: '09:00', toDate: '02/12/2026', toTime: '07:00', reason: 'PT' })).toEqual({ ok: false, error: 'toBeforeFrom' });
});
test('S09 renders each row type like the mock', async () => {
  await render(<ScheduleScreen />);
  expect(screen.getByText('3 open')).toBeTruthy(); expect(screen.getByText('18/18')).toBeTruthy(); expect(screen.getByText('Full · 5 on waitlist')).toBeTruthy();
  expect(screen.getByText('Blocked · School PT session')).toBeTruthy(); expect(screen.getByText('Trial')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Add slot')); expect(screen.getAllByText('Add slot').length).toBeGreaterThan(1);
});
