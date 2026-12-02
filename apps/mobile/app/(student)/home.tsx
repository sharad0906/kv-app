import { useState } from 'react';
import { Linking, Share, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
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
import { Badges, BoardTeaser, FirstCoachHero, Hero, Illustrated, PopularBatches, QuickActions, RecoCarousel, SectionHead, SessionPager, StatRow, Steps, useNow } from '../../src/features/home/HomeSections';
import { skillGain } from '../../src/features/home/sport';
import { ratingTile } from '../../src/features/player/assessment';
import { mapsUrl } from '../../src/features/sessions/util';
import { errorCode } from '../../src/lib/api';

/** S27 Student / parent home (US-HOME-01): hero, next session with countdown, stats, coaches, leaderboard, badges */
export default function Home() {
  const { t } = useTranslation(); const me = useMe(); const q = useHome(); const h = q.data; const now = useNow(); const { playerId } = useActivePlayer();
  const player = me.data?.players?.find((p) => p.id === playerId) ?? me.data?.players?.find((p) => p.isSelf) ?? me.data?.players?.[0];
  const own = h?.sports?.[0] ?? player?.sports?.[0]?.sportCode; const allSports = useSports(me.data?.city?.id);
  const sport = own ?? allSports.data?.[0]?.code; // first-run users still get a leaderboard preview
  const ps = usePlayerSport(player?.id, own); const s = ps.data; const rt = ratingTile(s);
  const start = useStartThread(); const [scope, setScope] = useState<'CITY' | 'STATE'>('CITY');
  const up = useMySessions('UPCOMING', player?.id); const past = useMySessions('PAST', player?.id);
  const upItems = (up.data?.pages ?? []).flatMap((p) => p.items ?? []);
  // one carousel: next session first, then the rest of the upcoming ones (deduped)
  const cards = [...(h?.nextSession?.session ? [h.nextSession] : []), ...upItems].filter((x, i, a) => a.findIndex((y) => y.session?.id === x.session?.id && y.player?.id === x.player?.id) === i).slice(0, 6);
  const last = (past.data?.pages?.[0]?.items ?? [])[0]; const lastChip = last?.session?.startsAt && last.attendance === 'PRESENT' ? t('home.lastAttended', { title: last.session.title, day: dayLabel(istDate(last.session.startsAt)) }) : undefined;
  const firstRun = !q.isLoading && !up.isLoading && cards.length === 0;
  const board = useLeaderboard({ type: 'PLAYER', sportCode: sport, scope }, me.data?.city ? { id: me.data.city.id, state: me.data.city.state } : undefined);
  const rows = (board.data?.pages?.[0]?.items ?? []).slice(0, 3);
  const next = h?.nextSession; const url = mapsUrl(next?.session?.venue?.lat, next?.session?.venue?.lng);
  const att = s?.attendanceThisMonth;
  return (
    <Screen onRefresh={() => { void q.refetch(); void me.refetch(); void ps.refetch(); }} refreshing={q.isRefetching}>
      <Hero name={me.data?.name?.split(' ')[0] ?? ''} unread={me.data?.unreadNotifications ?? 0} sub={s?.rank?.rank ? t('home.heroRank', { n: s.rank.rank, label: s.rank.scopeLabel ?? '' }) : undefined} />
      <PlayerSwitcher />
      {q.isLoading ? <><Skeleton height={130} round={20} /><Skeleton height={96} round={16} /><Skeleton height={150} round={16} /></> : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /> : (
        <>
          {(h?.renewalsDue ?? []).map((e) => (
            <Card key={e.id} style={{ gap: 6, backgroundColor: colors.accentSoft, borderColor: colors.accent }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text weight={700}>{t('home.renewal')}</Text><Text weight={800}>{formatINR(e.amountDuePaise ?? 0)}</Text></View>
              <Text variant="sm" color={colors.muted}>{t('home.renewBody', { batch: e.batch?.title ?? '', player: e.player?.displayName ?? '' })}</Text>
              <Button compact variant="accent" title={t('home.payNow')} onPress={() => router.push({ pathname: '/pay/[ref]', params: { ref: e.id!, kind: 'enrolment', go: '1' } })} />
            </Card>
          ))}
          <QuickActions items={[
            { key: 'trial', label: t('home.qaTrial'), icon: 'calendar', tone: colors.primary, onPress: () => router.push('/discover') },
            { key: 'checkin', label: t('home.qaCheckIn'), icon: 'qr', tone: colors.success, onPress: () => router.push('/checkin' as never) },
            { key: 'find', label: t('home.find'), icon: 'search', tone: colors.accent, onPress: () => router.push('/discover') },
            { key: 'invite', label: t('home.qaInvite'), icon: 'share', tone: colors.primarySoft, dark: true, onPress: () => { void Share.share({ message: t('home.inviteText') }).catch(() => undefined); } },
          ]} />
          {firstRun ? <FirstCoachHero title={t('home.firstTitle')} body={t('home.firstBody')} cta={t('home.find')} onCta={() => router.push('/discover')} /> : (
            <SessionPager cards={cards} now={now} chip={lastChip} showPlayer={(me.data?.players?.length ?? 0) >= 2} sportName={(c) => allSports.data?.find((x) => x.code === c)?.name}
              onDirections={(c) => { const u = mapsUrl(c.session?.venue?.lat, c.session?.venue?.lng); if (u) void Linking.openURL(u); }}
              onCheckIn={(c) => router.push({ pathname: '/checkin', params: { sessionId: c.session?.id } } as never)}
              onChat={(c) => start.mutate({ coachId: c.coach!.id!, sportCode: c.session?.sportCode }, { onSuccess: (th) => router.push({ pathname: '/chat/[threadId]', params: { threadId: th.id! } } as never) })} />
          )}
          {sport ? (
            <StatRow items={[
              { label: t('home.statAtt'), value: att?.held ? `${Math.round(((att.attended ?? 0) / att.held) * 100)}%` : '–', sub: att?.held ? t('home.statAttOf', { a: att.attended ?? 0, h: att.held }) : t('home.statAttSub'), icon: 'calendar', tone: colors.primary },
              { label: t('home.statRating'), value: rt.value, sub: skillGain(s?.latestAssessment?.scores) > 0 ? t('home.statRatingUp', { n: skillGain(s?.latestAssessment?.scores) }) : t('home.statRatingSub', { sport }), icon: 'badge', tone: colors.success },
              { label: t('home.statRank'), value: s?.rank?.rank ? `#${s.rank.rank}` : '–', sub: s?.rank ? t('home.statRankSub', { label: s.rank.scopeLabel ?? '' }) : t('home.noStat'), icon: 'trophy', tone: colors.accent },
            ]} />
          ) : null}
          <SectionHead title={t('home.coachesNear')} action={t('home.seeAll')} onAction={() => router.push('/discover')} />
          {h?.recommended?.length ? <RecoCarousel items={h.recommended} /> : <Illustrated title={t('home.noRecoTitle')} body={t('home.noRecoBody')} cta={t('home.find')} onCta={() => router.push('/discover')} />}
          {firstRun && h?.recommended?.length ? (<><SectionHead title={t('home.popular')} /><PopularBatches items={h.recommended} /></>) : null}
          {firstRun ? (<><SectionHead title={t('home.how')} /><Steps items={[{ title: t('home.how1'), body: t('home.how1b') }, { title: t('home.how2'), body: t('home.how2b') }, { title: t('home.how3'), body: t('home.how3b') }]} /></>) : null}
          {sport ? (
            <>
              <SectionHead title={t('home.topIn', { sport })} action={t('home.seeAll')} onAction={() => router.push('/rankings')} />
              <SegmentedControl value={scope} onChange={setScope} options={[{ value: 'CITY', label: me.data?.city?.name ?? t('home.city') }, { value: 'STATE', label: me.data?.city?.state ?? t('home.state') }]} />
              {board.isLoading ? <Skeleton height={140} round={16} /> : rows.length ? <BoardTeaser rows={rows} me={board.data?.pages?.[0]?.me} /> : <Text variant="sm" color={colors.muted}>{t('home.noBoard')}</Text>}
            </>
          ) : null}
          <SectionHead title={t('home.badges')} />
          {s?.badges?.length ? <Badges items={s.badges} /> : (<><Badges locked items={[{ code: 'b1', label: t('home.bd1') }, { code: 'b2', label: t('home.bd2') }, { code: 'b3', label: t('home.bd3') }, { code: 'b4', label: t('home.bd4') }]} /><Text variant="sm" color={colors.muted}>{t('home.noBadges')}</Text></>)}
        </>
      )}
    </Screen>
  );
}
