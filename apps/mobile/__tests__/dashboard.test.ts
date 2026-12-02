import { attendanceBar, changeLabel, currentMonth, greetingPart, monthLabel, shiftMonth, renewalTone } from '../src/features/dashboard/util';

describe('dashboard util', () => {
  it('greets by IST hour', () => {
    expect(greetingPart(new Date('2026-12-02T02:00:00Z'))).toBe('morning'); // 07:30 IST
    expect(greetingPart(new Date('2026-12-02T08:00:00Z'))).toBe('afternoon'); // 13:30 IST
    expect(greetingPart(new Date('2026-12-02T13:00:00Z'))).toBe('evening'); // 18:30 IST
  });
  it('shifts months across years', () => { expect(shiftMonth('2026-01', -1)).toBe('2025-12'); expect(shiftMonth('2026-12', 1)).toBe('2027-01'); expect(currentMonth(new Date('2026-12-31T20:00:00Z'))).toBe('2027-01'); });
  it('labels months and change', () => {
    expect(monthLabel('2026-12')).toBe('December 2026'); expect(changeLabel(12)).toEqual({ text: '▲ 12%', up: true }); expect(changeLabel(-4.6)).toEqual({ text: '▼ 5%', up: false }); expect(changeLabel(null)).toBeNull();
  });
  it('computes the attendance bar and tones', () => { expect(attendanceBar(14, 18)).toBe(78); expect(attendanceBar(1, 0)).toBe(0); expect(attendanceBar(20, 18)).toBe(100); expect(renewalTone('RENEWAL_DUE')).toBe('yellow'); });
});
