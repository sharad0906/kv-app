import { create } from 'zustand';
/** Active player for parent flows (switcher). null = default (self, or first child for parents). */
export const useActivePlayer = create<{ playerId: string | null; set(id: string | null): void }>((set) => ({ playerId: null, set: (playerId) => set({ playerId }) }));
