import { PlayerSection } from '../play/PlayerSection';
import { SportChips } from '../persona/Views';
import { settleSport } from '../persona/persona';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { ChangeChip, Chip, Icon, PartHeader, sportIcon, Avatar, Button, Card, EmptyState, ErrorState, Pill, Skeleton, SkillBar, StatTile, Text } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { usePlayerAssessments, usePlayerSport } from '../../api/players';
import { deltaView, ratingTile, topSkill } from './assessment';
import { errorCode } from '../../lib/api';
import { dayLabel } from '../dashboard/util';
import { sportLabel, sportText } from '../../lib/sport';

/** S07 Player profile & skills (US-PLAYER-01). D-83: sport tabs come from enrolledSports (CC-14), never self-added; coach view shows the player's sports. */
export function PlayerProfile({ player, coach, own, defaultSport }: { player: Pick<Schemas['Player'], 'id' | 'displayName' | 'avatarUrl' | 'sports' | 'city'> & { sports?: { sportCode?: string }[] }; coach?: boolean; own?: { student: boolean; player: boolean; played: string[]; mine?: string[] }; defaultSport?: string }) {
  const { t } = useTranslation(); const sports = (player as { enrolledSports?: { sportCode?: string }[] }).enrolledSports ?? player.sports ?? []; const [sport, setSport] = useState<string | undefined>(defaultSport ?? sports[0]?.sportCode);
  useEffect(() => { if (!sport && sports[0]?.sportCode) setSport(sports[0].sportCode); }, [sports, sport]);
  const q = usePlayerSport(player.id, sport); const hist = usePlayerAssessments(player.id, sport, 6); const s = q.data; const rt = ratingTile(s);
  const rk = s?.progressRank ?? s?.rank; const att = { attended: s?.attendanceThisMonth?.attended ?? 0, held: s?.attendanceThisMonth?.held ?? 0 }; const SC = (s as unknown as { sessionsCompletedYtd?: number | null } | undefined)?.sessionsCompletedYtd;
  const la = s?.latestAssessment; const top = topSkill(la?.scores); const rows = (hist.data?.pages ?? []).flatMap((p) => p.items ?? []);
  const both = !!own?.student && !!own?.player; const neither = !!own && !own.student && !own.player;
  const showTraining = !own || own.student || neither; const showPlaying = !coach && !!own?.player; const [pSport, setPSport] = useState<string | undefined>(); const playSport = own ? settleSport(pSport, own.played) : undefined;
  const goAssess = () => router.push({ pathname: '/assess/[playerId]', params: { playerId: player.id!, sportCode: sport!, name: player.displayName ?? '' } });
  return (
    <View style={{ gap: 14 }}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.navy, borderWidth: 0 }}>
        <Avatar name={player.displayName ?? ''} uri={player.avatarUrl} size="lg" />
        <View style={{ flex: 1 }}>
          <Text size={18} weight={800} color="#fff" testID="player-name">{player.displayName}</Text>
          <Text variant="xs" color="#B6C3DA">{[[...sports.map((x) => x.sportCode), ...(own?.played ?? [])].filter((c, i, a) => c && a.indexOf(c) === i).map((c) => sportLabel(c, t)).join(' · '), player.city?.name].filter(Boolean).join(' · ')}</Text>
          {s?.currentCoach ? <Text variant="xs" weight={600} color="#fff" style={{ marginTop: 4 }}>{t('player.coach', { name: s.currentCoach.displayName })}</Text> : null}
        </View>
      </Card>
      {showTraining ? (<>
      {both ? <PartHeader first title={t('persona.training')} icon="calcheck" testID="training-head" /> : null}
      {sports.length ? (
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }} accessibilityRole="tablist">
          {sports.map((x) => <Chip key={x.sportCode} icon={sportIcon(x.sportCode)} label={sportLabel(x.sportCode, t)} active={sport === x.sportCode} onPress={() => setSport(x.sportCode)} />)}
        </View>
      ) : <EmptyState icon="ball" title={t('player.noSports')} body={coach ? undefined : t('player.noSportsBody')} actionLabel={coach ? undefined : t('home.find')} onAction={coach ? undefined : () => router.push('/discover')} />}
      {sport && q.isLoading ? <><Skeleton height={90} round={16} /><Skeleton height={220} round={16} /></> : sport && q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /> : sport ? (
        <>
          {(() => { const x = s as unknown as { progressPrevious?: number | null; progressMax?: number | null; sessionsCompletedYtd?: number | null } | undefined; const cur = s?.progressScore ?? s?.rating; const prev = x?.progressPrevious; const max = x?.progressMax;
            if (cur == null) return null; const diff = prev != null ? cur - prev : null; const pct = max ? Math.round((cur / max) * 100) : null;
            return (
              <Card style={{ gap: 10 }} testID="progress-card">
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} testID="progress-head"><Text weight={800}>{t('player.progressScore')}</Text><Icon name="info" size={16} color={colors.muted} /></View>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}><Text size={34} weight={800} color={colors.primary}>{cur.toLocaleString('en-IN')}</Text>{max ? <Text color={colors.muted} style={{ marginBottom: 6 }}>/ {max.toLocaleString('en-IN')}</Text> : null}</View>
                  {diff != null ? <ChangeChip value={diff} /> : null}
                </View>
                {pct != null ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' }}><View style={{ width: `${Math.min(100, pct)}%`, height: '100%', backgroundColor: colors.primary }} /></View><Text variant="sm" weight={800}>{pct}%</Text></View> : null}
                <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.hairline, paddingTop: 10, gap: 8 }}>
                  {la?.createdAt ? <View style={{ flex: 1 }}><Text variant="label" color={colors.muted}>{t('player.lastAssessed')}</Text><Text variant="sm" weight={700}>{dayLabel(la.createdAt.slice(0, 10))}</Text></View> : null}
                  {prev != null ? <View style={{ flex: 1 }}><Text variant="label" color={colors.muted}>{t('player.prevScore')}</Text><Text variant="sm" weight={700}>{prev.toLocaleString('en-IN')}</Text></View> : null}
                  {diff != null ? <View style={{ flex: 1 }}><Text variant="label" color={colors.muted}>{t('lb.change')}</Text><Text variant="sm" weight={700} color={diff >= 0 ? colors.successText : colors.danger}>{diff > 0 ? '+' : ''}{diff}</Text></View> : null}
                </View>
              </Card>); })()}
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'stretch' }} testID="profile-tiles">
            <Card style={{ flex: 1, gap: 2, padding: 12 }} testID="tile-rank"><Icon name="trophy" size={18} color={colors.primary} />
              <Text size={22} weight={800} color={colors.primary}>{rk ? `#${rk.rank}` : '\u2013'}</Text><Text variant="xs" weight={700}>{t('lb.ranking')}</Text>
              {rk ? <Text variant="label" color={colors.muted}>{sportText(rk.scopeLabel, t)} {'\u00b7'} {sportLabel(sport, t)}</Text> : null}{rk?.segmentLabel ? <Text variant="label" color={colors.muted}>{rk.segmentLabel}</Text> : null}</Card>
            <Card style={{ flex: 1, gap: 2, padding: 12 }} testID="tile-attendance"><Icon name="calcheck" size={18} color={colors.primary} />
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}><Text size={22} weight={800} color={colors.primary}>{att.attended}/{att.held}</Text><Ring pct={att.held ? Math.round((att.attended / att.held) * 100) : 0} /></View>
              <Text variant="xs" weight={700}>{t('player.attendance')}</Text><Text variant="label" color={colors.muted}>{t('player.thisMonth')}</Text></Card>
            {SC != null ? <Card style={{ flex: 1, gap: 2, padding: 12 }} testID="tile-sessions"><Icon name="trendup" size={18} color={colors.primary} /><Text size={22} weight={800} color={colors.primary}>{SC}</Text><Text variant="xs" weight={700}>{t('player.sessionsDone')}</Text><Text variant="label" color={colors.muted}>{t('player.ytd')}</Text></Card> : null}
          </View>
          {rt.sub === 'pending' ? <Text variant="xs" color={colors.muted} testID="rating-pending">{t('player.pendingBody', { n: (rt as { attended?: number }).attended ?? 0, a: (rt as { hasAssessment?: boolean }).hasAssessment ? t('common.done') : t('player.noAssessment') })}</Text> : null}
          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text weight={700}>{t('player.skills', { sport: sportLabel(sport, t) })}</Text>
              {la ? <Text variant="label" weight={600} color={colors.muted}>{la.createdAt ? dayLabel(la.createdAt.slice(0, 10)) : ''} · {t('player.by', { name: la.coach?.displayName })}</Text> : null}
            </View>
            {!la ? <Text variant="sm" color={colors.muted}>{t('player.noAssessmentYet')}</Text> : la.scores?.map((x) => (
              <View key={x.skillCode} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderBottomColor: colors.hairline, paddingBottom: 6 }} testID="skill-row">
                <View style={{ flex: 1 }}><SkillBar label={x.label ?? x.skillCode ?? ''} value={x.score ?? 0} highlight={x.skillCode === top} hideValue /></View>
                <Text variant="sm" weight={800} style={{ width: 48, textAlign: 'right' }}>{x.score ?? 0} / 10</Text>
                <View style={{ width: 52 }}><ChangeChip value={x.delta ?? (x.previous != null ? (x.score ?? 0) - x.previous : null)} /></View>
              </View>
            ))}
            {la?.note ? <Text variant="xs" color={colors.muted}>“{la.note}”</Text> : null}
          </Card>
          {s?.badges?.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{s.badges.map((b, i) => <Pill key={b.code} tone={(['orange', 'green', 'blue'] as const)[i % 3]} label={b.label ?? b.code ?? ''} />)}</View> : null}
          {rows.length > 1 ? (
            <View style={{ gap: 8 }}><Text variant="h2" style={{ fontSize: 14 }}>{t('player.history')}</Text>
              {rows.slice(1).map((a) => <Card key={a.id} style={{ gap: 4 }}><Text weight={700}>{a.periodMonth?.slice(0, 7)} · {t('player.by', { name: a.coach?.displayName })}</Text><Text variant="xs" color={colors.muted}>{a.scores?.map((x) => `${x.label} ${x.score}`).join(' · ')}</Text></Card>)}
            </View>
          ) : null}
          {coach ? <Button title={t('stud.assess')} testID="assess-cta" onPress={goAssess} /> : null}
        </>
      ) : null}
      </>) : null}
      {showPlaying && player.id && playSport ? (<>
        {both ? <PartHeader title={t('persona.playing')} icon="swords" tone="peach" testID="playing-head" /> : null}
        <SportChips codes={own!.played} active={playSport} onPick={setPSport} mine={own!.mine} />
        <PlayerSection playerId={player.id} sportCode={playSport} />
      </>) : null}
    </View>
  );
}

/** Small attendance ring (percent in the middle). */
function Ring({ pct }: { pct: number }) {
  const d = 40; const on = Math.max(0, Math.min(100, pct));
  return (
    <View style={{ width: d, height: d, borderRadius: d / 2, borderWidth: 4, borderColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', borderTopColor: on > 0 ? colors.primary : colors.primarySoft, borderRightColor: on > 25 ? colors.primary : colors.primarySoft, borderBottomColor: on > 50 ? colors.primary : colors.primarySoft, borderLeftColor: on > 75 ? colors.primary : colors.primarySoft }} accessibilityLabel={`${on}%`}>
      <Text size={10} weight={800}>{on}%</Text>
    </View>
  );
}
