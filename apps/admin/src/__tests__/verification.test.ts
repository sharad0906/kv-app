import { describe, expect, it } from 'vitest';
import { canDecide, isImage, isPdf, slaOf } from '@/lib/verification';

describe('A01 helpers', () => {
  it('SLA indicator', () => {
    expect(slaOf(40)).toEqual({ label: '40 h left', tone: 'ok' }); expect(slaOf(5).tone).toBe('warn');
    expect(slaOf(-3)).toEqual({ label: 'Overdue by 3 h', tone: 'late' });
  });
  it('reject and request-info need a reason; approve does not', () => {
    expect(canDecide('APPROVE', '')).toBe(true); expect(canDecide('REJECT', ' ')).toBe(false); expect(canDecide('REQUEST_INFO', 'need NIS')).toBe(true);
  });
  it('document kind detection', () => { expect(isImage('https://x/a.JPG?sig=1')).toBe(true); expect(isPdf('https://x/a.pdf')).toBe(true); expect(isImage('https://x/a.pdf')).toBe(false); });
});
