import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '@kv/i18n';
import { EmptyState, ErrorState, Skeleton } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { PlayHeader } from '../../src/features/play/Header';
import { MatchCard } from '../../src/features/play/PlayParts';
import { useLiveMatches } from '../../src/api/matches';
import { errorCode } from '../../src/lib/api';

/** Live matches only (status LIVE) */
export default function LiveNow() {
  const { t } = useTranslation(); const q = useLiveMatches(30); const items = q.data?.items ?? [];
  return (
    <Screen onRefresh={() => { void q.refetch(); }} refreshing={q.isRefetching}>
      <PlayHeader title={t('play.liveNow')} />
      {q.isLoading ? [0, 1, 2].map((i) => <Skeleton key={i} height={88} round={16} />) : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} />
        : !items.length ? <EmptyState icon="ball" title={t('play.noLive')} actionLabel={t('play.startMatch')} onAction={() => router.push('/match/new')} />
        : items.map((m) => <MatchCard key={m.id} m={m} onPress={() => router.push(`/match/${m.id}/live` as never)} />)}
    </Screen>
  );
}
