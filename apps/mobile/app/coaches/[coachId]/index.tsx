import { useEffect, useState } from 'react';
import { track } from '../../../src/lib/analytics';
import { Pressable, Share, View } from 'react-native';
import { useStartThread } from '../../../src/api/chat';
import { ReportSheet, type ReportTarget } from '../../../src/features/reviews/ReportSheet';
import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { colors } from '@kv/theme';
import { useIsTeen } from '../../../src/api/teen';

import { errorMessage } from '@kv/i18n';
import { Avatar, Button, Card, EmptyState, ErrorState, formatINR, Icon, Pill, Skeleton, StatTile, Text, toast } from '@kv/ui';
import { Screen } from '../../../src/components/Screen';
import { useCoachPublic, useCoachReviews, usePublicBatches, useToggleFavourite } from '../../../src/api/discovery';
import { enrolTarget, feeUnitKey, seatsTone } from '../../../src/features/discover/coachProfile';
import { errorCode } from '../../../src/lib/api';
import { sportLabel } from '../../../src/lib/sport';

/** S04 Coach profile (US-DISC-02/03) */
export default function CoachProfile() {
  const { t } = useTranslation(); const teen = useIsTeen(); const { coachId } = useLocalSearchParams<{ coachId: string }>();
  const coach = useCoachPublic(coachId); const [sportCode, setSport] = useState<string>(); const [report, setReport] = useState<ReportTarget>(); const start = useStartThread();
  useEffect(() => { if (coach.data?.id) track('coach_profile_viewed'); }, [coach.data?.id]);
  useEffect(() => { if (!sportCode && coach.data?.sports?.[0]?.sportCode) setSport(coach.data.sports[0].sportCode); }, [coach.data, sportCode]);
  const batches = usePublicBatches(coachId, sportCode); const reviews = useCoachReviews(coachId, sportCode, 3); const fav = useToggleFavourite();
  const back = <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/discover'))} accessibilityRole="button" accessibilityLabel={t('common.back')} style={{ width: 44, height: 44, justifyContent: 'center' }}><Icon name="back" /></Pressable>;
  if (coach.isLoading) return <Screen><View style={{ flexDirection: 'row' }}>{back}</View><Skeleton height={180} round={16} /><Skeleton height={90} round={16} /><Skeleton height={200} round={16} /></Screen>;
  if (coach.isError || !coach.data) {
    const nf = errorCode(coach.error) === 'NOT_FOUND';
    return <Screen><View style={{ flexDirection: 'row' }}>{back}</View>{nf ? <EmptyState icon="search" title={t('coachp.notFound')} /> : <ErrorState message={errorMessage(errorCode(coach.error), t)} retryLabel={t('common.retry')} onRetry={() => coach.refetch()} />}</Screen>;
  }
  const c = coach.data; const s = c.sports?.find((x) => x.sportCode === sportCode) ?? c.sports?.[0];
  const list = batches.data ?? []; const target = enrolTarget(list);
  const onShare = () => { void Share.share({ message: t('coachp.shareText', { name: c.displayName }) }).catch(() => undefined); };
  const onFav = () => fav.mutate({ coachId: c.id!, on: !c.isFavourite }, { onSuccess: () => toast(c.isFavourite ? t('disc.unsave') : t('disc.saved'), 'success'), onError: (e) => toast(errorMessage(errorCode(e), t), 'error') });
  // group batches by venue
  const venues = [...new Map(list.map((b) => [b.venue?.id, b.venue])).values()];
  return (
    <Screen
      footer={<>
        <Button flex variant="secondary" title={t('coachp.trial')} disabled={c.trialAvailable === false} onPress={() => router.push(`/coaches/${c.id}/trial`)} />
        <Button flex variant="accent" title={t('coachp.enrol')} disabled={!target} onPress={() => target && router.push(`/enrol/${target.id}`)} />
      </>}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        {back}<Text variant="h2">{t('coachp.title')}</Text>
        <View style={{ flexDirection: 'row' }}>
          <Pressable onPress={onFav} accessibilityRole="button" accessibilityState={{ selected: !!c.isFavourite }} accessibilityLabel={c.isFavourite ? t('disc.unsave') : t('disc.save')} testID="favourite" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="heart" color={c.isFavourite ? colors.accent : colors.ink} fill={!!c.isFavourite} /></Pressable>
          <Pressable onPress={onShare} accessibilityRole="button" accessibilityLabel={t('coachp.share')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="share" /></Pressable>
        </View>
      </View>
      <Card style={{ alignItems: 'center', gap: 6 }}>
        <Avatar name={c.displayName ?? ''} uri={c.photoUrl} size="xl" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text variant="h1">{c.displayName}</Text>{s?.verified ? <Icon name="badge" size={18} color={colors.primary} /> : null}</View>
        <Text variant="xs" weight={600} color={colors.muted} style={{ textAlign: 'center' }}>{[s?.headline, s?.yearsCoaching ? t('coachp.years', { n: s.yearsCoaching }) : ''].filter(Boolean).join(' · ')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, paddingTop: 4 }}>{c.credentialsSummary?.map((p, i) => <Pill key={i} label={p.label ?? ''} tone={p.tone ?? 'blue'} />)}</View>
      </Card>
      {(c.sports?.length ?? 0) > 1 ? (
        <View style={{ flexDirection: 'row', gap: 8 }} accessibilityRole="tablist">
          {c.sports!.map((x) => <Pressable key={x.sportCode} onPress={() => setSport(x.sportCode)} accessibilityRole="tab" accessibilityState={{ selected: x.sportCode === s?.sportCode }} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, backgroundColor: x.sportCode === s?.sportCode ? colors.primary : colors.card, borderWidth: 1, borderColor: colors.border }}><Text weight={600} color={x.sportCode === s?.sportCode ? '#fff' : colors.ink}>{sportLabel(x.sportCode, t)}</Text></Pressable>)}
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><StatTile label={t('coachp.score')} value={s?.coachScore != null ? String(s.coachScore) : '–'} sub={s?.cityRank ? t('coachp.cityRank', { n: s.cityRank }) : undefined} /></View>
        <View style={{ flex: 1 }}><StatTile label={t('coachp.rating')} value={s?.ratingAvg != null ? s.ratingAvg.toFixed(1) : '–'} sub={t('coachp.reviews', { n: s?.reviewCount ?? 0 })} /></View>
        <View style={{ flex: 1 }}><StatTile label={t('coachp.retention')} value={s?.retentionPct != null ? `${s.retentionPct}%` : '–'} sub={t('coachp.students', { n: s?.activeStudents ?? 0 })} /></View>
      </View>
      <Card style={{ gap: 14 }}>
        {batches.isLoading ? <Skeleton height={80} round={12} /> : null}
        {batches.isError ? <ErrorState message={errorMessage(errorCode(batches.error), t)} retryLabel={t('common.retry')} onRetry={() => batches.refetch()} /> : null}
        {!batches.isLoading && !batches.isError && !list.length && !c.oneOnOne ? <Text color={colors.muted}>{t('coachp.noBatches')}</Text> : null}
        {venues.map((v) => (
          <View key={v?.id} style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icon name="pin" size={16} color={colors.primary} /><Text variant="sm" weight={700}>{v?.name}</Text></View>
            {list.filter((b) => b.venue?.id === v?.id).map((b) => (
              <Pressable key={b.id} onPress={() => router.push(`/enrol/${b.id}`)} accessibilityRole="button" accessibilityLabel={b.title} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <View style={{ flex: 1 }}><Text weight={700}>{b.title}</Text><Text variant="xs" color={colors.muted}>{b.scheduleLabel}</Text></View>
                <View style={{ alignItems: 'flex-end' }}><Text weight={800}>{formatINR(b.feePaise!)}{t(feeUnitKey(b.feeType))}</Text><Text variant="label" weight={600} color={seatsTone(b) === 'success' ? colors.success : colors.warning}>{(b.seatsLeft ?? 0) > 0 ? t('coachp.seatsLeft', { n: b.seatsLeft }) : t('coachp.full')}</Text></View>
              </Pressable>
            ))}
          </View>
        ))}
        {c.oneOnOne ? (
          <Pressable onPress={() => router.push(`/coaches/${c.id}/trial`)} accessibilityRole="button" accessibilityLabel={t('coachp.oneOnOne')} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View><Text weight={700}>{t('coachp.oneOnOne')}</Text><Text variant="xs" color={colors.muted}>{t('coachp.pickSlot')}</Text></View>
            <View style={{ alignItems: 'flex-end' }}><Text weight={800}>{t('coachp.fromSession', { price: formatINR(c.oneOnOne.fromPricePaise ?? 0) })}</Text>{c.oneOnOne.slotsThisWeek ? <Text variant="label" weight={600} color={colors.primary}>{t('coachp.slotsWeek')}</Text> : null}</View>
          </Pressable>
        ) : null}
      </Card>
      {teen ? <Text variant="xs" color={colors.muted}>{t('teen.chatViaParent')}</Text> : <Button variant="secondary" title={t('chat.messageCoach')} loading={start.isPending} onPress={() => start.mutate({ coachId: c.id!, sportCode: s?.sportCode }, { onSuccess: (th) => router.push({ pathname: '/chat/[threadId]', params: { threadId: th.id! } } as never), onError: (e) => toast(errorMessage(errorCode(e), t), 'error') })} />}
      <Text variant="h2">{t('coachp.reviewsTitle')}</Text>
      {!reviews.data?.items?.length ? <Text color={colors.muted}>{t('coachp.noReviews')}</Text> : reviews.data.items.map((r) => (
        <Card key={r.id} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Text color={colors.accent}>{'★'.repeat(r.stars ?? 0)}</Text><Text variant="xs" weight={600} color={colors.muted}>{r.authorLabel}</Text></View>
          {r.body ? <Text variant="sm" weight={600}>“{r.body}”</Text> : null}
          {r.coachReply ? <Text variant="xs" color={colors.muted}>↳ {r.coachReply}</Text> : null}
          <Pressable onPress={() => setReport({ targetType: 'REVIEW', targetId: r.id! })} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}><Text variant="xs" color={colors.muted}>{t('report.cta')}</Text></Pressable>
        </Card>
      ))}
      <ReportSheet target={report} onClose={() => setReport(undefined)} />
    </Screen>
  );
}
