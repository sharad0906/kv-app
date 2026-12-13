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
import { tableBlocks, vbCells, type FixtureX, type TeamRow } from '../../../src/features/volleyball/tournament';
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

/** Standings: badminton P/W/GD/PD; volleyball Pts/W/L/Sets/Points (D-171), one block per pool. */
function RrTable({ name, rows, vb }: { name?: string; rows: TeamRow[]; vb: boolean }) {
  const { t } = useTranslation(); const heads = vb ? ['colPts', 'colW', 'colL', 'colSets', 'colPoints'].map((k) => t(`tour.${k}`)) : ['P', 'W', 'GD', 'PD']; const cws = vb ? [28, 20, 20, 34, 58] : [34, 34, 34, 34]; const rw = vb ? 22 : 44;
  return (
    <Card style={{ gap: 6 }} testID="rr-table">
      {name ? <Text weight={800}>{/^pool/i.test(name) ? name : t('tour.pool', { name })}</Text> : null}
      <View style={{ flexDirection: 'row' }}><Text variant="xs" weight={700} color={colors.muted} style={{ width: rw + (vb ? 4 : 6) }}>#</Text><Text variant="xs" weight={700} color={colors.muted} style={{ flex: 1 }}>{t(vb ? 'tour.teamOnly' : 'tour.team')}</Text>
        {heads.map((h, i) => <Text key={h} variant="xs" weight={700} color={colors.muted} style={{ width: cws[i], textAlign: 'right' }} numberOfLines={1}>{h}</Text>)}</View>
      {rows.map((r) => (
        <View key={r.entryId} style={{ flexDirection: 'row', alignItems: 'center', gap: vb ? 4 : 6, minHeight: 44, borderTopWidth: 1, borderTopColor: colors.hairline }} testID="rr-row"><View style={{ width: rw }}>{vb ? <Text weight={800} color={colors.muted}>{r.rank ?? ''}</Text> : <RankBadge rank={r.rank ?? 0} />}</View><Text style={{ flex: 1 }} numberOfLines={vb ? 2 : 1}>{r.label}</Text>
          {(vb ? vbCells(r) : [r.played, r.wins, r.gameDiff, r.pointDiff]).map((v, i) => <Text key={i} variant="sm" style={{ width: cws[i], textAlign: 'right', ...(vb ? { fontSize: 13 } : {}) }}>{v}</Text>)}</View>))}
    </Card>
  );
}

/** Bracket (knockout, rounds as columns) or round-robin table + matches */
export default function Fixture() {
  const { t } = useTranslation(); const { id, category } = useLocalSearchParams<{ id: string; category: Category }>(); const q = useFixture(id, category); const f = q.data;
  if (q.isLoading) return <Screen><PlayHeader title={t('tour.fixture')} /><Skeleton height={200} round={16} /></Screen>;
  if (q.isError || !f) return <Screen><PlayHeader title={t('tour.fixture')} /><ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /></Screen>;
  const rr = f.fixtureType === 'ROUND_ROBIN'; const pools = !!(f as FixtureX).pools?.length; type R = NonNullable<Schemas['Fixture']['rounds']>[number] & { stage?: string };
  const all = (f.rounds ?? []) as R[]; const poolRounds = pools ? all.filter((r) => r.stage !== 'KNOCKOUT') : rr ? all : []; const koRounds = rr ? [] : pools ? all.filter((r) => r.stage === 'KNOCKOUT') : all;
  return (
    <Screen onRefresh={() => { void q.refetch(); }} refreshing={q.isRefetching}>
      <PlayHeader title={`${t('tour.fixture')} · ${t(`play.${f.category}`)}`} />
      {!f.rounds?.length ? <EmptyState icon="trophy" title={t('tour.noFixture')} /> : null}
      {rr || (f as FixtureX).pools?.length ? tableBlocks(f as FixtureX).map((b, bi) => <RrTable key={bi} name={b.name} rows={b.rows} vb={f.category === 'TEAM'} />) : null}
      {rr || pools ? poolRounds.map((r) => (
        <View key={r.roundNo} style={{ gap: 8 }}><SectionTitle title={r.name ?? ''} />{(r.matches ?? []).map((m) => <MatchBox key={m.id} m={m} w="100%" />)}</View>
      )) : null}
      {!rr && koRounds.length ? <Bracket rounds={koRounds} /> : null}
    </Screen>
  );
}
