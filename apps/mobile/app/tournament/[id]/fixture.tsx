import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import type { Schemas } from '@kv/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Card, Chip, EmptyState, ErrorState, Icon, Pill, Skeleton, Text, RankBadge, SectionTitle } from '@kv/ui';
import { Screen } from '../../../src/components/Screen';
import { PlayHeader } from '../../../src/features/play/Header';
import { sideLabel, statusTone, type Category, type Match } from '../../../src/features/play/util';
import { useFixture } from '../../../src/api/competitions';
import { errorCode } from '../../../src/lib/api';

/** One bracket match: status pill, then a row per side with its game points (winner bold). `final` = navy hero card. */
function MatchBox({ m, w = 200, final }: { m: Match; w?: number | '100%'; final?: boolean }) {
  const { t } = useTranslation(); const win = m.winnerSide; const games = m.games ?? [];
  const fg = final ? '#fff' : colors.ink; const mute = final ? colors.heroOnMuted : colors.muted;
  return (
    <Card onPress={() => router.push(`/match/${m.id}` as never)} accessibilityLabel={`${sideLabel(m, 1, t('tour.tbd'))} ${t('play.vs')} ${sideLabel(m, 2, t('tour.tbd'))}`} testID={final ? 'fx-final' : 'fx-match'}
      style={{ width: w, gap: 8, padding: 12, ...(final ? { backgroundColor: colors.heroNavy, borderColor: colors.heroNavy } : {}) }}>
      <Pill label={t(`play.status.${m.status}`)} tone={statusTone(m.status)} />
      {([1, 2] as const).map((s) => (
        <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text variant="sm" weight={win === s ? 800 : 600} color={win === s || !win ? fg : mute} numberOfLines={1} style={{ flex: 1 }}>{sideLabel(m, s, t('tour.tbd'))}</Text>
          {win === s ? <Icon name="trophy" size={13} color={final ? '#F7C948' : colors.accent} /> : null}
          {games.map((g, i) => <Text key={i} variant="sm" weight={win === s ? 800 : 600} color={win === s ? fg : mute} style={{ minWidth: 20, textAlign: 'right' }}>{s === 1 ? g.side1 : g.side2}</Text>)}
        </View>))}
    </Card>
  );
}

/**
 * Knockout bracket, rounds as columns sized to the screen: two columns fit a 375 px phone, three or four on wider screens,
 * so the final is always on screen or one swipe away (snap per column, round chips jump to a column).
 */
function Bracket({ rounds }: { rounds: NonNullable<Schemas['Fixture']['rounds']> }) {
  const { width } = useWindowDimensions(); const ref = useRef<ComponentRef<typeof ScrollView>>(null); const [cur, setCur] = useState(0);
  const gap = 12; const avail = Math.min(width, 1100) - 32; const visible = Math.max(1, Math.min(rounds.length, width >= 900 ? 4 : width >= 600 ? 3 : 2));
  const colW = Math.min(280, Math.floor((avail - gap * (visible - 1)) / visible)); const fits = rounds.length <= visible; const last = rounds.length - 1;
  const jump = (i: number) => { setCur(i); ref.current?.scrollTo({ x: Math.min(i, rounds.length - visible) * (colW + gap), animated: true }); };
  const cols = rounds.map((r, i) => (
    <View key={r.roundNo} style={{ width: colW, gap: 10 }} testID="fx-round">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 28 }}>
        {i === last ? <Icon name="trophy" size={16} color={colors.accent} /> : null}
        <Text size={15} weight={800} numberOfLines={1} style={{ flexShrink: 1 }}>{r.name}</Text>
      </View>
      <View style={{ flex: 1, justifyContent: 'space-around', gap: 10 }}>{(r.matches ?? []).map((m) => <MatchBox key={m.id} m={m} w={colW} final={i === last} />)}</View>
    </View>));
  return (
    <View style={{ gap: 12 }}>
      {!fits ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{rounds.map((r, i) => <Chip key={r.roundNo} icon={i === last ? 'trophy' : undefined} label={r.name ?? ''} active={cur === i} onPress={() => jump(i)} />)}</ScrollView> : null}
      {fits ? <View style={{ flexDirection: 'row', gap, alignItems: 'stretch' }} testID="bracket">{cols}</View> : (
        <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} testID="bracket" snapToInterval={colW + gap} decelerationRate="fast"
          onMomentumScrollEnd={(e) => setCur(Math.round(e.nativeEvent.contentOffset.x / (colW + gap)))} contentContainerStyle={{ gap, alignItems: 'stretch' }}>{cols}</ScrollView>)}
    </View>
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
        <View key={r.roundNo} style={{ gap: 8 }}><SectionTitle title={r.name ?? ''} />{(r.matches ?? []).map((m) => <MatchBox key={m.id} m={m} w="100%" />)}</View>
      )) : (
        <Bracket rounds={f.rounds ?? []} />
      )}
    </Screen>
  );
}
