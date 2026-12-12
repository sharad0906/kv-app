import { create } from 'zustand';
import type { Schemas } from '@kv/api-client';

export type PickedRole = 'STUDENT' | 'PARENT' | 'COACH' | 'ACADEMY_ADMIN';
type S = { role: PickedRole | null; dob: string | null; playerOnly: boolean; setRole(r: PickedRole, dob?: string | null, playerOnly?: boolean): void; clear(): void };
/** Role chosen on S01 before sign-in; applied with POST /me/roles right after OTP for new users. */
export const useOnboarding = create<S>((set) => ({
  role: null, dob: null, playerOnly: false, setRole: (role, dob = null, playerOnly = false) => set({ role, dob, playerOnly }), clear: () => set({ role: null, dob: null, playerOnly: false }),
}));
export type Role = Schemas['Role'];
