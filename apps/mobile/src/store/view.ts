import { create } from 'zustand';
import { secureStorage } from '../lib/storage';
import type { View } from '../features/persona/persona';

const KEY = 'kv.homeView';
/** Remembered Home view ("Training | Playing"); null = decide from the sooner event. */
export const useHomeView = create<{ view: View | null; ready: boolean; hydrate(): Promise<void>; set(v: View): void }>((set) => ({
  view: null, ready: false,
  hydrate: async () => { const v = await secureStorage.get(KEY); set({ view: v === 'TRAINING' || v === 'PLAYING' ? v : null, ready: true }); },
  set: (view) => { void secureStorage.set(KEY, view); set({ view }); },
}));
