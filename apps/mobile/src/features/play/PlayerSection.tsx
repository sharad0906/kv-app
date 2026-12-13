import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Button, Card, Pill, Skeleton, StatTile, Text } from '@kv/ui';
import { useCareer, useForm, useH2H } from '../../api/matches';
import type { AwardCount } from '../../api/awards';
import { AwardBadges } from '../volleyball/Awards';
import { h2hRecord, pctText, perMatch } from './util';

export function FormDots({ results }: { results?: string[] }) {
  return <View style={{ flexDirection: 'row', gap: 6 }} testID="form-dots">{(results ?? []).map((r, i) => <View key={i} style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: r === 'W' ? colors.success : colors.danger }}><Text variant="xs" weight={800} color="#fff">{r}</Text></View>)}</View>;
}

/** Player section (P2 section 6): match rating, ranks, career stats, form; plus head-to-head vs the viewer on other players' profiles. */
export function PlayerSection({ playerId, sportCode, other }: { playerId: string; sportCode: string; other?: boolean }) {
  const { t } = useTranslation(); const c = useCareer(playerId, sportCode); const f = useForm(playerId, sportCode); const h = useH2H(playerId, sportCode, undefined, !!other);
  if (c.isLoading) return <Skeleton height={140} round={16} />;
  const d = c.data; const results = f.data?.results ?? d?.form?.results;
  if (c.isError || !d || !d.matches) return (
    <Card style={{ gap: 8 }} testID="player-section-empty"><Text weight={800}>{t('play.playerTitle')}</Text><Text variant="sm" color={colors.muted}>{t('play.tileNone')}</Text>
      {other ? null : <Button compact title={t('play.startMatch')} onPress={() => router.push('/match/new')} />}</Card>);
  const ranks = [['city', d.ranks?.city], ['state', d.ranks?.state], ['india', d.ranks?.india]] as const;
  return (
    <View style={{ gap: 10 }} testID="player-section">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text variant="h2">{t('play.playerTitle')}</Text>{d.provisional ? <Pill label={t('play.tileProv')} tone="yellow" /> : null}</View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><StatTile label={t('play.tile')} value={d.rating != null ? `${d.rating}` : '–'} sub={t('play.tileSub', { n: d.ratedMatches })} /></View>
        <View style={{ flex: 1 }}><StatTile label={t('play.matchesWL')} value={`${d.wins}-${d.losses}`} sub={`${d.matches} ${t('play.matchesN')}`} /></View>
        <View style={{ flex: 1 }}><StatTile label={t('play.statsFor')} value={pctText(d.winRate)} /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {ranks.map(([k, r]) => <Card key={k} style={{ flex: 1, padding: 10, gap: 2 }}><Text variant="label" color={colors.muted}>{t(`play.rank_${k}`)}</Text><Text weight={800}>{r?.rank ? `#${r.rank}` : '–'}</Text>{r?.of ? <Text variant="label" color={colors.muted}>{t('play.ofN', { n: r.of })}</Text> : null}</Card>)}
      </View>
      {d.ratedMatches < 5 ? <Text variant="xs" color={colors.muted}>{t('play.rankNeeds')}</Text> : null}
      {results?.length ? <Card style={{ gap: 8 }}><Text weight={700}>{t('play.form')}</Text><FormDots results={results} /></Card> : null}
      <Card style={{ gap: 4 }}>
        <Text weight={700}>{t('play.career')}</Text>
        <Text variant="sm" color={colors.muted}>{t('play.gamesPts', { gf: d.gamesFor, ga: d.gamesAgainst, pf: d.pointsFor, pa: d.pointsAgainst })}</Text>
        {sportCode === 'VOLLEYBALL' ? null : <Text variant="sm" color={colors.muted}>{t('play.perMatch', { s: perMatch(d.perMatch?.smashes), u: perMatch(d.perMatch?.unforcedErrors), f: perMatch(d.perMatch?.serviceFaults) })}</Text>}
      </Card>
      {sportCode === 'VOLLEYBALL' ? <AwardBadges counts={(d as { awardCounts?: AwardCount[] }).awardCounts} /> : null}
      {other && h.data && (h.data.wins + h.data.losses > 0) ? (
        <Card style={{ gap: 6 }} testID="h2h"><Text weight={700}>{t('play.h2h')}</Text><Text size={22} weight={800} color={colors.primary}>{h2hRecord(h.data)}</Text>
          {h.data.pointsFor != null ? <Text variant="xs" color={colors.muted}>{t('play.h2hPts', { a: h.data.pointsFor, b: h.data.pointsAgainst ?? 0 })}</Text> : null}
          {(h.data.last ?? []).map((x) => <View key={x.matchId} style={{ flexDirection: 'row', gap: 8 }}><Text variant="sm" weight={800} color={x.result === 'W' ? colors.success : colors.danger}>{x.result}</Text><Text variant="sm" color={colors.muted}>{x.score}</Text></View>)}
        </Card>
      ) : null}
    </View>
  );
}
