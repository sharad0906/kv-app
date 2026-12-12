import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '@kv/i18n';
import { Button, EmptyState, ErrorState, Skeleton } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { PlayHeader } from '../../src/features/play/Header';
import { sortMatches } from '../../src/features/play/util';
import { MatchCard } from '../../src/features/play/PlayParts';
import { useMyMatches } from '../../src/api/matches';
import { errorCode } from '../../src/lib/api';

/** My matches: participant, scorer or creator; action-needed first */
export default function MyMatches() {
  const { t } = useTranslation(); const q = useMyMatches(); const all = (q.data?.pages ?? []).flatMap((p) => p.items ?? []);
  const items = [...all.filter((m) => m.me?.needsMyAction), ...sortMatches(all.filter((m) => !m.me?.needsMyAction), true)];
  return (
    <Screen onRefresh={() => { void q.refetch(); }} refreshing={q.isRefetching && !q.isFetchingNextPage}>
      <PlayHeader title={t('play.myMatches')} />
      {q.isLoading ? [0, 1, 2].map((i) => <Skeleton key={i} height={88} round={16} />) : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} />
        : !items.length ? <EmptyState icon="ball" title={t('play.noMatches')} actionLabel={t('play.startMatch')} onAction={() => router.push('/match/new')} />
        : <>{items.map((m) => <MatchCard key={m.id} m={m} onPress={() => router.push(`/match/${m.id}` as never)} />)}
          {q.hasNextPage ? <Button variant="secondary" title={t('play.seeAll')} loading={q.isFetchingNextPage} onPress={() => { void q.fetchNextPage(); }} /> : null}</>}
    </Screen>
  );
}
