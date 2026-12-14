import { useIsTeen } from '../../src/api/teen';
import { useCallback, useEffect, useRef, useState } from 'react';
import { track } from '../../src/lib/analytics';
import { Linking, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { Button, Card, ErrorState, formatINR, Icon, Skeleton, Text, toast } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { devPay, getPayment, resolveInvoiceUrl, useBooking, useCreateOrder, useEnrolment } from '../../src/api/payments';
import { DEV_TOOLS } from '../../src/lib/config';
import { errorCode } from '../../src/lib/api';
import { autopayMax, holdLeft, payPhase } from '../../src/features/pay/pricing';
import { istDate, istTimeLabel } from '../../src/lib/time';

type Stage = 'review' | 'opening' | 'pay' | 'done';

/** Payment for a held enrolment or booking: order -> gateway -> poll (<= 60 s) -> success / failed / processing (US-PAY-01/02). */
/** Teens have no payment methods (D-206): the parent pays. */
export default function Pay() {
  const { t } = useTranslation(); const teen = useIsTeen();
  if (teen) return <Screen><Text variant="h2" style={{ marginTop: 16 }}>{t('teen.parentPays')}</Text><Button variant="secondary" title={t('common.back')} onPress={() => router.back()} /></Screen>;
  return <PayFlow />;
}
function PayFlow() {
  const { t } = useTranslation(); const qc = useQueryClient();
  const { ref, kind, autopay, go } = useLocalSearchParams<{ ref: string; kind: 'enrolment' | 'booking'; autopay?: string; go?: string }>();
  const enrol = useEnrolment(kind === 'enrolment' ? ref : undefined); const booking = useBooking(kind === 'booking' ? ref : undefined);
  const order = useCreateOrder();
  const [stage, setStage] = useState<Stage>('review'); const [payment, setPayment] = useState<Schemas['Payment']>(); const [orderRes, setOrderRes] = useState<Schemas['PaymentOrder']>();
  const [elapsed, setElapsed] = useState(0); const [tick, setTick] = useState(Date.now()); const started = useRef(false); const t0 = useRef(0);

  const e = enrol.data; const b = booking.data;
  const amount = kind === 'enrolment' ? e?.amountDuePaise : b?.pricePaise;
  const holdIso = kind === 'enrolment' ? (e?.status === 'OFFERED' ? e.offerExpiresAt : e?.holdExpiresAt) : b?.holdExpiresAt;
  const label = kind === 'enrolment' ? t('pay.enrolLabel', { batch: e?.batch?.title ?? '', player: e?.player?.displayName ?? '' }) : t('pay.trialLabel', { coach: b?.coach?.displayName ?? '' });
  const settled = (kind === 'enrolment' ? e?.status === 'ACTIVE' : b?.status === 'CONFIRMED') && stage === 'review';

  const start = useCallback(() => {
    setStage('opening');
    order.mutate(kind === 'enrolment' ? { enrolmentId: ref, enableAutopay: autopay === '1' } : { bookingId: ref }, {
      onSuccess: (o) => { setOrderRes(o); setPayment({ id: o.paymentId, status: 'CREATED', amountPaise: o.amountPaise }); t0.current = Date.now(); setElapsed(0); setStage('pay'); },
      onError: (err) => { setStage('review'); toast(errorMessage(errorCode(err), t), 'error'); },
    });
  }, [kind, ref, autopay, order, t]);
  // arriving from S05 / S17: open the order straight away, once the hold is known to be live
  useEffect(() => { if (go === '1' && !started.current && amount != null && !settled) { started.current = true; start(); } }, [go, amount, settled, start]);

  // poll GET /payments/{id} every 2 s while waiting; the webhook is the source of truth
  const phase = payPhase(payment?.status, elapsed);
  useEffect(() => {
    if (stage !== 'pay' || !payment?.id || phase === 'success' || phase === 'failed') return;
    const id = setInterval(async () => {
      setElapsed(Date.now() - t0.current);
      try { const p = await getPayment(payment.id!); setPayment(p); if (p.status === 'CAPTURED' || p.status === 'FAILED') { track(p.status === 'CAPTURED' ? 'payment_succeeded' : 'payment_failed'); void qc.invalidateQueries(); } } catch { /* keep polling */ }
    }, 2000);
    return () => clearInterval(id);
  }, [stage, payment?.id, phase, qc]);
  useEffect(() => { const id = setInterval(() => setTick(Date.now()), 1000); return () => clearInterval(id); }, []);

  const hold = holdLeft(holdIso, tick);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/discover'));
  const head = <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><View style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></View><Text variant="h2">{t('pay.title')}</Text></View>;

  if ((kind === 'enrolment' ? enrol : booking).isLoading) return <Screen>{head}<Skeleton height={100} round={16} /></Screen>;
  if ((kind === 'enrolment' ? enrol : booking).isError) return <Screen>{head}<ErrorState message={errorMessage(errorCode((kind === 'enrolment' ? enrol : booking).error), t)} retryLabel={t('common.retry')} onRetry={() => { void (kind === 'enrolment' ? enrol : booking).refetch(); }} /></Screen>;

  const circle = (name: 'check' | 'clock' | 'lock', bg: string, fg: string) => <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}><Icon name={name} size={36} color={fg} /></View>;
  const openInvoice = async () => {
    const id = payment?.invoiceId ?? undefined;
    try {
      let inv = id; if (!inv && payment?.id) inv = (await getPayment(payment.id)).invoiceId ?? undefined;
      if (!inv) throw new Error('x');
      const url = await resolveInvoiceUrl(inv); void Linking.openURL(url);
    } catch { toast(t('pay.invoiceError'), 'error'); }
  };

  if (stage === 'pay' && phase === 'success' || settled) {
    return (
      <Screen footer={<><Button flex variant="secondary" title={t('pay.invoice')} onPress={openInvoice} /><Button flex title={t('pay.viewSessions')} onPress={() => router.replace('/sessions')} /></>}>
        <View style={{ alignItems: 'center', gap: 10, paddingTop: 40 }}>
          {circle('check', colors.successSoft, colors.success)}
          <Text variant="h1" testID="pay-success">{t('pay.success')}</Text>
          <Text color={colors.muted} style={{ textAlign: 'center' }}>{t('pay.successBody', { what: label, price: formatINR(payment?.amountPaise ?? amount ?? 0) })}</Text>
          {orderRes?.mandate ? <Text variant="sm" color={colors.muted}>{t('pay.autopayOn', { max: formatINR(orderRes.mandate.maxAmountPaise ?? autopayMax(amount ?? 0)) })}</Text> : null}
        </View>
      </Screen>
    );
  }
  if (stage === 'pay' && phase === 'failed') {
    return (
      <Screen footer={<><Button flex variant="secondary" title={t('common.back')} onPress={back} /><Button flex variant="accent" title={t('pay.retry')} onPress={start} /></>}>
        <View style={{ alignItems: 'center', gap: 10, paddingTop: 40 }}>
          {circle('lock', colors.accentSoft, colors.accent)}
          <Text variant="h1" testID="pay-failed">{t('pay.failed')}</Text>
          <Text color={colors.muted} style={{ textAlign: 'center' }}>{payment?.failureReason ?? t('pay.failedBody')}</Text>
        </View>
      </Screen>
    );
  }
  if (stage === 'pay' && phase === 'processing') {
    return (
      <Screen footer={<><Button flex variant="secondary" title={t('pay.viewSessions')} onPress={() => router.replace('/sessions')} /><Button flex title={t('pay.check')} onPress={() => { t0.current = Date.now(); setElapsed(0); }} /></>}>
        <View style={{ alignItems: 'center', gap: 10, paddingTop: 40 }}>
          {circle('clock', colors.warningSoft, colors.warning)}
          <Text variant="h1" testID="pay-processing">{t('pay.processing')}</Text>
          <Text color={colors.muted} style={{ textAlign: 'center' }}>{t('pay.processingBody')}</Text>
        </View>
      </Screen>
    );
  }
  const expired = hold?.expired || (kind === 'booking' && b && b.status !== 'HELD' && b.status !== 'CONFIRMED') || (kind === 'enrolment' && e && e.status !== 'PENDING_PAYMENT' && e.status !== 'OFFERED' && e.status !== 'RENEWAL_DUE' && e.status !== 'ACTIVE');
  return (
    <Screen footer={stage === 'pay' ? undefined : <Button flex variant="accent" title={t('pay.pay', { price: formatINR(amount ?? 0) })} loading={stage === 'opening'} disabled={!!expired} onPress={start} />}>
      {head}
      <Card style={{ gap: 6 }}>
        <Text weight={700}>{label}</Text>
        {kind === 'booking' && (b?.session?.startsAt ?? b?.slot?.startsAt) ? <Text variant="xs" color={colors.muted}>{istDate((b.session?.startsAt ?? b.slot?.startsAt)!)} · {istTimeLabel((b.session?.startsAt ?? b.slot?.startsAt)!)}</Text> : null}
        <Text size={18} weight={800}>{formatINR(amount ?? 0)}</Text>
        {hold && !expired ? <Text variant="sm" weight={600} color={colors.warning} testID="hold">{t('pay.hold', { mm: hold.mm })}</Text> : null}
        {expired ? <><Text weight={700} color={colors.danger}>{t('pay.expired')}</Text><Text variant="sm" color={colors.muted}>{t('pay.expiredBody')}</Text></> : null}
        {e?.status === 'OFFERED' && e.offerExpiresAt ? <Text variant="sm" color={colors.muted}>{t('pay.offerNote', { when: `${istDate(e.offerExpiresAt)} ${istTimeLabel(e.offerExpiresAt)}` })}</Text> : null}
      </Card>
      {stage === 'pay' ? (
        <Card style={{ gap: 10, alignItems: 'center' }}>
          <Text weight={700} testID="pay-waiting">{t('pay.waiting')}</Text><Text variant="sm" color={colors.muted} style={{ textAlign: 'center' }}>{t('pay.waitingBody')}</Text>
          {/* Real gateway SDK needs live keys (not available in Phase 1 build); the mock adapter is driven by the dev endpoints below. */}
          {DEV_TOOLS && payment?.id ? <><Button compact variant="secondary" title={t('pay.devSucceed')} onPress={() => { void devPay(payment.id!, 'succeed'); }} /><Button compact variant="secondary" title={t('pay.devFail')} onPress={() => { void devPay(payment.id!, 'fail'); }} /></> : null}
        </Card>
      ) : null}
    </Screen>
  );
}
