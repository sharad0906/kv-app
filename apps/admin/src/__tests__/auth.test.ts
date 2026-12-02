import { describe, expect, it } from 'vitest';
import { isPlatformAdmin } from '@/lib/auth';
import { friendly } from '@/lib/messages';

describe('admin gate', () => {
  it('allows only PLATFORM_ADMIN', () => {
    expect(isPlatformAdmin({ roles: ['PLATFORM_ADMIN'] })).toBe(true);
    expect(isPlatformAdmin({ roles: ['STUDENT', 'COACH'] })).toBe(false);
    expect(isPlatformAdmin(null)).toBe(false);
  });
  it('maps problem codes to friendly messages', () => {
    expect(friendly('RATE_LIMITED')).toMatch(/Too many/);
    expect(friendly('???')).toMatch(/Something went wrong/);
  });
});
