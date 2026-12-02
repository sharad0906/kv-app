import { create } from 'zustand';
import type { Schemas } from '@kv/api-client';

export type PickedRole = 'STUDENT' | 'PARENT' | 'COACH' | 'ACADEMY_ADMIN';
type S = { role: PickedRole | null; dob: string | null; setRole(r: PickedRole, dob?: string | null): void; clear(): void };
/** Role chosen on S01 before sign-in; applied with POST /me/roles right after OTP for new users. */
export const useOnboarding = create<S>((set) => ({
  role: null, dob: null, setRole: (role, dob = null) => set({ role, dob }), clear: () => set({ role: null, dob: null }),
}));
export type Role = Schemas['Role'];
