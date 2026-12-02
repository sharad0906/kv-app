import createClient, { type Middleware } from 'openapi-fetch';
import type { paths, components } from './schema';

export type { paths, components };
export type Schemas = components['schemas'];
export type Problem = Schemas['Problem'];

export interface TokenStore {
  getAccess(): string | null;
  getRefresh(): string | null;
  set(tokens: { accessToken: string; refreshToken: string } | null): Promise<void> | void;
  /** called when refresh fails: force logout */
  onSignedOut?(): void;
}

export interface ClientOptions { baseUrl: string; tokens: TokenStore; fetch?: typeof fetch }

export function createApi({ baseUrl, tokens, fetch: f }: ClientOptions) {
  const doFetch: typeof fetch = (...a) => (f ?? fetch)(...a);
  let refreshing: Promise<boolean> | null = null;

  async function refresh(): Promise<boolean> {
    const rt = tokens.getRefresh();
    if (!rt) return false;
    try {
      const res = await doFetch(`${baseUrl}/auth/refresh`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refreshToken: rt }),
      });
      if (!res.ok) throw new Error('refresh failed');
      const body = (await res.json()) as Schemas['AuthTokens'];
      await tokens.set({ accessToken: body.accessToken, refreshToken: body.refreshToken });
      return true;
    } catch {
      await tokens.set(null);
      tokens.onSignedOut?.();
      return false;
    }
  }

  const auth: Middleware = {
    onRequest({ request }) {
      const at = tokens.getAccess();
      if (at && !request.headers.has('authorization')) request.headers.set('authorization', `Bearer ${at}`);
      return request;
    },
    async onResponse({ request, response }) {
      const isAuthCall = new URL(request.url).pathname.includes('/auth/');
      if (response.status !== 401 || isAuthCall) return response;
      refreshing ??= refresh().finally(() => { refreshing = null; });
      if (!(await refreshing)) return response;
      const retry = request.clone();
      retry.headers.set('authorization', `Bearer ${tokens.getAccess()}`);
      return doFetch(retry);
    },
  };

  const client = createClient<paths>({ baseUrl, fetch: (r) => doFetch(r) });
  client.use(auth);
  return client;
}
export type Api = ReturnType<typeof createApi>;

/** Error carrying the RFC 9457 problem `code` for i18n mapping (errors.<code>) */
export class ApiError extends Error {
  constructor(public status: number, public code: string, public problem?: Problem) {
    super(problem?.title ?? code);
  }
}
export function unwrap<T>(r: { data?: T; error?: unknown; response: Response }): T {
  if (r.error !== undefined || r.data === undefined) {
    const p = (r.error ?? {}) as Partial<Problem>;
    // 204 has no body; treat as success
    if (r.response.ok) return undefined as T;
    throw new ApiError(r.response.status, (p.code as string) ?? 'INTERNAL', p as Problem);
  }
  return r.data;
}
