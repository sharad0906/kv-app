import { createApi, ApiError } from '@kv/api-client';
import { API_URL, USE_FIXTURES } from './config';
import { mockFetch } from './mockFetch';
import { useAuth } from '../store/auth';

export const api = createApi({
  baseUrl: API_URL,
  fetch: USE_FIXTURES ? mockFetch : undefined,
  tokens: {
    getAccess: () => useAuth.getState().tokens?.accessToken ?? null,
    getRefresh: () => useAuth.getState().tokens?.refreshToken ?? null,
    set: (t) => useAuth.getState().setTokens(t),
  },
});

export { ApiError };
/** Normalise any thrown value into a Problem.code string for i18n (errors.<code>) */
export function errorCode(e: unknown): string {
  if (e instanceof ApiError) return e.code;
  if (e instanceof TypeError) return 'NETWORK';
  return 'UNKNOWN';
}
