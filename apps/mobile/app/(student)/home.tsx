import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { useIsTeen } from '../../src/api/teen';

import { errorMessage } from '@kv/i18n';
import type { Schemas } from '@kv/api-client';
import { Button, Card, ErrorState, formatINR, SegmentedControl, Skeleton, Text } from '@kv/ui';
import { Screen } from '../../src/components/Screen';
import { PlayerSwitcher } from '../../src/components/PlayerSwitcher';
import { useHome } from '../../src/api/sessions';
import { useMe, useSports } from '../../src/api/hooks';
import { usePlayerSport } from '../../src/api/players';
import { useLeaderboard } from '../../src/api/rankings';
import { useStartThread } from '../../src/api/chat';
import { useMySessions } from '../../src/api/sessions';
import { istDate } from '../../src/lib/time';
import { dayLabel } from '../../src/features/dashboard/util';
import { useActivePlayer } from '../../src/store/player';
import { Badges, BoardTeaser, EnrolledNoSession, FirstCoachHero, Hero, PopularBatches, SectionHead, SessionPager, StatRow, Steps, useNow } from '../../src/features/home/HomeSections';
import { useMyMatches } from '../../src/api/matches';
import { scoringNow } from '../../src/features/play/util';
import { PlayingHome } from '../../src/features/persona/PlayingHome';
import { ResumeScoringCard, ScorerTaskCard, SportChips, ViewSwitch } from '../../src/features/persona/Views';
import { useMyEnrolments } from '../../src/api/payments';
import { nextSlotLabel, scheduleLine, startsOnLabel, UNLOCK_SESSIONS, enrolledCodes, mySports, ownFirst, nextMatchAt, personasOf, pickView, playedCodes, settleSport } from '../../src/features/persona/persona';
import { useHomeView } from '../../src/store/view';
import { skillGain } from '../../src/features/home/sport';
import { ratingTile } from '../../src/features/player/assessment';
import { mapsUrl } from '../../src/features/sessions/util';
import { errorCode } from '../../src/lib/api';
import { sportLabel, sportText } from '../../src/lib/sport';

/** S27 Student / parent home (US-HOME-01): hero, next session with countdown, stats, coaches, leaderboard, badges */
export default function Home() {
  const { t } = useTranslation(); const teen = useIsTeen(); const me = useMe(); const q = useHome(); const h = q.data; const now = useNow(); const { playerId } = useActivePlayer();
  const player = me.data?.players?.find((p) => p.id === playerId) ?? me.data?.players?.find((p) => p.isSelf) ?? me.data?.players?.[0];
  const pers = personasOf(me.data); const mySp = mySports(me.data); const enrolled = ownFirst(enrolledCodes(me.data, player?.id), mySp); const played = ownFirst(playedCodes(me.data), mySp); const hv = useHomeView();
  useEffect(() => { void hv.hydrate(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = useMyMatches(undefined, pers.student && pers.player); const [tSport, setTSport] = useState<string | undefined>(); const [pSport, setPSport] = useState<string | undefined>();
  const view = pickView(pers, hv.view, h?.nextSession?.session?.startsAt, nextMatchAt((mine.data?.pages ?? []).flatMap((p) => p.items ?? [])));
  const own = settleSport(tSport, enrolled.length ? enrolled : (h?.sports ?? [])); const playSport = settleSport(pSport, played); const allSports = useSports(me.data?.city?.id);
  const sport = own ?? allSports.data?.[0]?.code; // first-run users still get a leaderboard preview
  const ps = usePlayerSport(player?.id, own); const s = ps.data; const rt = ratingTile(s);
  const start = useStartThread(); const [scope, setScope] = useState<'CITY' | 'STATE'>('CITY');
  const up = useMySessions('UPCOMING', player?.id); const past = useMySessions('PAST', player?.id);
  const upItems = (up.data?.pages ?? []).flatMap((p) => p.items ?? []);
  // one carousel: next session first, then the rest of the upcoming ones (deduped)
  const cards = [...(h?.nextSession?.session ? [h.nextSession] : []), ...upItems].filter((x, i, a) => a.findIndex((y) => y.session?.id === x.session?.id && y.player?.id === x.player?.id) === i).filter((x) => !own || !x.session?.sportCode || x.session.sportCode === own).slice(0, 6);
  const last = (past.data?.pages?.[0]?.items ?? [])[0]; const lastChip = last?.session?.startsAt && last.attendance === 'PRESENT' ? t('home.lastAttended', { title: last.session.title, day: dayLabel(istDate(last.session.startsAt)) }) : undefined;
  const enr = useMyEnrolments(); const myEnr = (enr.data ?? []).filter((e) => (e.status === 'ACTIVE' || e.status === 'UPCOMING' as never) && (!own || e.batch?.sportCode === own)); const e0 = myEnr[0];
  const firstRun = !q.isLoading && !up.isLoading && !enr.isLoading && cards.length === 0 && enrolled.length === 0 && !e0;
  const board = useLeaderboard({ type: 'PROGRESS', sportCode: sport, scope }, me.data?.city ? { id: me.data.city.id, state: me.data.city.state } : undefined);
  const rows = (board.data?.pages?.[0]?.items ?? []).slice(0, 3);
  const next = h?.nextSession; const url = mapsUrl(next?.session?.venue?.lat, next?.session?.venue?.lng);
  const att = s?.attendanceThisMonth;
  const unlock = t('home.unlock', { n: UNLOCK_SESSIONS });
  const myLive = useMyMatches('LIVE'); const names = Object.fromEntries((allSports.data ?? []).map((x) => [x.code, x.name]));
  return (
    <Screen onRefresh={() => { void q.refetch(); void me.refetch(); void ps.refetch(); }} refreshing={q.isRefetching}>
      <Hero name={me.data?.name?.split(' ')[0] ?? ''} unread={me.data?.unreadNotifications ?? 0} sub={view === 'TRAINING' && (s?.progressRank ?? s?.rank)?.rank ? t('home.heroRank', { n: (s.progressRank ?? s.rank)!.rank, label: sportText((s.progressRank ?? s.rank)!.scopeLabel, t) }) : undefined} />
      <PlayerSwitcher />
      <ResumeScoringCard match={scoringNow([...(myLive.data?.pages ?? []).flatMap((p) => p.items ?? []), ...(me.data?.scorerTasks?.next ? [me.data.scorerTasks.next as never] : [])])} />
      <ScorerTaskCard tasks={me.data?.scorerTasks} />
      {pers.student && pers.player ? <ViewSwitch value={view} onChange={hv.set} /> : null}
      {view === 'PLAYING' ? <PlayingHome me={me.data} playerId={player?.id} sport={playSport} sports={played} onSport={setPSport} mySp={mySp} /> : (<>
      <SportChips codes={enrolled} active={own} onPick={setTSport} names={names} mine={mySp} />
      {q.isLoading ? <><Skeleton height={130} round={20} /><Skeleton height={96} round={16} /><Skeleton height={150} round={16} /></> : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /> : (
        <>
          {(h?.renewalsDue ?? []).map((e) => (
            <Card key={e.id} style={{ gap: 6, backgroundColor: colors.accentSoft, borderColor: colors.accent }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text weight={700}>{t('home.renewal')}</Text><Text weight={800}>{formatINR(e.amountDuePaise ?? 0)}</Text></View>
              <Text variant="sm" color={colors.muted}>{t('home.renewBody', { batch: e.batch?.title ?? '', player: e.player?.displayName ?? '' })}</Text>
              {teen ? <Text variant="xs" color={colors.muted}>{t('teen.parentPays')}</Text> : <Button compact variant="accent" title={t('home.payNow')} onPress={() => router.push({ pathname: '/pay/[ref]', params: { ref: e.id!, kind: 'enrolment', go: '1' } })} />}
            </Card>
          ))}
          {!cards.length && own && !firstRun && !up.isLoading ? <Text variant="sm" color={colors.muted} testID="no-sport-sessions">{t('home.noUpcomingSport', { sport: sportLabel(own, t) })}</Text> : null}
          {!cards.length && e0 && !firstRun ? <EnrolledNoSession title={e0.batch?.title ?? ''} sport={names[e0.batch?.sportCode ?? '']} schedule={scheduleLine(e0.batch?.schedule)} starts={startsOnLabel(e0.batch?.startDate)} next={nextSlotLabel(e0.batch?.schedule)} /> : null}
          {firstRun ? <FirstCoachHero title={t('home.firstTitle')} body={t('home.firstBody')} cta={t('home.find')} onCta={() => router.push('/discover')} /> : !cards.length ? null : (
            <SessionPager cards={cards} now={now} chip={lastChip} showPlayer={(me.data?.players?.length ?? 0) >= 2} sportName={(c) => allSports.data?.find((x) => x.code === c)?.name}
              onDirections={(c) => { const u = mapsUrl(c.session?.venue?.lat, c.session?.venue?.lng); if (u) void Linking.openURL(u); }}
              onCheckIn={(c) => router.push({ pathname: '/checkin', params: { sessionId: c.session?.id } } as never)}
              onChat={(c) => start.mutate({ coachId: c.coach!.id!, sportCode: c.session?.sportCode }, { onSuccess: (th) => router.push({ pathname: '/chat/[threadId]', params: { threadId: th.id! } } as never) })} />
          )}
          {sport ? (
            <StatRow items={[
              { label: t('home.statAtt'), value: att?.held ? `${Math.round(((att.attended ?? 0) / att.held) * 100)}%` : '–', sub: att?.held ? t('home.statAttOf', { a: att.attended ?? 0, h: att.held }) : t('home.statAttSub'), icon: 'calendar', tone: colors.primary, ...(att?.held ? {} : { locked: unlock }) },
              { label: t('home.statRating'), value: rt.value, sub: skillGain(s?.latestAssessment?.scores) > 0 ? t('home.statRatingUp', { n: skillGain(s?.latestAssessment?.scores) }) : t('home.statRatingSub', { sport: sportLabel(sport, t) }), icon: 'badge', tone: colors.success, ...(rt.value === '–' ? { locked: unlock } : {}) },
              { label: t('home.statRank', { state: me.data?.city?.state ?? '' }), value: (s?.progressRank ?? s?.rank)?.rank ? `#${(s.progressRank ?? s.rank)!.rank}` : '–', sub: (s?.progressRank ?? s?.rank) ? sportText((s.progressRank ?? s.rank)!.segmentLabel ?? sportLabel(sport, t), t) : t('home.noStat'), icon: 'trophy', tone: colors.accent, ...((s?.progressRank ?? s?.rank)?.rank ? {} : { locked: unlock }) },
            ]} />
          ) : null}
          {firstRun && h?.recommended?.length ? (<><SectionHead title={t('home.popular')} /><PopularBatches items={h.recommended} /></>) : null}
          {firstRun ? (<><SectionHead title={t('home.how')} /><Steps items={[{ title: t('home.how1'), body: t('home.how1b') }, { title: t('home.how2'), body: t('home.how2b') }, { title: t('home.how3'), body: t('home.how3b') }]} /></>) : null}
          {sport ? (
            <>
              <SectionHead title={t('home.topIn', { sport: sportLabel(sport, t) })} action={t('home.seeAll')} onAction={() => router.push('/rankings')} />
              <SegmentedControl value={scope} onChange={setScope} options={[{ value: 'CITY', label: me.data?.city?.name ?? t('home.city') }, { value: 'STATE', label: me.data?.city?.state ?? t('home.state') }]} />
              {board.isLoading ? <Skeleton height={140} round={16} /> : rows.length ? <BoardTeaser rows={rows} me={board.data?.pages?.[0]?.me} /> : <Text variant="sm" color={colors.muted}>{t('home.noBoard')}</Text>}
            </>
          ) : null}
          <SectionHead title={t('home.badges')} />
          {s?.badges?.length ? <Badges items={s.badges} /> : (<><Badges locked items={[{ code: 'b1', label: t('home.bd1') }, { code: 'b2', label: t('home.bd2') }, { code: 'b3', label: t('home.bd3') }, { code: 'b4', label: t('home.bd4') }]} /><Text variant="sm" color={colors.muted}>{t('home.noBadges')}</Text></>)}
        </>
      )}
      </>)}
    </Screen>
  );
}
