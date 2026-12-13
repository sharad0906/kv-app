import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Button, Card, EmptyState, ErrorState, Skeleton, Text } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { PlayHeader } from '../../src/features/play/Header';
import { useTeams } from '../../src/api/teams';
import { teamLine } from '../../src/features/volleyball/teams';

/** VB-FE-05: My teams. Tap to edit; the creator manages the team. */
export default function MyTeams() {
  const { t } = useTranslation(); const q = useTeams('', true); const items = q.data ?? [];
  return (
    <Screen footer={<Button flex title={t('vb.createTeam')} onPress={() => router.push('/teams/new' as never)} testID="create-team" />} onRefresh={() => { void q.refetch(); }} refreshing={q.isRefetching}>
      <PlayHeader title={t('vb.myTeams')} />
      {q.isLoading ? <Skeleton height={72} round={16} /> : q.isError ? <ErrorState message={t('vb.teamsUnavailable')} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} />
        : !items.length ? <EmptyState icon="ball" title={t('vb.noTeams')} body={t('vb.noTeamsBody')} actionLabel={t('vb.createTeam')} onAction={() => router.push('/teams/new' as never)} />
        : items.map((x) => (
          <Card key={x.id} onPress={() => router.push(`/teams/${x.id}` as never)} accessibilityLabel={x.name} testID="team-row" style={{ gap: 2 }}>
            <Text weight={800}>{x.name}</Text>
            <Text variant="sm" color={colors.muted} numberOfLines={2}>{t('vb.aSide', { n: x.members.filter((m) => m.role === 'STARTER').length })} · {teamLine(x)}</Text>
            {x.members.some((m) => m.role === 'BENCH' || m.role === 'LIBERO') ? <Text variant="xs" color={colors.muted}>{t('vb.benchCount', { n: x.members.filter((m) => m.role === 'BENCH').length })}{x.members.some((m) => m.role === 'LIBERO') ? ` · ${t('vb.libero')}` : ''}</Text> : null}
          </Card>))}
    </Screen>
  );
}
