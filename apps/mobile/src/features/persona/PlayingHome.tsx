import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Button, Card, Chip, Skeleton, Text } from '@kv/ui';
import { useCareer, useLiveToWatch, useMyMatches } from '../../api/matches';
import { useLeaderboard } from '../../api/rankings';
import { useMyContactRequests } from '../../api/selector';
import { ActionDivider, ConfirmResultCard, ContactRequestCard, LiveNowStrip, NeedsActionCard, PlayerRatingTile } from '../home/PlayHome';
import { BoardTeaser, SectionHead } from '../home/HomeSections';
import { MatchCard } from '../play/PlayParts';
import { awaitingMe, showRatingTile, sortMatches } from '../play/util';
import { SportChips } from './Views';
import { MATCH_GROUPS, activeMatchGroup, matchGroup, type MatchGroup } from './matchFilter';
import type { Schemas } from '@kv/api-client';
import { sportLabel } from '../../lib/sport';
import { HighlightsCard } from '../volleyball/Awards';

/** Playing view: matches only. Everything here comes from played sports, never from training. */
export function PlayingHome({ me, playerId, sport, sports, onSport, mySp }: { me?: Schemas['Me']; playerId?: string; sport?: string; sports: string[]; onSport: (c: string) => void; mySp?: string[] }) {
  const { t } = useTranslation(); const liveNow = useLiveToWatch(8); const submitted = useMyMatches('SUBMITTED'); const mine = useMyMatches(undefined); const contact = useMyContactRequests('PENDING'); const career = useCareer(playerId, sport);
  const board = useLeaderboard({ type: 'PLAYER', sportCode: sport, scope: 'CITY' }, me?.city ? { id: me.city.id, state: me.city.state } : undefined); const rows = (board.data?.pages?.[0]?.items ?? []).slice(0, 3);
  const confirm = awaitingMe((submitted.data?.pages ?? []).flatMap((p) => p.items ?? []));
  const recentAll = (mine.data?.pages ?? []).flatMap((p) => p.items ?? []).filter((m) => m.status !== 'SUBMITTED'); const [pick, setPick] = useState<MatchGroup>();
  const counts = { LIVE: 0, SCHEDULED: 0, DONE: 0 } as Record<MatchGroup, number>; for (const m of recentAll) counts[matchGroup(m.status)] += 1;
  const flt = activeMatchGroup(pick, counts); const recent = flt ? sortMatches(recentAll.filter((m) => matchGroup(m.status) === flt), true).slice(0, 3) : [];
  return (
    <View style={{ gap: 14 }} testID="playing-view">
      <SportChips codes={sports} active={sport} onPick={onSport} mine={mySp} />
      {sport === 'VOLLEYBALL' ? <Button variant="secondary" compact title={t('vb.myTeams')} onPress={() => router.push('/teams' as never)} testID="my-teams" /> : null}
      <NeedsActionCard count={(confirm.length ? 1 : 0) + (contact.data?.length ? 1 : 0)}>
        <ConfirmResultCard items={confirm} />
        {confirm.length && contact.data?.length ? <ActionDivider /> : null}
        <ContactRequestCard count={contact.data?.length ?? 0} />
      </NeedsActionCard>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button flex icon="plus" title={t('play.startMatch')} onPress={() => router.push('/match/new')} testID="home-start-match" />
        <Button flex variant="secondary" icon="calendar" title={t('ps.start')} onPress={() => router.push('/play-session/new')} />
      </View>
      {career.isLoading ? <Skeleton height={90} round={16} /> : career.data && showRatingTile(career.data) ? <PlayerRatingTile career={career.data} sportCode={sport} /> : (
        <Card style={{ gap: 8 }} testID="no-rating"><Text weight={800}>{t('persona.firstMatchTitle')}</Text><Text variant="sm" color={colors.muted}>{t('persona.firstMatchBody')}</Text></Card>)}
      {flt ? (<><SectionHead title={`${t('play.myMatches')} (${recentAll.length})`} action={t('play.seeAll')} onAction={() => router.push('/match/mine')} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} testID="match-filter" accessibilityRole="tablist">{MATCH_GROUPS.map((g) => <Chip key={g} label={`${t(`play.flt.${g}`)} (${counts[g]})`} active={flt === g} disabled={!counts[g]} onPress={() => setPick(g)} />)}</View>
        {recent.map((m) => <MatchCard key={m.id} m={m} onPress={() => router.push(`/match/${m.id}` as never)} />)}</>) : null}
      {sport === 'VOLLEYBALL' ? <HighlightsCard /> : null}
      <LiveNowStrip items={liveNow.items} />
      {rows.length ? (<><SectionHead title={t('persona.topPlayers', { sport: sportLabel(sport, t) })} action={t('home.seeAll')} onAction={() => router.push('/rankings')} /><BoardTeaser rows={rows} me={board.data?.pages?.[0]?.me} /></>) : null}
    </View>
  );
}
