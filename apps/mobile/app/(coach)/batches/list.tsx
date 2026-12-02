import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, EmptyState, ErrorState, Pill, Skeleton, Text, formatINR } from '@kv/ui';
import { Screen } from '../../../src/components/Screen';
import { useCoachBatches } from '../../../src/api/schedule';
import { errorCode } from '../../../src/lib/api';

/** Coach's batches (entry to S15 edit) */
export default function BatchList() {
  const { t } = useTranslation(); const q = useCoachBatches();
  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching} footer={<Button flex title={t('sched.newBatch')} onPress={() => router.push('/(coach)/batches/new')} />}>
      <Text variant="h1" style={{ marginTop: 8 }}>{t('sched.batches')}</Text>
      {q.isLoading ? <Skeleton height={72} round={16} /> : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => q.refetch()} /> :
        !q.data?.length ? <EmptyState icon="calendar" title={t('sched.empty')} body={t('sched.emptyBody')} /> :
        q.data.map((b) => (
          <Card key={b.id} onPress={() => router.push(`/(coach)/batches/${b.id}`)} accessibilityLabel={b.title} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text weight={700}>{b.title}</Text><Pill tone={b.status === 'ACTIVE' ? 'green' : 'yellow'} label={t(`batch.${b.status}`)} /></View>
            <Text variant="xs" color={colors.muted}>{b.scheduleLabel} · {formatINR(b.feePaise)} · {b.enrolledCount ?? 0}/{b.capacity}</Text>
          </Card>
        ))}
    </Screen>
  );
}
