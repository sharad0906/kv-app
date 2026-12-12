import { useState } from 'react';
import { FlatList, RefreshControl, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@kv/theme';
import { errorMessage } from '@kv/i18n';
import { Avatar, BottomSheet, Button, Card, Chip, EmptyState, ErrorState, Pill, Skeleton, Text, sportIcon } from '@kv/ui';
import { useCoachStudents, type CoachStudent, type StudentFilters } from '../../src/api/dashboard';
import { useCoachBatches } from '../../src/api/schedule';
import { useCoachSelf } from '../../src/api/coach';
import { renewalTone } from '../../src/features/dashboard/util';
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
  const Row = (s: CoachStudent) => (
    <Card onPress={() => setOpen(s)} accessibilityLabel={s.player?.displayName} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Avatar name={s.player?.displayName ?? ''} uri={s.player?.avatarUrl} size="md" />
      <View style={{ flex: 1, gap: 2 }}>
        <Text weight={700}>{s.player?.displayName}{s.player?.age != null ? ` · ${t('stud.age', { n: s.player.age })}` : ''}</Text>
        <Text variant="xs" color={colors.muted}>{[s.batchTitle, s.sportCode].filter(Boolean).join(' · ')}</Text>
        <Text variant="xs" color={colors.muted}>{s.attendancePct30d != null ? t('stud.attendance', { n: s.attendancePct30d }) : t('stud.noAttendance')} · {s.lastAssessmentAt ? t('stud.assessed', { date: istDate(s.lastAssessmentAt) }) : t('stud.notAssessed')}</Text>
      </View>
      {s.enrolmentStatus ? <Pill tone={renewalTone(s.enrolmentStatus)} label={t(`stud.${s.enrolmentStatus}`, { defaultValue: s.enrolmentStatus })} /> : <Pill label={t('stud.TRIAL')} />}
    </Card>
  );
  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 10 }}>
        <Text variant="h1">{t('stud.title')}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {STATUSES.map((s) => <Chip key={s} label={t(`stud.${s}`)} active={(f.status ?? 'ALL') === s} onPress={() => setF({ ...f, status: s === 'ALL' ? undefined : s })} />)}
        </ScrollView>
        {sports.length > 1 || (batches.data?.length ?? 0) > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {sports.length > 1 ? sports.map((s) => <Chip key={s.sportCode} icon={sportIcon(s.sportCode)} label={sportLabel(s.sportCode, t)} active={f.sportCode === s.sportCode} onPress={() => setF({ ...f, sportCode: f.sportCode === s.sportCode ? undefined : s.sportCode })} />) : null}
            {(batches.data ?? []).map((b) => <Chip key={b.id} label={b.title} active={f.batchId === b.id} onPress={() => setF({ ...f, batchId: f.batchId === b.id ? undefined : b.id })} />)}
          </ScrollView>
        ) : null}
      </View>
      <FlatList data={q.isLoading || q.isError ? [] : items} keyExtractor={(s, i) => `${s.player?.id}-${s.sportCode}-${i}`} renderItem={({ item }) => Row(item)}
        contentContainerStyle={{ padding: 16, gap: 12 }} onEndReached={() => { if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage(); }} onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={q.isRefetching && !q.isFetchingNextPage} onRefresh={() => { void q.refetch(); }} />}
        ListEmptyComponent={q.isLoading ? <View style={{ gap: 12 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={88} round={16} />)}</View> : q.isError ? <ErrorState message={errorMessage(errorCode(q.error), t)} retryLabel={t('common.retry')} onRetry={() => { void q.refetch(); }} /> : <EmptyState icon="users" title={filtered ? t('stud.emptyFiltered') : t('stud.empty')} body={filtered ? undefined : t('stud.emptyBody')} actionLabel={filtered ? t('disc.reset') : undefined} onAction={() => setF({})} />} />
      <BottomSheet visible={!!open} onClose={() => setOpen(undefined)} title={open?.player?.displayName ?? ''} closeLabel={t('stud.close')}>
        <Text variant="sm" color={colors.muted}>{[open?.batchTitle, open?.sportCode].filter(Boolean).join(' · ')}</Text>
        <Text variant="sm">{open?.attendancePct30d != null ? t('stud.attendance', { n: open.attendancePct30d }) : t('stud.noAttendance')}</Text>
        <Text variant="sm">{open?.lastAssessmentAt ? t('stud.assessed', { date: istDate(open.lastAssessmentAt) }) : t('stud.notAssessed')}</Text>
        {open?.parentChatAvailable ? <Text variant="xs" color={colors.muted}>{t('stud.chat')}</Text> : null}
        <Button title={t('player.open')} onPress={() => { const o = open!; setOpen(undefined); router.push({ pathname: '/players/[playerId]', params: { playerId: o.player!.id!, name: o.player!.displayName ?? '', sportCode: o.sportCode ?? '' } }); }} />
        <Button variant="secondary" title={t('stud.close')} onPress={() => setOpen(undefined)} />
      </BottomSheet>
    </SafeAreaView>
  );
}
