import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { BottomSheet, Button, ErrorState, Field, formatINR, Skeleton, Text, toast } from '@kv/ui';
import { useRefundQuote, useRequestRefund } from '../../api/payments';
import { errorCode } from '../../lib/api';
import { refundOutcome } from './util';

/** US-PAY-03: show the computed amount (BR-38) before confirming. */
export function RefundSheet({ enrolment, onClose }: { enrolment?: Schemas['Enrolment']; onClose: () => void }) {
  const { t } = useTranslation(); const quote = useRefundQuote(enrolment?.id); const req = useRequestRefund(); const [reason, setReason] = useState('');
  const [done, setDone] = useState<Schemas['Refund']>();
  const q = quote.data;
  const close = () => { setDone(undefined); setReason(''); onClose(); };
  return (
    <BottomSheet visible={!!enrolment} onClose={close} title={t('sess.refundTitle')} closeLabel={t('common.close')}>
      <Text weight={700}>{enrolment?.batch?.title} · {enrolment?.player?.displayName}</Text>
      {done ? (
        <><Text testID="refund-done" weight={700} color={colors.success}>{t('sess.refundDone')}</Text><Text variant="sm" color={colors.muted}>{refundOutcome(done) === 'processed' ? t('sess.refundProcessed', { amount: formatINR(done.approvedPaise ?? done.computedPaise ?? 0) }) : t('sess.refundPending')}</Text><Button title={t('common.done')} onPress={close} /></>
      ) : quote.isLoading ? <Skeleton height={80} round={12} /> : quote.isError ? <ErrorState message={errorMessage(errorCode(quote.error), t)} retryLabel={t('common.retry')} onRetry={() => { void quote.refetch(); }} /> : (
        <>
          <Text size={22} weight={800} testID="refund-amount">{formatINR(q?.amountPaise ?? 0)}</Text>
          <Text variant="sm" color={colors.muted}>{q?.explanation}</Text>
          {q && !q.eligible ? <Text variant="sm" color={colors.warning} weight={600}>{t('sess.refundIneligible')}</Text> : null}
          <Field label={t('sess.refundReason')} value={reason} onChangeText={setReason} maxLength={300} />
          <Button variant="accent" title={t('sess.refundSubmit')} loading={req.isPending} onPress={() => req.mutate({ enrolmentId: enrolment!.id!, reason: reason.trim() || undefined }, { onSuccess: setDone, onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} />
        </>
      )}
    </BottomSheet>
  );
}
