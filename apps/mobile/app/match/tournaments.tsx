import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Button, Card, Chip, EmptyState, ErrorState, Pill, Skeleton, Text, IconChip } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { sportLabel } from '../../src/lib/sport';
import { Screen } from '../../src/components/Screen';
import { PlayHeader } from '../../src/features/play/Header';
import { statusFilters } from '../../src/features/play/util';
import { useCompetitions } from '../../src/api/competitions';
import { errorCode } from '../../src/lib/api';

export const compTone = (s: Schemas['CompetitionStatus']) => (s === 'ENTRIES_OPEN' ? 'green' : s === 'LIVE' ? 'orange' : s === 'COMPLETED' ? 'blue' : 'yellow') as 'green' | 'orange' | 'blue' | 'yellow';

/** Tournaments list: filter by status, "Mine" */
export default function Tournaments() {
  const { t } = useTranslation(); const [status, setStatus] = useState<(typeof statusFilters)[number]>('ALL'); const [mine, setMine] = useState(false);
  const q = useCompetitions({ status: status === 'ALL' ? undefined : status, mine }); const items = (q.data?.pages ?? []).flatMap((p) => p.items ?? []);
  return (
    <Screen onRefresh={() => { void q.refetch(); }} refreshing={q.isRefetching && !q.isFetchingNextPage}>
      <PlayHeader title={t('play.tournaments')} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {statusFilters.map((s) => <Chip key={s} label={t(`tour.f_${s}`)} active={status === s} onPress={() => setStatus(s)} />)}
        <Chip label={t('tour.mine')} active={mine} onPress={() => setMine(!mine)} />
      </View>
      {q.isLoading ? [0, 1, 2].map((i) => <Skeleton key={i} height={96} round={16} />) : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} />
        : !items.length ? <EmptyState icon="trophy" title={t('tour.none')} body={t('tour.noneBody')} actionLabel={t('play.startMatch')} onAction={() => router.push('/match/new')} />
        : <>{items.map((c) => (
          <Card key={c.id} onPress={() => router.push(`/tournament/${c.id}` as never)} accessibilityLabel={c.name} testID="tour-card" style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
            <IconChip icon="trophy" tone="peach" />
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}><Text weight={800} style={{ flex: 1 }}>{c.name}</Text><Pill label={t(`tour.s_${c.status}`)} tone={compTone(c.status)} /></View>
              <Text variant="sm" color={colors.muted}>{[sportLabel(c.sportCode, t), c.venueName, c.startsOn].filter(Boolean).join(' \u00b7 ')}</Text>
              <Text variant="xs" color={colors.muted}>{c.categories.map((x) => t(`play.${x.category}`)).join(' \u00b7 ')} \u00b7 {t('tour.by', { name: c.organiserName })}</Text>
            </View>
          </Card>))}
          {q.hasNextPage ? <Button variant="secondary" title={t('play.seeAll')} loading={q.isFetchingNextPage} onPress={() => { void q.fetchNextPage(); }} /> : null}</>}
    </Screen>
  );
}
