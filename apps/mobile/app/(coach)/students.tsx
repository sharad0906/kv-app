import { useState } from 'react';
import { FlatList, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Avatar, BottomSheet, Button, Card, Chip, EmptyState, ErrorState, Icon, IconChip, PageTitle, Pill, Skeleton, Text, sportIcon } from '@kv/ui';
import { useCoachStudents, type CoachStudent, type StudentFilters } from '../../src/api/dashboard';
import { useCoachBatches } from '../../src/api/schedule';
import { useCoachSelf } from '../../src/api/coach';
import { dayLabel, renewalTone } from '../../src/features/dashboard/util';
import { istDate } from '../../src/lib/time';
import { errorCode } from '../../src/lib/api';
import { sportLabel } from '../../src/lib/sport';

const STATUSES = ['ALL', 'ACTIVE', 'RENEWAL_DUE', 'LAPSED', 'TRIAL'] as const;

/** S24 My students (US-DASH-03) */
export default function Students() {
  const { t } = useTranslation(); const [f, setF] = useState<StudentFilters>({}); const [open, setOpen] = useState<CoachStudent>();
  const q = useCoachStudents(f); const batches = useCoachBatches(); const self = useCoachSelf();
  const items = (q.data?.pages ?? []).flatMap((p) => p.items ?? []); const filtered = !!(f.status || f.batchId || f.sportCode);
  const sports = self.data?.sports ?? [];
  const Row = (s: CoachStudent) => {
    const pct = s.attendancePct30d; const barTone = pct == null ? colors.border : pct >= 75 ? colors.success : pct >= 50 ? colors.primary : colors.accent;
    return (
      <Card onPress={() => setOpen(s)} accessibilityLabel={s.player?.displayName} style={{ gap: 12 }} testID="student-card">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={s.player?.displayName ?? ''} uri={s.player?.avatarUrl} size="md" />
          <View style={{ flex: 1, gap: 3 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text weight={800} numberOfLines={1} style={{ flexShrink: 1 }}>{s.player?.displayName}</Text>
              {s.player?.age != null ? <Text variant="xs" weight={600} color={colors.muted}>{t('stud.age', { n: s.player.age })}</Text> : null}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              {s.sportCode ? <Icon name={sportIcon(s.sportCode)} size={14} color={colors.primary} /> : null}
              <Text variant="xs" color={colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>{[sportLabel(s.sportCode, t), s.batchTitle].filter(Boolean).join(' · ')}</Text>
            </View>
          </View>
          {s.enrolmentStatus ? <Pill tone={renewalTone(s.enrolmentStatus)} label={t(`stud.${s.enrolmentStatus}`, { defaultValue: s.enrolmentStatus })} /> : <Pill label={t('stud.TRIAL')} />}
        </View>
        <View style={{ flexDirection: 'row', gap: 12, borderTopWidth: 1, borderTopColor: colors.hairline, paddingTop: 10 }}>
          <View style={{ flex: 1, gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="calcheck" size={14} color={colors.muted} /><Text variant="xs" weight={700}>{pct != null ? t('stud.attendance', { n: pct }) : t('stud.noAttendance')}</Text></View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.segment, overflow: 'hidden' }}><View style={{ width: `${Math.max(0, Math.min(100, pct ?? 0))}%`, height: '100%', backgroundColor: barTone }} /></View>
          </View>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name={s.lastAssessmentAt ? 'badge' : 'clock'} size={14} color={s.lastAssessmentAt ? colors.success : colors.accent} />
            <Text variant="xs" weight={700} color={s.lastAssessmentAt ? colors.ink : colors.accent} style={{ flexShrink: 1 }}>{s.lastAssessmentAt ? t('stud.assessed', { date: dayLabel(istDate(s.lastAssessmentAt)) }) : t('stud.notAssessed')}</Text>
          </View>
        </View>
      </Card>
    );
  };
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 10 }}>
        <PageTitle title={t('stud.title')} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {STATUSES.map((s) => <Chip key={s} label={t(`stud.${s}`)} active={(f.status ?? 'ALL') === s} onPress={() => setF({ ...f, status: s === 'ALL' ? undefined : s })} />)}
        </ScrollView>
        {sports.length > 1 || (batches.data?.length ?? 0) > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {sports.length > 1 ? sports.map((s) => <Chip key={s.sportCode} icon={sportIcon(s.sportCode)} label={sportLabel(s.sportCode, t)} active={f.sportCode === s.sportCode} onPress={() => setF({ ...f, sportCode: f.sportCode === s.sportCode ? undefined : s.sportCode })} />) : null}
            {(batches.data ?? []).map((b) => <Chip key={b.id} icon="users" label={b.title} active={f.batchId === b.id} onPress={() => setF({ ...f, batchId: f.batchId === b.id ? undefined : b.id })} />)}
          </ScrollView>
        ) : null}
      </View>
      <FlatList data={q.isLoading || q.isError ? [] : items} keyExtractor={(s, i) => `${s.player?.id}-${s.sportCode}-${i}`} renderItem={({ item }) => Row(item)}
        contentContainerStyle={{ padding: 16, gap: 12 }} onEndReached={() => { if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage(); }} onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={q.isRefetching && !q.isFetchingNextPage} onRefresh={() => { void q.refetch(); }} />}
        ListEmptyComponent={q.isLoading ? <View style={{ gap: 12 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={120} round={20} />)}</View> : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /> : <EmptyState icon="users" title={filtered ? t('stud.emptyFiltered') : t('stud.empty')} body={filtered ? undefined : t('stud.emptyBody')} actionLabel={filtered ? t('disc.reset') : undefined} onAction={() => setF({})} />} />
      <BottomSheet visible={!!open} onClose={() => setOpen(undefined)} title={open?.player?.displayName ?? ''} closeLabel={t('stud.close')}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{open?.sportCode ? <Icon name={sportIcon(open.sportCode)} size={16} color={colors.primary} /> : null}<Text variant="sm" color={colors.muted}>{[sportLabel(open?.sportCode, t), open?.batchTitle].filter(Boolean).join(' · ')}</Text></View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.subtle, borderRadius: 14, padding: 10 }}><IconChip icon="calcheck" size={36} /><Text variant="sm" weight={700} style={{ flexShrink: 1 }}>{open?.attendancePct30d != null ? t('stud.attendance', { n: open.attendancePct30d }) : t('stud.noAttendance')}</Text></View>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.subtle, borderRadius: 14, padding: 10 }}><IconChip icon="badge" tone={open?.lastAssessmentAt ? 'green' : 'peach'} size={36} /><Text variant="sm" weight={700} style={{ flexShrink: 1 }}>{open?.lastAssessmentAt ? t('stud.assessed', { date: dayLabel(istDate(open.lastAssessmentAt)) }) : t('stud.notAssessed')}</Text></View>
        </View>
        {open?.parentChatAvailable ? <Text variant="xs" color={colors.muted}>{t('stud.chat')}</Text> : null}
        <Button title={t('player.open')} onPress={() => { const o = open!; setOpen(undefined); router.push({ pathname: '/players/[playerId]', params: { playerId: o.player!.id!, name: o.player!.displayName ?? '', sportCode: o.sportCode ?? '' } }); }} />
        <Button variant="secondary" title={t('stud.close')} onPress={() => setOpen(undefined)} />
      </BottomSheet>
    </SafeAreaView>
  );
}
