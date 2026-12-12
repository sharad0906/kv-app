import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Card, EmptyState, ErrorState, Pill, Skeleton, Text, RankBadge } from '@kv/ui';
import { Screen } from '../../../src/components/Screen';
import { PlayHeader } from '../../../src/features/play/Header';
import { gamesLabel, sideLabel, statusTone, type Category, type Match } from '../../../src/features/play/util';
import { useFixture } from '../../../src/api/competitions';
import { errorCode } from '../../../src/lib/api';

function MatchBox({ m, w = 200 }: { m: Match; w?: number | '100%' }) {
  const { t } = useTranslation(); const win = m.winnerSide;
  return (
    <Card onPress={() => router.push(`/match/${m.id}` as never)} accessibilityLabel={`${sideLabel(m, 1, t('tour.tbd'))} ${t('play.vs')} ${sideLabel(m, 2, t('tour.tbd'))}`} testID="fx-match" style={{ width: w, gap: 4, padding: 10 }}>
      {([1, 2] as const).map((s) => <Text key={s} variant="sm" weight={win === s ? 800 : 500} color={win === s ? colors.ink : colors.muted} numberOfLines={1}>{sideLabel(m, s, t('tour.tbd'))}</Text>)}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text variant="xs" color={colors.muted}>{gamesLabel(m.games)}</Text><Pill label={t(`play.status.${m.status}`)} tone={statusTone(m.status)} /></View>
    </Card>
  );
}

/** Bracket (knockout, rounds as columns) or round-robin table + matches */
export default function Fixture() {
  const { t } = useTranslation(); const { id, category } = useLocalSearchParams<{ id: string; category: Category }>(); const q = useFixture(id, category); const f = q.data;
  if (q.isLoading) return <Screen><PlayHeader title={t('tour.fixture')} /><Skeleton height={200} round={16} /></Screen>;
  if (q.isError || !f) return <Screen><PlayHeader title={t('tour.fixture')} /><ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /></Screen>;
  const rr = f.fixtureType === 'ROUND_ROBIN';
  return (
    <Screen onRefresh={() => { void q.refetch(); }} refreshing={q.isRefetching}>
      <PlayHeader title={`${t('tour.fixture')} · ${t(`play.${f.category}`)}`} />
      {!f.rounds?.length ? <EmptyState icon="trophy" title={t('tour.noFixture')} /> : null}
      {rr && f.table?.length ? (
        <Card style={{ gap: 6 }} testID="rr-table">
          <View style={{ flexDirection: 'row' }}><Text variant="xs" weight={700} color={colors.muted} style={{ width: 50 }}>#</Text><Text variant="xs" weight={700} color={colors.muted} style={{ flex: 1 }}>{t('tour.team')}</Text>
            {['P', 'W', 'GD', 'PD'].map((h) => <Text key={h} variant="xs" weight={700} color={colors.muted} style={{ width: 34, textAlign: 'right' }}>{h}</Text>)}</View>
          {f.table.map((r) => (
            <View key={r.entryId} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, borderTopWidth: 1, borderTopColor: colors.hairline }}><View style={{ width: 44 }}><RankBadge rank={r.rank} /></View><Text style={{ flex: 1 }} numberOfLines={1}>{r.label}</Text>
              {[r.played, r.wins, r.gameDiff, r.pointDiff].map((v, i) => <Text key={i} variant="sm" style={{ width: 34, textAlign: 'right' }}>{v}</Text>)}</View>))}
        </Card>
      ) : null}
      {rr ? (f.rounds ?? []).map((r) => (
        <View key={r.roundNo} style={{ gap: 8 }}><Text size={16} weight={800}>{r.name}</Text>{(r.matches ?? []).map((m) => <MatchBox key={m.id} m={m} w="100%" />)}</View>
      )) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} testID="bracket" contentContainerStyle={{ gap: 14, paddingRight: 16 }}>
          {(f.rounds ?? []).map((r) => (
            <View key={r.roundNo} style={{ gap: 10, justifyContent: 'space-around' }}><Text size={16} weight={800}>{r.name}</Text>{(r.matches ?? []).map((m) => <MatchBox key={m.id} m={m} />)}</View>))}
        </ScrollView>
      )}
    </Screen>
  );
}
