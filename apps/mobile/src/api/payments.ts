import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { track } from '../lib/analytics';
import { unwrap, type Schemas } from '@kv/api-client';
import { api } from '../lib/api';
import { API_URL } from '../lib/config';
import { uuid } from '../lib/time';
import { useAuth } from '../store/auth';

const authed = () => useAuth((s) => !!s.tokens);
export const useBatchPublic = (id?: string) => useQuery({ queryKey: ['batch', id], enabled: !!id, queryFn: async () => unwrap(await api.GET('/batches/{batchId}', { params: { path: { batchId: id! } } })) });
export const useEnrolment = (id?: string) => useQuery({ queryKey: ['enrolment', id], enabled: !!id, queryFn: async () => unwrap(await api.GET('/enrolments/{enrolmentId}', { params: { path: { enrolmentId: id! } } })) });
export const useBooking = (id?: string) => useQuery({ queryKey: ['booking', id], enabled: !!id, queryFn: async () => unwrap(await api.GET('/bookings/{bookingId}', { params: { path: { bookingId: id! } } })) });
export const useMyEnrolments = (status?: Schemas['EnrolmentStatus']) => {
  const a = authed();
  return useQuery({ queryKey: ['enrolments', status ?? 'all'], enabled: a, queryFn: async () => unwrap(await api.GET('/enrolments', { params: { query: { status } } })) });
};
function useRefresh() {
  const qc = useQueryClient();
  return () => { for (const k of ['enrolments', 'enrolment', 'booking', 'me-sessions', 'me-payments', 'home', 'me']) void qc.invalidateQueries({ queryKey: [k] }); };
}
export function useCreateEnrolment() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (b: { batchId: string; playerId: string; plan: Schemas['Enrolment']['plan'] & string }) => unwrap(await api.POST('/enrolments', { params: { header: { 'Idempotency-Key': uuid() } }, body: b })),
    onSuccess: () => { track('enrol_started'); refresh(); },
  });
}
export const useCancelEnrolment = () => { const refresh = useRefresh(); return useMutation({ mutationFn: async (id: string) => unwrap(await api.POST('/enrolments/{enrolmentId}/cancel', { params: { path: { enrolmentId: id } } })), onSuccess: refresh }); };
/** One Idempotency-Key per attempt (a retry after FAILED is a new attempt). */
export const useCreateOrder = () => useMutation({
  mutationFn: async (b: { enrolmentId?: string; bookingId?: string; enableAutopay?: boolean }) => unwrap(await api.POST('/payments/orders', { params: { header: { 'Idempotency-Key': uuid() } }, body: b })),
});
export const getPayment = async (id: string) => unwrap(await api.GET('/payments/{paymentId}', { params: { path: { paymentId: id } } }));
export function useMyPayments() {
  const a = authed();
  return useInfiniteQuery({
    queryKey: ['me-payments'], enabled: a, initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => unwrap(await api.GET('/me/payments', { params: { query: { cursor: pageParam, limit: 20 } } })),
    getNextPageParam: (p) => p.nextCursor ?? undefined,
  });
}
export const useRefundQuote = (enrolmentId?: string) => useQuery({ queryKey: ['refund-quote', enrolmentId], enabled: !!enrolmentId, queryFn: async () => unwrap(await api.GET('/enrolments/{enrolmentId}/refund-quote', { params: { path: { enrolmentId: enrolmentId! } } })) });
export function useRequestRefund() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: async (b: { enrolmentId: string; reason?: string }) => unwrap(await api.POST('/refunds', { params: { header: { 'Idempotency-Key': uuid() } }, body: b })), onSuccess: refresh });
}
export function useCancelAutopay() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: async (enrolmentId: string) => { await api.DELETE('/autopay/mandates/{enrolmentId}', { params: { path: { enrolmentId } } }); }, onSuccess: refresh });
}
export function useCancelBooking() {
  const refresh = useRefresh();
  return useMutation({ mutationFn: async (id: string) => unwrap(await api.POST('/bookings/{bookingId}/cancel', { params: { path: { bookingId: id } } })), onSuccess: refresh });
}
/** Dev-only gateway simulation (mock adapter): drives the same webhook path as a real capture. */
export const devPay = async (paymentId: string, outcome: 'succeed' | 'fail') => { await fetch(`${API_URL}/_dev/payments/${paymentId}/${outcome}`, { method: 'POST' }); };
/**
 * Invoice PDF: the endpoint needs the bearer token and 302s to a signed URL. Resolve that URL (headers only) so the
 * system browser / PDF viewer can open it without credentials.
 */
export async function resolveInvoiceUrl(invoiceId: string): Promise<string> {
  const ctl = new AbortController();
  const r = await fetch(`${API_URL}/invoices/${invoiceId}/pdf`, { headers: { authorization: `Bearer ${useAuth.getState().tokens?.accessToken ?? ''}` }, signal: ctl.signal });
  const url = r.url; ctl.abort();
  if (!r.ok) throw new Error('INVOICE_UNAVAILABLE');
  return url;
}
