import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { BottomSheet, Button, Card, ErrorState, Field, Skeleton, Text, toast } from '@kv/ui';
import { Screen } from '../../../src/components/Screen';
import { PlayHeader } from '../../../src/features/play/Header';
import { ScoreHeader } from '../../../src/features/play/PlayParts';
import { hoursLeft, sideName } from '../../../src/features/play/util';
import { useMatch, useMatchAction } from '../../../src/api/matches';
import { errorCode } from '../../../src/lib/api';

/** Confirm / dispute a submitted result (one player or parent per side) */
export default function ConfirmMatch() {
  const { t } = useTranslation(); const { id } = useLocalSearchParams<{ id: string }>(); const q = useMatch(id); const act = useMatchAction(id); const m = q.data;
  const [open, setOpen] = useState(false); const [reason, setReason] = useState(''); const err = (e: unknown) => toast(errorMessage(errorCode(e), t), 'error');
  if (q.isLoading) return <Screen><PlayHeader title={t('play.confirmTitle')} /><Skeleton height={150} round={20} /></Screen>;
  if (q.isError || !m) return <Screen><PlayHeader title={t('play.confirmTitle')} /><ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /></Screen>;
  const hrs = hoursLeft(m.deadlineAt); const can = m.status === 'SUBMITTED' && !!m.me?.canConfirm;
  return (
    <Screen footer={can ? <><Button flex variant="secondary" title={t('play.disputeBtn')} onPress={() => setOpen(true)} testID="dispute" /><Button flex title={t('play.confirmBtn')} loading={act.confirm.isPending} testID="confirm"
      onPress={() => act.confirm.mutate(undefined, { onSuccess: () => { toast(t('play.confirmed'), 'success'); router.replace(`/match/${id}` as never); }, onError: err })} /></> : undefined}>
      <PlayHeader title={t('play.confirmTitle')} />
      <Text variant="sm" color={colors.muted}>{t('play.confirmBody')}</Text>
      <ScoreHeader slots={m.slots} gamesWon={m.gamesWon} games={m.games} />
      {m.winnerSide ? <Card><Text weight={800}>{sideName(m.slots, m.winnerSide as 1 | 2)}</Text>{m.playerOfMatch ? <Text variant="sm" color={colors.muted}>{t('play.pom')}: {m.playerOfMatch.displayName}</Text> : null}</Card> : null}
      {hrs ? <View><Text variant="sm" weight={700} color={colors.accent}>{t('play.hoursLeft', { n: hrs })}</Text><Text variant="xs" color={colors.muted}>{t('play.autoNote')}</Text></View> : null}
      {!can ? <Text variant="sm" color={colors.muted}>{t(`play.status.${m.status}`)}</Text> : null}
      <BottomSheet visible={open} onClose={() => setOpen(false)} title={t('play.disputeTitle')} closeLabel={t('common.close')}>
        <Field label={t('play.disputeReason')} value={reason} onChangeText={setReason} multiline maxLength={300} testID="dispute-reason" />
        <Button variant="accent" title={t('play.disputeSend')} disabled={reason.trim().length < 3} loading={act.dispute.isPending}
          onPress={() => act.dispute.mutate(reason.trim(), { onSuccess: () => { setOpen(false); toast(t('play.disputed'), 'success'); router.replace(`/match/${id}` as never); }, onError: err })} />
      </BottomSheet>
    </Screen>
  );
}
