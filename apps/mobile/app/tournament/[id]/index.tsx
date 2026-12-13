import { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { BottomSheet, Button, Card, Chip, ErrorState, Pill, Skeleton, Text, toast, Avatar } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { sportLabel } from '../../../src/lib/sport';
import { Screen } from '../../../src/components/Screen';
import { PlayHeader } from '../../../src/features/play/Header';
import { PlayerPicker } from '../../../src/features/play/PlayParts';
import { canAcceptEntry, entriesOpen, entryLabel, isDoubles, myEntry, type Category, type Pick1 } from '../../../src/features/play/util';
import { useFollowCompetition, useFollows } from '../../../src/api/playSessions';
import { useCompetition, useEntries, useEntryActions } from '../../../src/api/competitions';
import { useMe } from '../../../src/api/hooks';
import { useTeams } from '../../../src/api/teams';
import { useActivePlayer } from '../../../src/store/player';
import { errorCode } from '../../../src/lib/api';
import { compTone } from '../../match/tournaments';
import { TeamPicker } from '../../../src/features/volleyball/TeamPicker';
import { TourAwards } from '../../../src/features/volleyball/TourAwards';
import { isTeamCat, rosterLine, teamEntryName, type TeamEntryX } from '../../../src/features/volleyball/tournament';
import type { Team } from '../../../src/features/volleyball/teams';

/** Tournament detail: info, categories, join (doubles need a partner who accepts), entries, fixture links */
export default function TournamentDetail() {
  const { t } = useTranslation(); const { id } = useLocalSearchParams<{ id: string }>(); const q = useCompetition(id); const eq = useEntries(id); const act = useEntryActions(id);
  const mt = useTeams(); const me = useMe(); const { playerId } = useActivePlayer(); const mine = (me.data?.players ?? []).map((p) => p.id!).filter(Boolean);
  const joinAs = playerId ?? me.data?.players?.find((p) => p.isSelf)?.id; const [joining, setJoining] = useState<Category | null>(null); const [partner, setPartner] = useState<Pick1 | null>(null); const [pick, setPick] = useState(false); const [team, setTeam] = useState<Team | null>(null); const [pickTeam, setPickTeam] = useState(false);
  const err = (e: unknown) => toast(errorMessage(errorCode(e), t), 'error');
  const c = q.data; const follows = useFollows(); const follow = useFollowCompetition(id); const following = !!follows.data?.some((f) => f.targetType === 'TOURNAMENT' && f.targetId === id);
  if (q.isLoading) return <Screen><PlayHeader title={t('play.tournaments')} /><Skeleton height={120} round={16} /><Skeleton height={160} round={16} /></Screen>;
  if (q.isError || !c) return <Screen><PlayHeader title={t('play.tournaments')} /><ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /></Screen>;
  const entries = eq.data ?? []; const myTeams = new Set((mt.data ?? []).map((x) => x.id)); const open = entriesOpen(c);
  const submit = () => { if (!joining || !joinAs) return; const team1 = isTeamCat(joining); if (team1 && !team) return; act.enter.mutate({ category: joining, playerId: joinAs, ...(team1 ? { teamId: team!.id } : {}), ...(!team1 && isDoubles(joining) && partner?.playerId ? { partnerPlayerId: partner.playerId } : {}) } as Schemas['CompetitionEntryCreate'], { onSuccess: () => { toast(t('tour.joined'), 'success'); setJoining(null); setPartner(null); setTeam(null); }, onError: err }); };
  return (
    <Screen onRefresh={() => { void q.refetch(); void eq.refetch(); }} refreshing={q.isRefetching}>
      <PlayHeader title={c.name} right={<Pill label={t(`tour.s_${c.status}`)} tone={compTone(c.status)} />} />
      <Text variant="sm" color={colors.muted}>{[sportLabel(c.sportCode, t), c.venueName, c.startsOn && c.endsOn ? `${c.startsOn} – ${c.endsOn}` : c.startsOn].filter(Boolean).join(' · ')}</Text>
      <Text variant="xs" color={colors.muted}>{t('tour.by', { name: c.organiserName })} · {t('tour.free')}</Text>
      <Button compact variant={following ? 'secondary' : 'primary'} title={following ? t('ps.following') : t('ps.follow')} loading={follow.isPending} onPress={() => follow.mutate(!following, { onError: err })} testID="follow-tournament" />
      {c.description ? <Text variant="sm">{c.description}</Text> : null}
      {c.categories.map((cat) => {
        const ce = entries.filter((e) => e.category === cat.category && e.status !== 'WITHDRAWN'); const mineE = myEntry(entries, cat.category as Category, mine) ?? (isTeamCat(cat.category) ? ce.find((e) => (e as TeamEntryX).teamId && myTeams.has((e as TeamEntryX).teamId!)) : undefined);
        return (
          <Card key={cat.category} style={{ gap: 8 }} testID={`cat-${cat.category}`}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text weight={800}>{t(`play.${cat.category}`)}</Text><Text variant="sm" color={colors.muted}>{t(`tour.fx_${cat.fixtureType}`)}</Text></View>
            <Text variant="xs" color={colors.muted}>{t(`play.${cat.format}`)} · {cat.pointsPerGame} · {t('tour.entriesN', { n: cat.entriesCount ?? ce.length, max: cat.maxEntries ?? '∞' })}</Text>
            {mineE ? (
              <View style={{ gap: 6 }}>
                <Pill label={t(`tour.e_${mineE.status}`)} tone={mineE.status === 'CONFIRMED' ? 'green' : 'yellow'} />
                {mineE.status !== 'CONFIRMED' || open ? <Button compact variant="secondary" title={t('tour.withdraw')} loading={act.withdraw.isPending} onPress={() => act.withdraw.mutate(mineE.id!, { onError: err })} /> : null}
              </View>
            ) : open ? <Button compact title={t('tour.join')} onPress={() => { setJoining(cat.category as Category); setTeam(null); }} testID={`join-${cat.category}`} /> : null}
            {ce.slice(0, isTeamCat(cat.category) ? 16 : 8).map((e) => (
              <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Avatar name={teamEntryName(e as TeamEntryX) || entryLabel(e)} size={28} /><View style={{ flex: 1 }}><Text variant="sm">{e.seed ? `#${e.seed} ` : ''}{teamEntryName(e as TeamEntryX) || entryLabel(e)}</Text>{isTeamCat(cat.category) ? <Text variant="xs" color={colors.muted} testID="team-roster">{rosterLine(e as TeamEntryX)}</Text> : null}</View>
                {canAcceptEntry(e, mine) ? <Button compact variant="accent" title={t('play.accept')} onPress={() => act.accept.mutate(e.id!, { onError: err })} testID="accept-entry" /> : <Text variant="xs" color={colors.muted}>{t(`tour.e_${e.status}`)}</Text>}
              </View>))}
            {cat.fixtureGenerated ? <Button compact variant="secondary" title={t('tour.fixture')} onPress={() => router.push({ pathname: '/tournament/[id]/fixture', params: { id, category: cat.category! } } as never)} testID={`fixture-${cat.category}`} /> : null}
          </Card>);
      })}
      <BottomSheet visible={!!joining} onClose={() => { setJoining(null); setPartner(null); }} title={t('tour.joinTitle')} closeLabel={t('common.close')}>
        <Text variant="sm">{joining ? t(`play.${joining}`) : ''}</Text>
        {joining && isTeamCat(joining) ? (<>
          <Text weight={700}>{t('tour.pickTeam')}</Text>
          <Chip label={team?.name ?? t('tour.chooseTeam')} active={!!team} onPress={() => setPickTeam(true)} />
          <Text variant="xs" color={colors.muted}>{team ? rosterLine({ members: team.members }) : t('tour.teamHint')}</Text></>) : null}
        {joining && !isTeamCat(joining) && isDoubles(joining) ? (<>
          <Text weight={700}>{t('play.partner')}</Text>
          <Chip label={partner?.label ?? t('play.add')} active={!!partner} onPress={() => setPick(true)} />
          <Text variant="xs" color={colors.muted}>{t('tour.partnerHint')}</Text></>) : null}
        <Button title={t('tour.join')} disabled={!joinAs || (!!joining && isTeamCat(joining) ? !team : !!joining && isDoubles(joining) && !partner?.playerId)} loading={act.enter.isPending} onPress={submit} testID="confirm-join" />
      </BottomSheet>
      <TeamPicker visible={pickTeam} onClose={() => setPickTeam(false)} onPick={setTeam} />
      <PlayerPicker visible={pick} onClose={() => setPick(false)} sideNo={1} sportCode={c.sportCode} exclude={mine} onPick={setPartner} />
      <TourAwards id={id} show={c.sportCode === 'VOLLEYBALL' && c.status === 'COMPLETED'} />
    </Screen>
  );
}
