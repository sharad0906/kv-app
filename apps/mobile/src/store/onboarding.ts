import { create } from 'zustand';
import type { Schemas } from '@kv/api-client';

export type PickedRole = 'STUDENT' | 'PARENT' | 'COACH' | 'ACADEMY_ADMIN';
type S = {
  role: PickedRole | null; dob: string | null; playerOnly: boolean;
  /** Answer to "18 or older?" when asked before OTP (config) — applied via POST /me/age-check after login. null = not asked yet. */
  isAdult: boolean | null;
  /** Parent-approval invite token opened from a link before sign-in; resumed after OTP. */
  inviteToken: string | null;
  /** Parent's number the teen asked (shown on the waiting screen). */
  parentPhone: string | null; setParentPhone(p: string | null): void;
  setRole(r: PickedRole, dob?: string | null, playerOnly?: boolean): void; setAdult(v: boolean | null): void; setInvite(t: string | null): void; clear(): void;
};
/** Role chosen after the age question; applied with POST /me/roles. Age answer/invite survive the OTP hop. */
export const useOnboarding = create<S>((set) => ({
  role: null, dob: null, playerOnly: false, isAdult: null, inviteToken: null, parentPhone: null,
  setParentPhone: (parentPhone) => set({ parentPhone }),
  setRole: (role, dob = null, playerOnly = false) => set({ role, dob, playerOnly }),
  setAdult: (isAdult) => set({ isAdult }), setInvite: (inviteToken) => set({ inviteToken }),
  clear: () => set({ role: null, dob: null, playerOnly: false, isAdult: null, inviteToken: null, parentPhone: null }),
}));
export type Role = Schemas['Role'];
