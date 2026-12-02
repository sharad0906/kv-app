import { create } from 'zustand';
/** Selected city (US-DISC-01 city picker). null = the user's profile city, else the first API city (Kochi). */
export const useLocationStore = create<{ cityId: string | null; setCity(id: string | null): void }>((set) => ({ cityId: null, setCity: (cityId) => set({ cityId }) }));
