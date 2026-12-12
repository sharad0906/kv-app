import { View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { Button, Card, Skeleton, Text } from '@kv/ui';
import { useCareer, useLiveToWatch, useMyMatches } from '../../api/matches';
import { useLeaderboard } from '../../api/rankings';
import { useMyContactRequests } from '../../api/selector';
import { ConfirmResultCard, ContactRequestCard, LiveNowStrip, PlayerRatingTile } from '../home/PlayHome';
import { BoardTeaser, SectionHead } from '../home/HomeSections';
import { MatchCard } from '../play/PlayParts';
import { awaitingMe, showRatingTile, sortMatches } from '../play/util';
import { SportChips } from './Views';
import type { Schemas } from '@kv/api-client';
import { sportLabel } from '../../lib/sport';

/** Playing view: matches only. Everything here comes from played sports, never from training. */
export function PlayingHome({ me, playerId, sport, sports, onSport }: { me?: Schemas['Me']; playerId?: string; sport?: string; sports: string[]; onSport: (c: string) => void }) {
  const { t } = useTranslation(); const liveNow = useLiveToWatch(8); const submitted = useMyMatches('SUBMITTED'); const mine = useMyMatches(undefined); const contact = useMyContactRequests('PENDING'); const career = useCareer(playerId, sport);
  const board = useLeaderboard({ type: 'PLAYER', sportCode: sport, scope: 'CITY' }, me?.city ? { id: me.city.id, state: me.city.state } : undefined); const rows = (board.data?.pages?.[0]?.items ?? []).slice(0, 3);
  const confirm = awaitingMe((submitted.data?.pages ?? []).flatMap((p) => p.items ?? []));
  const recentAll = (mine.data?.pages ?? []).flatMap((p) => p.items ?? []).filter((m) => m.status !== 'SUBMITTED'); const recent = sortMatches(recentAll, true).slice(0, 3);
  return (
    <View style={{ gap: 14 }} testID="playing-view">
      <SportChips codes={sports} active={sport} onPick={onSport} />
      <ConfirmResultCard items={confirm} />
      <LiveNowStrip items={liveNow.items} />
      {career.isLoading ? <Skeleton height={90} round={16} /> : career.data && showRatingTile(career.data) ? <PlayerRatingTile career={career.data} /> : (
        <Card style={{ gap: 8 }} testID="no-rating"><Text weight={800}>{t('persona.firstMatchTitle')}</Text><Text variant="sm" color={colors.muted}>{t('persona.firstMatchBody')}</Text></Card>)}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button flex compact title={t('play.startMatch')} onPress={() => router.push('/match/new')} testID="home-start-match" />
        <Button flex compact variant="secondary" title={t('ps.start')} onPress={() => router.push('/play-session/new')} />
      </View>
      <ContactRequestCard count={contact.data?.length ?? 0} />
      {recent.length ? (<><SectionHead title={t('play.myMatches')} action={t('play.seeAll')} onAction={() => router.push('/match/mine')} />{recent.map((m) => <MatchCard key={m.id} m={m} onPress={() => router.push(`/match/${m.id}` as never)} />)}</>) : null}
      {rows.length ? (<><SectionHead title={t('persona.topPlayers', { sport: sportLabel(sport, t) })} action={t('home.seeAll')} onAction={() => router.push('/rankings')} /><BoardTeaser rows={rows} me={board.data?.pages?.[0]?.me} /></>) : null}
    </View>
  );
}
