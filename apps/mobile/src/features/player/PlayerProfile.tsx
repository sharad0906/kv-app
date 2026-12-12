import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Avatar, BottomSheet, Button, Card, EmptyState, ErrorState, Pill, Skeleton, SkillBar, StatTile, Text, toast } from '@kv/ui';
import type { Schemas } from '@kv/api-client';
import { usePlayerAssessments, usePlayerSport } from '../../api/players';
import { deltaView, ratingTile, topSkill } from './assessment';
import { errorCode } from '../../lib/api';
import { useRemovePlayerSport } from '../../api/family';
import { dayLabel } from '../dashboard/util';

/** S07 Player profile & skills (US-PLAYER-01); `coach` hides the add-sport tab and shows Assess */
export function PlayerProfile({ player, coach, defaultSport }: { player: Pick<Schemas['Player'], 'id' | 'displayName' | 'avatarUrl' | 'sports' | 'city'> & { sports?: { sportCode?: string }[] }; coach?: boolean; defaultSport?: string }) {
  const { t } = useTranslation(); const sports = player.sports ?? []; const [sport, setSport] = useState<string | undefined>(defaultSport ?? sports[0]?.sportCode);
  useEffect(() => { if (!sport && sports[0]?.sportCode) setSport(sports[0].sportCode); }, [sports, sport]);
  const [edit, setEdit] = useState(false); const [rm, setRm] = useState<string | null>(null); const removeSport = useRemovePlayerSport(player.id);
  const doRemove = async () => { const c = rm; if (!c) return; try { await removeSport.mutateAsync(c); setRm(null); if (sport === c) setSport(undefined); } catch (e) { setRm(null); toast(errorMessage(errorCode(e), t), 'error'); } };
  const q = usePlayerSport(player.id, sport); const hist = usePlayerAssessments(player.id, sport, 6); const s = q.data; const rt = ratingTile(s);
  const la = s?.latestAssessment; const top = topSkill(la?.scores); const rows = (hist.data?.pages ?? []).flatMap((p) => p.items ?? []);
  const goAssess = () => router.push({ pathname: '/assess/[playerId]', params: { playerId: player.id!, sportCode: sport!, name: player.displayName ?? '' } });
  return (
    <View style={{ gap: 14 }}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.navy, borderWidth: 0 }}>
        <Avatar name={player.displayName ?? ''} uri={player.avatarUrl} size="lg" />
        <View style={{ flex: 1 }}>
          <Text size={18} weight={800} color="#fff" testID="player-name">{player.displayName}</Text>
          <Text variant="xs" color="#B6C3DA">{[sports.map((x) => x.sportCode).join(' · '), player.city?.name].filter(Boolean).join(' · ')}</Text>
          {s?.currentCoach ? <Text variant="xs" weight={600} color="#fff" style={{ marginTop: 4 }}>{t('player.coach', { name: s.currentCoach.displayName })}</Text> : null}
        </View>
      </Card>
      {sports.length ? (
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }} accessibilityRole="tablist">
          {sports.map((x) => <Pressable key={x.sportCode} onPress={() => setSport(x.sportCode)} accessibilityRole="tab" accessibilityState={{ selected: sport === x.sportCode }} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, backgroundColor: sport === x.sportCode ? colors.primary : colors.card, borderWidth: 1, borderColor: colors.border }}><Text weight={600} color={sport === x.sportCode ? '#fff' : colors.ink}>{x.sportCode}</Text>{edit ? <Text weight={800} color={colors.danger} accessibilityLabel={t('player.removeSport', { sport: x.sportCode })} onPress={() => setRm(x.sportCode ?? null)} style={{ marginLeft: 8, paddingHorizontal: 4 }}>×</Text> : null}</Pressable>)}
          {!coach ? <Pressable onPress={() => setEdit((v) => !v)} accessibilityRole="button" testID="edit-sports" style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}><Text weight={600} color={colors.muted}>{edit ? t('common.done') : t('player.editSports')}</Text></Pressable> : null}
          {!coach ? <Pressable onPress={() => router.push({ pathname: '/onboarding/sports', params: { playerId: player.id } } as never)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14 }}><Text weight={600} color={colors.primary}>{t('player.addSport')}</Text></Pressable> : null}
        </View>
      ) : <EmptyState icon="ball" title={t('player.noSports')} />}
      <BottomSheet visible={!!rm} onClose={() => setRm(null)} title={t('player.removeTitle', { sport: rm ?? '' })} closeLabel={t('common.close')}>
        <Text variant="sm" color={colors.muted}>{t('player.removeBody')}</Text>
        <Button title={t('player.removeConfirm')} loading={removeSport.isPending} onPress={() => { void doRemove(); }} />
        <Button variant="secondary" title={t('common.cancel')} onPress={() => setRm(null)} />
      </BottomSheet>
      {sport && q.isLoading ? <><Skeleton height={90} round={16} /><Skeleton height={220} round={16} /></> : sport && q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /> : sport ? (
        <>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><StatTile label={t('player.rating', { sport })} value={rt.value} sub={rt.sub === 'prov' ? t('player.provisional') : rt.sub === 'pending' ? t('player.ratingPending') : undefined} /></View>
            <View style={{ flex: 1 }}><StatTile label={(s?.progressRank ?? s?.rank) ? `${(s.progressRank ?? s.rank)!.scopeLabel} · ${sport}` : t('player.rank')} value={(s?.progressRank ?? s?.rank) ? `#${(s.progressRank ?? s.rank)!.rank}` : '–'} sub={(s?.progressRank ?? s?.rank)?.segmentLabel} /></View>
            <View style={{ flex: 1 }}><StatTile label={t('player.attendance')} value={`${s?.attendanceThisMonth?.attended ?? 0}/${s?.attendanceThisMonth?.held ?? 0}`} sub={t('player.thisMonth')} /></View>
          </View>
          {rt.sub === 'pending' ? <Text variant="xs" color={colors.muted} testID="rating-pending">{t('player.pendingBody', { n: (rt as { attended?: number }).attended ?? 0, a: (rt as { hasAssessment?: boolean }).hasAssessment ? t('common.done') : t('player.noAssessment') })}</Text> : null}
          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text weight={700}>{t('player.skills', { sport })}</Text>
              {la ? <Text variant="label" weight={600} color={colors.muted}>{la.createdAt ? dayLabel(la.createdAt.slice(0, 10)) : ''} · {t('player.by', { name: la.coach?.displayName })}</Text> : null}
            </View>
            {!la ? <Text variant="sm" color={colors.muted}>{t('player.noAssessmentYet')}</Text> : la.scores?.map((x) => (
              <View key={x.skillCode} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <View style={{ flex: 1 }}><SkillBar label={x.label ?? x.skillCode ?? ''} value={x.score ?? 0} highlight={x.skillCode === top} /></View>
                {(() => { const dv = deltaView(x.delta, x.previous); return <Text variant="xs" weight={700} style={{ width: 16 }} color={dv?.tone === 'up' ? colors.success : dv?.tone === 'down' ? colors.danger : colors.muted} accessibilityLabel={dv ? (dv.label ?? t('player.noChange')) : undefined} testID={`delta-${x.skillCode}`}>{dv?.mark ?? ''}</Text>; })()}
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
    </View>
  );
}
