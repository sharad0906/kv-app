import { create } from 'zustand';
import { secureStorage } from '../lib/storage';

const KEY = 'kv.tokens';
export type Tokens = { accessToken: string; refreshToken: string };

type AuthState = {
  ready: boolean;
  tokens: Tokens | null;
  hydrate(): Promise<void>;
  setTokens(t: Tokens | null): Promise<void>;
};

export const useAuth = create<AuthState>((set) => ({
  ready: false,
  tokens: null,
  async hydrate() {
    const raw = await secureStorage.get(KEY);
    set({ tokens: raw ? (JSON.parse(raw) as Tokens) : null, ready: true });
  },
  async setTokens(t) {
    if (t) await secureStorage.set(KEY, JSON.stringify(t)); else await secureStorage.remove(KEY);
    set({ tokens: t });
  },
}));
