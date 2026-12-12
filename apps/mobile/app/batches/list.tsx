import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, EmptyState, ErrorState, Icon, IconChip, PageTitle, Pill, Skeleton, Text, formatINR, sportIcon } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { useCoachBatches } from '../../src/api/schedule';
import { errorCode } from '../../src/lib/api';
import { sportLabel } from '../../src/lib/sport';

const statusTone = (s?: string) => (s === 'ACTIVE' ? 'green' : s === 'DRAFT' ? 'blue' : 'yellow') as 'green' | 'blue' | 'yellow';

/** Coach's batches (entry to S15 edit), D-100L cards: sport chip, schedule and fee rows, seats bar. */
export default function BatchList() {
  const { t } = useTranslation(); const q = useCoachBatches();
  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching} footer={<Button flex icon="plus" title={t('sched.newBatch')} onPress={() => router.push('/batches/new')} />}>
      <View style={{ marginTop: 8 }}><PageTitle title={t('sched.batches')} count={q.data?.length || undefined} /></View>
      {q.isLoading ? <><Skeleton height={130} round={20} /><Skeleton height={130} round={20} /></> : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => q.refetch()} /> :
        !q.data?.length ? <EmptyState icon="calendar" title={t('sched.empty')} body={t('sched.emptyBody')} /> :
        q.data.map((b) => {
          const cap = b.capacity ?? 0; const n = b.enrolledCount ?? 0; const pct = cap ? Math.min(100, (n / cap) * 100) : 0; const full = cap > 0 && n >= cap;
          return (
            <Card key={b.id} onPress={() => router.push(`/batches/${b.id}`)} accessibilityLabel={b.title} style={{ gap: 12 }} testID="batch-card">
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <IconChip icon={sportIcon(b.sportCode)} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text weight={800} numberOfLines={1}>{b.title}</Text>
                  <Text variant="xs" color={colors.muted} numberOfLines={1}>{[sportLabel(b.sportCode, t), b.level ? t(`batch.${b.level}`, { defaultValue: '' }) : '', b.venue?.name].filter(Boolean).join(' · ')}</Text>
                </View>
                <Pill tone={statusTone(b.status)} label={t(`batch.${b.status}`)} />
              </View>
              <View style={{ flexDirection: 'row', gap: 12, borderTopWidth: 1, borderTopColor: colors.hairline, paddingTop: 10 }}>
                <View style={{ flex: 1.4, flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="calendar" size={14} color={colors.muted} /><Text variant="xs" weight={700} style={{ flexShrink: 1 }}>{b.scheduleLabel}</Text></View>
                <Text variant="xs" weight={800} color={colors.primary}>{formatINR(b.feePaise)}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flex: 1, height: 8, borderRadius: 99, backgroundColor: colors.segment, overflow: 'hidden' }}><View style={{ width: `${pct}%`, height: '100%', borderRadius: 99, backgroundColor: full ? colors.accent : colors.primary }} /></View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="users" size={14} color={colors.muted} /><Text variant="xs" weight={800} color={full ? colors.accent : colors.ink}>{n}/{cap}</Text></View>
              </View>
            </Card>
          );
        })}
    </Screen>
  );
}
